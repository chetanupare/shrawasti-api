import { NextResponse } from "next/server";
import { bannerSlides } from "@/lib/bannerSlides";
import { loadServicePrices } from "@/lib/servicePrices";
import { supabase } from "@/lib/supabase";

export async function GET() {
  try {
    const { data, error } = await supabase
      .from("services")
      .select("id, name, description, category, vehicle_type")
      .eq("is_active", true);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    const priceMap = await loadServicePrices((data || []).map((service) => service.id));
    const slides = bannerSlides((data || []).map((service: any) => ({
      id: service.id,
      name: service.name,
      description: service.description,
      category: service.category,
      vehicleType: service.vehicle_type,
      prices: priceMap[service.id] || {},
    })));
    return NextResponse.json(
      { slides },
      { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" } }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
