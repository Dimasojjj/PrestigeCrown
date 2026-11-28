import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../../lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const IDENTITY_BUCKET = "auction-identity-documents";
const SELFIE_BUCKET = "auction-selfie-documents";

async function authorizeAdmin() {
  const authSupabase = await createSupabaseAuthServer();

  const {
    data: { user },
    error,
  } = await authSupabase.auth.getUser();

  if (error || !user) {
    return {
      user: null,
      response: NextResponse.json(
        { error: "Unauthorized." },
        { status: 401 }
      ),
    };
  }

  const adminEmails = (process.env.ADMIN_EMAIL || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (
    !user.email ||
    !adminEmails.includes(user.email.toLowerCase())
  ) {
    return {
      user: null,
      response: NextResponse.json(
        { error: "Akses hanya untuk Admin." },
        { status: 403 }
      ),
    };
  }

  return { user, response: null };
}

export async function GET() {
  try {
    const auth = await authorizeAdmin();

    if (auth.response || !auth.user) {
      return auth.response;
    }

    const db = createSupabaseServer();

    const { data: submissions, error } = await db
      .from("auction_verification_submissions")
      .select(
        "id, customer_id, legal_name, date_of_birth, address, identity_number_last4, identity_document_path, selfie_document_path, status, admin_note, created_at, reviewed_at"
      )
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Verification submissions query:", error);

      return NextResponse.json(
        { error: "Gagal mengambil pengajuan verifikasi." },
        { status: 500 }
      );
    }

    const customerIds = [
      ...new Set((submissions ?? []).map((item) => item.customer_id)),
    ];

    const { data: customers, error: customerError } =
      customerIds.length > 0
        ? await db
            .from("customers")
            .select(
              "id, full_name, email, phone, auction_display_name, auction_access_status, auction_verified"
            )
            .in("id", customerIds)
        : { data: [], error: null };

    if (customerError) {
      console.error("Verification customers query:", customerError);

      return NextResponse.json(
        { error: "Gagal mengambil data pelanggan." },
        { status: 500 }
      );
    }

    const customerMap = new Map(
      (customers ?? []).map((customer) => [customer.id, customer])
    );

    const result = await Promise.all(
      (submissions ?? []).map(async (submission) => {
        const [identityResult, selfieResult] = await Promise.all([
          db.storage
            .from(IDENTITY_BUCKET)
            .createSignedUrl(submission.identity_document_path, 300),
          db.storage
            .from(SELFIE_BUCKET)
            .createSignedUrl(submission.selfie_document_path, 300),
        ]);

        return {
          ...submission,
          customer: customerMap.get(submission.customer_id) ?? null,
          identity_document_url: identityResult.error
            ? null
            : identityResult.data.signedUrl,
          selfie_document_url: selfieResult.error
            ? null
            : selfieResult.data.signedUrl,
        };
      })
    );

    return NextResponse.json({
      success: true,
      submissions: result,
    });
  } catch (error) {
    console.error("Auction verification GET error:", error);

    return NextResponse.json(
      { error: "Terjadi kesalahan pada server." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await authorizeAdmin();

    if (auth.response || !auth.user) {
      return auth.response;
    }

    const body = await request.json();

    const submissionId = body.submissionId;
    const status = body.status;
    const adminNote =
      typeof body.adminNote === "string"
        ? body.adminNote.trim()
        : "";

    if (
      typeof submissionId !== "string" ||
      !UUID_REGEX.test(submissionId)
    ) {
      return NextResponse.json(
        { error: "Submission ID tidak valid." },
        { status: 400 }
      );
    }

    if (
      !["approved", "needs_revision", "rejected"].includes(status)
    ) {
      return NextResponse.json(
        { error: "Status verifikasi tidak valid." },
        { status: 400 }
      );
    }

    if (adminNote.length > 2000) {
      return NextResponse.json(
        { error: "Catatan admin maksimal 2000 karakter." },
        { status: 400 }
      );
    }

    if (
      (status === "needs_revision" || status === "rejected") &&
      !adminNote
    ) {
      return NextResponse.json(
        {
          error:
            "Catatan admin wajib diisi untuk revisi atau penolakan.",
        },
        { status: 400 }
      );
    }

    const db = createSupabaseServer();

    const { data: submission, error: submissionError } = await db
      .from("auction_verification_submissions")
      .select("id, customer_id, status")
      .eq("id", submissionId)
      .maybeSingle();

    if (submissionError || !submission) {
      return NextResponse.json(
        { error: "Pengajuan verifikasi tidak ditemukan." },
        { status: 404 }
      );
    }

    if (!["pending", "needs_revision"].includes(submission.status)) {
      return NextResponse.json(
        { error: "Pengajuan ini sudah tidak dapat diproses." },
        { status: 409 }
      );
    }

    const { data: customer, error: customerError } = await db
      .from("customers")
      .select("id, auction_display_name")
      .eq("id", submission.customer_id)
      .maybeSingle();

    if (customerError || !customer) {
      return NextResponse.json(
        { error: "Pelanggan tidak ditemukan." },
        { status: 404 }
      );
    }

    if (
      status === "approved" &&
      (!customer.auction_display_name ||
        !customer.auction_display_name.trim())
    ) {
      return NextResponse.json(
        {
          error:
            "Pelanggan belum memiliki nama tampilan lelang.",
        },
        { status: 400 }
      );
    }

    const { error: updateSubmissionError } = await db
      .from("auction_verification_submissions")
      .update({
        status,
        admin_note: adminNote || null,
        reviewed_by: auth.user.id,
        reviewed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", submissionId);

    if (updateSubmissionError) {
      console.error(
        "Verification submission update:",
        updateSubmissionError
      );

      return NextResponse.json(
        { error: "Gagal memperbarui pengajuan verifikasi." },
        { status: 500 }
      );
    }

    const customerStatus =
      status === "approved"
        ? "approved"
        : status === "rejected"
          ? "rejected"
          : "pending";

    const { error: updateCustomerError } = await db
      .from("customers")
      .update({
        auction_access_status: customerStatus,
        auction_verified: status === "approved",
      })
      .eq("id", submission.customer_id);

    if (updateCustomerError) {
      console.error(
        "Customer auction status update:",
        updateCustomerError
      );

      return NextResponse.json(
        {
          error:
            "Status pengajuan tersimpan, tetapi status pelanggan gagal diperbarui. Periksa kembali data pelanggan.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message:
        status === "approved"
          ? "Identitas berhasil diverifikasi. Akses lelang disetujui."
          : status === "needs_revision"
            ? "Pengajuan dikembalikan untuk revisi."
            : "Pengajuan verifikasi ditolak.",
    });
  } catch (error) {
    console.error("Auction verification PATCH error:", error);

    return NextResponse.json(
      { error: "Terjadi kesalahan pada server." },
      { status: 500 }
    );
  }
}
