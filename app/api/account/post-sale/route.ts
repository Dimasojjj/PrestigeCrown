import { NextResponse } from "next/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../../lib/supabase/server";

function json(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET() {
  try {
    const auth = await createSupabaseAuthServer();
    const { data: { user }, error: authError } = await auth.auth.getUser();
    if (authError || !user) return json({ success: false, message: "Silakan login terlebih dahulu." }, 401);
    const db = createSupabaseServer();
    const { data: customer, error: customerError } = await db.from("customers").select("id").eq("auth_user_id", user.id).maybeSingle();
    if (customerError || !customer) return json({ success: false, message: "Profil pelanggan tidak ditemukan." }, 404);
    const { data: cases, error } = await db.from("auction_post_sale_cases").select("id, auction_id, outcome, stage, admin_note, updated_at, auctions(vehicles(name, brand, year))").eq("customer_id", customer.id).order("updated_at", { ascending: false }).limit(100);
    if (error) throw error;
    const ids = (cases ?? []).map((item) => item.id);
    const { data: messages, error: messagesError } = ids.length ? await db.from("auction_post_sale_messages").select("id, case_id, sender_type, message, created_at").in("case_id", ids).order("created_at", { ascending: true }).limit(5000) : { data: [], error: null };
    if (messagesError) throw messagesError;
    const { data: history, error: historyError } = ids.length ? await db.from("auction_post_sale_history").select("id, case_id, stage, admin_note, created_at").in("case_id", ids).order("created_at", { ascending: false }).limit(500) : { data: [], error: null };
    if (historyError) throw historyError;
    return json({ success: true, cases: (cases ?? []).map((item) => ({ ...item, history: (history ?? []).filter((row) => row.case_id === item.id), messages: (messages ?? []).filter((row) => row.case_id === item.id) })) });
  } catch (error) {
    console.error("Customer post-sale GET:", error);
    return json({ success: false, message: "Gagal memuat tindak lanjut lelang." }, 500);
  }
}

export async function POST(request: Request) {
  try {
    const auth = await createSupabaseAuthServer();
    const { data: { user }, error: authError } = await auth.auth.getUser();
    if (authError || !user) return json({ success: false, message: "Silakan login terlebih dahulu." }, 401);
    const body = await request.json().catch(() => null);
    const caseId = typeof body?.case_id === "string" ? body.case_id : "";
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(caseId) || !message || message.length > 3000) return json({ success: false, message: "Pesan tidak valid (maksimal 3000 karakter)." }, 400);
    const db = createSupabaseServer();
    const { data: customer, error: customerError } = await db.from("customers").select("id").eq("auth_user_id", user.id).maybeSingle();
    if (customerError || !customer) return json({ success: false, message: "Profil pelanggan tidak ditemukan." }, 404);
    const { data: record, error: recordError } = await db.from("auction_post_sale_cases").select("id").eq("id", caseId).eq("customer_id", customer.id).maybeSingle();
    if (recordError) throw recordError;
    if (!record) return json({ success: false, message: "Kasus tidak ditemukan." }, 404);
    const { data, error } = await db.from("auction_post_sale_messages").insert({ case_id: caseId, sender_type: "customer", message }).select("id, case_id, sender_type, message, created_at").single();
    if (error) throw error;
    return json({ success: true, data });
  } catch (error) {
    console.error("Customer post-sale message:", error);
    return json({ success: false, message: "Gagal mengirim pesan." }, 500);
  }
}
