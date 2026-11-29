import { connection, NextResponse } from "next/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../../lib/supabase/server";

function json(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET() {
  await connection();

  try {
    const auth = await createSupabaseAuthServer();
    const { data: { user }, error: authError } = await auth.auth.getUser();

    if (authError || !user) {
      return json({ success: false, message: "Silakan login terlebih dahulu." }, 401);
    }

    const db = createSupabaseServer();
    const { data: customer, error: customerError } = await db
      .from("customers")
      .select("id")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (customerError) {
      console.error("Auction activity customer lookup:", customerError);
      return json({ success: false, message: "Gagal memeriksa akun peserta." }, 500);
    }

    if (!customer) {
      return json({ success: false, message: "Profil peserta tidak ditemukan." }, 404);
    }

    const { data: bids, error: bidsError } = await db
      .from("auction_bids")
      .select("id, auction_id, amount, bidder_display_name, created_at")
      .eq("bidder_id", customer.id)
      .order("created_at", { ascending: false })
      .limit(200);

    if (bidsError) {
      console.error("Auction activity bids:", bidsError);
      return json({ success: false, message: "Gagal mengambil riwayat penawaran." }, 500);
    }

    const auctionIds = [...new Set((bids ?? []).map((bid) => bid.auction_id))];

    if (auctionIds.length === 0) {
      return json({ success: true, bids: [], auctions: [] });
    }

    const { data: auctions, error: auctionsError } = await db
      .from("auctions")
      .select("id, vehicle_id, status, start_at, end_at, starting_bid, bid_increment, result_status, winner_bid_id")
      .in("id", auctionIds);

    if (auctionsError) {
      console.error("Auction activity auctions:", auctionsError);
      return json({ success: false, message: "Gagal mengambil informasi lelang." }, 500);
    }

    const vehicleIds = [...new Set((auctions ?? []).map((auction) => auction.vehicle_id))];
    const { data: vehicles, error: vehiclesError } = vehicleIds.length
      ? await db.from("vehicles").select("id, name, brand").in("id", vehicleIds)
      : { data: [], error: null };

    if (vehiclesError) {
      console.error("Auction activity vehicles:", vehiclesError);
      return json({ success: false, message: "Gagal mengambil informasi kendaraan." }, 500);
    }

    return json({
      success: true,
      bids: bids ?? [],
      auctions: (auctions ?? []).map((auction) => ({
        ...auction,
        vehicle: (vehicles ?? []).find((vehicle) => vehicle.id === auction.vehicle_id) ?? null,
      })),
    });
  } catch (error) {
    console.error("Auction activity GET:", error);
    return json({ success: false, message: "Terjadi kesalahan pada server." }, 500);
  }
}
