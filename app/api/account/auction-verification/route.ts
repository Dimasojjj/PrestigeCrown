import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServer } from "../../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";

type RegistrationBody = {
  displayName?: unknown;
  legalName?: unknown;
  dateOfBirth?: unknown;
  address?: unknown;
  identityLast4?: unknown;
  consent?: unknown;
};

const UUID_DATE = /^\d{4}-\d{2}-\d{2}$/;
const FOUR_DIGITS = /^\d{4}$/;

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
    const legalName =
      typeof body.legalName === "string" ? body.legalName.trim() : "";
    const dateOfBirth =
      typeof body.dateOfBirth === "string" ? body.dateOfBirth.trim() : "";
    const address =
      typeof body.address === "string" ? body.address.trim() : "";
    const identityLast4 =
      typeof body.identityLast4 === "string" ? body.identityLast4.trim() : "";

    if (displayName.length < 2 || displayName.length > 40) {
      return NextResponse.json(
        { success: false, error: "Nama tampilan harus terdiri dari 2–40 karakter." },
        { status: 400 }
      );
    }

    if (legalName.length < 2 || legalName.length > 80) {
      return NextResponse.json(
        { success: false, error: "Nama peserta contoh harus terdiri dari 2–80 karakter." },
        { status: 400 }
      );
    }

    if (!UUID_DATE.test(dateOfBirth) || Number.isNaN(Date.parse(dateOfBirth))) {
      return NextResponse.json(
        { success: false, error: "Tanggal lahir contoh tidak valid." },
        { status: 400 }
      );
    }

    if (address.length < 5 || address.length > 200) {
      return NextResponse.json(
        { success: false, error: "Alamat contoh harus terdiri dari 5–200 karakter." },
        { status: 400 }
      );
    }

    if (!FOUR_DIGITS.test(identityLast4)) {
      return NextResponse.json(
        { success: false, error: "Nomor referensi contoh harus tepat 4 angka." },
        { status: 400 }
      );
    }

    if (body.consent !== true) {
      return NextResponse.json(
        { success: false, error: "Persetujuan penggunaan data contoh wajib diberikan." },
        { status: 400 }
      );
    }

    const db = createSupabaseServer();
    const { data: submissionId, error } = await db.rpc(
      "submit_auction_participant_registration",
      {
        p_auth_user_id: user.id,
        p_display_name: displayName,
        p_legal_name: legalName,
        p_date_of_birth: dateOfBirth,
        p_address: address,
        p_identity_number_last4: identityLast4,
        p_consent: true,
      }
    );

    if (error) {
      console.error("Auction participant registration RPC:", error);

      if (error.code === "P0002") {
        return NextResponse.json(
          { success: false, error: "Profil peserta tidak ditemukan." },
          { status: 404 }
        );
      }

      if (error.code === "55000") {
        return NextResponse.json(
          {
            success: false,
            error:
              "Pengajuan sedang diperiksa, akses ditangguhkan, atau akun sudah disetujui. Muat ulang halaman untuk melihat status terbaru.",
          },
          { status: 409 }
        );
      }

      if (error.code === "22023" || error.code === "23514") {
        return NextResponse.json(
          { success: false, error: "Data pendaftaran contoh tidak valid." },
          { status: 400 }
        );
      }

      return NextResponse.json(
        { success: false, error: "Pengajuan gagal diproses. Silakan coba kembali." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Pendaftaran peserta berhasil dikirim dan menunggu pemeriksaan Admin.",
        submissionId,
      },
      {
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("Auction participant registration error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Pengajuan gagal diproses. Silakan muat ulang dan coba kembali.",
      },
      { status: 500 }
    );
  }
}
