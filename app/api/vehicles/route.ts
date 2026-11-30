import { NextResponse } from "next/server";
import { createSupabaseServer } from "../../../lib/supabase/server";

export async function GET() {
  try {
    const supabase = createSupabaseServer();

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
          message:
            process.env.NODE_ENV === "development"
              ? `Vehicle query failed: ${error.message} (code: ${error.code ?? "unknown"})`
              : "Unable to load vehicle collection.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: data ?? [],
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("Public vehicles API error:", error);

    const detail =
      error instanceof Error ? error.message : "Unknown server error";

    return NextResponse.json(
      {
        success: false,
        message:
          process.env.NODE_ENV === "development"
            ? `Vehicle API failed: ${detail}`
            : "An unexpected error occurred.",
      },
      { status: 500 }
    );
  }
}
