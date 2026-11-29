import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../../lib/supabase/server";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function authorizeAdmin() {
  const authSupabase = await createSupabaseAuthServer();
  const { data: { user }, error } = await authSupabase.auth.getUser();
  if (error || !user) return { user: null, response: NextResponse.json({ error: "Unauthorized." }, { status: 401 }) };
  const allowed = (process.env.ADMIN_EMAIL || "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
  if (!user.email || !allowed.includes(user.email.toLowerCase())) {
    return { user: null, response: NextResponse.json({ error: "Akses hanya untuk Admin." }, { status: 403 }) };
  }
  return { user, response: null };
}

export async function GET() {
  try {
    const auth = await authorizeAdmin();
    if (auth.response || !auth.user) return auth.response;
    const db = createSupabaseServer();
    const { data, error } = await db.from("auction_participant_access_history")
      .select("id, customer_id, previous_status, new_status, reason, changed_by_email, created_at")
      .order("created_at", { ascending: false }).limit(1000);
    if (error) {
      console.error("Participant access history GET:", error);
      return NextResponse.json({ error: "Gagal mengambil riwayat akses. Pastikan migrasi database sudah dijalankan." }, { status: 500 });
    }
    return NextResponse.json({ success: true, history: data || [] });
  } catch (error) {
    console.error("Participant access GET:", error);
    return NextResponse.json({ error: "Terjadi kesalahan pada server." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await authorizeAdmin();
    if (auth.response || !auth.user) return auth.response;
    const body = await request.json();
    const customerId = body.customerId;
    const status = body.status;
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    if (typeof customerId !== "string" || !UUID_REGEX.test(customerId)) return NextResponse.json({ error: "Customer ID tidak valid." }, { status: 400 });
    if (status !== "approved" && status !== "suspended") return NextResponse.json({ error: "Status akses tidak valid." }, { status: 400 });
    if (!reason || reason.length > 2000) return NextResponse.json({ error: "Alasan wajib diisi (maksimal 2000 karakter)." }, { status: 400 });

    const db = createSupabaseServer();
    const { data: submission, error: submissionError } = await db.from("auction_verification_submissions")
      .select("id, status, created_at").eq("customer_id", customerId)
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (submissionError || !submission || submission.status !== "approved") {
      return NextResponse.json({ error: "Akses hanya dapat dikelola untuk peserta dengan verifikasi Approved terbaru." }, { status: 409 });
    }
    const { data: customer, error: customerError } = await db.from("customers")
      .select("id, auction_access_status, auction_verified").eq("id", customerId).maybeSingle();
    if (customerError || !customer) return NextResponse.json({ error: "Peserta tidak ditemukan." }, { status: 404 });
    if (customer.auction_verified !== true || !["approved", "suspended"].includes(customer.auction_access_status)) {
      return NextResponse.json({ error: "Status verifikasi peserta tidak memenuhi syarat pengelolaan akses." }, { status: 409 });
    }
    const previousStatus = customer.auction_access_status;
    if (previousStatus === status) return NextResponse.json({ success: true, message: "Status akses sudah sesuai." });

    const { data: updated, error: updateError } = await db.from("customers")
      .update({ auction_access_status: status, auction_verified: true })
      .eq("id", customerId).eq("auction_access_status", previousStatus)
      .select("id").maybeSingle();
    if (updateError || !updated) {
      console.error("Participant access update:", updateError);
      return NextResponse.json({ error: "Status akses gagal diperbarui. Muat ulang data lalu coba kembali." }, { status: 409 });
    }
    const { error: historyError } = await db.from("auction_participant_access_history").insert({
      customer_id: customerId, previous_status: previousStatus, new_status: status,
      reason, changed_by: auth.user.id, changed_by_email: auth.user.email || null,
    });
    if (historyError) {
      console.error("Participant access history insert:", historyError);
      await db.from("customers").update({ auction_access_status: previousStatus, auction_verified: true }).eq("id", customerId).eq("auction_access_status", status);
      return NextResponse.json({ error: "Riwayat akses gagal disimpan. Perubahan status dibatalkan." }, { status: 500 });
    }
    return NextResponse.json({ success: true, message: status === "suspended" ? "Akses peserta berhasil dinonaktifkan." : "Akses peserta berhasil diaktifkan kembali." });
  } catch (error) {
    console.error("Participant access PATCH:", error);
    return NextResponse.json({ error: "Terjadi kesalahan pada server." }, { status: 500 });
  }
}
