
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServer } from "../../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const AUCTION_STATUSES = ["draft", "scheduled"] as const;

type AuctionStatus = (typeof AUCTION_STATUSES)[number];

function isValidAmount(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0
  );
}

function isValidDate(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    !Number.isNaN(new Date(value).getTime())
  );
}

async function verifyAdmin() {
  const authSupabase = await createSupabaseAuthServer();

  const {
    data: { user },
    error,
  } = await authSupabase.auth.getUser();

  if (error || !user || !user.email) {
    return { authorized: false as const, user: null };
  }

  const adminEmails = (process.env.ADMIN_EMAIL ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!adminEmails.includes(user.email.toLowerCase())) {
    return { authorized: false as const, user: null };
  }

  return { authorized: true as const, user };
}

// GET: Kendaraan yang tersedia untuk dilelang.
export async function GET() {
  try {
    const auth = await verifyAdmin();

    if (!auth.authorized) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const supabase = createSupabaseServer();

    const { data: activeAuctions, error: auctionError } =
      await supabase
        .from("auctions")
        .select("vehicle_id")
        .in("status", ["scheduled", "live"]);

    if (auctionError) {
      console.error("Auction availability query error:", auctionError);
      throw auctionError;
    }

    const unavailableIds = new Set(
      (activeAuctions ?? []).map((item) => item.vehicle_id)
    );

    const { data: vehicles, error: vehicleError } = await supabase
      .from("vehicles")
      .select(
        "id, slug, name, brand, category, year, price, image, mileage, transmission, status"
      )
      .eq("status", "published")
      .order("created_at", { ascending: false });

    if (vehicleError) {
      console.error("Auction vehicle query error:", vehicleError);
      throw vehicleError;
    }

    const availableVehicles = (vehicles ?? []).filter(
      (vehicle) => !unavailableIds.has(vehicle.id)
    );

    return NextResponse.json({
      success: true,
      vehicles: availableVehicles,
    });
  } catch (error) {
    console.error("Auction GET error:", error);

    return NextResponse.json(
      { error: "Failed to load auction vehicles." },
      { status: 500 }
    );
  }
}

// POST: Membuat auction baru.
export async function POST(request: NextRequest) {
  try {
    const auth = await verifyAdmin();

    if (!auth.authorized || !auth.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    if (
      typeof body !== "object" ||
      body === null ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        { error: "Invalid request data." },
        { status: 400 }
      );
    }

    const data = body as Record<string, unknown>;

    const {
      vehicle_id,
      starting_bid,
      reserve_price,
      bid_increment,
      start_at,
      end_at,
      status,
    } = data;

    // Validasi kendaraan.
    if (
      typeof vehicle_id !== "string" ||
      !UUID_REGEX.test(vehicle_id)
    ) {
      return NextResponse.json(
        { error: "Please select a valid vehicle." },
        { status: 400 }
      );
    }

    // Validasi harga.
    if (
      !isValidAmount(starting_bid) ||
      !isValidAmount(bid_increment)
    ) {
      return NextResponse.json(
        {
          error:
            "Starting bid and bid increment must be valid positive amounts.",
        },
        { status: 400 }
      );
    }

    const hasReservePrice =
      reserve_price !== null &&
      reserve_price !== undefined &&
      reserve_price !== "";

    if (hasReservePrice) {
      if (
        !isValidAmount(reserve_price) ||
        reserve_price < starting_bid
      ) {
        return NextResponse.json(
          {
            error:
              "Reserve price must be a valid amount equal to or higher than the starting bid.",
          },
          { status: 400 }
        );
      }
    }

    // Validasi status.
    if (
      typeof status !== "string" ||
      !AUCTION_STATUSES.includes(status as AuctionStatus)
    ) {
      return NextResponse.json(
        { error: "Invalid auction status." },
        { status: 400 }
      );
    }

    // Validasi jadwal.
    if (!isValidDate(start_at) || !isValidDate(end_at)) {
      return NextResponse.json(
        { error: "Please provide a valid auction schedule." },
        { status: 400 }
      );
    }

    const parsedStart = new Date(start_at);
    const parsedEnd = new Date(end_at);
    const now = Date.now();

    if (parsedEnd.getTime() <= parsedStart.getTime()) {
      return NextResponse.json(
        { error: "Auction end time must be after start time." },
        { status: 400 }
      );
    }

    if (
      status === "scheduled" &&
      parsedStart.getTime() <= now
    ) {
      return NextResponse.json(
        { error: "Scheduled auctions must start in the future." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseServer();

    // Pastikan kendaraan masih published.
    const { data: vehicle, error: vehicleError } = await supabase
      .from("vehicles")
      .select("id, status")
      .eq("id", vehicle_id)
      .maybeSingle();

    if (vehicleError) {
      console.error("Auction vehicle validation error:", vehicleError);
      throw vehicleError;
    }

    if (!vehicle || vehicle.status !== "published") {
      return NextResponse.json(
        { error: "Vehicle is not available for auction." },
        { status: 400 }
      );
    }

    // Cegah kendaraan memiliki lebih dari satu auction aktif.
    const { data: existingAuction, error: existingError } =
      await supabase
        .from("auctions")
        .select("id")
        .eq("vehicle_id", vehicle_id)
        .in("status", ["scheduled", "live"])
        .maybeSingle();

    if (existingError) {
      console.error("Existing auction check error:", existingError);
      throw existingError;
    }

    if (existingAuction) {
      return NextResponse.json(
        {
          error:
            "This vehicle already has an active or scheduled auction.",
        },
        { status: 409 }
      );
    }

    // Simpan auction.
    const { data: auction, error: insertError } = await supabase
      .from("auctions")
      .insert({
        vehicle_id,
        starting_bid,
        reserve_price: hasReservePrice ? reserve_price : null,
        bid_increment,
        start_at: parsedStart.toISOString(),
        end_at: parsedEnd.toISOString(),
        status,
        created_by: auth.user.id,
      })
      .select(
        "id, vehicle_id, starting_bid, reserve_price, bid_increment, start_at, end_at, status, created_at"
      )
      .single();

    if (insertError) {
      // Unique constraint tetap menjadi perlindungan saat dua request
      // mencoba membuat auction untuk kendaraan yang sama bersamaan.
      if (insertError.code === "23505") {
        return NextResponse.json(
          {
            error:
              "This vehicle already has an active or scheduled auction.",
          },
          { status: 409 }
        );
      }

      console.error("Auction insert error:", insertError);
      throw insertError;
    }

    return NextResponse.json(
      {
        success: true,
        message: "Auction created successfully.",
        auction,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Auction POST error:", error);

    return NextResponse.json(
      { error: "Failed to create auction." },
      { status: 500 }
    );
  }
}
