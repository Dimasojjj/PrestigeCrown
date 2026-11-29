import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../../lib/supabase/server";

const WINNER_STAGES = ["winner_review", "settlement_followup", "payment_review", "handover_followup", "handover_recorded", "administration_complete"];
const LOSER_STAGES = ["result_review", "deposit_review", "return_followup", "return_status_recorded", "administration_complete"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function json(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

async function adminUser() {
  const auth = await createSupabaseAuthServer();
  const { data: { user }, error } = await auth.auth.getUser();
  if (error || !user?.email) return null;
  const allowed = (process.env.ADMIN_EMAIL ?? "").split(",").map((v) => v.trim().toLowerCase()).filter(Boolean);
  return allowed.includes(user.email.toLowerCase()) ? user : null;
}

export async function GET() {
  try {
    if (!(await adminUser())) return json({ success: false, message: "Akses ditolak." }, 403);
    const db = createSupabaseServer();
    const [{ data: auctions, error: aError }, { data: cases, error: cError }] = await Promise.all([
      db.from("auctions").select("id, vehicle_id, result_status, winner_bid_id, ended_at, end_at").eq("status", "ended").order("ended_at", { ascending: false }).limit(500),
      db.from("auction_post_sale_cases").select("id, auction_id, customer_id, outcome, stage, admin_note, updated_at, updated_by").order("updated_at", { ascending: false }).limit(2000)
    ]);
    if (aError) throw aError;
    if (cError) throw cError;
    const ids = (auctions ?? []).map((x) => x.id);
    const caseIds = (cases ?? []).map((x) => x.id);
    const { data: caseMessages, error: messagesError } = caseIds.length
      ? await db.from("auction_post_sale_messages").select("id, case_id, sender_type, message, created_at").in("case_id", caseIds).order("created_at", { ascending: true }).limit(10000)
      : { data: [], error: null };
    if (messagesError) throw messagesError;
    const { data: caseHistory, error: historyError } = caseIds.length
      ? await db.from("auction_post_sale_history").select("id, case_id, stage, admin_note, created_at").in("case_id", caseIds).order("created_at", { ascending: false }).limit(5000)
      : { data: [], error: null };
    if (historyError) throw historyError;
    const vehicleIds = [...new Set((auctions ?? []).map((x) => x.vehicle_id))];
    const [{ data: bids, error: bError }, { data: vehicles, error: vError }] = await Promise.all([
      ids.length ? db.from("auction_bids").select("id, auction_id, bidder_id, bidder_display_name, amount, created_at").in("auction_id", ids).order("amount", { ascending: false }).limit(12000) : Promise.resolve({ data: [], error: null }),
      vehicleIds.length ? db.from("vehicles").select("id, name, brand, year, image").in("id", vehicleIds) : Promise.resolve({ data: [], error: null })
    ]);
    if (bError) throw bError;
    if (vError) throw vError;
    const customerIds = [...new Set((bids ?? []).map((x) => x.bidder_id))];
    const depositAuctionIds = ids;
    const [{ data: customers, error: customerError }, { data: deposits, error: depositError }] = await Promise.all([
      customerIds.length ? db.from("customers").select("id, auction_display_name").in("id", customerIds) : Promise.resolve({ data: [], error: null }),
      depositAuctionIds.length ? db.from("auction_deposits").select("id, auction_id, customer_id, amount, status, created_at").in("auction_id", depositAuctionIds) : Promise.resolve({ data: [], error: null })
    ]);
    if (customerError) throw customerError;
    if (depositError) throw depositError;
    const vehicleMap = new Map((vehicles ?? []).map((x) => [x.id, x]));
    const customerMap = new Map((customers ?? []).map((x) => [x.id, x]));
    const caseMap = new Map((cases ?? []).map((x) => [x.auction_id + ":" + x.customer_id, x]));
    const depositMap = new Map((deposits ?? []).map((x) => [x.auction_id + ":" + x.customer_id, x]));
    const result = (auctions ?? []).map((auction) => {
      const rows = (bids ?? []).filter((bid) => bid.auction_id === auction.id);
      const winner = rows.find((bid) => bid.id === auction.winner_bid_id);
      const participants = new Map<string, { customer_id: string; display_name: string; highest_bid: number; bid_count: number; outcome: "winner" | "lost"; deposit: unknown; followup: unknown }>();
      for (const bid of rows) {
        const existing = participants.get(bid.bidder_id);
        const outcome = winner && bid.bidder_id === winner.bidder_id ? "winner" : "lost";
        if (!existing) participants.set(bid.bidder_id, {
          customer_id: bid.bidder_id,
          display_name: customerMap.get(bid.bidder_id)?.auction_display_name || bid.bidder_display_name,
          highest_bid: Number(bid.amount),
          bid_count: 1,
          outcome,
          deposit: depositMap.get(auction.id + ":" + bid.bidder_id) ?? null,
          followup: (() => { const item = caseMap.get(auction.id + ":" + bid.bidder_id); return item ? { ...item, history: (caseHistory ?? []).filter((row) => row.case_id === item.id), messages: (caseMessages ?? []).filter((row) => row.case_id === item.id) } : null; })()
        });
        else {
          existing.highest_bid = Math.max(existing.highest_bid, Number(bid.amount));
          existing.bid_count += 1;
        }
      }
      return { ...auction, vehicle: vehicleMap.get(auction.vehicle_id) ?? null, participants: [...participants.values()] };
    });
    return json({ success: true, auctions: result });
  } catch (error) {
    console.error("Post-sale GET:", error);
    return json({ success: false, message: "Gagal memuat tindak lanjut lelang." }, 500);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await adminUser();
    if (!admin) return json({ success: false, message: "Akses ditolak." }, 403);
    const body = await request.json().catch(() => null);
    const auctionId = typeof body?.auction_id === "string" ? body.auction_id : "";
    const customerId = typeof body?.customer_id === "string" ? body.customer_id : "";
    const outcome = body?.outcome;
    const stage = typeof body?.stage === "string" ? body.stage : "";
    const note = typeof body?.admin_note === "string" ? body.admin_note.trim().slice(0, 1000) : "";
    if (!UUID.test(auctionId) || !UUID.test(customerId)) return json({ success: false, message: "Referensi lelang atau peserta tidak valid." }, 400);
    if (outcome !== "winner" && outcome !== "lost") return json({ success: false, message: "Kategori peserta tidak valid." }, 400);
    if (!(outcome === "winner" ? WINNER_STAGES : LOSER_STAGES).includes(stage)) return json({ success: false, message: "Tahap tindak lanjut tidak valid." }, 400);
    const db = createSupabaseServer();
    const { data: auction, error: auctionError } = await db.from("auctions").select("id, status, result_status, winner_bid_id").eq("id", auctionId).eq("status", "ended").maybeSingle();
    if (auctionError) throw auctionError;
    if (!auction) return json({ success: false, message: "Lelang belum berakhir atau tidak ditemukan." }, 404);
    const { data: bid, error: bidError } = await db.from("auction_bids").select("id, bidder_id").eq("auction_id", auctionId).eq("bidder_id", customerId);
    if (bidError) throw bidError;
    if (!bid || bid.length === 0) return json({ success: false, message: "Peserta tidak terdaftar pada lelang ini." }, 404);
    const actualOutcome = (bid as Array<{ id: string }>).some((row) => row.id === auction.winner_bid_id) ? "winner" : "lost";
    if (actualOutcome !== outcome) return json({ success: false, message: "Kategori peserta tidak sesuai hasil lelang." }, 409);
    const now = new Date().toISOString();
    const payload = { auction_id: auctionId, customer_id: customerId, outcome, stage, admin_note: note || null, updated_by: admin.id, updated_at: now };
    const { data: saved, error: saveError } = await db.from("auction_post_sale_cases").upsert(payload, { onConflict: "auction_id,customer_id" }).select("id, auction_id, customer_id, outcome, stage, admin_note, updated_at").single();
    if (saveError) throw saveError;
    const { error: historyError } = await db.from("auction_post_sale_history").insert({ case_id: saved.id, auction_id: auctionId, customer_id: customerId, outcome, stage, admin_note: note || null, changed_by: admin.id, created_at: now });
    if (historyError) throw historyError;
    return json({ success: true, case: saved, message: "Tahap tindak lanjut berhasil diperbarui." });
  } catch (error) {
    console.error("Post-sale PATCH:", error);
    return json({ success: false, message: "Gagal menyimpan tindak lanjut." }, 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await adminUser();
    if (!admin) return json({ success: false, message: "Akses ditolak." }, 403);
    const body = await request.json().catch(() => null);
    const caseId = typeof body?.case_id === "string" ? body.case_id : "";
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    if (!UUID.test(caseId) || !message || message.length > 3000) return json({ success: false, message: "Pesan tidak valid (maksimal 3000 karakter)." }, 400);
    const db = createSupabaseServer();
    const { data: record, error: recordError } = await db.from("auction_post_sale_cases").select("id").eq("id", caseId).maybeSingle();
    if (recordError) throw recordError;
    if (!record) return json({ success: false, message: "Kasus tidak ditemukan." }, 404);
    const { data, error } = await db.from("auction_post_sale_messages").insert({ case_id: caseId, sender_type: "admin", message }).select("id, case_id, sender_type, message, created_at").single();
    if (error) throw error;
    return json({ success: true, data });
  } catch (error) {
    console.error("Post-sale admin message:", error);
    return json({ success: false, message: "Gagal mengirim pesan." }, 500);
  }
}
