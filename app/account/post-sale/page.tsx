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
  winner_review: "Winner review", settlement_followup: "Settlement follow-up",
  payment_review: "Payment record review", handover_followup: "Handover preparation",
  handover_recorded: "Handover recorded", result_review: "Result review",
  deposit_review: "Deposit record review", return_followup: "Return follow-up",
  return_status_recorded: "Return status recorded", administration_complete: "Administration complete",
};
const depositLabels: Record<string, string> = {
  pending: "Awaiting submission", payment_submitted: "Awaiting review", verified: "Approved",
  refund_pending: "Return pending", refunded: "Return recorded", rejected: "Ditolak",
};
const money = (v: number | null | undefined) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(v) || 0);
const date = (v: string) => new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(v));
const vehicleName = (v: Vehicle | undefined) => v ? [v.brand, v.name, v.year].filter(Boolean).join(" ") : "Auction vehicle";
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
      if (!response.ok || !result.success) throw new Error(result.message || "Unable to load auction data.");
      setData({ cases: result.cases || [], auctionHistory: result.auctionHistory || [], depositHistory: result.depositHistory || [] });
      setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load data."); }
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
      if (!response.ok || !result.success) throw new Error(result.message || "Unable to send your message.");
      setDrafts((v) => ({ ...v, [caseId]: "" }));
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to send your message."); }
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
    <main className="min-h-screen overflow-x-clip bg-[#F4F6FA] px-5 py-8 text-[#172033] sm:px-7 sm:py-10 lg:px-10 lg:py-12">
      <div className="mx-auto max-w-7xl">
        <Link href="/auctions/account" className="text-[9px] tracking-[0.25em] text-[#946B24] transition hover:text-[#172033]">← MY ACCOUNT</Link>
        <header className="mb-9 mt-8">
          <p className="text-[9px] tracking-[0.32em] text-[#946B24]">PRESTIGE CROWN / CUSTOMER AREA</p>
          <h1 className="mt-3 text-[clamp(1.9rem,4vw,3.1rem)] font-light tracking-[-0.045em]">AUCTION CASE CENTER</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[#667085]">Your auction participation history, results, deposit records, and follow-up with the Prestige Crown team.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/auctions/settlement" className="border border-[#2457C5] bg-[#2457C5] px-5 py-3 text-[9px] font-semibold tracking-widest text-white hover:bg-transparent hover:text-[#946B24]">SETTLEMENT DETAILS</Link>
            <Link href="/account/auction-deposits#deposit-history" className="border border-[#DCE2EC] px-5 py-3 text-[9px] tracking-widest text-[#344054] hover:border-[#2457C5] hover:text-[#946B24]">DEPOSIT HISTORY</Link>
            <Link href="/auctions/returns" className="border border-[#DCE2EC] px-5 py-3 text-[9px] tracking-widest text-[#344054] hover:border-[#2457C5] hover:text-[#946B24]">DEPOSIT RETURN</Link>
            <Link href="/account/concierge" className="border border-[#DCE2EC] px-5 py-3 text-[9px] tracking-widest text-[#344054] hover:border-[#2457C5] hover:text-[#946B24]">CONTACT CONCIERGE</Link>
          </div>
        </header>

        {error && <div className="mb-5 border border-[#FDA29B] bg-[#FEF3F2] p-4 text-sm text-[#B42318]">{error}</div>}

        {loading ? <div className="animate-pulse space-y-4"><div className="grid gap-3 sm:grid-cols-4">{[1,2,3,4].map((i) => <div key={i} className="h-24 bg-[#E9EEF5]" />)}</div><div className="h-64 bg-[#E9EEF5]" /></div> : <>
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["LELANG DIMENANGKAN", counts.winner, "text-[#946B24]"],
              ["LELANG TIDAK DIMENANGKAN", counts.lost, "text-[#B42318]"],
              ["DEPOSIT HISTORY", counts.deposits, "text-[#172033]"],
              ["ADMIN FOLLOW-UP", counts.cases, "text-[#172033]"],
            ].map(([label, value, color]) => <div key={String(label)} className="border border-[#E5EAF1] bg-white p-5"><p className="text-[8px] tracking-[0.2em] text-[#667085]">{label}</p><p className={"mt-3 text-3xl font-light " + color}>{value}</p></div>)}
          </section>

          <section className="mt-8">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5EAF1] pb-4">
              <div><p className="text-[9px] tracking-[0.25em] text-[#946B24]">ACCOUNT RECORDS</p><h2 className="mt-2 text-xl font-light">HISTORY & FOLLOW-UP</h2></div>
              <Link href="/auctions" className="text-[9px] tracking-widest text-[#946B24] hover:text-[#172033]">EXPLORE AUCTIONS →</Link>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {[
                ["all", "SEMUA"], ["winner", "WINNER"], ["lost", "LOSE"], ["deposits", "DEPOSIT HISTORY"], ["cases", "POST-SALE CASE"],
              ].map(([key, label]) => <button key={key} onClick={() => setFilter(key)} className={"border px-4 py-3 text-[8px] tracking-[0.14em] transition " + (filter === key ? "border-[#2457C5] bg-[#2457C5] text-white" : "border-[#E5EAF1] text-[#667085] hover:border-[#2457C5]/50 hover:text-[#946B24]")}>{label}</button>)}
            </div>
          </section>

          {(filter === "all" || filter === "winner" || filter === "lost") && <section className="mt-7">
            <div className="mb-4 flex items-center justify-between"><h3 className="text-[10px] tracking-[0.2em] text-[#475467]">AUCTION HISTORY</h3><span className="text-[9px] text-[#7A8496]">{visibleAuctions.length} LELANG</span></div>
            {visibleAuctions.length === 0 ? <div className="border border-[#E5EAF1] bg-white p-8 text-center text-xs text-[#667085]">No auction records found for this filter.</div> : <div className="space-y-3">
              {visibleAuctions.map((auction) => <article key={auction.id} className="border border-[#E5EAF1] bg-white p-5 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><p className="text-[8px] tracking-[0.2em] text-[#946B24]">AUCTION RECORD · {auction.id.slice(0,8).toUpperCase()}</p><h4 className="mt-2 text-lg font-light">{vehicleName(auction.vehicle)}</h4><p className="mt-1 text-[9px] text-[#7A8496]">{date(auction.start_at)} – {date(auction.end_at)}</p></div>
                  <span className={"border px-3 py-2 text-[8px] tracking-widest " + (auction.outcome === "winner" ? "border-[#2457C5]/50 text-[#946B24]" : auction.outcome === "lost" ? "border-red-300/30 text-[#B42318]" : "border-[#DCE2EC] text-[#667085]")}>{outcomeLabel(auction.outcome)}</span>
                </div>
                <div className="mt-5 grid gap-3 border-t border-[#E5EAF1] pt-4 sm:grid-cols-3">
                  <div><p className="text-[8px] tracking-widest text-[#7A8496]">PENAWARAN TERTINGGI</p><p className="mt-2 text-sm text-[#946B24]">{auction.highest_bid ? money(auction.highest_bid) : "Belum ada penawaran"}</p></div>
                  <div><p className="text-[8px] tracking-widest text-[#7A8496]">JUMLAH PENAWARAN ANDA</p><p className="mt-2 text-sm">{auction.own_bid_count}</p></div>
                  <div><p className="text-[8px] tracking-widest text-[#7A8496]">HASIL LELANG</p><p className="mt-2 text-sm">{auction.outcome === "winner" ? "You won this auction" : auction.outcome === "lost" ? "Another participant placed a higher bid" : auction.outcome === "no_winner" ? "No winner recorded" : auction.outcome === "active" ? "Auction is still active" : "Awaiting final result"}</p></div>
                </div>
                {auction.own_bids?.length > 0 && <details className="mt-4 border-t border-[#E5EAF1] pt-4"><summary className="cursor-pointer text-[8px] tracking-widest text-[#946B24]">VIEW YOUR BID HISTORY ({auction.own_bids.length})</summary><div className="mt-3 space-y-2">{auction.own_bids.map((bid) => <div key={bid.id} className="flex justify-between gap-3 text-xs"><span>{money(bid.amount)}</span><span className="text-[#7A8496]">{date(bid.created_at)}</span></div>)}</div></details>}
                <div className="mt-4 flex flex-wrap gap-3"><Link href={"/auctions/" + auction.id} className="text-[8px] tracking-widest text-[#946B24] hover:text-[#172033]">AUCTION DETAILS →</Link>{auction.outcome === "winner" && <Link href="/auctions/settlement" className="text-[8px] tracking-widest text-[#946B24] hover:text-[#172033]">WINNER FOLLOW-UP →</Link>}{auction.outcome === "lost" && <Link href="/account/auction-deposits#deposit-history" className="text-[8px] tracking-widest text-[#667085] hover:text-[#946B24]">PERIKSA DEPOSIT HISTORY →</Link>}</div>
              </article>)}
            </div>}
          </section>}

          {(filter === "all" || filter === "deposits") && <section className="mt-8">
            <div className="mb-4 flex items-center justify-between"><h3 className="text-[10px] tracking-[0.2em] text-[#475467]">DEPOSIT HISTORY</h3><span className="text-[9px] text-[#7A8496]">{visibleDeposits.length} CATATAN</span></div>
            {visibleDeposits.length === 0 ? <div className="border border-[#E5EAF1] bg-white p-8 text-center text-xs text-[#667085]">Belum ada riwayat deposit.</div> : <div className="space-y-3">{visibleDeposits.map((deposit) => <article key={deposit.id} className="border border-[#E5EAF1] bg-white p-5 md:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[8px] tracking-widest text-[#946B24]">DEPOSIT · {deposit.id.slice(0,8).toUpperCase()}</p><h4 className="mt-2 text-base font-light">{vehicleName(deposit.auction?.vehicle)}</h4><p className="mt-1 text-[9px] text-[#7A8496]">{date(deposit.created_at)}</p></div><div className="sm:text-right"><p className="text-sm text-[#946B24]">{money(deposit.amount)}</p><span className="mt-2 inline-flex border border-[#DCE2EC] px-3 py-2 text-[8px] tracking-wider text-[#475467]">{depositLabels[deposit.status] || deposit.status.toUpperCase()}</span></div></div>
              <div className="mt-4 grid gap-3 border-t border-[#E5EAF1] pt-4 sm:grid-cols-2"><p className="text-[10px] text-[#667085]">HASIL LELANG: <span className={deposit.auction?.outcome === "winner" ? "text-[#946B24]" : deposit.auction?.outcome === "lost" ? "text-[#B42318]" : "text-[#344054]"}>{deposit.auction ? outcomeLabel(deposit.auction.outcome) : "Not available"}</span></p><p className="text-[10px] text-[#667085]">STATUS ADMINISTRASI: <span className="text-[#344054]">{deposit.auction?.outcome === "lost" && deposit.status === "verified" ? "Awaiting update pengembalian" : deposit.status === "refunded" ? "Return status recorded" : deposit.status === "refund_pending" ? "Return pending" : depositLabels[deposit.status] || deposit.status}</span></p></div>
              {deposit.payment_note && <p className="mt-3 border-l border-[#2457C5]/40 pl-3 text-[10px] leading-6 text-[#667085]">{deposit.payment_note}</p>}
            </article>)}</div>}
            <p className="mt-4 text-[9px] leading-5 text-[#7A8496]">Catatan deposit hanya menampilkan status administrasi akun; halaman ini tidak memproses pembayaran atau pengembalian dana.</p>
          </section>}

          {(filter === "all" || filter === "cases") && <section className="mt-8">
            <div className="mb-4 flex items-center justify-between"><h3 className="text-[10px] tracking-[0.2em] text-[#475467]">POST-SALE CASES & CONVERSATION</h3><span className="text-[9px] text-[#7A8496]">{visibleCases.length} CASE</span></div>
            {visibleCases.length === 0 ? <div className="border border-[#E5EAF1] bg-white p-8 text-center text-xs text-[#667085]">No follow-up cases have been created yet.</div> : <div className="space-y-5">{visibleCases.map((item) => <article key={item.id} className="border border-[#E5EAF1] bg-white p-5 md:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E5EAF1] pb-4"><div><p className="text-[8px] tracking-widest text-[#946B24]">{item.outcome === "winner" ? "WINNER FOLLOW-UP" : "DEPOSIT RETURN FOLLOW-UP"}</p><h4 className="mt-2 text-lg font-light">{vehicleName(item.auction?.vehicle)}</h4><p className="mt-1 text-[9px] text-[#7A8496]">Case {item.id.slice(0,8).toUpperCase()}</p></div><span className="border border-[#2457C5]/30 px-3 py-2 text-[8px] text-[#946B24]">{stageLabels[item.stage] || item.stage}</span></div>
              <p className="mt-4 text-[8px] tracking-widest text-[#7A8496]">TEAM NOTES</p><p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-[#475467]">{item.admin_note || "Belum ada catatan tambahan."}</p><p className="mt-2 text-[9px] text-[#7A8496]">Diperbarui: {date(item.updated_at)}</p>
              <div className="mt-5 border-t border-[#E5EAF1] pt-4"><p className="text-[8px] tracking-widest text-[#667085]">CONVERSATION</p><div className="mt-3 max-h-72 space-y-2 overflow-y-auto">{item.messages.map((message) => <div key={message.id} className={"max-w-[90%] p-3 " + (message.sender_type === "customer" ? "ml-auto bg-[#EEF2F8]" : "border border-[#E5EAF1] bg-[#F8FAFC]")}><p className="text-[8px] tracking-wider text-[#946B24]">{message.sender_type === "customer" ? "ANDA" : "PRESTIGE CROWN"}</p><p className="mt-1 whitespace-pre-wrap text-xs leading-6 text-[#344054]">{message.message}</p><p className="mt-1 text-[8px] text-[#7A8496]">{date(message.created_at)}</p></div>)}</div><div className="mt-3 flex gap-2"><textarea value={drafts[item.id] || ""} onChange={(e) => setDrafts((v) => ({ ...v, [item.id]: e.target.value }))} rows={2} maxLength={3000} placeholder="Write a question or confirmation for the team..." className="min-w-0 flex-1 border border-[#E5EAF1] bg-[#F8FAFC] p-3 text-xs text-[#172033] outline-none focus:border-[#2457C5]/50" /><button type="button" disabled={sending === item.id || !(drafts[item.id] || "").trim()} onClick={() => void send(item.id)} className="self-end bg-[#2457C5] px-4 py-3 text-[8px] tracking-widest text-white disabled:opacity-40">{sending === item.id ? "..." : "SEND"}</button></div></div>
              <div className="mt-5 border-t border-[#E5EAF1] pt-4"><p className="text-[8px] tracking-widest text-[#667085]">STATUS HISTORY</p><div className="mt-3 space-y-3">{item.history.map((h) => <div key={h.id} className="border-l border-[#2457C5]/40 pl-3"><p className="text-xs text-[#946B24]">{stageLabels[h.stage] || h.stage}</p><p className="mt-1 text-[9px] text-[#7A8496]">{date(h.created_at)}</p>{h.admin_note && <p className="mt-1 whitespace-pre-wrap text-xs text-[#667085]">{h.admin_note}</p>}</div>)}</div></div>
            </article>)}</div>}
          </section>}
        </>}
      </div>
    </main>
  );
}
