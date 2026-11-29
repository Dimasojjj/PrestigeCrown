
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../../lib/supabase/server";

async function verifyAdmin() {
  const authSupabase = await createSupabaseAuthServer();

  const {
    data: { user },
    error,
  } = await authSupabase.auth.getUser();

  if (error || !user?.email) return null;

  const adminEmails = (process.env.ADMIN_EMAIL || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!adminEmails.includes(user.email.toLowerCase())) return null;

  return user;
}

export async function GET() {
  try {
    const admin = await verifyAdmin();

    if (!admin) {
      return NextResponse.json(
        { error: "Akses hanya untuk Admin." },
        { status: 403 }
      );
    }

    const db = createSupabaseServer();

    const { data: deposits, error } = await db
      .from("auction_deposits")
      .select(
        "id, auction_id, customer_id, amount, status, payment_reference, payment_note, submitted_at, verified_at, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(500);

    if (error) throw error;

    const auctionIds = [...new Set((deposits ?? []).map((item) => item.auction_id))];
    const customerIds = [...new Set((deposits ?? []).map((item) => item.customer_id))];

    const { data: auctions, error: auctionError } = auctionIds.length
      ? await db
          .from("auctions")
          .select("id, vehicle_id, status, start_at, end_at")
          .in("id", auctionIds)
      : { data: [], error: null };

    if (auctionError) throw auctionError;

    const { data: customers, error: customerError } = customerIds.length
      ? await db
          .from("customers")
          .select("id, full_name, auction_display_name")
          .in("id", customerIds)
      : { data: [], error: null };

    if (customerError) throw customerError;

    const vehicleIds = [
      ...new Set((auctions ?? []).map((item) => item.vehicle_id)),
    ];

    const { data: vehicles, error: vehicleError } = vehicleIds.length
      ? await db
          .from("vehicles")
          .select("id, name, brand, year, image")
          .in("id", vehicleIds)
      : { data: [], error: null };

    if (vehicleError) throw vehicleError;

    const auctionMap = new Map((auctions ?? []).map((item) => [item.id, item]));
    const customerMap = new Map((customers ?? []).map((item) => [item.id, item]));
    const vehicleMap = new Map((vehicles ?? []).map((item) => [item.id, item]));

    const result = (deposits ?? []).map((deposit) => {
      const auction = auctionMap.get(deposit.auction_id);

      return {
        ...deposit,
        customer: customerMap.get(deposit.customer_id) ?? null,
        auction: auction
          ? {
              ...auction,
              vehicle: vehicleMap.get(auction.vehicle_id) ?? null,
            }
          : null,
      };
    });

    return NextResponse.json({ success: true, deposits: result });
  } catch (error) {
    console.error("Admin auction deposits GET error:", error);

    return NextResponse.json(
      { error: "Gagal memuat data deposit." },
      { status: 500 }
    );
  }
}

export async function PATCH() {
  return NextResponse.json(
    {
      success: false,
      code: "SIMULATION_ONLY",
      error:
        "Verifikasi deposit dinonaktifkan. Sistem saat ini tidak menerima atau memverifikasi pembayaran sungguhan.",
    },
    {
      status: 410,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
