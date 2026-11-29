
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServer } from "../../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function response(
  body: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

async function getAuthenticatedCustomer() {
  const authSupabase = await createSupabaseAuthServer();

  const {
    data: { user },
    error: authError,
  } = await authSupabase.auth.getUser();

  if (authError || !user) {
    return {
      customer: null,
      error: "Silakan login terlebih dahulu.",
    };
  }

  const supabase = createSupabaseServer();

  const { data: customer, error } = await supabase
    .from("customers")
    .select("id, auth_user_id")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (error || !customer) {
    return {
      customer: null,
      error: "Profil peserta tidak ditemukan.",
    };
  }

  return {
    customer,
    error: null,
  };
}

// GET: Melihat settlement milik peserta yang sedang login.
export async function GET() {
  try {
    const { customer, error: authError } =
      await getAuthenticatedCustomer();

    if (authError || !customer) {
      return response(
        { success: false, message: authError },
        401
      );
    }

    const supabase = createSupabaseServer();

    const { data: ownBids, error: bidsError } = await supabase
      .from("auction_bids")
      .select("id, auction_id, amount, created_at")
      .eq("bidder_id", customer.id)
      .order("created_at", { ascending: false })
      .limit(2000);

    if (bidsError) throw bidsError;

    const auctionIds = [...new Set((ownBids ?? []).map((bid) => bid.auction_id))];
    const { data: auctions, error: auctionsError } = auctionIds.length
      ? await supabase.from("auctions")
          .select("id, vehicle_id, status, result_status, winner_bid_id, start_at, end_at, ended_at")
          .in("id", auctionIds)
          .eq("status", "ended")
      : { data: [], error: null };
    if (auctionsError) throw auctionsError;

    const ownBidById = new Map((ownBids ?? []).map((bid) => [bid.id, bid]));
    const wonAuctions = (auctions ?? []).filter(
      (auction) => Boolean(auction.winner_bid_id) && ownBidById.has(auction.winner_bid_id as string)
    );

    const { data: records, error: recordsError } = await supabase
      .from("auction_settlements")
      .select("id, auction_id, amount, status, admin_note, created_at")
      .eq("customer_id", customer.id)
      .order("created_at", { ascending: false });
    if (recordsError) throw recordsError;

    const vehicleIds = [...new Set(wonAuctions.map((auction) => auction.vehicle_id))];
    const { data: vehicles, error: vehiclesError } = vehicleIds.length
      ? await supabase.from("vehicles").select("id, name, brand, year, image").in("id", vehicleIds)
      : { data: [], error: null };
    if (vehiclesError) throw vehiclesError;

    const recordByAuction = new Map((records ?? []).map((record) => [record.auction_id, record]));
    const vehicleById = new Map((vehicles ?? []).map((vehicle) => [vehicle.id, vehicle]));

    const winnerEntries = wonAuctions.map((auction) => {
      const bid = ownBidById.get(auction.winner_bid_id as string)!;
      const record = recordByAuction.get(auction.id);
      return {
        id: record?.id ?? `winner-${auction.id}`,
        auction_id: auction.id,
        amount: Number(record?.amount ?? bid.amount),
        status: record?.status ?? "awaiting_admin_record",
        admin_note: record?.admin_note ?? null,
        created_at: record?.created_at ?? auction.ended_at ?? auction.end_at,
        is_winner: true,
        vehicle: vehicleById.get(auction.vehicle_id) ?? null,
        auction_status: auction.status,
      };
    });

    const representedAuctionIds = new Set(winnerEntries.map((entry) => entry.auction_id));
    const otherRecords = (records ?? [])
      .filter((record) => !representedAuctionIds.has(record.auction_id))
      .map((record) => ({ ...record, is_winner: false, vehicle: null, auction_status: "ended" }));

    const settlements = [...winnerEntries, ...otherRecords].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    return response({ success: true, settlements });
  } catch (error) {
    console.error("Auction settlements GET:", error);

    return response(
      {
        success: false,
        message: "Terjadi kesalahan pada server.",
      },
      500
    );
  }
}

// POST dinonaktifkan: aplikasi hanya menyediakan simulasi tanpa pembayaran.
export async function POST() {
  return response(
    {
      success: false,
      code: "SIMULATION_ONLY",
      message:
        "Pengiriman pembayaran settlement dinonaktifkan. Tidak ada transaksi finansial dalam simulasi PRESTIGE CROWN.",
    },
    410
  );
}
