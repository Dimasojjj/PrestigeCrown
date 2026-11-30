"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

type Vehicle = { name?: string; brand?: string; year?: number; image?: string | null; slug?: string } | null;
type Auction = {
  id: string; status: string; result_status: string | null; outcome: string;
  starting_bid: number; highest_bid: number | null; start_at: string; end_at: string;
  own_bid_count: number; own_bids: { id: string; amount: number; created_at: string }[];
  vehicle: Vehicle;
};
type Deposit = {
  id: string; auction_id: string; amount: number; status: string; payment_note: string | null;
  submitted_at: string | null; verified_at: string | null; created_at: string;
  sender_name: string | null; sender_account_number: string | null; auction: Auction | null;
};
type Case = {
  id: string; auction_id: string; outcome: string; stage: string; admin_note: string | null; updated_at: string;
  auction: Auction | null;
  history: { id: string; stage: string; admin_note: string | null; created_at: string }[];
  messages: { id: string; sender_type: string; message: string; created_at: string }[];
};
type Data = { cases: Case[]; auctionHistory: Auction[]; depositHistory: Deposit[] };

const stageLabels: Record<string, string> = {
  winner_review: "Pemeriksaan pemenang", settlement_followup: "Tindak lanjut pelunasan",
  payment_review: "Pemeriksaan catatan pembayaran", handover_followup: "Persiapan serah terima",
  handover_recorded: "Serah terima tercatat", result_review: "Pemeriksaan hasil",
  deposit_review: "Pemeriksaan catatan deposit", return_followup: "Tindak lanjut pengembalian",
  return_status_recorded: "Status pengembalian tercatat", administration_complete: "Administrasi selesai",
};
const depositLabels: Record<string, string> = {
  pending: "Menunggu pengajuan", payment_submitted: "Menunggu pemeriksaan", verified: "Disetujui",
  refund_pending: "Pengembalian menunggu", refunded: "Status dikembalikan", rejected: "Ditolak",
};
const money = (v: number | null | undefined) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(v) || 0);
const date = (v: string) => new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(v));
const vehicleName = (v: Vehicle | undefined) => v ? [v.brand, v.name, v.year].filter(Boolean).join(" ") : "Kendaraan lelang";
const outcomeLabel = (outcome: string) => outcome === "winner" ? "THE WINNER" : outcome === "lost" ? "YOU DID NOT WIN" : outcome === "no_winner" ? "NO WINNER" : outcome === "active" ? "BERLANGSUNG" : outcome === "result_pending" ? "HASIL DIPROSES" : "SELESAI";

