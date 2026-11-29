import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { createSupabaseServer } from "../../../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../../../lib/supabase/auth-server";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function verifyAdmin() {
  const authSupabase = await createSupabaseAuthServer();
  const { data: { user }, error } = await authSupabase.auth.getUser();
  if (error || !user?.email) return false;
  const adminEmails = (process.env.ADMIN_EMAIL ?? "").split(",").map((email) => email.trim().toLowerCase()).filter(Boolean);
  return adminEmails.includes(user.email.toLowerCase());
}

export async function GET(request: NextRequest) {
  await connection();
  try {
    if (!(await verifyAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
    }

    const auctionId = request.nextUrl.searchParams.get("auction_id");
    if (auctionId && !UUID_REGEX.test(auctionId)) {
      return NextResponse.json({ error: "Invalid auction ID." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }

    const db = createSupabaseServer();
    let auctionQuery = db.from("auctions")
      .select("id, vehicle_id, status, starting_bid, bid_increment, start_at, end_at, result_status, winner_bid_id, ended_at")
      .order("start_at", { ascending: false })
      .limit(200);
    if (auctionId) auctionQuery = auctionQuery.eq("id", auctionId);

    const { data: auctions, error: auctionError } = await auctionQuery;
    if (auctionError) throw auctionError;

    const auctionRows = auctions ?? [];
    const auctionIds = auctionRows.map((auction) => auction.id);
    const vehicleIds = [...new Set(auctionRows.map((auction) => auction.vehicle_id))];

    const [{ data: bids, error: bidError }, { data: vehicles, error: vehicleError }] = await Promise.all([
      auctionIds.length
        ? db.from("auction_bids").select("id, auction_id, bidder_display_name, amount, created_at")
            .in("auction_id", auctionIds).order("created_at", { ascending: false }).limit(2000)
        : Promise.resolve({ data: [], error: null }),
      vehicleIds.length
        ? db.from("vehicles").select("id, name, brand, year, image").in("id", vehicleIds)
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (bidError) throw bidError;
    if (vehicleError) throw vehicleError;

    const vehicleMap = new Map((vehicles ?? []).map((vehicle) => [vehicle.id, vehicle]));
    const bidsByAuction = new Map<string, Array<{ id: string; auction_id: string; bidder_display_name: string; amount: number; created_at: string }>>();
    for (const bid of bids ?? []) {
      const rows: Array<{ id: string; auction_id: string; bidder_display_name: string; amount: number; created_at: string }> = bidsByAuction.get(bid.auction_id) ?? [];
      rows.push(bid);
      bidsByAuction.set(bid.auction_id, rows);
    }

    const result = auctionRows.map((auction) => ({
      ...auction,
      vehicle: vehicleMap.get(auction.vehicle_id) ?? null,
      bids: bidsByAuction.get(auction.id) ?? [],
    }));

    return NextResponse.json({ success: true, auctions: result }, {
      headers: { "Cache-Control": "private, no-store, max-age=0" },
    });
  } catch (error) {
    console.error("Admin bid monitoring error:", error);
    return NextResponse.json({ error: "Failed to load bid monitoring data." }, {
      status: 500, headers: { "Cache-Control": "no-store" },
    });
  }
}
