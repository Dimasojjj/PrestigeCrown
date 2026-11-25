
import { NextResponse } from "next/server";
import { createSupabaseAuthServer } from "@/lib/supabase/auth-server";
import { createSupabaseServer } from "@/lib/supabase/server";

function errorResponse(message: string, status: number) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

export async function GET() {
  try {
    const authSupabase = await createSupabaseAuthServer();

    const {
      data: { user },
      error: authError,
    } = await authSupabase.auth.getUser();

    if (authError || !user) {
      return errorResponse("Unauthorized", 401);
    }

    const adminSupabase = createSupabaseServer();

    const { data, error } = await adminSupabase
      .from("customers")
      .select("id, full_name, email, phone, created_at")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (error) {
      console.error("Customer profile GET database error:", error);
      return errorResponse("Unable to load customer profile.", 500);
    }

    if (!data) {
      return errorResponse("Customer profile not found.", 404);
    }

    return NextResponse.json({
      success: true,
      data: {
        ...data,
        email: user.email ?? data.email ?? "",
      },
    });
  } catch (error) {
    console.error("Customer profile GET error:", error);

    return errorResponse("Unable to load customer profile.", 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const authSupabase = await createSupabaseAuthServer();

    const {
      data: { user },
      error: authError,
    } = await authSupabase.auth.getUser();

    if (authError || !user) {
      return errorResponse("Unauthorized", 401);
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return errorResponse("Invalid request body.", 400);
    }

    if (!body || typeof body !== "object") {
      return errorResponse("Invalid request body.", 400);
    }

    const payload = body as Record<string, unknown>;

    const fullName =
      typeof payload.fullName === "string"
        ? payload.fullName.trim()
        : "";

    const phone =
      typeof payload.phone === "string"
        ? payload.phone.trim()
        : "";

    if (fullName.length < 2 || fullName.length > 100) {
      return errorResponse(
        "Nama harus terdiri dari 2–100 karakter.",
        400
      );
    }

    if (phone.length > 30) {
      return errorResponse(
        "Nomor telepon terlalu panjang.",
        400
      );
    }

    const adminSupabase = createSupabaseServer();

    // Pastikan profil memang milik pengguna yang sedang login.
    const { data: existingProfile, error: lookupError } =
      await adminSupabase
        .from("customers")
        .select("id")
        .eq("auth_user_id", user.id)
        .maybeSingle();

    if (lookupError) {
      console.error("Customer profile lookup error:", lookupError);
      return errorResponse("Unable to verify customer profile.", 500);
    }

    if (!existingProfile) {
      return errorResponse("Customer profile not found.", 404);
    }

    // Perbarui data utama pelanggan.
    const { data, error: updateError } = await adminSupabase
      .from("customers")
      .update({
        full_name: fullName,
        phone: phone || null,
      })
      .eq("auth_user_id", user.id)
      .select("id, full_name, email, phone, created_at")
      .maybeSingle();

    if (updateError) {
      console.error("Customer database update error:", updateError);
      return errorResponse("Unable to update customer profile.", 500);
    }

    if (!data) {
      return errorResponse("Customer profile not found.", 404);
    }

    // Sinkronkan metadata Supabase Auth.
    const { error: metadataError } =
      await authSupabase.auth.updateUser({
        data: {
          full_name: fullName,
          phone,
        },
      });

    if (metadataError) {
      console.error("Customer metadata update error:", metadataError);

      return NextResponse.json(
        {
          success: false,
          message:
            "Data profil di database sudah diperbarui, tetapi sinkronisasi akun belum berhasil. Silakan muat ulang halaman.",
          data,
          metadataSynced: false,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Profil berhasil diperbarui.",
      data: {
        ...data,
        email: user.email ?? data.email ?? "",
      },
      metadataSynced: true,
    });
  } catch (error) {
    console.error("Customer profile PATCH error:", error);

    return errorResponse("Unable to update customer profile.", 500);
  }
}