export default function PostSaleAccountPage() {
  const [data, setData] = useState<Data>({ cases: [], auctionHistory: [], depositHistory: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [sending, setSending] = useState("");
  const [filter, setFilter] = useState("all");

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/account/post-sale", { cache: "no-store" });
      const result = await response.json();
      if (response.status === 401) { window.location.href = "/account/login?next=/account/post-sale"; return; }
      if (!response.ok || !result.success) throw new Error(result.message || "Gagal memuat data lelang.");
      setData({ cases: result.cases || [], auctionHistory: result.auctionHistory || [], depositHistory: result.depositHistory || [] });
      setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat data."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- post-sale state is updated after the asynchronous request.
    void load();
    const timer = window.setInterval(() => void load(), 30000);
    return () => window.clearInterval(timer);
  }, [load]);

  async function send(caseId: string) {
    const message = (drafts[caseId] || "").trim();
    if (!message) return;
    setSending(caseId); setError("");
    try {
      const response = await fetch("/api/account/post-sale", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ case_id: caseId, message }) });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Gagal mengirim pesan.");
      setDrafts((v) => ({ ...v, [caseId]: "" }));
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Gagal mengirim pesan."); }
    finally { setSending(""); }
  }

  const counts = useMemo(() => ({
    winner: data.auctionHistory.filter((a) => a.outcome === "winner").length,
    lost: data.auctionHistory.filter((a) => a.outcome === "lost").length,
    deposits: data.depositHistory.length,
    cases: data.cases.length,
  }), [data]);

  const visibleAuctions = data.auctionHistory.filter((a) => filter === "all" || (filter === "winner" && a.outcome === "winner") || (filter === "lost" && a.outcome === "lost"));
  const visibleDeposits = filter === "all" || filter === "deposits" ? data.depositHistory : [];
  const visibleCases = filter === "all" || filter === "cases" ? data.cases : [];

  return (
    <main className="min-h-screen overflow-x-clip bg-[#101315] px-5 py-8 text-[#F4F2EC] sm:px-7 sm:py-10 lg:px-10 lg:py-12">
      <div className="mx-auto max-w-7xl">
        <Link href="/auctions/account" className="text-[9px] tracking-[0.25em] text-[#D7B76A] transition hover:text-white">← MY ACCOUNT</Link>
        <header className="mb-9 mt-8">
          <p className="text-[9px] tracking-[0.32em] text-[#D7B76A]">PRESTIGE CROWN / CUSTOMER AREA</p>
          <h1 className="mt-3 text-[clamp(1.9rem,4vw,3.1rem)] font-light tracking-[-0.045em]">AUCTION CASE CENTER</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/45">Pusat riwayat keikutsertaan lelang, hasil menang atau kalah, catatan deposit, dan tindak lanjut Admin.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/auctions/settlement" className="border border-[#D7B76A] bg-[#D7B76A] px-5 py-3 text-[9px] font-semibold tracking-widest text-[#151719] hover:bg-transparent hover:text-[#D7B76A]">DATA PELUNASAN</Link>
            <Link href="/account/auction-deposits#deposit-history" className="border border-white/20 px-5 py-3 text-[9px] tracking-widest text-white/70 hover:border-[#D7B76A] hover:text-[#D7B76A]">RIWAYAT DEPOSIT</Link>
            <Link href="/auctions/returns" className="border border-white/20 px-5 py-3 text-[9px] tracking-widest text-white/70 hover:border-[#D7B76A] hover:text-[#D7B76A]">PENGEMBALIAN DEPOSIT</Link>
            <Link href="/account/concierge" className="border border-white/20 px-5 py-3 text-[9px] tracking-widest text-white/70 hover:border-[#D7B76A] hover:text-[#D7B76A]">CHAT DENGAN ADMIN</Link>
          </div>
        </header>

        {error && <div className="mb-5 border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300">{error}</div>}

        {loading ? <div className="animate-pulse space-y-4"><div className="grid gap-3 sm:grid-cols-4">{[1,2,3,4].map((i) => <div key={i} className="h-24 bg-white/5" />)}</div><div className="h-64 bg-white/5" /></div> : <>
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["LELANG DIMENANGKAN", counts.winner, "text-[#D7B76A]"],
              ["LELANG TIDAK DIMENANGKAN", counts.lost, "text-red-300"],
              ["RIWAYAT DEPOSIT", counts.deposits, "text-white"],
              ["TINDAK LANJUT ADMIN", counts.cases, "text-white"],
            ].map(([label, value, color]) => <div key={String(label)} className="border border-white/10 bg-[#202326] p-5"><p className="text-[8px] tracking-[0.2em] text-white/40">{label}</p><p className={"mt-3 text-3xl font-light " + color}>{value}</p></div>)}
          </section>

          <section className="mt-8">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
              <div><p className="text-[9px] tracking-[0.25em] text-[#D7B76A]">ACCOUNT RECORDS</p><h2 className="mt-2 text-xl font-light">RIWAYAT & TINDAK LANJUT</h2></div>
              <Link href="/auctions" className="text-[9px] tracking-widest text-[#D7B76A] hover:text-white">JELAJAHI LELANG →</Link>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {[
                ["all", "SEMUA"], ["winner", "WINNER"], ["lost", "LOSE"], ["deposits", "RIWAYAT DEPOSIT"], ["cases", "POST-SALE CASE"],
              ].map(([key, label]) => <button key={key} onClick={() => setFilter(key)} className={"border px-4 py-3 text-[8px] tracking-[0.14em] transition " + (filter === key ? "border-[#D7B76A] bg-[#D7B76A] text-[#151719]" : "border-white/10 text-white/50 hover:border-[#D7B76A]/50 hover:text-[#D7B76A]")}>{label}</button>)}
            </div>
          </section>

          {(filter === "all" || filter === "winner" || filter === "lost") && <section className="mt-7">
            <div className="mb-4 flex items-center justify-between"><h3 className="text-[10px] tracking-[0.2em] text-white/65">AUCTION HISTORY</h3><span className="text-[9px] text-white/30">{visibleAuctions.length} LELANG</span></div>
            {visibleAuctions.length === 0 ? <div className="border border-white/10 bg-[#202326] p-8 text-center text-xs text-white/40">Belum ada riwayat lelang untuk kategori ini.</div> : <div className="space-y-3">
              {visibleAuctions.map((auction) => <article key={auction.id} className="border border-white/10 bg-[#202326] p-5 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><p className="text-[8px] tracking-[0.2em] text-[#D7B76A]">AUCTION RECORD · {auction.id.slice(0,8).toUpperCase()}</p><h4 className="mt-2 text-lg font-light">{vehicleName(auction.vehicle)}</h4><p className="mt-1 text-[9px] text-white/35">{date(auction.start_at)} – {date(auction.end_at)}</p></div>
                  <span className={"border px-3 py-2 text-[8px] tracking-widest " + (auction.outcome === "winner" ? "border-[#D7B76A]/50 text-[#D7B76A]" : auction.outcome === "lost" ? "border-red-300/30 text-red-300" : "border-white/15 text-white/55")}>{outcomeLabel(auction.outcome)}</span>
                </div>
                <div className="mt-5 grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-3">
                  <div><p className="text-[8px] tracking-widest text-white/35">PENAWARAN TERTINGGI</p><p className="mt-2 text-sm text-[#D7B76A]">{auction.highest_bid ? money(auction.highest_bid) : "Belum ada penawaran"}</p></div>
                  <div><p className="text-[8px] tracking-widest text-white/35">JUMLAH PENAWARAN ANDA</p><p className="mt-2 text-sm">{auction.own_bid_count}</p></div>
                  <div><p className="text-[8px] tracking-widest text-white/35">HASIL LELANG</p><p className="mt-2 text-sm">{auction.outcome === "winner" ? "Anda memenangkan lelang" : auction.outcome === "lost" ? "Penawaran peserta lain lebih tinggi" : auction.outcome === "no_winner" ? "Belum ada pemenang" : auction.outcome === "active" ? "Lelang masih berlangsung" : "Menunggu penetapan hasil"}</p></div>
                </div>
                {auction.own_bids?.length > 0 && <details className="mt-4 border-t border-white/10 pt-4"><summary className="cursor-pointer text-[8px] tracking-widest text-[#D7B76A]">LIHAT RIWAYAT BID ANDA ({auction.own_bids.length})</summary><div className="mt-3 space-y-2">{auction.own_bids.map((bid) => <div key={bid.id} className="flex justify-between gap-3 text-xs"><span>{money(bid.amount)}</span><span className="text-white/35">{date(bid.created_at)}</span></div>)}</div></details>}
                <div className="mt-4 flex flex-wrap gap-3"><Link href={"/auctions/" + auction.id} className="text-[8px] tracking-widest text-[#D7B76A] hover:text-white">DETAIL LELANG →</Link>{auction.outcome === "winner" && <Link href="/auctions/settlement" className="text-[8px] tracking-widest text-[#D7B76A] hover:text-white">TINDAK LANJUT PEMENANG →</Link>}{auction.outcome === "lost" && <Link href="/account/auction-deposits#deposit-history" className="text-[8px] tracking-widest text-white/55 hover:text-[#D7B76A]">PERIKSA RIWAYAT DEPOSIT →</Link>}</div>
              </article>)}
            </div>}
          </section>}

          {(filter === "all" || filter === "deposits") && <section className="mt-8">
            <div className="mb-4 flex items-center justify-between"><h3 className="text-[10px] tracking-[0.2em] text-white/65">DEPOSIT HISTORY</h3><span className="text-[9px] text-white/30">{visibleDeposits.length} CATATAN</span></div>
            {visibleDeposits.length === 0 ? <div className="border border-white/10 bg-[#202326] p-8 text-center text-xs text-white/40">Belum ada riwayat deposit.</div> : <div className="space-y-3">{visibleDeposits.map((deposit) => <article key={deposit.id} className="border border-white/10 bg-[#202326] p-5 md:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[8px] tracking-widest text-[#D7B76A]">DEPOSIT · {deposit.id.slice(0,8).toUpperCase()}</p><h4 className="mt-2 text-base font-light">{vehicleName(deposit.auction?.vehicle)}</h4><p className="mt-1 text-[9px] text-white/35">{date(deposit.created_at)}</p></div><div className="sm:text-right"><p className="text-sm text-[#D7B76A]">{money(deposit.amount)}</p><span className="mt-2 inline-flex border border-white/15 px-3 py-2 text-[8px] tracking-wider text-white/60">{depositLabels[deposit.status] || deposit.status.toUpperCase()}</span></div></div>
              <div className="mt-4 grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-2"><p className="text-[10px] text-white/45">HASIL LELANG: <span className={deposit.auction?.outcome === "winner" ? "text-[#D7B76A]" : deposit.auction?.outcome === "lost" ? "text-red-300" : "text-white/70"}>{deposit.auction ? outcomeLabel(deposit.auction.outcome) : "Belum tersedia"}</span></p><p className="text-[10px] text-white/45">STATUS ADMINISTRASI: <span className="text-white/70">{deposit.auction?.outcome === "lost" && deposit.status === "verified" ? "Menunggu pembaruan pengembalian" : deposit.status === "refunded" ? "Status pengembalian tercatat" : deposit.status === "refund_pending" ? "Pengembalian menunggu" : depositLabels[deposit.status] || deposit.status}</span></p></div>
              {deposit.payment_note && <p className="mt-3 border-l border-[#D7B76A]/40 pl-3 text-[10px] leading-6 text-white/40">{deposit.payment_note}</p>}
            </article>)}</div>}
            <p className="mt-4 text-[9px] leading-5 text-white/30">Catatan deposit hanya menampilkan status administrasi akun; halaman ini tidak memproses pembayaran atau pengembalian dana.</p>
          </section>}

          {(filter === "all" || filter === "cases") && <section className="mt-8">
            <div className="mb-4 flex items-center justify-between"><h3 className="text-[10px] tracking-[0.2em] text-white/65">POST-SALE CASES & CONVERSATION</h3><span className="text-[9px] text-white/30">{visibleCases.length} CASE</span></div>
            {visibleCases.length === 0 ? <div className="border border-white/10 bg-[#202326] p-8 text-center text-xs text-white/40">Belum ada tindak lanjut yang dibuat Admin.</div> : <div className="space-y-5">{visibleCases.map((item) => <article key={item.id} className="border border-white/10 bg-[#202326] p-5 md:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4"><div><p className="text-[8px] tracking-widest text-[#D7B76A]">{item.outcome === "winner" ? "WINNER FOLLOW-UP" : "DEPOSIT RETURN FOLLOW-UP"}</p><h4 className="mt-2 text-lg font-light">{vehicleName(item.auction?.vehicle)}</h4><p className="mt-1 text-[9px] text-white/30">Case {item.id.slice(0,8).toUpperCase()}</p></div><span className="border border-[#D7B76A]/30 px-3 py-2 text-[8px] text-[#D7B76A]">{stageLabels[item.stage] || item.stage}</span></div>
              <p className="mt-4 text-[8px] tracking-widest text-white/35">CATATAN ADMIN</p><p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-white/65">{item.admin_note || "Belum ada catatan tambahan."}</p><p className="mt-2 text-[9px] text-white/30">Diperbarui: {date(item.updated_at)}</p>
              <div className="mt-5 border-t border-white/10 pt-4"><p className="text-[8px] tracking-widest text-white/40">PESAN ADMIN & CUSTOMER</p><div className="mt-3 max-h-72 space-y-2 overflow-y-auto">{item.messages.map((message) => <div key={message.id} className={"max-w-[90%] p-3 " + (message.sender_type === "customer" ? "ml-auto bg-[#34302a]" : "border border-white/10 bg-[#171a1c]")}><p className="text-[8px] tracking-wider text-[#D7B76A]">{message.sender_type === "customer" ? "ANDA" : "PRESTIGE CROWN"}</p><p className="mt-1 whitespace-pre-wrap text-xs leading-6 text-white/75">{message.message}</p><p className="mt-1 text-[8px] text-white/30">{date(message.created_at)}</p></div>)}</div><div className="mt-3 flex gap-2"><textarea value={drafts[item.id] || ""} onChange={(e) => setDrafts((v) => ({ ...v, [item.id]: e.target.value }))} rows={2} maxLength={3000} placeholder="Tulis pertanyaan atau konfirmasi untuk Admin..." className="min-w-0 flex-1 border border-white/10 bg-[#171a1c] p-3 text-xs text-white outline-none focus:border-[#D7B76A]/50" /><button type="button" disabled={sending === item.id || !(drafts[item.id] || "").trim()} onClick={() => void send(item.id)} className="self-end bg-[#D7B76A] px-4 py-3 text-[8px] tracking-widest text-[#151719] disabled:opacity-40">{sending === item.id ? "..." : "KIRIM"}</button></div></div>
              <div className="mt-5 border-t border-white/10 pt-4"><p className="text-[8px] tracking-widest text-white/40">RIWAYAT PERUBAHAN</p><div className="mt-3 space-y-3">{item.history.map((h) => <div key={h.id} className="border-l border-[#D7B76A]/40 pl-3"><p className="text-xs text-[#D7B76A]">{stageLabels[h.stage] || h.stage}</p><p className="mt-1 text-[9px] text-white/35">{date(h.created_at)}</p>{h.admin_note && <p className="mt-1 whitespace-pre-wrap text-xs text-white/55">{h.admin_note}</p>}</div>)}</div></div>
            </article>)}</div>}
          </section>}
        </>}
      </div>
    </main>
  );
}
