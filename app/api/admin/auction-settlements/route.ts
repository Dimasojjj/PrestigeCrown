
import { NextResponse } from "next/server";
import { createSupabaseServer } from "../../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";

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
        amount,
        status,
        admin_note,
        created_at,
        customers (
          auction_display_name
        ),
        auctions (
          vehicles (
            name,
            brand,
            year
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

// PATCH dinonaktifkan dalam mode simulasi.
export async function PATCH() {
  return NextResponse.json(
    {
      success: false,
      code: "SIMULATION_ONLY",
      message:
        "Verifikasi pembayaran dan perubahan status settlement dinonaktifkan. Sistem hanya menyediakan simulasi tanpa transaksi finansial.",
    },
    {
      status: 410,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
