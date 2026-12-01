"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Bid = {
  id: string;
  auction_id: string;
  bidder_display_name: string;
  amount: number | string;
  created_at: string;
};
type Auction = {
  id: string;
  vehicle_id: string;
  status: string;
  starting_bid: number | string;
  bid_increment: number | string;
  start_at: string;
  end_at: string;
  result_status: string | null;
  winner_bid_id: string | null;
  ended_at: string | null;
  vehicle: { id: string; name: string; brand: string; year: number | string; image: string | null } | null;
  bids: Bid[];
};
type Tab = "live" | "scheduled" | "history";

const rupiah = (value: number | string) => new Intl.NumberFormat("id-ID", {
  style: "currency", currency: "IDR", maximumFractionDigits: 0,
}).format(Number(value) || 0);
const date = (value: string) => new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta",
}).format(new Date(value));

function Skeleton() {
  return <div className="mt-7 grid gap-4">{[1,2,3].map((n) => <div key={n} className="animate-pulse rounded-xl border border-white/10 bg-[#101416] p-6"><div className="h-4 w-44 rounded bg-white/10"/><div className="mt-5 h-8 w-56 rounded bg-white/10"/><div className="mt-6 h-20 rounded bg-white/5"/></div>)}</div>;
}

export default function BidMonitoringClient() {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [tab, setTab] = useState<Tab>("live");
  const [selectedAuctionId, setSelectedAuctionId] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(0);

  const load = useCallback(async () => {
    setError("");
    // Refresh indicator is cleared when the request completes.
    try {
      const response = await fetch("/api/admin/auctions/bids", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Gagal memuat data monitoring.");
      setAuctions(Array.isArray(result.auctions) ? result.auctions : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- auction monitoring state is updated after the asynchronous request.
    void load();
  }, [load]);

  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(clock);
  }, []);

  const categorized = useMemo(() => {
    const live: Auction[] = [], scheduled: Auction[] = [], history: Auction[] = [];
    for (const auction of auctions) {
      const start = new Date(auction.start_at).getTime();
      const end = new Date(auction.end_at).getTime();
      if (auction.status === "ended" || (auction.status === "live" && end <= now)) history.push(auction);
      else if (auction.status === "scheduled" || start > now) scheduled.push(auction);
      else live.push(auction);
    }
    return { live, scheduled, history };
  }, [auctions, now]);

  const visibleAuctions = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return categorized[tab].filter((auction) => {
      if (!keyword) return true;
      return [auction.vehicle?.name, auction.vehicle?.brand, auction.id].some((value) => String(value ?? "").toLowerCase().includes(keyword));
    });
  }, [categorized, tab, search]);

  const selectedAuction = visibleAuctions.find((auction) => auction.id === selectedAuctionId) ?? null;
  const allBids = visibleAuctions.flatMap((auction) => auction.bids);
  const highestOverall = allBids.reduce((max, bid) => Math.max(max, Number(bid.amount) || 0), 0);

  function switchTab(next: Tab) {
    setTab(next);
    setSelectedAuctionId("");
  }

  return <div>
    <div className="grid gap-4 sm:grid-cols-3">
      {[
        { label: "LELANG BERLANGSUNG", value: categorized.live.length },
        { label: "LELANG TERJADWAL", value: categorized.scheduled.length },
        { label: "RIWAYAT LELANG", value: categorized.history.length },
      ].map((item) => <div key={item.label} className="rounded-xl border border-white/10 bg-[#101416] p-5 transition hover:border-[#C5A66A]/40"><p className="text-[9px] tracking-[.18em] text-white/40">{item.label}</p><p className="mt-3 text-3xl font-light text-[#C5A66A]">{loading ? "—" : item.value}</p></div>)}
    </div>

    <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
      <div><p className="text-[9px] tracking-[.22em] text-[#C5A66A]">AUCTION OPERATIONS</p><h2 className="mt-2 text-xl font-light">Monitoring per Lelang</h2><p className="mt-1 text-xs text-white/35">Pilih satu lelang untuk melihat posisi penawaran dan aktivitasnya secara terpisah.</p></div>
      <button onClick={() => void load()} disabled={refreshing} className="rounded-full border border-white/15 px-5 py-3 text-[9px] tracking-widest text-white/70 transition hover:border-[#C5A66A] hover:text-[#C5A66A] disabled:opacity-40">{refreshing ? "MEMPERBARUI..." : "↻ PERBARUI DATA"}</button>
    </div>

    <div className="mt-6 flex flex-wrap gap-2 border-b border-white/10 pb-4">
      {([
        ["live", "SEDANG BERLANGSUNG", categorized.live.length],
        ["scheduled", "TERJADWAL", categorized.scheduled.length],
        ["history", "RIWAYAT / SELESAI", categorized.history.length],
      ] as const).map(([key, label, count]) => <button key={key} onClick={() => switchTab(key)} className={tab === key ? "border border-[#C5A66A]/50 bg-[#C5A66A]/10 px-4 py-3 text-[9px] tracking-widest text-[#C5A66A]" : "border border-white/10 px-4 py-3 text-[9px] tracking-widest text-white/45 transition hover:border-white/25 hover:text-white"}>{label} <span className="ml-2 opacity-60">{count}</span></button>)}
    </div>

    <div className="mt-5 flex flex-col gap-3 sm:flex-row">
      <input value={search} onChange={(event) => { setSearch(event.target.value); setSelectedAuctionId(""); }} placeholder="Cari kendaraan atau ID lelang..." className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#101416] px-4 py-3 text-sm text-white outline-none placeholder:text-white/25 focus:border-[#C5A66A]/50"/>
      {selectedAuction && <button onClick={() => setSelectedAuctionId("")} className="border border-white/15 px-4 py-3 text-[9px] tracking-widest text-white/60 hover:text-[#C5A66A]">← SEMUA LELANG</button>}
    </div>

    {error && <div className="mt-5 border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">{error}<button onClick={() => void load()} className="ml-3 underline">Coba lagi</button></div>}

    {loading ? <Skeleton/> : selectedAuction ? (() => {
      const sorted = [...selectedAuction.bids].sort((a,b) => Number(b.amount)-Number(a.amount) || new Date(b.created_at).getTime()-new Date(a.created_at).getTime());
      const top = sorted[0];
      return <section className="mt-7 rounded-xl border border-[#C5A66A]/25 bg-[#101416] p-5 sm:p-7">
        <button onClick={() => setSelectedAuctionId("")} className="text-[9px] tracking-widest text-[#C5A66A]">← KEMBALI KE DAFTAR LELANG</button>
        <div className="mt-5 flex flex-col gap-5 sm:flex-row">
          {selectedAuction.vehicle?.image && <img src={selectedAuction.vehicle.image} alt={selectedAuction.vehicle.name} className="h-36 w-full object-cover sm:w-56"/>}
          <div className="min-w-0 flex-1"><p className="text-[9px] tracking-[.2em] text-[#C5A66A]">{selectedAuction.vehicle?.brand ?? "PRESTIGE CROWN"} · {selectedAuction.vehicle?.year ?? "—"}</p><h3 className="mt-2 text-2xl font-light">{selectedAuction.vehicle?.name ?? "Kendaraan"}</h3><p className="mt-2 break-all text-[9px] text-white/30">ID: {selectedAuction.id}</p><p className="mt-3 text-[10px] text-white/45">{date(selectedAuction.start_at)} — {date(selectedAuction.end_at)}</p></div>
          <div className="sm:text-right"><p className="text-[9px] tracking-widest text-white/35">PENAWARAN TERTINGGI</p><p className="mt-2 text-xl text-[#C5A66A]">{top ? rupiah(top.amount) : "Belum ada penawaran"}</p><p className="mt-2 text-[10px] text-white/40">{sorted.length} aktivitas tercatat</p></div>
        </div>
        <div className="mt-7 flex flex-wrap gap-3"><span className="border border-white/10 px-3 py-2 text-[9px] tracking-widest text-white/60">STATUS: {selectedAuction.status.toUpperCase()}</span><span className="border border-white/10 px-3 py-2 text-[9px] tracking-widest text-white/60">INCREMENT: {rupiah(selectedAuction.bid_increment)}</span></div>
        <div className="mt-7 border-t border-white/10 pt-5"><div className="flex items-center justify-between gap-3"><h4 className="text-sm tracking-wide">URUTAN PENAWARAN</h4><span className="text-[9px] text-white/35">{sorted.length} BID</span></div>
          {sorted.length === 0 ? <p className="py-12 text-center text-sm text-white/35">Belum ada penawaran pada lelang ini.</p> : <div className="mt-4 divide-y divide-white/5">{sorted.map((bid,index) => <div key={bid.id} className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center"><div><p className="text-sm text-white/85">{bid.bidder_display_name || "Peserta"}</p><p className="mt-1 text-[10px] text-white/35">{date(bid.created_at)}</p></div><div className="sm:text-right"><p className="text-base text-[#C5A66A]">{rupiah(bid.amount)}</p><p className="mt-1 text-[8px] tracking-widest text-white/35">{index === 0 ? "TERTINGGI SAAT INI" : `URUTAN ${index+1}`}</p></div></div>)}</div>}
        </div>
        <p className="mt-5 border-t border-white/10 pt-4 text-[9px] leading-5 text-white/30">Data ini menampilkan catatan penawaran yang tersimpan pada sistem. Tidak ada transaksi atau kewajiban pembayaran yang diproses dari halaman monitoring.</p>
      </section>;
    })() : visibleAuctions.length === 0 ? <div className="mt-7 rounded-xl border border-white/10 bg-[#101416] px-6 py-16 text-center"><p className="text-sm tracking-widest text-[#C5A66A]">TIDAK ADA LELANG PADA TAB INI</p><p className="mt-2 text-xs text-white/35">Lelang yang sesuai akan muncul di sini.</p></div> : <div className="mt-6 grid gap-4 xl:grid-cols-2">
      {visibleAuctions.map((auction) => {
        const top = [...auction.bids].sort((a,b) => Number(b.amount)-Number(a.amount) || new Date(b.created_at).getTime()-new Date(a.created_at).getTime())[0];
        return <button key={auction.id} onClick={() => setSelectedAuctionId(auction.id)} className="group rounded-xl border border-white/10 bg-[#101416] p-5 text-left transition duration-300 hover:-translate-y-0.5 hover:border-[#C5A66A]/45 hover:bg-[#101416]">
          <div className="flex gap-4">{auction.vehicle?.image ? <img src={auction.vehicle.image} alt="" className="h-20 w-28 shrink-0 object-cover"/> : <div className="flex h-20 w-28 shrink-0 items-center justify-center bg-white/5 text-xl text-[#C5A66A]">♛</div>}<div className="min-w-0 flex-1"><p className="text-[9px] tracking-widest text-[#C5A66A]">{auction.vehicle?.brand ?? "PRESTIGE CROWN"}</p><h3 className="mt-2 truncate text-base font-light text-white">{auction.vehicle?.name ?? "Kendaraan"}</h3><p className="mt-2 text-[9px] text-white/30">{auction.bids.length} PENAWARAN</p></div><span className="h-fit border border-white/10 px-2 py-1 text-[8px] tracking-widest text-white/55">{auction.status.toUpperCase()}</span></div>
          <div className="mt-5 grid grid-cols-2 gap-4 border-t border-white/10 pt-4"><div><p className="text-[8px] tracking-widest text-white/35">PENAWARAN TERTINGGI</p><p className="mt-2 text-sm text-[#C5A66A]">{top ? rupiah(top.amount) : "Belum ada"}</p></div><div><p className="text-[8px] tracking-widest text-white/35">WAKTU BERAKHIR</p><p className="mt-2 text-xs text-white/65">{date(auction.end_at)}</p></div></div>
          <p className="mt-4 text-[9px] tracking-widest text-[#C5A66A] transition group-hover:text-white">BUKA MONITORING LELANG →</p>
        </button>;
      })}
    </div>}

    {!loading && <p className="mt-6 text-[9px] text-white/25">Menampilkan {visibleAuctions.length} lelang pada tab ini · maksimum 200 lelang dan 2.000 catatan penawaran terbaru.</p>}
  </div>;
}
