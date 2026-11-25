
import { NextResponse } from "next/server";
import { createSupabaseServer } from "../../../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../../../lib/supabase/auth-server";

const allowedStatuses = [
  "pending",
  "processing",
  "replied",
  "completed",
  "cancelled",
] as const;

const allowedCategories = [
  "configuration",
  "enquiry",
] as const;

export async function PATCH(request: Request) {
  try {
    // 1. Verifikasi sesi pengguna melalui Supabase Auth.
    const authSupabase = await createSupabaseAuthServer();

    const {
      data: { user },
      error: authError,
    } = await authSupabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized. Silakan login.",
        },
        { status: 401 }
      );
    }

    // 2. Pastikan email pengguna terdaftar sebagai admin.
    const adminEmails = (process.env.ADMIN_EMAIL || "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean);

    const isAdmin =
      !!user.email &&
      adminEmails.includes(user.email.toLowerCase());

    if (!isAdmin) {
      return NextResponse.json(
        {
          success: false,
          message: "Forbidden. Akses khusus admin.",
        },
        { status: 403 }
      );
    }

    // 3. Validasi data permintaan.
    const body = await request.json();

if (!body || typeof body !== "object" || Array.isArray(body)) {
  return NextResponse.json(
    {
      success: false,
      message: "Invalid request body.",
    },
    { status: 400 }
  );
}

const { id, category, status } = body;

    if (
      typeof id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ||
      typeof category !== "string" ||
      !allowedCategories.includes(
        category as (typeof allowedCategories)[number]
      ) ||
      typeof status !== "string" ||
      !allowedStatuses.includes(
        status as (typeof allowedStatuses)[number]
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid request data.",
        },
        { status: 400 }
      );
    }

    // 4. Gunakan Service Role hanya setelah admin terverifikasi.
    const supabase = createSupabaseServer();

    const table =
      category === "configuration"
        ? "configuration_requests"
        : "vehicle_enquiries";

    const { data, error } = await supabase
      .from(table)
      .update({ status })
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Concierge status update error:", error);

      return NextResponse.json(
        {
          success: false,
          message: "Failed to update request status.",
        },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        {
          success: false,
          message: "Request not found.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Request status updated successfully.",
    });
  } catch (error) {
    console.error("Admin status API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong.",
      },
      { status: 500 }
    );
  }
}
