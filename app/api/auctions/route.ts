
import { NextResponse } from "next/server";
import { connection } from "next/server";
import { createSupabaseServer } from "../../../lib/supabase/server";

export async function GET() {
  await connection();

  try {
    const supabase = createSupabaseServer();

    // Ambil lelang yang sudah dijadwalkan atau sedang berlangsung.
    const { data: auctions, error: auctionError } = await supabase
      .from("auctions")
      .select(
        "id, vehicle_id, starting_bid, bid_increment, start_at, end_at, status"
      )
      .in("status", ["scheduled", "live", "ended"])
      .order("start_at", { ascending: true });

    if (auctionError) throw auctionError;

    const auctionRows = auctions ?? [];

    if (auctionRows.length === 0) {
      return NextResponse.json(
        { success: true, auctions: [] },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const auctionIds = auctionRows.map((item) => item.id);
    const vehicleIds = [
      ...new Set(auctionRows.map((item) => item.vehicle_id)),
    ];

    // Ambil informasi kendaraan.
    const { data: vehicles, error: vehicleError } = await supabase
      .from("vehicles")
      .select("id, slug, name, brand, category, year, image, mileage, transmission")
      .in("id", vehicleIds);

    if (vehicleError) throw vehicleError;

    // Ambil nilai bid untuk menghitung penawaran tertinggi.
    const { data: bids, error: bidError } = await supabase
      .from("auction_bids")
      .select("auction_id, amount")
      .in("auction_id", auctionIds)
      .order("amount", { ascending: false });

    if (bidError) throw bidError;

    const vehicleMap = new Map(
      (vehicles ?? []).map((vehicle) => [vehicle.id, vehicle])
    );

    const highestBidMap = new Map<string, number>();

    for (const bid of bids ?? []) {
      const amount = Number(bid.amount);
      const current = highestBidMap.get(bid.auction_id);

      if (Number.isFinite(amount) && (current === undefined || amount > current)) {
        highestBidMap.set(bid.auction_id, amount);
      }
    }

    const result = auctionRows
      .map((auction) => {
        const vehicle = vehicleMap.get(auction.vehicle_id);

        if (!vehicle) return null;

        return {
          ...auction,
          vehicle,
          current_bid:
            highestBidMap.get(auction.id) ??
            Number(auction.starting_bid),
        };
      })
      .filter((auction) => auction !== null)
      .sort((a, b) => {
        const rank = (status: string) =>
          status === "live" ? 0 : status === "scheduled" ? 1 : 2;
        return (
          rank(a.status) - rank(b.status) ||
          new Date(a.start_at).getTime() - new Date(b.start_at).getTime()
        );
      });

    return NextResponse.json(
      { success: true, auctions: result },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Public auction API error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to load auctions." },
      {
        status: 500,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }
}
