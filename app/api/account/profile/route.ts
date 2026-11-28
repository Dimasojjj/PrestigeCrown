import { NextResponse } from "next/server";
import { createSupabaseAuthServer } from "@/lib/supabase/auth-server";
import { createSupabaseServer } from "@/lib/supabase/server";

function errorResponse(message: string, status: number) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

async function getCustomerProfile(
  adminSupabase: ReturnType<typeof createSupabaseServer>,
  userId: string
) {
  const { data, error } = await adminSupabase
    .from("customers")
    .select(
      "id, full_name, email, phone, created_at, auction_access_status, auction_verified, auction_display_name"
    )
    .eq("auth_user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("Customer profile database error:", error);
    throw new Error("Unable to load customer profile.");
  }

  if (!data) return null;

  const { data: submission, error: submissionError } =
    await adminSupabase
      .from("auction_verification_submissions")
      .select("status, admin_note, created_at")
      .eq("customer_id", data.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

  if (submissionError) {
    console.error(
      "Auction verification status lookup error:",
      submissionError
    );
    throw new Error("Unable to load auction verification status.");
  }

  let auctionStatus = "not_registered";

  // Status pengajuan terbaru menjadi sumber utama untuk status verifikasi.
  // Ini mencegah status lama di customers menimpa rejected / needs_revision.
  if (data.auction_access_status === "suspended") {
    auctionStatus = "suspended";
  } else if (
    submission?.status === "pending" ||
    submission?.status === "needs_revision" ||
    submission?.status === "rejected"
  ) {
    auctionStatus = submission.status;
  } else if (
    submission?.status === "approved" ||
    data.auction_verified ||
    data.auction_access_status === "approved"
  ) {
    auctionStatus = "approved";
  }

  return {
    ...data,
    auction_access_status: auctionStatus,
    auction_verification: submission
      ? {
          status: submission.status,
          admin_note: submission.admin_note,
          created_at: submission.created_at,
        }
      : null,
  };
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

    const data = await getCustomerProfile(
      adminSupabase,
      user.id
    );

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

    return errorResponse(
      error instanceof Error
        ? error.message
        : "Unable to load customer profile.",
      500
    );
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

    const hasAuctionDisplayName = Object.prototype.hasOwnProperty.call(
      payload,
      "auctionDisplayName"
    );

    const auctionDisplayName =
      typeof payload.auctionDisplayName === "string"
        ? payload.auctionDisplayName.trim()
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

    if (
      hasAuctionDisplayName &&
      (
        auctionDisplayName.length < 3 ||
        auctionDisplayName.length > 30 ||
        !/^[\p{L}\p{N} ._-]+$/u.test(auctionDisplayName)
      )
    ) {
      return errorResponse(
        "Auction Display Name harus terdiri dari 3–30 karakter dan hanya boleh berisi huruf, angka, spasi, titik, garis bawah, atau tanda hubung.",
        400
      );
    }

    const adminSupabase = createSupabaseServer();

    const { data: existingProfile, error: lookupError } =
      await adminSupabase
        .from("customers")
        .select("id")
        .eq("auth_user_id", user.id)
        .maybeSingle();

    if (lookupError) {
      console.error("Customer profile lookup error:", lookupError);
      return errorResponse(
        "Unable to verify customer profile.",
        500
      );
    }

    if (!existingProfile) {
      return errorResponse("Customer profile not found.", 404);
    }

    const updateData: Record<string, string | null> = {
      full_name: fullName,
      phone: phone || null,
    };

    if (hasAuctionDisplayName) {
      updateData.auction_display_name = auctionDisplayName;
    }

    const { error: updateError } = await adminSupabase
      .from("customers")
      .update(updateData)
      .eq("auth_user_id", user.id);

    if (updateError) {
      console.error("Customer database update error:", updateError);
      return errorResponse(
        "Unable to update customer profile.",
        500
      );
    }

    const { error: metadataError } =
      await authSupabase.auth.updateUser({
        data: {
          full_name: fullName,
          phone,
        },
      });

    if (metadataError) {
      console.error(
        "Customer metadata update error:",
        metadataError
      );

      return NextResponse.json(
        {
          success: false,
          message:
            "Data profil di database sudah diperbarui, tetapi sinkronisasi akun belum berhasil. Silakan muat ulang halaman.",
          metadataSynced: false,
        },
        { status: 500 }
      );
    }

    const data = await getCustomerProfile(
      adminSupabase,
      user.id
    );

    if (!data) {
      return errorResponse("Customer profile not found.", 404);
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

    return errorResponse(
      error instanceof Error
        ? error.message
        : "Unable to update customer profile.",
      500
    );
  }
} 