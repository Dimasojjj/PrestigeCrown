
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../../lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest) {
  try {
    const authSupabase = await createSupabaseAuthServer();

    const {
      data: { user },
      error: authError,
    } = await authSupabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const auctionId = body.auctionId;

    if (
      typeof auctionId !== "string" ||
      !UUID_REGEX.test(auctionId)
    ) {
      return NextResponse.json(
        { error: "ID lelang tidak valid." },
        { status: 400 }
      );
    }

    const db = createSupabaseServer();

    // Pastikan akun terhubung dengan data customer.
    const { data: customer, error: customerError } = await db
      .from("customers")
      .select("id, auction_verified, auction_access_status")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (customerError || !customer) {
      return NextResponse.json(
        { error: "Data pelanggan tidak ditemukan." },
        { status: 404 }
      );
    }

    if (
      !customer.auction_verified ||
      customer.auction_access_status !== "approved"
    ) {
      return NextResponse.json(
        {
          error: customer.auction_access_status === "suspended"
            ? "Akses lelang akun Anda sedang ditangguhkan. Permintaan deposit tidak dapat dibuat."
            : "Akun belum disetujui untuk mengikuti lelang.",
        },
        { status: 403 }
      );
    }

    // Ambil nominal deposit langsung dari database.
    const { data: auction, error: auctionError } = await db
      .from("auctions")
      .select("id, deposit_amount, status, end_at")
      .eq("id", auctionId)
      .maybeSingle();

    if (auctionError || !auction) {
      return NextResponse.json(
        { error: "Lelang tidak ditemukan." },
        { status: 404 }
      );
    }

    if (
      !["scheduled", "live"].includes(auction.status) ||
      new Date(auction.end_at).getTime() <= Date.now()
    ) {
      return NextResponse.json(
        { error: "Lelang tidak menerima pendaftaran deposit." },
        { status: 400 }
      );
    }

    // Cegah pembuatan deposit ganda.
    const { data: existingDeposit, error: existingError } = await db
      .from("auction_deposits")
      .select("id, amount, status")
      .eq("auction_id", auctionId)
      .eq("customer_id", customer.id)
      .maybeSingle();

    if (existingError) {
      throw existingError;
    }

    if (existingDeposit) {
      return NextResponse.json({
        success: true,
        message: "Permintaan deposit sudah tercatat.",
        deposit: existingDeposit,
      });
    }

    const { data: deposit, error: insertError } = await db
      .from("auction_deposits")
      .insert({
        auction_id: auctionId,
        customer_id: customer.id,
        amount: auction.deposit_amount,
        status: "pending",
      })
      .select("id, auction_id, amount, status, created_at")
      .single();

    if (insertError) {
      throw insertError;
    }

    return NextResponse.json(
      {
        success: true,
        message: "Permintaan deposit berhasil dibuat.",
        deposit,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Auction deposit API error:", error);

    return NextResponse.json(
      { error: "Terjadi kesalahan saat membuat permintaan deposit." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const authSupabase = await createSupabaseAuthServer();

    const {
      data: { user },
      error: authError,
    } = await authSupabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { depositId, paymentReference } = body;

    if (
      typeof depositId !== "string" ||
      !UUID_REGEX.test(depositId)
    ) {
      return NextResponse.json(
        { error: "ID deposit tidak valid." },
        { status: 400 }
      );
    }

    if (
      typeof paymentReference !== "string" ||
      paymentReference.trim().length < 5 ||
      paymentReference.trim().length > 100
    ) {
      return NextResponse.json(
        { error: "Referensi pembayaran harus 5–100 karakter." },
        { status: 400 }
      );
    }

    const db = createSupabaseServer();

    const { data: customer, error: customerError } = await db
      .from("customers")
      .select("id, auction_verified, auction_access_status")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (
      customerError ||
      !customer ||
      !customer.auction_verified ||
      customer.auction_access_status !== "approved"
    ) {
      return NextResponse.json(
        {
          error: customer?.auction_access_status === "suspended"
            ? "Akses lelang akun Anda sedang ditangguhkan. Referensi deposit tidak dapat dikirim."
            : "Akun tidak memiliki akses lelang.",
        },
        { status: 403 }
      );
    }

    const { data: deposit, error: depositError } = await db
      .from("auction_deposits")
      .select("id, status")
      .eq("id", depositId)
      .eq("customer_id", customer.id)
      .maybeSingle();

    if (depositError || !deposit) {
      return NextResponse.json(
        { error: "Data deposit tidak ditemukan." },
        { status: 404 }
      );
    }

    if (deposit.status !== "pending") {
      return NextResponse.json(
        { error: "Deposit tidak dapat diubah pada status ini." },
        { status: 400 }
      );
    }

    const { error: updateError } = await db
      .from("auction_deposits")
      .update({
        payment_reference: paymentReference.trim(),
        status: "payment_submitted",
        submitted_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", depositId)
      .eq("customer_id", customer.id)
      .eq("status", "pending");

    if (updateError) {
      throw updateError;
    }

    return NextResponse.json({
      success: true,
      message: "Referensi pembayaran berhasil dikirim untuk diverifikasi.",
    });
  } catch (error) {
    console.error("Auction deposit submission error:", error);

    return NextResponse.json(
      { error: "Gagal mengirim referensi pembayaran." },
      { status: 500 }
    );
  }
}
