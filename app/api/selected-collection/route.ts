import { NextResponse } from "next/server";
import { createSupabaseServer } from "../../../lib/supabase/server";

export async function GET() {
  try {
    const supabase = createSupabaseServer();
    const { data, error } = await supabase
      .from("selected_collection_vehicles")
      .select("display_order, presentation_mode, vehicles!inner(slug, name, brand, category, year, power, mileage, transmission, price, image, model_3d_url, status)")
      .eq("vehicles.status", "published")
      .order("display_order", { ascending: true })
      .limit(8);

    if (error) throw error;
    const vehicles = (data || []).map((item) => {
      const vehicle = Array.isArray(item.vehicles) ? item.vehicles[0] : item.vehicles;
      return { ...vehicle, presentation_mode: item.presentation_mode, display_order: item.display_order };
    }).filter((vehicle) => vehicle && vehicle.slug && vehicle.image);

    return NextResponse.json({ success: true, data: vehicles }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    console.error("Selected Collection API error:", error);
    return NextResponse.json({ success: false, message: "Unable to load Selected Collection." }, { status: 500 });
  }
}
