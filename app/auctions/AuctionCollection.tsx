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
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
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
    { id: "live", label: "LIVE AUCTIONS", count: counts.live },
    { id: "upcoming", label: "UPCOMING", count: counts.upcoming },
    { id: "past", label: "PAST AUCTIONS", count: counts.past },
  ];

  return (
    <section
      id="auction-list"
      className="mx-auto max-w-[1400px] px-5 py-16 sm:px-10 lg:px-16 lg:py-24"
    >
      <div className="flex flex-wrap items-end justify-between gap-5 border-b border-[#dcd9d1] pb-7">
        <div>
          <p className="text-[9px] tracking-[0.25em] text-[#9b8252]">
            THE AUCTION COLLECTION
          </p>
          <h2 className="mt-3 text-3xl font-light sm:text-4xl">
            Exceptional opportunities.
          </h2>
        </div>
        <p className="text-[9px] tracking-[0.15em] text-[#85867f]">
          {auctions.length} TOTAL AUCTIONS
        </p>
      </div>

      <div
        className="mt-8 grid grid-cols-3 border-b border-[#dcd9d1]"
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
              className={`relative flex min-h-16 items-center justify-center gap-2 px-2 py-4 text-center text-[8px] font-semibold tracking-[0.12em] transition sm:gap-3 sm:text-[10px] sm:tracking-[0.18em] ${
                selected
                  ? "text-[#806a3d]"
                  : "text-[#85867f] hover:text-[#20201e]"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-1 text-[8px] tabular-nums ${
                  selected
                    ? "bg-[#171817] text-[#e0c99e]"
                    : "bg-[#e7e4dc] text-[#77776f]"
                }`}
              >
                {tab.count}
              </span>
              {selected && (
                <span className="absolute -bottom-px left-0 h-0.5 w-full bg-[#a78b55]" />
              )}
            </button>
          );
        })}
      </div>

      <div
        id="auction-tab-panel"
        role="tabpanel"
        aria-labelledby={`auction-tab-${activeTab}`}
        className="min-h-[260px]"
      >
        {errorMessage ? (
          <div className="py-24 text-center">
            <p className="text-sm text-red-700">{errorMessage}</p>
            <p className="mt-3 text-xs text-[#85867f]">
              Please try again later.
            </p>
          </div>
        ) : filteredAuctions.length === 0 ? (
          <div className="py-24 text-center">
            <p className="text-3xl text-[#b3975c]">♛</p>
            <h3 className="mt-6 text-xl font-light">
              {activeTab === "live"
                ? "No live auctions at the moment."
                : activeTab === "upcoming"
                  ? "No upcoming auctions scheduled."
                  : "No past auction records yet."}
            </h3>
            <p className="mx-auto mt-3 max-w-md text-xs leading-6 text-[#85867f]">
              {activeTab === "live"
                ? "Explore upcoming opportunities or check back when our next auction begins."
                : activeTab === "upcoming"
                  ? "New exclusive auctions will be announced here."
                  : "Completed auction results will appear here for reference."}
            </p>
            {activeTab !== "upcoming" && counts.upcoming > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab("upcoming")}
                className="mt-7 border border-[#171817] px-6 py-3 text-[9px] font-semibold tracking-[0.15em] transition hover:bg-[#171817] hover:text-white"
              >
                VIEW UPCOMING AUCTIONS
              </button>
            )}
            {activeTab === "past" && counts.live > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab("live")}
                className="mt-7 border border-[#171817] px-6 py-3 text-[9px] font-semibold tracking-[0.15em] transition hover:bg-[#171817] hover:text-white"
              >
                VIEW LIVE AUCTIONS
              </button>
            )}
            <div>
              <Link
                href="/shop"
                className="mt-7 inline-flex bg-[#171817] px-7 py-4 text-[9px] tracking-[0.15em] text-white transition hover:bg-[#806a3d]"
              >
                EXPLORE COLLECTION →
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-9 grid gap-7 sm:grid-cols-2 xl:grid-cols-3">
            {filteredAuctions.map((auction) => (
              <article
                key={auction.id}
                className="group overflow-hidden border border-[#dedbd3] bg-white transition duration-500 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-[#e9e7e1]">
                  {auction.vehicle.image ? (
                    <img
                      src={auction.vehicle.image}
                      alt={auction.vehicle.name}
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-4xl text-[#b3975c]">
                      ♛
                    </div>
                  )}
                  <span
                    className={`absolute left-4 top-4 px-3 py-2 text-[8px] font-semibold tracking-[0.15em] ${
                      auction.status === "live"
                        ? "bg-[#8c3027] text-white"
                        : auction.status === "ended"
                          ? "bg-[#77776f] text-white"
                          : "bg-[#171817] text-[#d9c49a]"
                    }`}
                  >
                    {auction.status === "live"
                      ? "● LIVE AUCTION"
                      : auction.status === "ended"
                        ? "PAST AUCTION"
                        : "UPCOMING"}
                  </span>
                </div>

                <div className="p-6 sm:p-7">
                  <p className="text-[8px] tracking-[0.25em] text-[#9b8252]">
                    {auction.vehicle.brand}
                  </p>
                  <h3 className="mt-2 text-xl font-light">
                    {auction.vehicle.name}
                  </h3>
                  <p className="mt-2 text-[10px] text-[#85867f]">
                    {auction.vehicle.year}
                    {auction.vehicle.transmission
                      ? ` / ${auction.vehicle.transmission}`
                      : ""}
                    {auction.vehicle.mileage != null
                      ? ` / ${Number(auction.vehicle.mileage).toLocaleString("id-ID")} km`
                      : ""}
                  </p>

                  <div className="mt-7 grid grid-cols-2 gap-4 border-y border-[#eeede8] py-5">
                    <div>
                      <p className="text-[8px] tracking-[0.15em] text-[#999a94]">
                        {auction.current_bid > auction.starting_bid
                          ? "CURRENT BID"
                          : "STARTING BID"}
                      </p>
                      <p className="mt-2 text-sm font-medium text-[#806a3d]">
                        {formatRupiah(auction.current_bid)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[8px] tracking-[0.15em] text-[#999a94]">
                        BID INCREMENT
                      </p>
                      <p className="mt-2 text-sm">
                        {formatRupiah(auction.bid_increment)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5">
                    <p className="text-[8px] tracking-[0.15em] text-[#999a94]">
                      {auction.status === "ended"
                        ? "AUCTION ENDED"
                        : auction.status === "live"
                          ? "AUCTION ENDS"
                          : "AUCTION STARTS"}
                    </p>
                    <p className="mt-2 text-xs">
                      {formatDate(
                        auction.status === "ended" || auction.status === "live"
                          ? auction.end_at
                          : auction.start_at
                      )}
                    </p>
                  </div>

                  <Link
                    href={`/auctions/${auction.id}`}
                    className="mt-7 flex items-center justify-between border border-[#171817] px-5 py-4 text-[9px] font-semibold tracking-[0.15em] transition duration-300 hover:bg-[#171817] hover:text-white"
                  >
                    {auction.status === "ended"
                      ? "VIEW AUCTION RESULT"
                      : "VIEW AUCTION DETAILS"}
                    <span>→</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
