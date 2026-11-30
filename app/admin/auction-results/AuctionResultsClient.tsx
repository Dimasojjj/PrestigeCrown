"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Participant = {
  bidder_id: string;
  bidder_display_name: string;
  highest_bid: number;
  bid_count: number;
  last_bid_at: string;
  outcome: "winner" | "lost" | "no_winner" | "pending";
};

type AuctionResult = {
  id: string;
  result_status: string | null;
  winner_bid_id: string | null;
  ended_at: string | null;
  start_at: string;
  end_at: string;
  vehicle: { name: string; brand: string; year: number; image: string | null } | null;
  winner: { bidder_id: string; bidder_display_name: string; amount: number; created_at: string } | null;
  participants: Participant[];
};

type Tab = "winner" | "lost" | "no_winner" | "all";

function rupiah(value: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value || 0);
}

function date(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(value));
}

export default function AuctionResultsClient() {
  const [auctions, setAuctions] = useState<AuctionResult[]>([]);
  const [tab, setTab] = useState<Tab>("winner");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (silent = false) => {
    if (silent) {
      await Promise.resolve();
      setRefreshing(true);
    }
    try {
      const response = await fetch("/api/admin/auction-results", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Gagal memuat hasil lelang.");
      setAuctions(result.auctions ?? []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- results state is updated after the asynchronous request.
    void load();
  }, [load]);

  const counts = useMemo(() => ({
    winner: auctions.filter((auction) => auction.participants.some((p) => p.outcome === "winner")).length,
    lost: auctions.filter((auction) => auction.participants.some((p) => p.outcome === "lost")).length,
    no_winner: auctions.filter((auction) => auction.result_status === "reserve_not_met" || auction.result_status === "no_bids").length,
    all: auctions.length,
  }), [auctions]);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return auctions.map((auction) => ({
      ...auction,
      participants: auction.participants.filter((participant) => {
        const inTab = tab === "all" || participant.outcome === tab;
        const searchable = [participant.bidder_display_name, auction.vehicle?.name, auction.vehicle?.brand, auction.id].join(" ").toLowerCase();
        return inTab && searchable.includes(query);
      }),
    })).filter((auction) => {
      if (tab === "no_winner") return auction.result_status === "reserve_not_met" || auction.result_status === "no_bids";
      return auction.participants.length > 0;
    });
  }, [auctions, search, tab]);

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "winner", label: "WINNER", count: counts.winner },
    { id: "lost", label: "NOT WON", count: counts.lost },
    { id: "no_winner", label: "NO WINNER", count: counts.no_winner },
    { id: "all", label: "ALL RESULTS", count: counts.all },
  ];

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "LELANG BERHASIL MENENTUKAN PEMENANG", value: counts.winner },
          { label: "LELANG DENGAN PESERTA KALAH", value: counts.lost },
          { label: "LELANG TANPA PEMENANG", value: counts.no_winner },
          { label: "TOTAL LELANG BERAKHIR", value: counts.all },
        ].map((item) => <div key={item.label} className="border border-[#dedbd3] bg-white p-5"><p className="text-[8px] tracking-[0.16em] text-[#85867f]">{item.label}</p><p className="mt-4 text-3xl font-light text-[#806a3d]">{item.value}</p></div>)}
      </div>

      <section className="border border-[#dedbd3] bg-white">
        <div className="flex flex-col justify-between gap-4 border-b border-[#e8e7e2] p-5 md:flex-row md:items-end md:p-7">
          <div><p className="text-[9px] tracking-[0.25em] text-[#9b8252]">RESULT MANAGEMENT</p><h2 className="mt-2 text-xl font-light">Participant outcomes by auction</h2><p className="mt-2 text-xs text-[#85867f]">Setiap kartu menampilkan kendaraan dan peserta yang terkait dengan hasil akhir lelang.</p></div>
          <button type="button" onClick={() => void load(true)} disabled={refreshing} className="border border-[#dedbd3] px-5 py-3 text-[9px] tracking-[0.16em] transition hover:border-[#b3975c] hover:text-[#806a3d] disabled:opacity-50">{refreshing ? "REFRESHING..." : "REFRESH DATA"}</button>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-[#e8e7e2] p-4 md:px-7">
          {tabs.map((item) => <button key={item.id} onClick={() => setTab(item.id)} className={`border px-4 py-3 text-[9px] tracking-[0.13em] transition ${tab === item.id ? "border-[#171817] bg-[#171817] text-white" : "border-[#dedbd3] text-[#777873] hover:border-[#b3975c]"}`}>{item.label} <span className="ml-2 opacity-65">{item.count}</span></button>)}
        </div>

        <div className="border-b border-[#e8e7e2] p-4 md:px-7">
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari kendaraan atau nama peserta..." className="w-full border border-[#dedbd3] bg-[#faf9f6] px-4 py-3 text-xs outline-none focus:border-[#b3975c]" />
        </div>

        {error && <div className="m-5 border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
        {loading ? (
          <div className="animate-pulse space-y-4 p-5">{[1,2,3].map((i) => <div key={i} className="h-36 bg-[#f1f0ec]" />)}</div>
        ) : visible.length === 0 ? (
          <div className="px-5 py-16 text-center"><p className="text-sm text-[#777873]">Belum ada hasil pada kategori ini.</p></div>
        ) : (
          <div className="divide-y divide-[#e8e7e2]">
            {visible.map((auction) => (
              <article key={auction.id} className="p-5 md:p-7">
                <div className="flex flex-col gap-5 border-b border-[#eeede8] pb-5 md:flex-row md:items-center">
                  {auction.vehicle?.image ? <img src={auction.vehicle.image} alt={auction.vehicle.name} className="h-24 w-36 object-cover" /> : <div className="flex h-24 w-36 items-center justify-center bg-[#f1f0ec] text-3xl text-[#b3975c]">♛</div>}
                  <div className="min-w-0 flex-1"><p className="text-[8px] tracking-[0.2em] text-[#9b8252]">{auction.vehicle?.brand ?? "PRESTIGE CROWN"} · {auction.vehicle?.year ?? "—"}</p><h3 className="mt-2 text-lg font-medium">{auction.vehicle?.name ?? "Kendaraan tidak tersedia"}</h3><p className="mt-2 text-[9px] text-[#999a94]">Auction ID: {auction.id}</p><p className="mt-1 text-[9px] text-[#999a94]">Berakhir: {date(auction.ended_at || auction.end_at)}</p></div>
                  <div className="md:text-right"><p className="text-[8px] tracking-[0.18em] text-[#999a94]">HASIL AKHIR</p><p className="mt-2 text-xs font-semibold text-[#806a3d]">{auction.result_status === "winner_selected" ? "WINNER SELECTED" : auction.result_status === "reserve_not_met" ? "RESERVE NOT MET" : auction.result_status === "no_bids" ? "NO BIDS" : "RESULT PENDING"}</p>{auction.winner && <p className="mt-2 text-xs text-[#806a3d]">{rupiah(auction.winner.amount)}</p>}</div>
                </div>

                {tab === "no_winner" ? (
                  <div className="mt-5 border border-[#dedbd3] bg-[#faf9f6] p-4"><p className="text-[9px] tracking-[0.15em] text-[#806a3d]">NO WINNER</p><p className="mt-2 text-xs text-[#777873]">{auction.result_status === "reserve_not_met" ? "Harga cadangan tidak tercapai." : "Tidak ada penawaran yang tercatat."}</p></div>
                ) : auction.participants.length === 0 ? (
                  <p className="mt-5 text-xs text-[#999a94]">Tidak ada peserta untuk filter ini.</p>
                ) : (
                  <div className="mt-5 grid gap-3 md:grid-cols-2">
                    {auction.participants.map((participant) => (
                      <div key={participant.bidder_id} className={`border p-4 ${participant.outcome === "winner" ? "border-[#c5a46d]/50 bg-[#fbf7ed]" : participant.outcome === "lost" ? "border-red-200 bg-red-50/60" : "border-[#dedbd3] bg-[#faf9f6]"}`}>
                        <div className="flex items-start justify-between gap-3"><div><p className="text-[8px] tracking-[0.15em] text-[#999a94]">PESERTA</p><p className="mt-2 text-sm font-medium">{participant.bidder_display_name}</p></div><span className={`border px-2 py-1 text-[8px] tracking-wider ${participant.outcome === "winner" ? "border-[#c5a46d]/50 text-[#806a3d]" : participant.outcome === "lost" ? "border-red-200 text-red-700" : "border-[#dedbd3] text-[#777873]"}`}>{participant.outcome === "winner" ? "THE WINNER" : participant.outcome === "lost" ? "NOT WON" : participant.outcome === "no_winner" ? "NO WINNER" : "PENDING"}</span></div>
                        <div className="mt-4 grid grid-cols-2 gap-3"><div><p className="text-[8px] tracking-[0.12em] text-[#999a94]">PENAWARAN TERTINGGI</p><p className="mt-1 text-sm font-semibold text-[#806a3d]">{rupiah(participant.highest_bid)}</p></div><div><p className="text-[8px] tracking-[0.12em] text-[#999a94]">JUMLAH BID</p><p className="mt-1 text-sm">{participant.bid_count}</p></div></div>
                        <p className="mt-3 text-[9px] text-[#999a94]">Penawaran terakhir: {date(participant.last_bid_at)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
      <p className="text-[10px] leading-6 text-[#85867f]">Halaman ini merupakan tampilan hasil dan riwayat penawaran. Status yang ditampilkan tidak menjalankan pembayaran atau pengembalian dana.</p>
    </div>
  );
}
