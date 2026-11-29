import { connection, NextResponse } from "next/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../../lib/supabase/server";

function json(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET() {
  try {
    await connection();
    const auth = await createSupabaseAuthServer();
    const { data: { user }, error: authError } = await auth.auth.getUser();
    if (authError || !user) return json({ success: false, message: "Silakan login terlebih dahulu." }, 401);

    const db = createSupabaseServer();
    const { data: customer, error: customerError } = await db.from("customers").select("id").eq("auth_user_id", user.id).maybeSingle();
    if (customerError || !customer) return json({ success: false, message: "Profil pelanggan tidak ditemukan." }, 404);

    const [{ data: cases, error }, { data: deposits, error: depositError }, { data: ownBids, error: ownBidError }] = await Promise.all([
      db.from("auction_post_sale_cases").select("id, auction_id, outcome, stage, admin_note, updated_at").eq("customer_id", customer.id).order("updated_at", { ascending: false }).limit(100),
      db.from("auction_deposits").select("id, auction_id, amount, status, payment_note, submitted_at, verified_at, created_at, sender_name, sender_account_number").eq("customer_id", customer.id).order("created_at", { ascending: false }).limit(200),
      db.from("auction_bids").select("id, auction_id, amount, created_at").eq("bidder_id", customer.id).order("created_at", { ascending: false }).limit(2000),
    ]);
    if (error) throw error;
    if (depositError) throw depositError;
    if (ownBidError) throw ownBidError;

    const caseIds = (cases ?? []).map((item) => item.id);
    const { data: messages, error: messagesError } = caseIds.length
      ? await db.from("auction_post_sale_messages").select("id, case_id, sender_type, message, created_at").in("case_id", caseIds).order("created_at", { ascending: true }).limit(5000)
      : { data: [], error: null };
    if (messagesError) throw messagesError;

    const { data: history, error: historyError } = caseIds.length
      ? await db.from("auction_post_sale_history").select("id, case_id, stage, admin_note, created_at").in("case_id", caseIds).order("created_at", { ascending: false }).limit(1000)
      : { data: [], error: null };
    if (historyError) throw historyError;

    const auctionIds = [...new Set([
      ...(cases ?? []).map((item) => item.auction_id),
      ...(deposits ?? []).map((item) => item.auction_id),
      ...(ownBids ?? []).map((item) => item.auction_id),
    ])];

    const { data: auctions, error: auctionsError } = auctionIds.length
      ? await db.from("auctions").select("id, vehicle_id, starting_bid, reserve_price, bid_increment, status, result_status, winner_bid_id, start_at, end_at, ended_at").in("id", auctionIds)
      : { data: [], error: null };
    if (auctionsError) throw auctionsError;

    const { data: allBids, error: allBidsError } = auctionIds.length
      ? await db.from("auction_bids").select("id, auction_id, bidder_id, amount, created_at").in("auction_id", auctionIds).order("amount", { ascending: false })
      : { data: [], error: null };
    if (allBidsError) throw allBidsError;

    const vehicleIds = [...new Set((auctions ?? []).map((item) => item.vehicle_id))];
    const { data: vehicles, error: vehiclesError } = vehicleIds.length
      ? await db.from("vehicles").select("id, name, brand, year, image, slug").in("id", vehicleIds)
      : { data: [], error: null };
    if (vehiclesError) throw vehiclesError;

    const vehicleMap = new Map((vehicles ?? []).map((vehicle) => [vehicle.id, vehicle]));
    const ownBidMap = new Map<string, typeof ownBids>();
    for (const bid of ownBids ?? []) {
      const list = ownBidMap.get(bid.auction_id) ?? [];
      list.push(bid);
      ownBidMap.set(bid.auction_id, list);
    }
    const auctionMap = new Map((auctions ?? []).map((auction) => {
      const own = ownBidMap.get(auction.id) ?? [];
      const winner = (allBids ?? []).find((bid) => bid.id === auction.winner_bid_id);
      const participated = own.length > 0;
      const outcome = auction.status !== "ended" ? "active"
        : auction.result_status === "reserve_not_met" || auction.result_status === "no_bids" ? "no_winner"
        : winner?.bidder_id === customer.id ? "winner"
        : participated && winner ? "lost"
        : participated ? "result_pending" : "not_participated";
      return [auction.id, {
        ...auction,
        vehicle: vehicleMap.get(auction.vehicle_id) ?? null,
        outcome,
        own_bids: own,
        own_bid_count: own.length,
        highest_bid: (allBids ?? []).find((bid) => bid.auction_id === auction.id)?.amount ?? null,
      }];
    }));

    return json({
      success: true,
      cases: (cases ?? []).map((item) => ({
        ...item,
        auction: auctionMap.get(item.auction_id) ?? null,
        history: (history ?? []).filter((row) => row.case_id === item.id),
        messages: (messages ?? []).filter((row) => row.case_id === item.id),
      })),
      auctionHistory: [...auctionMap.values()].filter((auction) => auction.outcome !== "not_participated").sort((a, b) => new Date(b.end_at).getTime() - new Date(a.end_at).getTime()),
      depositHistory: (deposits ?? []).map((deposit) => ({
        ...deposit,
        auction: auctionMap.get(deposit.auction_id) ?? null,
      })),
    });
  } catch (error) {
    console.error("Customer post-sale GET:", error);
    return json({ success: false, message: "Gagal memuat pusat tindak lanjut lelang." }, 500);
  }
}

export async function POST(request: Request) {
  try {
    await connection();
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
