import { NextResponse } from "next/server";
import { connection } from "next/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../../lib/supabase/server";

function json(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function verifyAdmin(request: Request) {
  const cookie = request.headers.get("cookie");
  if (!cookie) return false;

  const auth = await createSupabaseAuthServer();
  const { data: { user }, error } = await auth.auth.getUser();
  if (error || !user?.email) return false;

  const allowed = (process.env.ADMIN_EMAIL ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  return allowed.includes(user.email.toLowerCase());
}

export async function GET(request: Request) {
  // GET handlers can be prerendered; connection() makes the request-bound
  // authentication below run only when an actual request arrives.
  await connection();

  try {
    if (!(await verifyAdmin(request))) {
      return json({ success: false, message: "Akses ditolak." }, 403);
    }

    const db = createSupabaseServer();
    const { data: auctions, error: auctionError } = await db
      .from("auctions")
      .select("id, vehicle_id, starting_bid, reserve_price, status, result_status, winner_bid_id, start_at, end_at, ended_at")
      .eq("status", "ended")
      .order("ended_at", { ascending: false })
      .limit(500);

    if (auctionError) throw auctionError;

    const auctionIds = (auctions ?? []).map((auction) => auction.id);
    const vehicleIds = [...new Set((auctions ?? []).map((auction) => auction.vehicle_id))];

    const { data: bids, error: bidsError } = auctionIds.length
      ? await db.from("auction_bids")
          .select("id, auction_id, bidder_id, bidder_display_name, amount, created_at")
          .in("auction_id", auctionIds)
          .order("amount", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(10000)
      : { data: [], error: null };
    if (bidsError) throw bidsError;

    const { data: vehicles, error: vehiclesError } = vehicleIds.length
      ? await db.from("vehicles")
          .select("id, name, brand, year, image")
          .in("id", vehicleIds)
      : { data: [], error: null };
    if (vehiclesError) throw vehiclesError;

    const vehicleMap = new Map((vehicles ?? []).map((vehicle) => [vehicle.id, vehicle]));
    const results = (auctions ?? []).map((auction) => {
      const auctionBids = (bids ?? []).filter((bid) => bid.auction_id === auction.id);
      const winnerBid = auctionBids.find((bid) => bid.id === auction.winner_bid_id) ?? null;
      const grouped = new Map<string, {
        bidder_id: string;
        bidder_display_name: string;
        highest_bid: number;
        bid_count: number;
        last_bid_at: string;
        outcome: "winner" | "lost" | "no_winner" | "pending";
      }>();

      for (const bid of auctionBids) {
        const outcome = auction.result_status === "winner_selected" && winnerBid
          ? (bid.bidder_id === winnerBid.bidder_id ? "winner" : "lost")
          : auction.result_status === "reserve_not_met" || auction.result_status === "no_bids"
            ? "no_winner"
            : "pending";
        const current = grouped.get(bid.bidder_id);

        if (!current) {
          grouped.set(bid.bidder_id, {
            bidder_id: bid.bidder_id,
            bidder_display_name: bid.bidder_display_name,
            highest_bid: Number(bid.amount),
            bid_count: 1,
            last_bid_at: bid.created_at,
            outcome,
          });
        } else {
          current.highest_bid = Math.max(current.highest_bid, Number(bid.amount));
          current.bid_count += 1;
          if (new Date(bid.created_at).getTime() > new Date(current.last_bid_at).getTime()) {
            current.last_bid_at = bid.created_at;
          }
        }
      }

      return {
        ...auction,
        vehicle: vehicleMap.get(auction.vehicle_id) ?? null,
        winner: winnerBid ? {
          bidder_id: winnerBid.bidder_id,
          bidder_display_name: winnerBid.bidder_display_name,
          amount: Number(winnerBid.amount),
          created_at: winnerBid.created_at,
        } : null,
        participants: [...grouped.values()].sort((a, b) => b.highest_bid - a.highest_bid),
      };
    });

    return json({ success: true, auctions: results });
  } catch (error) {
    console.error("Admin auction results GET:", error);
    return json({ success: false, message: "Gagal mengambil hasil lelang." }, 500);
  }
}
