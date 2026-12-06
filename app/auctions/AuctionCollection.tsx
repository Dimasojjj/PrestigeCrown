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
  if (Number.isNaN(date.getTime())) return "Schedule pending";
  return new Intl.DateTimeFormat("en-US", {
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
    <article
      className={`pc-card flex flex-col overflow-hidden ${featured ? "xl:col-span-2" : ""}`}
    >
      <Link href={`/auctions/${auction.id}`} className="pc-image-frame relative block aspect-[16/10]">
        {auction.vehicle.image ? (
          <img
            src={auction.vehicle.image}
            alt={`${auction.vehicle.brand} ${auction.vehicle.name}`}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-[#1A2129] text-xs font-semibold text-[#B5BEC7]">
            Prestige Crown
          </div>
        )}

        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-1 text-xs font-semibold ${
              auction.status === "live"
                ? "bg-[#B92B27] text-[#F7F7F4]"
                : auction.status === "ended"
                  ? "bg-[#4E565E] text-[#F7F7F4]"
                  : "bg-[#C5A66A] text-[#202527]"
            }`}
          >
            {auction.status === "live" && (
              <span className="h-1.5 w-1.5 rounded-full bg-white" aria-hidden="true" />
            )}
            {auction.status === "live"
              ? "Live"
              : auction.status === "ended"
                ? "Ended"
                : "Upcoming"}
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#8B6E3F]">
              {auction.vehicle.brand} · {auction.vehicle.year}
            </span>
            <span className="pc-mono text-[#4E565E]">
              Lot {auction.id.slice(0, 8).toUpperCase()}
            </span>
          </div>

          <h3 className="pc-display mt-2 text-xl font-bold text-[#111519] sm:text-2xl">
            <Link href={`/auctions/${auction.id}`} className="hover:text-[#8B6E3F]">
              {auction.vehicle.name}
            </Link>
          </h3>

          <p className="mt-1 text-xs text-[#4E565E]">
            {auction.vehicle.transmission || "Transmission not recorded"}
            {auction.vehicle.mileage != null
              ? ` · ${Number(auction.vehicle.mileage).toLocaleString("en-US")} km`
              : ""}
          </p>

          <dl className="mt-5 grid grid-cols-2 gap-4 border-y border-[#111519]/12 py-4 text-sm">
            <div>
              <dt className="text-xs text-[#4E565E]">
                {hasCurrentBid ? "Current bid" : "Starting bid"}
              </dt>
              <dd className="pc-numeric mt-1 font-bold text-[#111519]">
                {formatRupiah(hasCurrentBid ? auction.current_bid : auction.starting_bid)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#4E565E]">Bid increment</dt>
              <dd className="pc-numeric mt-1 font-semibold text-[#111519]">
                {formatRupiah(auction.bid_increment)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#4E565E]">
              {auction.status === "ended"
                ? "Ended"
                : auction.status === "live"
                  ? "Ends at"
                  : "Starts at"}
            </p>
            <p className="pc-numeric text-xs font-semibold text-[#111519]">
              {formatDate(eventDate)}
            </p>
          </div>
          <Link href={`/auctions/${auction.id}`} className="pc-btn pc-btn-signal">
            {auction.status === "ended" ? "View result" : "Enter auction room"}
          </Link>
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
    { id: "live", label: "Live", count: counts.live },
    { id: "upcoming", label: "Upcoming", count: counts.upcoming },
    { id: "past", label: "Ended", count: counts.past },
  ];

  return (
    <section id="auction-list" className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 sm:py-16 lg:px-10">
      <div className="flex flex-col justify-between gap-4 border-b border-[#111519]/14 pb-6 md:flex-row md:items-end">
        <div>
          <h2 className="pc-display text-3xl font-bold text-[#111519] sm:text-4xl">
            Auction Lots
          </h2>
          <p className="mt-2 max-w-xl text-sm text-[#4E565E]">
            Browse active, scheduled, and completed auction listings.
          </p>
        </div>
        <p className="pc-numeric text-sm font-semibold text-[#4E565E]">
          Total lots: <strong className="text-[#111519]">{auctions.length}</strong>
        </p>
      </div>

      <div
        className="mt-6 flex gap-2 border-b border-[#111519]/14 pb-3"
        role="tablist"
        aria-label="Auction categories"
      >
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
              className={`inline-flex min-h-11 items-center gap-2 rounded-[2px] border px-4 text-xs font-semibold transition-colors ${
                selected
                  ? "border-[#C5A66A] bg-[#C5A66A] text-[#202527]"
                  : "border-[#111519]/15 bg-[#FFFFFF] text-[#111519] hover:border-[#C5A66A]"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`pc-numeric rounded-[2px] px-1.5 py-0.5 text-xs ${
                  selected ? "bg-[#202527]/10 text-[#202527]" : "bg-[#E6E4DD] text-[#111519]"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      <div id="auction-tab-panel" role="tabpanel" aria-labelledby={`auction-tab-${activeTab}`}>
        <AnimatePresence initial={false} mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0.08 : 0.18 }}
          >
            {errorMessage ? (
              <div className="my-8 rounded-[4px] border border-[#B42824]/30 bg-white px-5 py-12 text-center">
                <p className="text-sm font-medium text-[#B42824]">{errorMessage}</p>
                <p className="mt-2 text-xs text-[#4E565E]">Please reload the page to try again.</p>
              </div>
            ) : filteredAuctions.length === 0 ? (
              <div className="my-8 rounded-[4px] border border-[#111519]/15 bg-[#FFFFFF] px-5 py-14 text-center">
                <h3 className="pc-display text-2xl font-bold text-[#111519]">
                  {activeTab === "live"
                    ? "No live auctions right now"
                    : activeTab === "upcoming"
                      ? "No upcoming auctions scheduled"
                      : "No completed auctions yet"}
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#4E565E]">
                  {activeTab === "live"
                    ? "Check the Upcoming tab for scheduled lots or browse the showroom Collection."
                    : activeTab === "upcoming"
                      ? "New auction schedules are published here once configured."
                      : "Completed auction lots and outcomes will appear here."}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  {activeTab !== "upcoming" && counts.upcoming > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("upcoming")}
                      className="pc-btn pc-btn-outline-light"
                    >
                      View upcoming ({counts.upcoming})
                    </button>
                  )}
                  <Link href="/shop" className="pc-btn pc-btn-signal">
                    Browse Collection
                  </Link>
                </div>
              </div>
            ) : (
              <div className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {filteredAuctions.map((auction, index) => (
                  <AuctionCard
                    key={auction.id}
                    auction={auction}
                    featured={index === 0 && filteredAuctions.length > 2}
                  />
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
