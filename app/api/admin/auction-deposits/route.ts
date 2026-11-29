import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../../lib/supabase/server";

const BUCKET = "auction-payment-proofs";

function response(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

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

  return adminEmails.includes(user.email.toLowerCase()) ? user : null;
}

export async function GET() {
  try {
    const admin = await verifyAdmin();
    if (!admin) return response({ success: false, error: "Akses hanya untuk Admin." }, 403);

    const db = createSupabaseServer();
    const { data: deposits, error } = await db
      .from("auction_deposits")
      .select("id, auction_id, customer_id, amount, status, payment_note, payment_proof_path, submitted_at, verified_at, created_at, sender_name, sender_account_number")
      .order("created_at", { ascending: false })
      .limit(500);

    if (error) throw error;

    const auctionIds = [...new Set((deposits ?? []).map((item) => item.auction_id))];
    const customerIds = [...new Set((deposits ?? []).map((item) => item.customer_id))];

    const { data: auctions, error: auctionError } = auctionIds.length
      ? await db.from("auctions").select("id, vehicle_id, status, start_at, end_at").in("id", auctionIds)
      : { data: [], error: null };
    if (auctionError) throw auctionError;

    const { data: customers, error: customerError } = customerIds.length
      ? await db.from("customers").select("id, auction_display_name").in("id", customerIds)
      : { data: [], error: null };
    if (customerError) throw customerError;

    const vehicleIds = [...new Set((auctions ?? []).map((item) => item.vehicle_id))];
    const { data: vehicles, error: vehicleError } = vehicleIds.length
      ? await db.from("vehicles").select("id, name, brand, year, image").in("id", vehicleIds)
      : { data: [], error: null };
    if (vehicleError) throw vehicleError;

    const auctionMap = new Map((auctions ?? []).map((item) => [item.id, item]));
    const customerMap = new Map((customers ?? []).map((item) => [item.id, item]));
    const vehicleMap = new Map((vehicles ?? []).map((item) => [item.id, item]));

    const result = await Promise.all((deposits ?? []).map(async (deposit) => {
      const auction = auctionMap.get(deposit.auction_id);
      let proofUrl: string | null = null;

      if (deposit.payment_proof_path) {
        const { data: signed, error: signedError } = await db.storage
          .from(BUCKET)
          .createSignedUrl(deposit.payment_proof_path, 5 * 60);
        if (!signedError) proofUrl = signed.signedUrl;
      }

      return {
        ...deposit,
        proof_url: proofUrl,
        customer: customerMap.get(deposit.customer_id) ?? null,
        auction: auction
          ? { ...auction, vehicle: vehicleMap.get(auction.vehicle_id) ?? null }
          : null,
      };
    }));

    return response({ success: true, deposits: result });
  } catch (error) {
    console.error("Admin auction deposits GET error:", error);
    return response({ success: false, error: "Gagal memuat data deposit." }, 500);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await verifyAdmin();
    if (!admin) return response({ success: false, error: "Akses hanya untuk Admin." }, 403);

    let body: { depositId?: unknown; decision?: unknown; note?: unknown };
    try {
      body = await request.json();
    } catch {
      return response({ success: false, error: "Permintaan tidak valid." }, 400);
    }

    const depositId = typeof body.depositId === "string" ? body.depositId : "";
    const decision = body.decision;
    const note = typeof body.note === "string" ? body.note.trim().slice(0, 500) : "";

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(depositId)) {
      return response({ success: false, error: "ID deposit tidak valid." }, 400);
    }
    if (decision !== "approve" && decision !== "reject") {
      return response({ success: false, error: "Keputusan Admin tidak valid." }, 400);
    }
    if (decision === "reject" && note.length < 3) {
      return response({ success: false, error: "Catatan penolakan minimal 3 karakter." }, 400);
    }

    const db = createSupabaseServer();
    const { data: deposit, error: findError } = await db
      .from("auction_deposits")
      .select("id, status, payment_proof_path")
      .eq("id", depositId)
      .maybeSingle();

    if (findError) throw findError;
    if (!deposit) return response({ success: false, error: "Data deposit tidak ditemukan." }, 404);
    if (deposit.status !== "payment_submitted" || !deposit.payment_proof_path) {
      return response({ success: false, error: "Pengajuan ini tidak sedang menunggu pemeriksaan." }, 409);
    }

    const update = decision === "approve"
      ? {
          status: "verified",
          verified_at: new Date().toISOString(),
          verified_by: admin.id,
          payment_note: "Contoh deposit demonstrasi disetujui Admin; bukan konfirmasi pembayaran nyata.",
          updated_at: new Date().toISOString(),
        }
      : {
          status: "pending",
          verified_at: null,
          verified_by: null,
          payment_note: `Lampiran perlu diperbaiki: ${note}`,
          updated_at: new Date().toISOString(),
        };

    const { error: updateError } = await db
      .from("auction_deposits")
      .update(update)
      .eq("id", depositId)
      .eq("status", "payment_submitted");

    if (updateError) throw updateError;

    return response({
      success: true,
      message: decision === "approve"
        ? "Contoh deposit demonstrasi disetujui. Tidak ada pembayaran nyata yang diverifikasi."
        : "Lampiran dikembalikan untuk diperbaiki.",
    });
  } catch (error) {
    console.error("Admin auction deposits PATCH error:", error);
    return response({ success: false, error: "Gagal memperbarui status deposit." }, 500);
  }
}
