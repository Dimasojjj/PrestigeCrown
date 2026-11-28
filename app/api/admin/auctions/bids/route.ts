
import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { createSupabaseServer } from "../../../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../../../lib/supabase/auth-server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function verifyAdmin() {
  const authSupabase = await createSupabaseAuthServer();

  const {
    data: { user },
    error,
  } = await authSupabase.auth.getUser();

  if (error || !user?.email) {
    return false;
  }

  const adminEmails = (process.env.ADMIN_EMAIL ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  return adminEmails.includes(user.email.toLowerCase());
}

function unauthorizedResponse() {
  return NextResponse.json(
    { error: "Unauthorized" },
    {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    }
  );
}

export async function GET(request: NextRequest) {
  await connection();

  try {
    // Pastikan hanya admin yang dapat mengakses monitoring.
    if (!(await verifyAdmin())) {
      return unauthorizedResponse();
    }

    const auctionId = request.nextUrl.searchParams.get("auction_id");

    if (auctionId && !UUID_REGEX.test(auctionId)) {
      return NextResponse.json(
        { error: "Invalid auction ID." },
        {
          status: 400,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    const supabase = createSupabaseServer();

    // Ambil maksimal 500 bid terbaru.
    let bidQuery = supabase
      .from("auction_bids")
      .select(
        "id, auction_id, bidder_display_name, amount, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(500);

    if (auctionId) {
      bidQuery = bidQuery.eq("auction_id", auctionId);
    }

    const { data: bids, error: bidError } = await bidQuery;

    if (bidError) {
      console.error("Bid query error:", bidError);
      throw bidError;
    }

    const safeBids = bids ?? [];

    // Ambil informasi auction yang terkait dengan bid.
    const auctionIds = [
      ...new Set(safeBids.map((bid) => bid.auction_id)),
    ];

    const { data: auctions, error: auctionError } =
      auctionIds.length > 0
        ? await supabase
            .from("auctions")
            .select("id, vehicle_id, status, starting_bid, end_at")
            .in("id", auctionIds)
        : { data: [], error: null };

    if (auctionError) {
      console.error("Auction query error:", auctionError);
      throw auctionError;
    }

    // Ambil informasi kendaraan.
    const vehicleIds = [
      ...new Set(
        (auctions ?? []).map((auction) => auction.vehicle_id)
      ),
    ];

    const { data: vehicles, error: vehicleError } =
      vehicleIds.length > 0
        ? await supabase
            .from("vehicles")
            .select("id, name, brand, year, image")
            .in("id", vehicleIds)
        : { data: [], error: null };

    if (vehicleError) {
      console.error("Vehicle query error:", vehicleError);
      throw vehicleError;
    }

    // Buat lookup agar penggabungan data lebih efisien.
    const auctionMap = new Map(
      (auctions ?? []).map((auction) => [
        auction.id,
        auction,
      ])
    );

    const vehicleMap = new Map(
      (vehicles ?? []).map((vehicle) => [
        vehicle.id,
        vehicle,
      ])
    );

    const result = safeBids.map((bid) => {
      const auction = auctionMap.get(bid.auction_id);

      return {
        id: bid.id,
        auction_id: bid.auction_id,
        bidder_display_name: bid.bidder_display_name,
        amount: bid.amount,
        created_at: bid.created_at,

        auction: auction
          ? {
              id: auction.id,
              vehicle_id: auction.vehicle_id,
              status: auction.status,
              starting_bid: auction.starting_bid,
              end_at: auction.end_at,
              vehicle:
                vehicleMap.get(auction.vehicle_id) ?? null,
            }
          : null,
      };
    });

    return NextResponse.json(
      {
        success: true,
        bids: result,
      },
      {
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("Admin bid monitoring error:", error);

    return NextResponse.json(
      { error: "Failed to load bid monitoring data." },
      {
        status: 500,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }
}
