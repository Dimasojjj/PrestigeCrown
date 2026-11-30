"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

type Bid = {
  id: string;
  auction_id: string;
  amount: number;
  bidder_display_name: string;
  created_at: string;
};

type Auction = {
  id: string;
  vehicle_id: string;
  status: string;
  start_at: string;
  end_at: string;
  starting_bid: number;
  bid_increment: number;
  result_status: string | null;
  winner_bid_id: string | null;
  vehicle: { id: string; name: string; brand: string } | null;
};

function rupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function date(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

export default function AuctionActivityPage() {
  const [bids, setBids] = useState<Bid[]>([]);
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadActivity = useCallback(async () => {
    // Initial loading state is provided by useState; avoid a synchronous effect update.
    

    try {
      const response = await fetch("/api/account/auction-activity", {
        cache: "no-store",
      });
      const result = await response.json();

      if (response.status === 401) {
        window.location.href = "/account/login?next=/account/auction-activity";
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal memuat aktivitas lelang.");
      }

      setBids(result.bids ?? []);
      setAuctions(result.auctions ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state updates occur after the asynchronous activity request.
    void loadActivity();
  }, [loadActivity]);

  const grouped = useMemo(() => {
    return auctions.map((auction) => ({
      auction,
      bids: bids.filter((bid) => bid.auction_id === auction.id),
    }));
  }, [auctions, bids]);

  return (
    <main className="relative min-h-screen overflow-x-clip bg-[#101416] px-5 pb-16 pt-8 text-[#F4F2EC] sm:px-8 sm:pb-20 sm:pt-10 lg:px-14">
      <div className="pointer-events-none absolute -right-28 -top-20 h-80 w-80 rounded-full border border-[#D7B76A]/10" />
      <div className="relative mx-auto max-w-[1200px]">
        <Link href="/auctions/account" className="text-[10px] tracking-[0.2em] text-[#D7B76A] transition hover:text-white">
          ← BACK TO AUCTION CENTER
        </Link>

        <header className="mt-8 grid gap-8 border-b border-white/10 pb-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <p className="text-[9px] tracking-[0.35em] text-[#D7B76A]">
            CUSTOMER AUCTION RECORD
          </p>
          <h1 className="mt-4 text-[clamp(2rem,5vw,4rem)] font-light leading-[1.02] tracking-[-0.045em]">
            MY AUCTION HISTORY
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/45">
            Catatan historis penawaran dan hasil lelang yang terkait dengan akun Anda.
          </p>
          <div className="mt-6 flex flex-wrap gap-6 lg:mt-0">
            <div>
              <p className="text-[9px] tracking-[0.2em] text-white/35">PENAWARAN TERCATAT</p>
              <p className="mt-2 text-2xl font-light text-[#D7B76A]">{bids.length}</p>
            </div>
            <div>
              <p className="text-[9px] tracking-[0.2em] text-white/35">LELANG DALAM RIWAYAT</p>
              <p className="mt-2 text-2xl font-light text-[#D7B76A]">{auctions.length}</p>
            </div>
          </div>
        </header>

        <div className="mt-6 border border-[#D7B76A]/20 bg-[#D7B76A]/[0.045] p-4 sm:p-5">
          <p className="text-[9px] font-semibold tracking-[0.2em] text-[#D7B76A]">READ-ONLY AUCTION HISTORY</p>
          <p className="mt-2 text-xs leading-6 text-white/50">
            Catatan ini merupakan riwayat yang sudah tersimpan. Pratinjau penawaran saat ini tidak dikirim, tidak disimpan, dan tidak mengikat.
          </p>
        </div>

        {error && (
          <div className="mt-7 border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300">
            {error}
            <button onClick={() => void loadActivity()} className="ml-3 underline">Coba lagi</button>
          </div>
        )}

        {loading ? (
          <div className="mt-8 space-y-5" aria-label="Memuat aktivitas lelang">
            {[1, 2, 3].map((item) => (
              <div key={item} className="animate-pulse border border-white/10 bg-[#202326] p-7">
                <div className="h-3 w-36 rounded bg-white/10" />
                <div className="mt-5 h-6 w-2/3 rounded bg-white/10" />
                <div className="mt-6 h-20 rounded bg-white/5" />
              </div>
            ))}
          </div>
        ) : grouped.length === 0 ? (
          <div className="mt-8 border border-white/10 bg-[#202326] px-6 py-16 text-center">
            <p className="text-lg font-light tracking-wider">BELUM ADA AKTIVITAS LELANG</p>
            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-white/40">
              Catatan lelang historis yang terkait dengan akun Anda akan tampil di halaman ini jika tersedia.
            </p>
            <Link href="/auctions" className="mt-7 inline-flex border border-[#D7B76A] px-7 py-4 text-[9px] tracking-[0.2em] text-[#D7B76A] transition hover:bg-[#D7B76A] hover:text-[#151719]">
              EXPLORE AUCTIONS
            </Link>
          </div>
        ) : (
          <div className="mt-7 space-y-4 sm:space-y-5">
            {grouped.map(({ auction, bids: auctionBids }) => {
              const won = auction.winner_bid_id
                ? auctionBids.some((bid) => bid.id === auction.winner_bid_id)
                : false;
              const highestOwnBid = auctionBids.reduce(
                (highest, bid) => Math.max(highest, bid.amount), 0
              );
              const lost = auction.status === "ended" && Boolean(auction.winner_bid_id) && !won;
              const reserveNotMet = auction.status === "ended" && auction.result_status === "reserve_not_met";

              return (
                <article key={auction.id} className="group border border-white/10 bg-[#191f21] p-5 transition duration-300 hover:border-[#D7B76A]/30 sm:p-7 lg:p-8">
                  <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-start">
                    <div>
                      <p className="text-[9px] tracking-[0.25em] text-[#D7B76A]">
                        {auction.vehicle?.brand || "PRESTIGE CROWN"}
                      </p>
                      <h2 className="mt-2 text-xl font-light tracking-wider">
                        {auction.vehicle?.name || "Vehicle auction"}
                      </h2>
                      <p className="mt-2 text-[10px] text-white/35">
                        Auction ID: {auction.id}
                      </p>
                    </div>
                    <span className={`w-fit border px-3 py-2 text-[9px] tracking-wider ${won ? "border-[#D7B76A]/40 bg-[#D7B76A]/10 text-[#D7B76A]" : lost ? "border-red-400/30 bg-red-400/10 text-red-300" : reserveNotMet ? "border-white/15 text-white/50" : auction.status === "ended" ? "border-white/15 text-white/45" : "border-emerald-400/20 text-emerald-300"}`}>
                      {won ? "THE WINNER" : lost ? "YOU DID NOT WIN" : reserveNotMet ? "HARGA CADANGAN BELUM TERCAPAI" : auction.status === "ended" ? "SELESAI" : auction.status.toUpperCase()}
                    </span>
                  </div>

                  <div className="grid gap-5 py-6 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <p className="text-[9px] tracking-[0.2em] text-white/35">TOTAL PENAWARAN</p>
                      <p className="mt-2 text-xl font-light">{auctionBids.length}</p>
                    </div>
                    <div>
                      <p className="text-[9px] tracking-[0.2em] text-white/35">PENAWARAN TERTINGGI ANDA</p>
                      <p className="mt-2 text-lg font-light text-[#D7B76A]">{rupiah(highestOwnBid)}</p>
                    </div>
                    <div>
                      <p className="text-[9px] tracking-[0.2em] text-white/35">PERIODE LELANG</p>
                      <p className="mt-2 text-xs text-white/65">{date(auction.start_at)}</p>
                      <p className="mt-1 text-xs text-white/40">s.d. {date(auction.end_at)}</p>
                    </div>
                  </div>

                  {won ? (
                    <div className="border-t border-[#D7B76A]/20 bg-[#D7B76A]/[0.07] px-5 py-5">
                      <p className="text-[9px] tracking-[0.2em] text-[#D7B76A]">TAHAP SELANJUTNYA</p>
                      <p className="mt-2 text-sm font-medium text-white">Lanjut ke menu pelunasan</p>
                      <p className="mt-2 text-xs leading-6 text-white/45">Buka halaman Pelunasan untuk melihat catatan hasil dan status tahap berikutnya.</p>
                      <div className="mt-4 flex flex-wrap gap-3">
                        <Link href={`/auctions/${auction.id}`} className="inline-flex border border-[#D7B76A]/60 px-4 py-3 text-[9px] tracking-[0.15em] text-[#D7B76A] transition hover:bg-[#D7B76A] hover:text-[#151719]">LIHAT HASIL LELANG →</Link>
                        <Link href="/auctions/settlement" className="inline-flex border border-[#D7B76A] bg-[#D7B76A] px-4 py-3 text-[9px] tracking-[0.15em] text-[#151719] transition hover:bg-transparent hover:text-[#D7B76A]">BUKA MENU PELUNASAN →</Link>
                      </div>
                    </div>
                  ) : lost ? (
                    <div className="border-t border-red-400/15 bg-red-400/[0.04] px-5 py-5">
                      <p className="text-[9px] tracking-[0.2em] text-red-300">TAHAP SELANJUTNYA</p>
                      <p className="mt-2 text-sm font-medium text-white">Lihat status deposit dan riwayat lelang</p>
                      <p className="mt-2 text-xs leading-6 text-white/45">Riwayat penawaran tetap tersimpan. Buka riwayat deposit untuk melihat catatan status pengembalian yang tersedia.</p>
                      <div className="mt-4 flex flex-wrap gap-3">
                        <Link href={`/auctions/${auction.id}`} className="inline-flex border border-white/20 px-4 py-3 text-[9px] tracking-[0.15em] text-white/70 transition hover:border-[#D7B76A] hover:text-[#D7B76A]">LIHAT HASIL LELANG</Link>
                        <Link href="/auctions/deposits#deposit-history" className="inline-flex border border-red-300/40 px-4 py-3 text-[9px] tracking-[0.15em] text-red-300 transition hover:bg-red-300 hover:text-[#151719]">LIHAT RIWAYAT DEPOSIT →</Link><Link href="/auctions" className="inline-flex border border-[#D7B76A]/60 px-4 py-3 text-[9px] tracking-[0.15em] text-[#D7B76A] transition hover:bg-[#D7B76A] hover:text-[#151719]">JELAJAHI LELANG</Link>
                      </div>
                    </div>
                  ) : reserveNotMet ? (
                    <div className="border-t border-white/10 px-5 py-5">
                      <p className="text-[9px] tracking-[0.2em] text-[#D7B76A]">TAHAP SELANJUTNYA</p>
                      <p className="mt-2 text-sm font-medium text-white">Menunggu pembaruan hasil</p>
                      <p className="mt-2 text-xs leading-6 text-white/45">Harga cadangan belum tercapai sehingga belum ada pemenang. Lihat riwayat deposit untuk memeriksa catatan status akun.</p>
                      <Link href="/auctions/deposits#deposit-history" className="mt-4 inline-flex border border-[#D7B76A]/60 px-4 py-3 text-[9px] tracking-[0.15em] text-[#D7B76A] transition hover:bg-[#D7B76A] hover:text-[#151719]">LIHAT RIWAYAT DEPOSIT →</Link>
                    </div>
                  ) : null}

                  <div className="border-t border-white/10 pt-5">
                    <p className="mb-4 text-[9px] tracking-[0.2em] text-white/35">RIWAYAT PENAWARAN ANDA</p>
                    <div className="space-y-3">
                      {auctionBids.map((bid) => (
                        <div key={bid.id} className="flex flex-col justify-between gap-1 border-b border-white/5 pb-3 last:border-0 sm:flex-row sm:items-center">
                          <span className="text-sm font-medium">{rupiah(bid.amount)}</span>
                          <span className="text-[10px] text-white/40">{date(bid.created_at)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Link href={`/auctions/${auction.id}`} className="mt-5 inline-flex text-[9px] tracking-[0.2em] text-[#D7B76A] transition hover:text-white">
                    VIEW AUCTION DETAILS →
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
