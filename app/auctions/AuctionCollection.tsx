"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

type Auction = {
  id: string;
  starting_bid: number;
  current_bid: number;
  bid_increment: number;
  start_at: string;
  end_at: string;
  status: "scheduled" | "live" | "ended";
  vehicle: {
    id: string;
    slug: string;
    name: string;
    brand: string;
    category: string | null;
    year: number;
    image: string | null;
    mileage: number | null;
    transmission: string | null;
  };
};

type Tab = "live" | "upcoming" | "past";

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Jadwal belum tersedia";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function AuctionCard({ auction, featured = false }: { auction: Auction; featured?: boolean }) {
  const reduceMotion = useReducedMotion();
  const hasCurrentBid = auction.current_bid > auction.starting_bid;
  const eventDate = auction.status === "scheduled" ? auction.start_at : auction.end_at;

  return (
    <motion.article
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      whileHover={reduceMotion ? undefined : { y: -3 }}
      transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
      className={`group min-w-0 overflow-hidden border border-white/10 bg-[#16181D] transition-[border-color,box-shadow] duration-300 hover:border-[#c8a96e]/55 hover:shadow-[0_22px_55px_rgba(0,0,0,0.28)] ${featured ? "xl:col-span-2" : ""}`}
    >
      <Link href={`/auctions/${auction.id}`} className="block">
        <div className={`relative overflow-hidden bg-[#22252C] ${featured ? "aspect-[16/9] sm:aspect-[2/1]" : "aspect-[16/10]"}`}>
          {auction.vehicle.image ? (
            <img
              src={auction.vehicle.image}
              alt={auction.vehicle.name}
              loading="lazy"
              className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.035]"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-[#22252C] text-[9px] font-semibold tracking-[0.2em] text-white/45">
              PRESTIGE CROWN
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />
          <span className={`absolute left-4 top-4 inline-flex items-center gap-2 px-3 py-2 text-[8px] font-semibold tracking-[0.16em] ${auction.status === "live" ? "bg-[#8c3027] text-white" : auction.status === "ended" ? "bg-black/60 text-white" : "bg-[#22252C] text-[#E4D1A5]"}`}>
            {auction.status === "live" && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />}
            {auction.status === "live" ? "SEDANG BERLANGSUNG" : auction.status === "ended" ? "SELESAI" : "AKAN DATANG"}
          </span>
          <span className="absolute bottom-4 left-4 text-[8px] tracking-[0.2em] text-white/75">
            {auction.vehicle.brand.toUpperCase()} / {auction.vehicle.year}
          </span>
        </div>
      </Link>

      <div className={`p-5 sm:p-6 ${featured ? "sm:p-7" : ""}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[8px] tracking-[0.24em] text-[#C8A96E]">LOT / {auction.id.slice(0, 8).toUpperCase()}</p>
            <h3 className={`mt-2 font-light leading-tight tracking-[-0.035em] text-[#F3F0E8] ${featured ? "text-2xl sm:text-3xl" : "text-xl"}`}>
              {auction.vehicle.name}
            </h3>
            <p className="mt-2 text-[10px] text-[#A8ADB7]">
              {auction.vehicle.transmission ? auction.vehicle.transmission : "Detail transmisi belum tersedia"}
              {auction.vehicle.mileage != null ? ` · ${Number(auction.vehicle.mileage).toLocaleString("id-ID")} km` : ""}
            </p>
          </div>
          <span className="border border-white/10 px-2.5 py-1.5 text-[8px] tracking-[0.12em] text-white/55">
            {auction.status === "ended" ? "HASIL" : auction.status === "live" ? "PENAWARAN" : "JADWAL"}
          </span>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 border-y border-white/10 py-4">
          <div className="min-w-0">
            <p className="text-[8px] tracking-[0.15em] text-[#A8ADB7]">{hasCurrentBid ? "PENAWARAN SAAT INI" : "HARGA PEMBUKA"}</p>
            <p className="mt-2 break-words text-sm font-medium text-[#E4D1A5] sm:text-base">{formatRupiah(hasCurrentBid ? auction.current_bid : auction.starting_bid)}</p>
          </div>
          <div className="min-w-0">
            <p className="text-[8px] tracking-[0.15em] text-[#A8ADB7]">KELIPATAN PENAWARAN</p>
            <p className="mt-2 break-words text-sm text-[#F3F0E8] sm:text-base">{formatRupiah(auction.bid_increment)}</p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[8px] tracking-[0.15em] text-[#A8ADB7]">
              {auction.status === "ended" ? "SELESAI PADA" : auction.status === "live" ? "PENAWARAN BERAKHIR" : "PENAWARAN DIBUKA"}
            </p>
            <p className="mt-1.5 text-[11px] text-white/70">{formatDate(eventDate)}</p>
          </div>
          <span className="inline-flex min-h-10 items-center gap-4 border border-white/30 px-4 py-3 text-[8px] font-semibold tracking-[0.15em] text-white/75 transition group-hover:border-white/30 group-hover:bg-[#C8A96E] group-hover:text-[#0D0E11]">
            {auction.status === "ended" ? "LIHAT HASIL" : "LIHAT LOT"}
            <span aria-hidden="true">↗</span>
          </span>
        </div>
      </div>
    </motion.article>
  );
}

export default function AuctionCollection({
  auctions,
  errorMessage,
}: {
  auctions: Auction[];
  errorMessage: string;
}) {
  const [activeTab, setActiveTab] = useState<Tab>("live");
  const reduceMotion = useReducedMotion();

  const counts = useMemo(
    () => ({
      live: auctions.filter((auction) => auction.status === "live").length,
      upcoming: auctions.filter((auction) => auction.status === "scheduled").length,
      past: auctions.filter((auction) => auction.status === "ended").length,
    }),
    [auctions]
  );

  const filteredAuctions = useMemo(
    () =>
      auctions.filter((auction) =>
        activeTab === "live"
          ? auction.status === "live"
          : activeTab === "upcoming"
            ? auction.status === "scheduled"
            : auction.status === "ended"
      ),
    [auctions, activeTab]
  );

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "live", label: "SEDANG BERLANGSUNG", count: counts.live },
    { id: "upcoming", label: "AKAN DATANG", count: counts.upcoming },
    { id: "past", label: "SELESAI", count: counts.past },
  ];

  return (
    <section id="auction-list" className="mx-auto max-w-[1440px] px-5 py-14 sm:px-8 sm:py-20 lg:px-14 lg:py-24">
      <div className="grid gap-6 border-b border-white/10 pb-7 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <p className="text-[8px] font-semibold tracking-[0.28em] text-[#C8A96E]">LELANG PRESTIGE CROWN</p>
          <h2 className="mt-3 max-w-2xl text-3xl font-light leading-tight tracking-[-0.045em] sm:text-4xl lg:text-5xl">
            Proses penawaran yang <span className="italic text-[#C8A96E]">jelas.</span>
          </h2>
          <p className="mt-3 max-w-xl text-xs leading-6 text-white/55 sm:text-sm">
            Jelajahi kendaraan pilihan, pahami jadwal dan ketentuan setiap lot, lalu ikuti proses penawaran secara transparan.
          </p>
        </div>
        <div className="flex items-center gap-3 md:pb-1">
          <span className="text-3xl font-light tabular-nums text-white/75">{String(auctions.length).padStart(2, "0")}</span>
          <span className="max-w-20 text-[8px] leading-4 tracking-[0.16em] text-[#A8ADB7]">TOTAL LOT LELANG</span>
        </div>
      </div>

      <div className="mt-8 flex gap-1 overflow-x-auto border-b border-white/10" role="tablist" aria-label="Kategori lelang">
        {tabs.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`auction-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls="auction-tab-panel"
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex min-h-12 shrink-0 items-center gap-2.5 px-3 py-3 text-[8px] font-semibold tracking-[0.13em] transition sm:px-5 sm:text-[9px] ${selected ? "text-[#E4D1A5]" : "text-[#A8ADB7] hover:text-[#F3F0E8]"}`}
            >
              {tab.label}
              <span className={`min-w-5 rounded-full px-1.5 py-1 text-center text-[8px] tabular-nums ${selected ? "bg-[#22252C] text-[#E4D1A5]" : "bg-white/10 text-white/55"}`}>{tab.count}</span>
              {selected && (
                <motion.span
                  layoutId="auction-active-tab-indicator"
                  transition={reduceMotion ? { duration: 0.01 } : { type: "spring", duration: 0.4, bounce: 0 }}
                  className="absolute inset-x-3 -bottom-px h-0.5 bg-[#C8A96E] sm:inset-x-5"
                />
              )}
            </button>
          );
        })}
      </div>

      <div id="auction-tab-panel" role="tabpanel" aria-labelledby={`auction-tab-${activeTab}`} className="min-h-[260px]">
        <AnimatePresence initial={false} mode="wait">
          <motion.div
            key={activeTab}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -5 }}
            transition={{ duration: reduceMotion ? 0.12 : 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
        {errorMessage ? (
          <div className="my-8 border border-red-300/20 bg-red-950/20 px-5 py-12 text-center">
            <p className="text-sm text-[#8c3027]">{errorMessage}</p>
            <p className="mt-2 text-xs text-[#A8ADB7]">Silakan muat ulang halaman beberapa saat lagi.</p>
          </div>
        ) : filteredAuctions.length === 0 ? (
          <div className="my-8 border border-dashed border-white/15 px-5 py-16 text-center sm:py-20">
            <p className="text-[8px] tracking-[0.28em] text-[#C8A96E]">PRESTIGE CROWN / AUCTION HOUSE</p>
            <h3 className="mt-4 text-2xl font-light tracking-[-0.035em]">
              {activeTab === "live" ? "Belum ada lelang berlangsung." : activeTab === "upcoming" ? "Jadwal lelang berikutnya sedang disiapkan." : "Belum ada riwayat lelang."}
            </h3>
            <p className="mx-auto mt-3 max-w-md text-xs leading-6 text-[#A8ADB7]">
              {activeTab === "live" ? "Belum ada penawaran yang sedang berlangsung. Lihat jadwal mendatang untuk mengetahui agenda berikutnya." : activeTab === "upcoming" ? "Jadwal lelang berikutnya akan ditampilkan setelah diumumkan." : "Riwayat lot yang telah selesai akan tersedia di bagian ini."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {activeTab !== "upcoming" && counts.upcoming > 0 && (
                <button type="button" onClick={() => setActiveTab("upcoming")} className="min-h-11 border border-white/30 px-5 py-3 text-[8px] font-semibold tracking-[0.14em] transition hover:bg-[#C8A96E] hover:text-[#0D0E11]">LIHAT JADWAL</button>
              )}
              {activeTab === "past" && counts.live > 0 && (
                <button type="button" onClick={() => setActiveTab("live")} className="min-h-11 border border-white/30 px-5 py-3 text-[8px] font-semibold tracking-[0.14em] transition hover:bg-[#C8A96E] hover:text-[#0D0E11]">LIHAT LELANG AKTIF</button>
              )}
              <Link href="/shop" className="inline-flex min-h-11 items-center bg-[#C8A96E] px-5 py-3 text-[8px] font-semibold tracking-[0.14em] text-[#0D0E11] transition hover:bg-[#E4D1A5]">JELAJAHI KOLEKSI ↗</Link>
            </div>
          </div>
        ) : (
          <div className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filteredAuctions.map((auction, index) => (
              <AuctionCard key={auction.id} auction={auction} featured={index === 0 && filteredAuctions.length > 2} />
            ))}
          </div>
        )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
