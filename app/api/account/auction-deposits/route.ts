import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../../lib/supabase/server";

const BUCKET = "auction-payment-proofs";
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

function json(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function getCustomer() {
  const auth = await createSupabaseAuthServer();
  const {
    data: { user },
    error: authError,
  } = await auth.auth.getUser();

  if (authError || !user) {
    return { customer: null, message: "Silakan login terlebih dahulu." };
  }

  const db = createSupabaseServer();
  const { data: customer, error } = await db
    .from("customers")
    .select("id, auth_user_id, auction_access_status, auction_verified")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (error || !customer) {
    return { customer: null, message: "Profil peserta tidak ditemukan." };
  }

  return { customer, message: null };
}

// POST accepts a demonstration attachment only. No payment is collected or verified.
export async function POST(request: NextRequest) {
  try {
    const { customer, message } = await getCustomer();
    if (!customer) return json({ success: false, message }, 401);

    if (
      customer.auction_access_status !== "approved" ||
      customer.auction_verified !== true
    ) {
      return json({
        success: false,
        message: "Selesaikan persetujuan pendaftaran peserta sebelum mengajukan deposit.",
      }, 403);
    }

    const form = await request.formData();
    const auctionId = String(form.get("auctionId") || "").trim();
    const file = form.get("file");
    const senderName = String(form.get("senderName") || "").trim();
    const senderAccountNumber = String(form.get("senderAccountNumber") || "").trim();

    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(auctionId)
    ) {
      return json({ success: false, message: "Data lelang tidak valid." }, 400);
    }

    if (!senderName || senderName.length > 80) {
      return json({ success: false, message: "Nama pengirim wajib diisi (maksimal 80 karakter)." }, 400);
    }

    if (!/^000\\d{9,13}$/.test(senderAccountNumber)) {
      return json({ success: false, message: "Nomor rekening uji harus diawali 000 dan berisi 12–16 digit. Jangan gunakan nomor rekening asli." }, 400);
    }

    if (!(file instanceof File)) {
      return json({ success: false, message: "Lampiran belum dipilih." }, 400);
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return json(
        { success: false, message: "Format file harus JPG, PNG, WEBP, atau PDF." },
        400
      );
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
      return json({ success: false, message: "Ukuran file maksimal 5 MB." }, 400);
    }

    const db = createSupabaseServer();
    const { data: auction, error: auctionError } = await db
      .from("auctions")
      .select("id, status, deposit_amount")
      .eq("id", auctionId)
      .in("status", ["scheduled", "live"])
      .maybeSingle();

    if (auctionError) throw auctionError;
    if (!auction) {
      return json({ success: false, message: "Lelang tidak tersedia untuk pengajuan deposit." }, 404);
    }

    const amount = Number(auction.deposit_amount);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return json({ success: false, message: "Nominal deposit lelang belum dikonfigurasi." }, 409);
    }

    const { data: existing, error: existingError } = await db
      .from("auction_deposits")
      .select("id, status, payment_proof_path")
      .eq("auction_id", auctionId)
      .eq("customer_id", customer.id)
      .maybeSingle();

    if (existingError) throw existingError;

    if (existing && existing.status !== "pending") {
      return json({
        success: false,
        message: existing.status === "verified"
          ? "Deposit untuk lelang ini sudah disetujui."
          : existing.status === "payment_submitted"
            ? "Lampiran Anda sedang menunggu pemeriksaan Admin."
            : "Pengajuan untuk lelang ini tidak dapat diubah.",
      }, 409);
    }

    const extension = EXTENSIONS[file.type];
    const path = `${customer.id}/${auctionId}/${randomUUID()}.${extension}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    const startsWith = (...signature: number[]) =>
      signature.every((byte, index) => bytes[index] === byte);
    const validSignature =
      file.type === "image/jpeg" ? startsWith(0xff, 0xd8, 0xff)
      : file.type === "image/png" ? startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)
      : file.type === "image/webp"
        ? bytes.length >= 12 &&
          String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
          String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
      : file.type === "application/pdf"
        ? String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-"
        : false;

    if (!validSignature) {
      return json({ success: false, message: "Isi file tidak sesuai dengan format yang dipilih." }, 400);
    }

    const { error: uploadError } = await db.storage
      .from(BUCKET)
      .upload(path, bytes, {
        contentType: file.type,
        upsert: false,
        cacheControl: "3600",
      });

    if (uploadError) throw uploadError;

    const now = new Date().toISOString();
    const depositPayload = {
      auction_id: auctionId,
      customer_id: customer.id,
      amount,
      status: "payment_submitted",
      payment_proof_path: path,
      payment_note: "Data pengujian diterima untuk pemeriksaan alur aplikasi; tidak ada pembayaran nyata.",
      sender_name: senderName,
      sender_account_number: senderAccountNumber,
      submitted_at: now,
      updated_at: now,
    };

    const saveResult = existing
      ? await db.from("auction_deposits").update(depositPayload).eq("id", existing.id)
      : await db.from("auction_deposits").insert(depositPayload);

    if (saveResult.error) {
      await db.storage.from(BUCKET).remove([path]);
      throw saveResult.error;
    }

    if (existing?.payment_proof_path && existing.payment_proof_path !== path) {
      await db.storage.from(BUCKET).remove([existing.payment_proof_path]);
    }

    return json({
      success: true,
      message: "Data pengujian berhasil dikirim untuk ditinjau. Tidak ada pembayaran nyata yang dilakukan.",
    });
  } catch (error) {
    console.error("Auction deposit attachment POST:", error);
    return json({ success: false, message: "Lampiran gagal dikirim. Silakan coba kembali." }, 500);
  }
}

// Participants can view only their own deposit status; proof files remain private.
export async function GET() {
  try {
    const { customer, message } = await getCustomer();
    if (!customer) return json({ success: false, message }, 401);

    const db = createSupabaseServer();
    const { data, error } = await db
      .from("auction_deposits")
      .select("id, auction_id, amount, status, payment_note, submitted_at, verified_at, created_at, sender_name, sender_account_number")
      .eq("customer_id", customer.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const { data: activeAuctions, error: activeAuctionsError } = await db
      .from("auctions")
      .select("id, vehicle_id, deposit_amount, status, result_status, winner_bid_id, start_at, end_at")
      .in("status", ["scheduled", "live"])
      .order("start_at", { ascending: true });

    if (activeAuctionsError) throw activeAuctionsError;

    const activeIds = new Set((activeAuctions ?? []).map((auction) => auction.id));
    const depositAuctionIds = [...new Set((data ?? []).map((item) => item.auction_id))]
      .filter((id) => !activeIds.has(id));

    const { data: historicalAuctions, error: historicalAuctionsError } = depositAuctionIds.length
      ? await db.from("auctions")
          .select("id, vehicle_id, deposit_amount, status, result_status, winner_bid_id, start_at, end_at")
          .in("id", depositAuctionIds)
      : { data: [], error: null };

    if (historicalAuctionsError) throw historicalAuctionsError;

    const allAuctions = [...(activeAuctions ?? []), ...(historicalAuctions ?? [])];
    const allAuctionIds = allAuctions.map((auction) => auction.id);
    const { data: ownBids, error: ownBidsError } = allAuctionIds.length
      ? await db.from("auction_bids").select("id, auction_id").eq("bidder_id", customer.id).in("auction_id", allAuctionIds)
      : { data: [], error: null };
    if (ownBidsError) throw ownBidsError;

    const ownBidIds = new Set((ownBids ?? []).map((bid) => bid.id));
    const vehicleIds = [...new Set((allAuctions ?? []).map((item) => item.vehicle_id))];
    const { data: vehicles, error: vehiclesError } = vehicleIds.length
      ? await db.from("vehicles").select("id, name, brand, year, image, slug").in("id", vehicleIds)
      : { data: [], error: null };

    if (vehiclesError) throw vehiclesError;

    const vehicleMap = new Map((vehicles ?? []).map((vehicle) => [vehicle.id, vehicle]));
    const auctionMap = new Map((allAuctions ?? []).map((auction) => [
      auction.id,
      {
        ...auction,
        customer_won: Boolean(auction.winner_bid_id && ownBidIds.has(auction.winner_bid_id)),
        vehicle: vehicleMap.get(auction.vehicle_id) ?? null,
      },
    ]));

    return json({
      success: true,
      deposits: (data ?? []).map((deposit) => ({
        ...deposit,
        auction: auctionMap.get(deposit.auction_id) ?? null,
      })),
      auctions: (activeAuctions ?? []).map((auction) => ({
        ...auction,
        vehicle: vehicleMap.get(auction.vehicle_id) ?? null,
      })),
      canSubmit: customer.auction_access_status === "approved" && customer.auction_verified === true,
    });
  } catch (error) {
    console.error("Auction deposits GET:", error);
    return json({ success: false, message: "Gagal memuat status deposit." }, 500);
  }
}
