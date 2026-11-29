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
    const { data: history, error: historyError } = ids.length ? await db.from("auction_post_sale_history").select("id, case_id, stage, admin_note, created_at").in("case_id", ids).order("created_at", { ascending: false }).limit(500) : { data: [], error: null };
    if (historyError) throw historyError;
    return json({ success: true, cases: (cases ?? []).map((item) => ({ ...item, history: (history ?? []).filter((row) => row.case_id === item.id) })) });
  } catch (error) {
    console.error("Customer post-sale GET:", error);
    return json({ success: false, message: "Gagal memuat tindak lanjut lelang." }, 500);
  }
}
