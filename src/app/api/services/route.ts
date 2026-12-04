import { NextResponse } from "next/server";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { loadServicePrices } from "@/lib/servicePrices";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");

    let query = supabase.from("services").select("*");

    if (category) {
      query = query.eq("category", category);
    }

    const [{ data, error }, statusSetting] = await Promise.all([
      query.order("created_at", { ascending: true }),
      supabaseAdmin
        .from("app_settings")
        .select("value")
        .eq("key", "service_availability_statuses")
        .maybeSingle(),
    ]);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const statusMap =
      statusSetting?.data?.value &&
      typeof statusSetting.data.value === "object" &&
      !Array.isArray(statusSetting.data.value)
        ? (statusSetting.data.value as Record<string, string>)
        : {};

    const visibleRows = (data || []).filter((s: any) => {
      if (s.is_active === true) return true;
      return statusMap[s.id] === "upcoming";
    });

    const priceMap = await loadServicePrices(visibleRows.map((s: any) => s.id));

    const services = visibleRows.map((s: any) => {
      const isActive = s.is_active ?? true;
      const status = isActive ? "active" : "upcoming";
      return {
        id: s.id,
        name: s.name,
        description: s.description,
        category: s.category,
        basePrice: Number(s.base_price) || 0,
        popular: s.popular,
        prices: priceMap[s.id] || {},
        durationMinutes: s.duration_minutes || 45,
        isActive,
        status,
        createdAt: s.created_at,
      };
    });

    return NextResponse.json({ services });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
