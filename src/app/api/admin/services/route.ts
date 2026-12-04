import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { loadServicePrices, saveServicePrices } from "@/lib/servicePrices";

const SERVICE_STATUSES_KEY = "service_availability_statuses";
export type ServiceAvailabilityStatus = "active" | "upcoming" | "not_available";

function normalizeServiceStatus(
  rawStatus: unknown,
  isActive?: boolean | null
): ServiceAvailabilityStatus {
  const s = String(rawStatus || "").toLowerCase().trim();
  if (s === "upcoming" || s === "not_available" || s === "active") return s;
  if (s === "unavailable" || s === "inactive") return "not_available";
  return isActive === false ? "not_available" : "active";
}

async function loadServiceStatusMap(): Promise<Record<string, ServiceAvailabilityStatus>> {
  try {
    const { data } = await supabaseAdmin
      .from("app_settings")
      .select("value")
      .eq("key", SERVICE_STATUSES_KEY)
      .maybeSingle();
    if (data?.value && typeof data.value === "object" && !Array.isArray(data.value)) {
      return data.value as Record<string, ServiceAvailabilityStatus>;
    }
  } catch {}
  return {};
}

async function saveServiceStatusEntry(
  serviceId: string,
  status: ServiceAvailabilityStatus | null
): Promise<void> {
  try {
    const current = await loadServiceStatusMap();
    if (status === null) {
      delete current[serviceId];
    } else {
      current[serviceId] = status;
    }
    await supabaseAdmin
      .from("app_settings")
      .upsert(
        {
          key: SERVICE_STATUSES_KEY,
          value: current,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );
  } catch (err) {
    console.warn("[admin/services] Failed to persist service status map:", err);
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const vehicleType = searchParams.get("vehicleType");
    const bodyType = searchParams.get("bodyType");

    let query = supabaseAdmin.from("services").select("*").order("created_at", { ascending: true });

    if (vehicleType && vehicleType !== "all") {
      query = query.or(`vehicle_type.ilike.%${vehicleType}%,category.ilike.%${vehicleType}%`);
    }

    if (bodyType && bodyType !== "all") {
      query = query.ilike("body_type", `%${bodyType}%`);
    }

    const [{ data, error }, statusMap] = await Promise.all([query, loadServiceStatusMap()]);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const priceMap = await loadServicePrices((data || []).map((s: any) => s.id));

    const services = (data || []).map((s: any) => {
      const activeFlag = s.is_active ?? true;
      const effectiveStatus: ServiceAvailabilityStatus = activeFlag
        ? "active"
        : normalizeServiceStatus(statusMap[s.id], activeFlag);

      return {
        id: s.id,
        name: s.name,
        description: s.description,
        category: s.category || "car_wash",
        vehicleType: s.vehicle_type || (s.category?.includes("2w") || s.category?.includes("bike") ? "2W" : "4W"),
        bodyType: s.body_type || "All",
        basePrice: s.base_price,
        prices: priceMap[s.id] || {},
        popular: s.popular,
        durationMinutes: s.duration_minutes || 45,
        isActive: activeFlag,
        status: effectiveStatus,
        createdAt: s.created_at,
      };
    });

    return NextResponse.json({ services });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, description, category, vehicleType, bodyType, basePrice, durationMinutes, popular, isActive, status, prices } = body;

    if (!name || basePrice === undefined) {
      return NextResponse.json({ error: "Name and basePrice are required" }, { status: 400 });
    }

    const resolvedStatus: ServiceAvailabilityStatus = normalizeServiceStatus(status, isActive ?? true);

    const newService: any = {
      name,
      description: description || "",
      category: category || (vehicleType === "2W" ? "2w_wash" : "4w_wash"),
      base_price: parseFloat(basePrice),
      duration_minutes: durationMinutes ? parseInt(durationMinutes) : 45,
      popular: popular ?? false,
      is_active: resolvedStatus === "active",
    };

    if (vehicleType) newService.vehicle_type = vehicleType;
    if (bodyType) newService.body_type = bodyType;

    const { data, error } = await supabaseAdmin
      .from("services")
      .insert(newService)
      .select()
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({ error: error?.message || "Could not create service" }, { status: 500 });
    }

    await Promise.all([
      saveServicePrices(data.id, prices),
      saveServiceStatusEntry(data.id, resolvedStatus),
    ]);

    return NextResponse.json({ service: { ...data, status: resolvedStatus } }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, name, description, category, vehicleType, bodyType, basePrice, durationMinutes, popular, isActive, status, prices } = body;

    if (!id) {
      return NextResponse.json({ error: "Service ID is required" }, { status: 400 });
    }

    const updates: any = {};
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (category !== undefined) updates.category = category;
    if (vehicleType !== undefined) updates.vehicle_type = vehicleType;
    if (bodyType !== undefined) updates.body_type = bodyType;
    if (basePrice !== undefined) updates.base_price = parseFloat(basePrice);
    if (durationMinutes !== undefined) updates.duration_minutes = parseInt(durationMinutes);
    if (popular !== undefined) updates.popular = popular;

    let resolvedStatus: ServiceAvailabilityStatus | null = null;
    if (status !== undefined || isActive !== undefined) {
      resolvedStatus = normalizeServiceStatus(status, isActive);
      updates.is_active = resolvedStatus === "active";
    }

    const { data, error } = await supabaseAdmin
      .from("services")
      .update(updates)
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await Promise.all([
      prices !== undefined ? saveServicePrices(id, prices) : Promise.resolve(),
      resolvedStatus !== null ? saveServiceStatusEntry(id, resolvedStatus) : Promise.resolve(),
    ]);

    return NextResponse.json({
      success: true,
      service: data ? { ...data, status: resolvedStatus ?? (data.is_active ? "active" : "not_available") } : data,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    let id = searchParams.get("id");
    if (!id) {
      try {
        const body = await request.json();
        id = body.id;
      } catch {}
    }

    if (!id) {
      return NextResponse.json({ error: "Service ID is required" }, { status: 400 });
    }

    await Promise.all([
      supabaseAdmin.from("service_prices").delete().eq("service_id", id),
      saveServiceStatusEntry(id, null),
    ]);
    const { error } = await supabaseAdmin.from("services").delete().eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, deletedId: id });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
