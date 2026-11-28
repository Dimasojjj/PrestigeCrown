
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServer } from "../../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function json(
  body: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function verifyAdmin() {
  const authSupabase = await createSupabaseAuthServer();

  const {
    data: { user },
    error,
  } = await authSupabase.auth.getUser();

  if (error || !user?.email) return null;

  const allowedEmails = (process.env.ADMIN_EMAIL ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!allowedEmails.includes(user.email.toLowerCase())) {
    return null;
  }

  return user;
}

// GET: Daftar settlement untuk admin.
export async function GET() {
  try {
    const admin = await verifyAdmin();

    if (!admin) {
      return json(
        { success: false, message: "Akses ditolak." },
        403
      );
    }

    const supabase = createSupabaseServer();

    const { data, error } = await supabase
      .from("auction_settlements")
      .select(`
        id,
        auction_id,
        winning_bid_id,
        customer_id,
        amount,
        status,
        due_at,
        payment_reference,
        payment_note,
        payment_submitted_at,
        verified_at,
        verified_by,
        admin_note,
        created_at,
        updated_at,
        customers (
          id,
          full_name,
          email,
          phone,
          auction_display_name
        ),
        auctions (
          id,
          vehicle_id,
          start_at,
          end_at,
          result_status,
          vehicles (
            id,
            name,
            brand,
            year,
            image
          )
        )
      `)
      .order("created_at", { ascending: false })
      .limit(500);

    if (error) {
      console.error("Admin settlement GET:", error);

      return json(
        {
          success: false,
          message: "Gagal mengambil data settlement.",
        },
        500
      );
    }

    return json({
      success: true,
      settlements: data ?? [],
    });
  } catch (error) {
    console.error("Admin settlement GET:", error);

    return json(
      {
        success: false,
        message: "Terjadi kesalahan pada server.",
      },
      500
    );
  }
}

// PATCH: Verifikasi pembayaran atau tetapkan default.
export async function PATCH(request: NextRequest) {
  try {
    const admin = await verifyAdmin();

    if (!admin) {
      return json(
        { success: false, message: "Akses ditolak." },
        403
      );
    }

    let body: {
      settlementId?: string;
      action?: string;
      adminNote?: string;
    };

    try {
      body = await request.json();
    } catch {
      return json(
        {
          success: false,
          message: "Format permintaan tidak valid.",
        },
        400
      );
    }

    const settlementId = body.settlementId?.trim();
    const action = body.action;
    const adminNote = body.adminNote?.trim() || null;

    if (!settlementId || !UUID_REGEX.test(settlementId)) {
      return json(
        {
          success: false,
          message: "ID settlement tidak valid.",
        },
        400
      );
    }

    if (action !== "paid" && action !== "defaulted") {
      return json(
        {
          success: false,
          message: "Aksi settlement tidak valid.",
        },
        400
      );
    }

    if (adminNote && adminNote.length > 500) {
      return json(
        {
          success: false,
          message: "Catatan admin maksimal 500 karakter.",
        },
        400
      );
    }

    if (action === "defaulted" && !adminNote) {
      return json(
        {
          success: false,
          message: "Catatan alasan default wajib diisi.",
        },
        400
      );
    }

    const supabase = createSupabaseServer();

    const { data, error } = await supabase.rpc(
      "process_auction_settlement_admin",
      {
        p_settlement_id: settlementId,
        p_action: action,
        p_admin_id: admin.id,
        p_admin_note: adminNote,
      }
    );

    if (error) {
      console.error("Admin settlement PATCH:", error);

      const message = error.message ?? "";

      if (
        message.includes("not found") ||
        message.includes("not awaiting") ||
        message.includes("not eligible")
      ) {
        return json(
          {
            success: false,
            message:
              "Settlement tidak ditemukan atau statusnya tidak memenuhi syarat.",
          },
          409
        );
      }

      return json(
        {
          success: false,
          message: "Gagal memproses settlement.",
        },
        500
      );
    }

    return json({
      success: true,
      message:
        action === "paid"
          ? "Pembayaran terverifikasi dan kendaraan ditandai terjual."
          : "Settlement ditetapkan default oleh admin.",
      result: data,
    });
  } catch (error) {
    console.error("Admin settlement PATCH:", error);

    return json(
      {
        success: false,
        message: "Terjadi kesalahan pada server.",
      },
      500
    );
  }
}
