import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAuthServer } from "../../../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../../../lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function json(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function verifyAdmin() {
  const auth = await createSupabaseAuthServer();
  const {
    data: { user },
    error,
  } = await auth.auth.getUser();

  if (error || !user?.email) return null;

  const allowed = (process.env.ADMIN_EMAIL ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  return allowed.includes(user.email.toLowerCase()) ? user : null;
}

function validAmount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function validDate(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "" &&
    !Number.isNaN(new Date(value).getTime());
}

async function getEditableAuction(
  db: ReturnType<typeof createSupabaseServer>,
  auctionId: string
) {
  const { data: auction, error } = await db
    .from("auctions")
    .select("id, status")
    .eq("id", auctionId)
    .maybeSingle();

  if (error) throw error;
  if (!auction) return { auction: null, reason: "NOT_FOUND" as const };
  if (!["draft", "scheduled"].includes(auction.status)) {
    return { auction, reason: "LOCKED" as const };
  }

  const [{ count: bidCount, error: bidError }, { count: depositCount, error: depositError }] =
    await Promise.all([
      db.from("auction_bids").select("id", { count: "exact", head: true }).eq("auction_id", auctionId),
      db.from("auction_deposits").select("id", { count: "exact", head: true }).eq("auction_id", auctionId),
    ]);

  if (bidError) throw bidError;
  if (depositError) throw depositError;

  if ((bidCount ?? 0) > 0 || (depositCount ?? 0) > 0) {
    return { auction, reason: "HAS_ACTIVITY" as const };
  }

  return { auction, reason: null };
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await verifyAdmin();
    if (!admin) return json({ success: false, error: "Unauthorized." }, 401);

    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) return json({ success: false, error: "Invalid auction ID." }, 400);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return json({ success: false, error: "Invalid request body." }, 400);
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return json({ success: false, error: "Invalid request data." }, 400);
    }

    const data = body as Record<string, unknown>;
    const db = createSupabaseServer();
    const checked = await getEditableAuction(db, id);

    if (checked.reason === "NOT_FOUND") return json({ success: false, error: "Auction not found." }, 404);
    if (checked.reason === "LOCKED") return json({ success: false, error: "Only draft or scheduled auctions can be edited." }, 409);
    if (checked.reason === "HAS_ACTIVITY") return json({ success: false, error: "Auction cannot be edited after participant deposits or bids exist." }, 409);

    const { starting_bid, reserve_price, bid_increment, start_at, end_at, status } = data;

    if (!validAmount(starting_bid) || !validAmount(bid_increment)) {
      return json({ success: false, error: "Starting bid and bid increment must be positive whole numbers." }, 400);
    }

    const hasReserve = reserve_price !== null && reserve_price !== undefined && reserve_price !== "";
    if (hasReserve && (!validAmount(reserve_price) || reserve_price < starting_bid)) {
      return json({ success: false, error: "Reserve price must be equal to or higher than the starting bid." }, 400);
    }

    if (!validDate(start_at) || !validDate(end_at)) {
      return json({ success: false, error: "A valid start and end time are required." }, 400);
    }

    const start = new Date(start_at);
    const end = new Date(end_at);
    if (end.getTime() <= start.getTime()) {
      return json({ success: false, error: "End time must be after start time." }, 400);
    }

    if (!["draft", "scheduled"].includes(String(status))) {
      return json({ success: false, error: "Invalid auction status." }, 400);
    }

    if (status === "scheduled" && start.getTime() <= Date.now()) {
      return json({ success: false, error: "Scheduled auctions must start in the future." }, 400);
    }

    const { data: updated, error } = await db
      .from("auctions")
      .update({
        starting_bid,
        reserve_price: hasReserve ? reserve_price : null,
        bid_increment,
        start_at: start.toISOString(),
        end_at: end.toISOString(),
        status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .in("status", ["draft", "scheduled"])
      .select("id, starting_bid, reserve_price, bid_increment, start_at, end_at, status")
      .maybeSingle();

    if (error) throw error;
    if (!updated) return json({ success: false, error: "Auction changed while saving. Refresh and try again." }, 409);

    return json({ success: true, message: "Auction updated.", auction: updated });
  } catch (error) {
    console.error("Admin auction update error:", error);
    return json({ success: false, error: "Failed to update auction." }, 500);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await verifyAdmin();
    if (!admin) return json({ success: false, error: "Unauthorized." }, 401);

    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) return json({ success: false, error: "Invalid auction ID." }, 400);

    const db = createSupabaseServer();
    const checked = await getEditableAuction(db, id);

    if (checked.reason === "NOT_FOUND") return json({ success: false, error: "Auction not found." }, 404);
    if (checked.reason === "LOCKED") return json({ success: false, error: "Only draft or scheduled auctions can be cancelled." }, 409);
    if (checked.reason === "HAS_ACTIVITY") return json({ success: false, error: "Auction cannot be cancelled after participant deposits or bids exist." }, 409);

    const { data: cancelled, error } = await db
      .from("auctions")
      .update({ status: "cancelled", updated_at: new Date().toISOString() })
      .eq("id", id)
      .in("status", ["draft", "scheduled"])
      .select("id, status")
      .maybeSingle();

    if (error) throw error;
    if (!cancelled) return json({ success: false, error: "Auction changed before cancellation. Refresh and try again." }, 409);

    return json({ success: true, message: "Auction cancelled.", auction: cancelled });
  } catch (error) {
    console.error("Admin auction cancellation error:", error);
    return json({ success: false, error: "Failed to cancel auction." }, 500);
  }
}
