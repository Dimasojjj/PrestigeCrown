import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAuthServer } from "../../../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../../../lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const { id } = await params;

    if (!UUID_REGEX.test(id)) {
      return NextResponse.json(
        { success: false, message: "ID lelang tidak valid." },
        { status: 400 }
      );
    }

    const authSupabase = await createSupabaseAuthServer();

    const {
      data: { user },
      error: authError,
    } = await authSupabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          message: "Silakan login terlebih dahulu.",
        },
        { status: 401 }
      );
    }

    const db = createSupabaseServer();

    const { data: customer, error: customerError } = await db
      .from("customers")
      .select(
        "id, auction_verified, auction_access_status, auction_display_name"
      )
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (customerError) {
      console.error("Bid customer check error:", customerError);

      return NextResponse.json(
        {
          success: false,
          message: "Gagal memeriksa status peserta lelang.",
        },
        { status: 500 }
      );
    }

    if (!customer) {
      return NextResponse.json(
        {
          success: false,
          message: "Data pelanggan tidak ditemukan.",
        },
        { status: 403 }
      );
    }

    if (
      customer.auction_access_status !== "approved" ||
      customer.auction_verified !== true
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            customer.auction_access_status === "suspended"
              ? "Akses lelang akun Anda sedang ditangguhkan oleh admin."
              : customer.auction_access_status === "pending"
                ? "Registrasi lelang Anda masih menunggu persetujuan admin."
                : "Anda belum disetujui sebagai peserta lelang. Silakan registrasi terlebih dahulu.",
        },
        { status: 403 }
      );
    }

    if (
      !customer.auction_display_name ||
      !customer.auction_display_name.trim()
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Nama peserta lelang belum tersedia.",
        },
        { status: 403 }
      );
    }

    let body: { amount?: unknown };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Data penawaran tidak valid.",
        },
        { status: 400 }
      );
    }

    const amount = body.amount;

    if (
      typeof amount !== "number" ||
      !Number.isSafeInteger(amount) ||
      amount <= 0
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Nominal penawaran tidak valid.",
        },
        { status: 400 }
      );
    }

    const { data, error } = await authSupabase.rpc(
      "place_auction_bid",
      {
        p_auction_id: id,
        p_amount: amount,
      }
    );

    if (error) {
      console.error("Auction bidding error:", error);

      return NextResponse.json(
        {
          success: false,
          message:
            "Penawaran tidak dapat diproses. Periksa kembali status lelang, kelayakan peserta, dan nominal penawaran.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      ...data,
    });
  } catch (error) {
    console.error("Auction bid API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Terjadi kesalahan saat mengirim penawaran.",
      },
      { status: 500 }
    );
  }
}
