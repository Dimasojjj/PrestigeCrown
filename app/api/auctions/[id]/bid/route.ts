import { NextResponse } from "next/server";
import { createSupabaseServer } from "../../../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../../../lib/supabase/auth-server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const MAX_BIGINT = BigInt("9223372036854775807");

export async function POST(request: Request, context: RouteContext) {
  try {
    const { id: auctionId } = await context.params;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(auctionId)) {
      return NextResponse.json(
        { success: false, message: "ID lelang tidak valid." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const authSupabase = await createSupabaseAuthServer();
    const {
      data: { user },
      error: authError,
    } = await authSupabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, message: "Silakan masuk untuk mengikuti lelang." },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Format permintaan tidak valid." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const rawAmount =
      body && typeof body === "object" && "amount" in body
        ? (body as { amount?: unknown }).amount
        : null;

    if (
      typeof rawAmount !== "string" ||
      !/^[1-9][0-9]{0,18}$/.test(rawAmount)
    ) {
      return NextResponse.json(
        { success: false, message: "Masukkan nominal penawaran yang valid." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const amount = BigInt(rawAmount);
    if (amount > MAX_BIGINT) {
      return NextResponse.json(
        { success: false, message: "Nominal penawaran melewati batas yang didukung." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const db = createSupabaseServer();
    const { data, error } = await db.rpc("place_auction_demo_bid", {
      p_auth_user_id: user.id,
      p_auction_id: auctionId,
      p_amount: rawAmount,
    });

    if (error) {
      const message = error.message || "Penawaran demonstrasi tidak dapat diproses.";
      const normalized = message.toLowerCase();
      const status =
        normalized.includes("not found") ? 404 :
        normalized.includes("approved participant") ? 403 :
        normalized.includes("demonstration deposit") ? 403 :
        normalized.includes("not accepting bids") ? 409 :
        normalized.includes("minimum and increment") ? 409 :
        normalized.includes("supported range") ? 400 :
        normalized.includes("invalid") ? 400 : 500;

      return NextResponse.json(
        { success: false, message },
        { status, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      {
        success: true,
        bid: data,
        message: "Penawaran demonstrasi berhasil dicatat.",
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Demo auction bid error:", error);
    return NextResponse.json(
      { success: false, message: "Terjadi kesalahan saat mencatat penawaran." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
