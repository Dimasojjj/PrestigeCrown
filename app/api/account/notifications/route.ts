import { connection, NextRequest, NextResponse } from "next/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../../lib/supabase/server";

type NotificationItem = {
  key: string;
  type: string;
  title: string;
  message: string;
  href: string;
  created_at: string;
  read: boolean;
};

function json(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function getCustomer() {
  const auth = await createSupabaseAuthServer();
  const { data: { user }, error: authError } = await auth.auth.getUser();

  if (authError || !user) return { customer: null, message: "Silakan login terlebih dahulu." };

  const db = createSupabaseServer();
  const { data: customer, error } = await db
    .from("customers")
    .select("id, auction_access_status, auction_verified")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (error || !customer) return { customer: null, message: "Profil pelanggan tidak ditemukan." };
  return { customer, message: null };
}

export async function GET() {
  await connection();
  try {
    const { customer, message } = await getCustomer();
    if (!customer) return json({ success: false, message }, 401);

    const db = createSupabaseServer();
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;

    const [
      { data: deposits, error: depositsError },
      { data: bids, error: bidsError },
      { data: conversations, error: conversationsError },
      { data: latestSubmission, error: submissionError },
    ] = await Promise.all([
      db.from("auction_deposits")
        .select("id, auction_id, status, created_at, verified_at")
        .eq("customer_id", customer.id)
        .order("created_at", { ascending: false })
        .limit(50),
      db.from("auction_bids")
        .select("auction_id")
        .eq("bidder_id", customer.id)
        .limit(200),
      db.from("conversations")
        .select("id")
        .eq("customer_id", customer.id)
        .limit(100),
      db.from("auction_verification_submissions")
        .select("id, created_at")
        .eq("customer_id", customer.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    if (depositsError) throw depositsError;
    if (bidsError) throw bidsError;
    if (conversationsError) throw conversationsError;
    if (submissionError) throw submissionError;

    const auctionIds = [...new Set([
      ...(deposits ?? []).map((item) => item.auction_id),
      ...(bids ?? []).map((item) => item.auction_id),
    ])];

    const conversationIds = (conversations ?? []).map((item) => item.id);

    const [
      { data: auctions, error: auctionsError },
      { data: messages, error: messagesError },
    ] = await Promise.all([
      auctionIds.length
        ? db.from("auctions")
            .select("id, status, start_at, end_at, result_status")
            .in("id", auctionIds)
        : Promise.resolve({ data: [], error: null }),
      conversationIds.length
        ? db.from("messages")
            .select("id, conversation_id, message, created_at")
            .in("conversation_id", conversationIds)
            .eq("sender_type", "admin")
            .order("created_at", { ascending: false })
            .limit(30)
        : Promise.resolve({ data: [], error: null }),
    ]);

    if (auctionsError) throw auctionsError;
    if (messagesError) throw messagesError;

    const items: NotificationItem[] = [];

    for (const auction of auctions ?? []) {
      const start = new Date(auction.start_at).getTime();
      const end = new Date(auction.end_at).getTime();

      if (
        auction.status === "live" &&
        Number.isFinite(start) &&
        start <= now &&
        start >= now - day
      ) {
        items.push({
          key: `auction-started:${auction.id}`,
          type: "auction",
          title: "Lelang telah dimulai",
          message: "Lelang yang Anda ikuti sekarang sedang berlangsung.",
          href: `/auctions/${auction.id}`,
          created_at: auction.start_at,
          read: false,
        });
      }

      if (
        auction.status === "live" &&
        Number.isFinite(end) &&
        end > now &&
        end <= now + day
      ) {
        items.push({
          key: `auction-ending:${auction.id}`,
          type: "auction",
          title: "Lelang segera berakhir",
          message: "Periode lelang akan berakhir dalam 24 jam.",
          href: `/auctions/${auction.id}`,
          created_at: auction.end_at,
          read: false,
        });
      }

      if (
        auction.status === "ended" &&
        auction.result_status &&
        auction.result_status !== "pending"
      ) {
        items.push({
          key: `auction-result:${auction.id}:${auction.result_status}`,
          type: "result",
          title: "Hasil lelang tersedia",
          message: "Hasil lelang yang Anda ikuti sudah diperbarui.",
          href: `/auctions/${auction.id}`,
          created_at: auction.end_at,
          read: false,
        });
      }
    }

    const { data: postSaleCases, error: postSaleError } = await db
      .from("auction_post_sale_cases")
      .select("id, outcome, stage, updated_at")
      .eq("customer_id", customer.id)
      .order("updated_at", { ascending: false })
      .limit(30);
    if (postSaleError) throw postSaleError;

    const postSaleCaseIds = (postSaleCases ?? []).map((item) => item.id);
    const { data: postSaleMessages, error: postSaleMessagesError } = postSaleCaseIds.length
      ? await db.from("auction_post_sale_messages").select("id, case_id, sender_type, created_at").in("case_id", postSaleCaseIds).eq("sender_type", "admin").order("created_at", { ascending: false }).limit(100)
      : { data: [], error: null };
    if (postSaleMessagesError) throw postSaleMessagesError;

    for (const chatMessage of postSaleMessages ?? []) {
      items.push({
        key: `post-sale-message:${chatMessage.id}`,
        type: "message",
        title: "Pesan baru dari Admin",
        message: "Admin mengirim pesan pada tindak lanjut lelang Anda.",
        href: "/account/post-sale",
        created_at: chatMessage.created_at,
        read: false,
      });
    }

    for (const item of postSaleCases ?? []) {
      const winner = item.outcome === "winner";
      const stageLabels: Record<string, string> = {
        winner_review: "pemeriksaan pemenang",
        settlement_followup: "tindak lanjut pelunasan",
        payment_review: "pemeriksaan catatan pembayaran",
        handover_followup: "persiapan serah terima",
        handover_recorded: "serah terima tercatat",
        result_review: "pemeriksaan hasil lelang",
        deposit_review: "pemeriksaan catatan deposit",
        return_followup: "tindak lanjut pengembalian deposit",
        return_status_recorded: "status pengembalian deposit diperbarui",
        administration_complete: "administrasi dinyatakan selesai",
      };
      items.push({
        key: `post-sale:${item.id}:${item.updated_at}`,
        type: "status",
        title: winner ? "Pembaruan tindak lanjut kemenangan" : "Pembaruan pengembalian deposit",
        message: `Tahap Anda: ${stageLabels[item.stage] ?? "diperbarui"}. Buka untuk melihat catatan Admin.`,
        href: "/account/post-sale",
        created_at: item.updated_at,
        read: false,
      });
    }

    for (const deposit of deposits ?? []) {
      const statusText: Record<string, string> = {
        pending: "menunggu pemeriksaan",
        payment_submitted: "sedang diperiksa",
        verified: "telah disetujui",
        rejected: "belum disetujui",
        refunded: "telah diperbarui",
      };
      items.push({
        key: `deposit:${deposit.id}:${deposit.status}`,
        type: "status",
        title: "Pembaruan pengajuan",
        message: `Status pengajuan Anda ${statusText[deposit.status] ?? "telah diperbarui"}.`,
        href: "/account/auction-deposits",
        created_at: deposit.verified_at ?? deposit.created_at,
        read: false,
      });
    }

    if (customer.auction_access_status && customer.auction_access_status !== "not_submitted") {
      const statusText: Record<string, string> = {
        pending: "menunggu pemeriksaan",
        approved: "telah disetujui",
        rejected: "memerlukan pembaruan",
        suspended: "ditangguhkan",
      };
      items.push({
        key: `participant-status:${customer.id}:${customer.auction_access_status}`,
        type: "status",
        title: "Status peserta diperbarui",
        message: `Status pendaftaran peserta Anda ${statusText[customer.auction_access_status] ?? "telah diperbarui"}.`,
        href: "/auctions/register",
        created_at: latestSubmission?.created_at ?? new Date(now).toISOString(),
        read: false,
      });
    }

    for (const msg of messages ?? []) {
      items.push({
        key: `concierge:${msg.id}`,
        type: "concierge",
        title: "Balasan baru dari Concierge",
        message: String(msg.message).slice(0, 140),
        href: "/account/concierge",
        created_at: msg.created_at,
        read: false,
      });
    }

    const { data: readRows, error: readError } = await db
      .from("customer_notification_reads")
      .select("notification_key")
      .eq("customer_id", customer.id);

    if (readError) throw readError;

    const readKeys = new Set((readRows ?? []).map((row) => row.notification_key));
    const notifications = items
      .map((item) => ({ ...item, read: readKeys.has(item.key) }))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 50);

    return json({
      success: true,
      notifications,
      unread_count: notifications.filter((item) => !item.read).length,
    });
  } catch (error) {
    console.error("Customer notifications GET:", error);
    return json({ success: false, message: "Gagal memuat pemberitahuan." }, 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { customer, message } = await getCustomer();
    if (!customer) return json({ success: false, message }, 401);

    const body = await request.json().catch(() => ({}));
    const keys = Array.isArray(body.keys)
      ? body.keys.filter((key: unknown): key is string =>
          typeof key === "string" && key.length > 0 && key.length <= 220
        ).slice(0, 50)
      : [];

    if (keys.length === 0) {
      return json({ success: false, message: "Pilih pemberitahuan yang akan ditandai." }, 400);
    }

    const db = createSupabaseServer();
    const rows = keys.map((notification_key: string) => ({
      customer_id: customer.id,
      notification_key,
      read_at: new Date().toISOString(),
    }));

    const { error } = await db
      .from("customer_notification_reads")
      .upsert(rows, { onConflict: "customer_id,notification_key" });

    if (error) throw error;
    return json({ success: true });
  } catch (error) {
    console.error("Customer notifications POST:", error);
    return json({ success: false, message: "Gagal memperbarui pemberitahuan." }, 500);
  }
}
