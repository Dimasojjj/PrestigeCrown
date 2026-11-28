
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

// POST: Mengirim referensi pembayaran settlement.
export async function POST(request: NextRequest) {
  try {
    const { customer, error: authError } =
      await getAuthenticatedCustomer();

    if (authError || !customer) {
      return response(
        { success: false, message: authError },
        401
      );
    }

    let body: {
      settlementId?: string;
      paymentReference?: string;
      paymentNote?: string;
    };

    try {
      body = await request.json();
    } catch {
      return response(
        {
          success: false,
          message: "Format permintaan tidak valid.",
        },
        400
      );
    }

    const settlementId = body.settlementId?.trim();
    const paymentReference = body.paymentReference?.trim();
    const paymentNote = body.paymentNote?.trim() || null;

    if (!settlementId || !UUID_REGEX.test(settlementId)) {
      return response(
        {
          success: false,
          message: "ID settlement tidak valid.",
        },
        400
      );
    }

    if (
      !paymentReference ||
      paymentReference.length < 3 ||
      paymentReference.length > 120
    ) {
      return response(
        {
          success: false,
          message: "Referensi pembayaran wajib diisi (3–120 karakter).",
        },
        400
      );
    }

    if (paymentNote && paymentNote.length > 500) {
      return response(
        {
          success: false,
          message: "Keterangan pembayaran maksimal 500 karakter.",
        },
        400
      );
    }

    const supabase = createSupabaseServer();
    const now = new Date().toISOString();

    const { data, error } = await supabase
      .from("auction_settlements")
      .update({
        status: "payment_submitted",
        payment_reference: paymentReference,
        payment_note: paymentNote,
        payment_submitted_at: now,
        updated_at: now,
      })
      .eq("id", settlementId)
      .eq("customer_id", customer.id)
      .eq("status", "pending")
      .gt("due_at", now)
      .select(`
        id,
        auction_id,
        amount,
        status,
        due_at,
        payment_reference,
        payment_submitted_at
      `)
      .maybeSingle();

    if (error) {
      console.error("POST auction settlement:", error);

      return response(
        {
          success: false,
          message: "Gagal mengirim informasi pembayaran.",
        },
        500
      );
    }

    if (!data) {
      return response(
        {
          success: false,
          message:
            "Settlement tidak ditemukan, sudah diproses, atau batas pembayaran telah berakhir.",
        },
        409
      );
    }

    return response({
      success: true,
      message:
        "Informasi pembayaran berhasil dikirim dan menunggu verifikasi admin.",
      settlement: data,
    });
  } catch (error) {
    console.error("Auction settlements POST:", error);

    return response(
      {
        success: false,
        message: "Terjadi kesalahan pada server.",
      },
      500
    );
  }
}
