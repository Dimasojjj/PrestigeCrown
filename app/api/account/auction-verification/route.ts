import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServer } from "../../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";

type RegistrationBody = {
  displayName?: unknown;
  consent?: unknown;
};

export async function POST(request: NextRequest) {
  try {
    const authSupabase = await createSupabaseAuthServer();
    const {
      data: { user },
      error: authError,
    } = await authSupabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "Silakan masuk terlebih dahulu." },
        { status: 401 }
      );
    }

    let body: RegistrationBody;
    try {
      body = (await request.json()) as RegistrationBody;
    } catch {
      return NextResponse.json(
        { success: false, error: "Data pengajuan tidak valid." },
        { status: 400 }
      );
    }

    const displayName =
      typeof body.displayName === "string" ? body.displayName.trim() : "";

    if (displayName.length < 2 || displayName.length > 40) {
      return NextResponse.json(
        {
          success: false,
          error: "Nama tampilan harus terdiri dari 2–40 karakter.",
        },
        { status: 400 }
      );
    }

    if (body.consent !== true) {
      return NextResponse.json(
        {
          success: false,
          error: "Persetujuan simulasi wajib diberikan.",
        },
        { status: 400 }
      );
    }

    const db = createSupabaseServer();

    const { data: customer, error: customerError } = await db
      .from("customers")
      .select("id, auction_verified, auction_access_status")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (customerError) {
      console.error("Auction simulation registration customer:", customerError);
      throw customerError;
    }

    if (!customer) {
      return NextResponse.json(
        { success: false, error: "Profil peserta tidak ditemukan." },
        { status: 404 }
      );
    }

    if (customer.auction_access_status === "suspended") {
      return NextResponse.json(
        {
          success: false,
          error: "Akses simulasi akun ini sedang ditangguhkan. Hubungi Concierge.",
        },
        { status: 403 }
      );
    }

    if (
      customer.auction_verified === true ||
      customer.auction_access_status === "approved"
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Akun Anda sudah disetujui sebagai peserta simulasi.",
        },
        { status: 409 }
      );
    }

    const { data: existing, error: existingError } = await db
      .from("auction_verification_submissions")
      .select("id, status")
      .eq("customer_id", customer.id)
      .in("status", ["pending", "needs_revision"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingError) throw existingError;

    if (existing?.status === "pending") {
      return NextResponse.json(
        {
          success: false,
          error: "Pengajuan Anda sedang menunggu pemeriksaan Admin.",
        },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();

    // The display name is the only participant detail collected by this
    // simulation flow. No identity number, address, birth date, or files
    // are accepted or stored.
    const { error: nameError } = await db
      .from("customers")
      .update({ auction_display_name: displayName })
      .eq("id", customer.id);

    if (nameError) throw nameError;

    const submissionData = {
      customer_id: customer.id,
      legal_name: null,
      date_of_birth: null,
      address: null,
      identity_number_last4: null,
      identity_document_path: null,
      selfie_document_path: null,
      consent_given: true,
      consent_at: now,
      status: "pending",
      admin_note: null,
      reviewed_by: null,
      reviewed_at: null,
      updated_at: now,
    };

    if (existing?.status === "needs_revision") {
      const { data: updated, error: updateError } = await db
        .from("auction_verification_submissions")
        .update(submissionData)
        .eq("id", existing.id)
        .eq("customer_id", customer.id)
        .eq("status", "needs_revision")
        .select("id")
        .maybeSingle();

      if (updateError) throw updateError;

      // A concurrent Admin review may have changed the status after we read it.
      if (!updated) {
        return NextResponse.json(
          {
            success: false,
            error: "Status pengajuan berubah. Muat ulang halaman sebelum mencoba lagi.",
          },
          { status: 409 }
        );
      }

      return NextResponse.json({
        success: true,
        message: "Revisi simulasi berhasil dikirim dan menunggu pemeriksaan Admin.",
        submissionId: updated.id,
      });
    }

    const { data: inserted, error: insertError } = await db
      .from("auction_verification_submissions")
      .insert(submissionData)
      .select("id")
      .single();

    if (insertError) throw insertError;

    return NextResponse.json({
      success: true,
      message: "Pengajuan peserta simulasi berhasil dikirim dan menunggu persetujuan Admin.",
      submissionId: inserted.id,
    });
  } catch (error) {
    console.error("Auction simulation registration error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Pengajuan simulasi gagal diproses. Silakan muat ulang dan coba kembali.",
      },
      { status: 500 }
    );
  }
}
