
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServer } from "../../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function response(
  body: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

async function getAuthenticatedCustomer() {
  const authSupabase = await createSupabaseAuthServer();

  const {
    data: { user },
    error: authError,
  } = await authSupabase.auth.getUser();

  if (authError || !user) {
    return {
      customer: null,
      error: "Silakan login terlebih dahulu.",
    };
  }

  const supabase = createSupabaseServer();

  const { data: customer, error } = await supabase
    .from("customers")
    .select("id, auth_user_id")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (error || !customer) {
    return {
      customer: null,
      error: "Profil peserta tidak ditemukan.",
    };
  }

  return {
    customer,
    error: null,
  };
}

// GET: Melihat settlement milik peserta yang sedang login.
export async function GET() {
  try {
    const { customer, error: authError } =
      await getAuthenticatedCustomer();

    if (authError || !customer) {
      return response(
        { success: false, message: authError },
        401
      );
    }

    const supabase = createSupabaseServer();

    const { data, error } = await supabase
      .from("auction_settlements")
      .select(`
        id,
        auction_id,
        winning_bid_id,
        amount,
        status,
        due_at,
        payment_reference,
        payment_note,
        payment_submitted_at,
        verified_at,
        admin_note,
        created_at,
        updated_at
      `)
      .eq("customer_id", customer.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("GET auction settlements:", error);

      return response(
        {
          success: false,
          message: "Gagal mengambil data settlement.",
        },
        500
      );
    }

    return response({
      success: true,
      settlements: data ?? [],
    });
  } catch (error) {
    console.error("Auction settlements GET:", error);

    return response(
      {
        success: false,
        message: "Terjadi kesalahan pada server.",
      },
      500
    );
  }
}

// POST dinonaktifkan: aplikasi hanya menyediakan simulasi tanpa pembayaran.
export async function POST() {
  return response(
    {
      success: false,
      code: "SIMULATION_ONLY",
      message:
        "Pengiriman pembayaran settlement dinonaktifkan. Tidak ada transaksi finansial dalam simulasi PRESTIGE CROWN.",
    },
    410
  );
}
