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
    const { data: submissionId, error } = await db.rpc(
      "submit_auction_simulation_registration",
      {
        p_auth_user_id: user.id,
        p_display_name: displayName,
        p_consent: true,
      }
    );

    if (error) {
      console.error("Auction simulation registration RPC:", error);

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
              "Pengajuan sedang diproses, akses ditangguhkan, atau akun sudah disetujui. Muat ulang halaman untuk melihat status terbaru.",
          },
          { status: 409 }
        );
      }

      if (error.code === "22023" || error.code === "23514") {
        return NextResponse.json(
          { success: false, error: "Data pengajuan simulasi tidak valid." },
          { status: 400 }
        );
      }

      return NextResponse.json(
        {
          success: false,
          error: "Pengajuan simulasi gagal diproses. Silakan coba kembali.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message:
          "Pengajuan peserta simulasi berhasil dikirim dan menunggu persetujuan Admin.",
        submissionId,
      },
      {
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("Auction simulation registration error:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          "Pengajuan simulasi gagal diproses. Silakan muat ulang dan coba kembali.",
      },
      { status: 500 }
    );
  }
}
