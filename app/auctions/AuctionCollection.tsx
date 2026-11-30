"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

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
  const hasCurrentBid = auction.current_bid > auction.starting_bid;
  const eventDate = auction.status === "scheduled" ? auction.start_at : auction.end_at;

  return (
    <article className={`group min-w-0 overflow-hidden border border-[#dedbd3] bg-white transition duration-500 hover:-translate-y-1 hover:border-[#b89a58]/60 hover:shadow-[0_24px_65px_rgba(30,29,25,0.10)] ${featured ? "xl:col-span-2" : ""}`}>
      <Link href={`/auctions/${auction.id}`} className="block">
        <div className={`relative overflow-hidden bg-[#e9e7e1] ${featured ? "aspect-[16/9] sm:aspect-[2/1]" : "aspect-[16/10]"}`}>
          {auction.vehicle.image ? (
            <img
              src={auction.vehicle.image}
              alt={auction.vehicle.name}
              loading="lazy"
              className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.035]"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-[radial-gradient(circle_at_50%_45%,#373b3a,#171a1a)] text-5xl font-light text-[#d7b76a]">
              ♛
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />
          <span className={`absolute left-4 top-4 inline-flex items-center gap-2 px-3 py-2 text-[8px] font-semibold tracking-[0.16em] ${auction.status === "live" ? "bg-[#8c3027] text-white" : auction.status === "ended" ? "bg-black/60 text-white" : "bg-[#171817] text-[#e0c99e]"}`}>
            {auction.status === "live" && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />}
            {auction.status === "live" ? "LIVE AUCTION" : auction.status === "ended" ? "COMPLETED" : "UPCOMING"}
          </span>
          <span className="absolute bottom-4 left-4 text-[8px] tracking-[0.2em] text-white/75">
            {auction.vehicle.brand.toUpperCase()} / {auction.vehicle.year}
          </span>
        </div>
      </Link>

      <div className={`p-5 sm:p-6 ${featured ? "sm:p-7" : ""}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[8px] tracking-[0.24em] text-[#9b8252]">LOT / {auction.id.slice(0, 8).toUpperCase()}</p>
            <h3 className={`mt-2 font-light leading-tight tracking-[-0.035em] text-[#20201e] ${featured ? "text-2xl sm:text-3xl" : "text-xl"}`}>
              {auction.vehicle.name}
            </h3>
            <p className="mt-2 text-[10px] text-[#85867f]">
              {auction.vehicle.transmission ? auction.vehicle.transmission : "Transmission details available"}
              {auction.vehicle.mileage != null ? ` · ${Number(auction.vehicle.mileage).toLocaleString("id-ID")} km` : ""}
            </p>
          </div>
          <span className="border border-[#e5e1d8] px-2.5 py-1.5 text-[8px] tracking-[0.12em] text-[#77776f]">
            {auction.status === "ended" ? "RESULT" : auction.status === "live" ? "BIDDING" : "SCHEDULE"}
          </span>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 border-y border-[#eeede8] py-4">
          <div className="min-w-0">
            <p className="text-[8px] tracking-[0.15em] text-[#999a94]">{hasCurrentBid ? "CURRENT BID" : "STARTING BID"}</p>
            <p className="mt-2 break-words text-sm font-medium text-[#806a3d] sm:text-base">{formatRupiah(hasCurrentBid ? auction.current_bid : auction.starting_bid)}</p>
          </div>
          <div className="min-w-0">
            <p className="text-[8px] tracking-[0.15em] text-[#999a94]">BID INCREMENT</p>
            <p className="mt-2 break-words text-sm text-[#292d31] sm:text-base">{formatRupiah(auction.bid_increment)}</p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[8px] tracking-[0.15em] text-[#999a94]">
              {auction.status === "ended" ? "CLOSED AT" : auction.status === "live" ? "BIDDING CLOSES" : "BIDDING OPENS"}
            </p>
            <p className="mt-1.5 text-[11px] text-[#454641]">{formatDate(eventDate)}</p>
          </div>
          <span className="inline-flex min-h-10 items-center gap-4 border border-[#242623] px-4 py-3 text-[8px] font-semibold tracking-[0.15em] text-[#242623] transition group-hover:border-[#242623] group-hover:bg-[#242623] group-hover:text-white">
            {auction.status === "ended" ? "VIEW RESULT" : "VIEW LOT"}
            <span aria-hidden="true">↗</span>
          </span>
        </div>
      </div>
    </article>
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
    { id: "live", label: "LIVE NOW", count: counts.live },
    { id: "upcoming", label: "COMING UP", count: counts.upcoming },
    { id: "past", label: "AUCTION ARCHIVE", count: counts.past },
  ];

  return (
    <section id="auction-list" className="mx-auto max-w-[1440px] px-5 py-14 sm:px-8 sm:py-20 lg:px-14 lg:py-24">
      <div className="grid gap-6 border-b border-[#dcd9d1] pb-7 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <p className="text-[8px] font-semibold tracking-[0.28em] text-[#9b8252]">THE PRESTIGE CROWN AUCTION HOUSE</p>
          <h2 className="mt-3 max-w-2xl text-3xl font-light leading-tight tracking-[-0.045em] sm:text-4xl lg:text-5xl">
            A considered way to <span className="italic text-[#9b8252]">acquire.</span>
          </h2>
          <p className="mt-3 max-w-xl text-xs leading-6 text-[#77776f] sm:text-sm">
            Jelajahi kendaraan pilihan, pahami jadwal dan ketentuan setiap lot, lalu ikuti proses penawaran secara transparan.
          </p>
        </div>
        <div className="flex items-center gap-3 md:pb-1">
          <span className="text-3xl font-light tabular-nums text-[#242623]">{String(auctions.length).padStart(2, "0")}</span>
          <span className="max-w-20 text-[8px] leading-4 tracking-[0.16em] text-[#85867f]">TOTAL AUCTION LOTS</span>
        </div>
      </div>

      <div className="mt-8 flex gap-1 overflow-x-auto border-b border-[#dcd9d1]" role="tablist" aria-label="Kategori lelang">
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
              className={`relative flex min-h-12 shrink-0 items-center gap-2.5 px-3 py-3 text-[8px] font-semibold tracking-[0.13em] transition sm:px-5 sm:text-[9px] ${selected ? "text-[#806a3d]" : "text-[#85867f] hover:text-[#20201e]"}`}
            >
              {tab.label}
              <span className={`min-w-5 rounded-full px-1.5 py-1 text-center text-[8px] tabular-nums ${selected ? "bg-[#171817] text-[#e0c99e]" : "bg-[#e7e4dc] text-[#77776f]"}`}>{tab.count}</span>
              {selected && <span className="absolute inset-x-3 -bottom-px h-0.5 bg-[#a78b55] sm:inset-x-5" />}
            </button>
          );
        })}
      </div>

      <div id="auction-tab-panel" role="tabpanel" aria-labelledby={`auction-tab-${activeTab}`} className="min-h-[260px]">
        {errorMessage ? (
          <div className="my-8 border border-[#e3c9c4] bg-[#fff8f6] px-5 py-12 text-center">
            <p className="text-sm text-[#8c3027]">{errorMessage}</p>
            <p className="mt-2 text-xs text-[#85867f]">Silakan muat ulang halaman beberapa saat lagi.</p>
          </div>
        ) : filteredAuctions.length === 0 ? (
          <div className="my-8 border border-dashed border-[#d6d1c6] px-5 py-16 text-center sm:py-20">
            <p className="text-[8px] tracking-[0.28em] text-[#9b8252]">PRESTIGE CROWN / AUCTION HOUSE</p>
            <h3 className="mt-4 text-2xl font-light tracking-[-0.035em]">
              {activeTab === "live" ? "No live lots at this moment." : activeTab === "upcoming" ? "The next collection is being prepared." : "The archive is not available yet."}
            </h3>
            <p className="mx-auto mt-3 max-w-md text-xs leading-6 text-[#85867f]">
              {activeTab === "live" ? "Belum ada penawaran yang sedang berlangsung. Lihat jadwal mendatang untuk mengetahui agenda berikutnya." : activeTab === "upcoming" ? "Jadwal lelang berikutnya akan ditampilkan setelah diumumkan." : "Riwayat lot yang telah selesai akan tersedia di bagian ini."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {activeTab !== "upcoming" && counts.upcoming > 0 && (
                <button type="button" onClick={() => setActiveTab("upcoming")} className="min-h-11 border border-[#242623] px-5 py-3 text-[8px] font-semibold tracking-[0.14em] transition hover:bg-[#242623] hover:text-white">VIEW UPCOMING</button>
              )}
              {activeTab === "past" && counts.live > 0 && (
                <button type="button" onClick={() => setActiveTab("live")} className="min-h-11 border border-[#242623] px-5 py-3 text-[8px] font-semibold tracking-[0.14em] transition hover:bg-[#242623] hover:text-white">VIEW LIVE LOTS</button>
              )}
              <Link href="/shop" className="inline-flex min-h-11 items-center bg-[#171817] px-5 py-3 text-[8px] font-semibold tracking-[0.14em] text-white transition hover:bg-[#806a3d]">EXPLORE COLLECTION ↗</Link>
            </div>
          </div>
        ) : (
          <div className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filteredAuctions.map((auction, index) => (
              <AuctionCard key={auction.id} auction={auction} featured={index === 0 && filteredAuctions.length > 2} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
