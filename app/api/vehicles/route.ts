
import { NextResponse } from "next/server";
import { createSupabaseServer } from "../../../lib/supabase/server";

export async function GET() {
  try {
    const supabase = createSupabaseServer();

    // Ambil kendaraan yang sedang berada dalam lelang aktif
    const { data: activeAuctions, error: auctionError } = await supabase
      .from("auctions")
      .select("vehicle_id")
      .eq("condition", "Pre-Owned")
      .in("status", ["scheduled", "live"]);

    if (auctionError) {
      console.error("Active auctions query error:", auctionError);

      return NextResponse.json(
        {
          success: false,
          message: "Unable to load vehicle collection.",
        },
        { status: 500 }
      );
    }

    // Simpan ID kendaraan yang tidak boleh tampil di Shop
    const activeAuctionVehicleIds = new Set(
      (activeAuctions ?? [])
        .map((auction) => auction.vehicle_id)
        .filter(Boolean)
    );

    // Ambil kendaraan sesuai status publik
    const { data, error } = await supabase
      .from("vehicles")
      .select(`
        id,
        slug,
        name,
        brand,
        category,
        year,
        power,
        price,
        condition,
        image,
        image_2,
        image_3,
        image_4,
        mileage,
        transmission,
        exterior_color,
        wheel_design,
        interior_trim,
        model_3d_url,
        model_3d_file_name,
        description,
        is_selected,
        status
      `)
      .in("status", [
        "published",
        "coming_soon",
        "reserved",
        "sold",
      ])
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Public vehicles query error:", error);

      return NextResponse.json(
        {
          success: false,
          message: "Unable to load vehicle collection.",
        },
        { status: 500 }
      );
    }

    // Keluarkan kendaraan yang memiliki lelang scheduled atau live
    const filteredVehicles = (data ?? []).filter(
      (vehicle) => !activeAuctionVehicleIds.has(vehicle.id)
    );

    return NextResponse.json(
      {
        success: true,
        data: filteredVehicles,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("Public vehicles API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "An unexpected error occurred.",
      },
      { status: 500 }
    );
  }
}
