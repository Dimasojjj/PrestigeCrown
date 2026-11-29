import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../../lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function authorizeAdmin() {
  const authSupabase = await createSupabaseAuthServer();
  const {
    data: { user },
    error,
  } = await authSupabase.auth.getUser();

  if (error || !user) {
    return {
      user: null,
      response: NextResponse.json({ error: "Unauthorized." }, { status: 401 }),
    };
  }

  const allowed = (process.env.ADMIN_EMAIL || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!user.email || !allowed.includes(user.email.toLowerCase())) {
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
    if (auth.response || !auth.user) return auth.response;

    const db = createSupabaseServer();
    const { data, error } = await db
      .from("auction_participant_access_history")
      .select(
        "id, customer_id, previous_status, new_status, reason, changed_by_email, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(1000);

    if (error) {
      console.error("Participant access history GET:", error);
      return NextResponse.json(
        { error: "Gagal mengambil riwayat akses." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { success: true, history: data || [] },
      { headers: { "Cache-Control": "private, no-store, max-age=0" } }
    );
  } catch (error) {
    console.error("Participant access GET:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await authorizeAdmin();
    if (auth.response || !auth.user) return auth.response;

    let body: {
      customerId?: unknown;
      status?: unknown;
      reason?: unknown;
    };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Format permintaan tidak valid." },
        { status: 400 }
      );
    }

    const customerId = body.customerId;
    const status = body.status;
    const reason =
      typeof body.reason === "string" ? body.reason.trim() : "";

    if (typeof customerId !== "string" || !UUID_REGEX.test(customerId)) {
      return NextResponse.json(
        { error: "Customer ID tidak valid." },
        { status: 400 }
      );
    }

    if (status !== "approved" && status !== "suspended") {
      return NextResponse.json(
        { error: "Status akses tidak valid." },
        { status: 400 }
      );
    }

    if (!reason || reason.length > 2000) {
      return NextResponse.json(
        { error: "Alasan wajib diisi (maksimal 2000 karakter)." },
        { status: 400 }
      );
    }

    const db = createSupabaseServer();
    const { error } = await db.rpc(
      "admin_update_auction_participant_access",
      {
        p_customer_id: customerId,
        p_status: status,
        p_reason: reason,
        p_admin_user_id: auth.user.id,
        p_admin_email: auth.user.email ?? "",
      }
    );

    if (error) {
      console.error("Atomic participant access RPC:", error);

      if (error.code === "P0002") {
        return NextResponse.json(
          { error: "Peserta tidak ditemukan." },
          { status: 404 }
        );
      }

      if (error.code === "55000") {
        return NextResponse.json(
          {
            error:
              "Status peserta tidak memenuhi syarat pengelolaan akses.",
          },
          { status: 409 }
        );
      }

      if (error.code === "22023") {
        return NextResponse.json(
          { error: "Data perubahan akses tidak valid." },
          { status: 400 }
        );
      }

      return NextResponse.json(
        { error: "Gagal memperbarui status dan riwayat akses peserta." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message:
        status === "suspended"
          ? "Akses simulasi peserta berhasil dinonaktifkan."
          : "Akses simulasi peserta berhasil diaktifkan kembali.",
    });
  } catch (error) {
    console.error("Participant access PATCH:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server." },
      { status: 500 }
    );
  }
}
