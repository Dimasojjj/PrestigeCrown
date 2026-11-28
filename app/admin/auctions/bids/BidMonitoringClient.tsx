
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type Bid = {
  id: string;
  auction_id: string;
  bidder_display_name: string;
  amount: number | string;
  created_at: string;
  auction: {
    id: string;
    vehicle_id: string;
    status: string;
    starting_bid: number | string;
    end_at: string;
    vehicle: {
      id: string;
      name: string;
      brand: string;
      year: number | string;
      image: string | null;
    } | null;
  } | null;
};

const formatRupiah = (value: number | string) => {
  const amount = Number(value);

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
};

const formatDate = (value: string) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

function BidSkeleton() {
  return (
    <div className="mt-8 space-y-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-xl border border-white/10 bg-[#111] p-5 sm:p-6"
        >
          <div className="flex flex-col gap-5 md:flex-row md:items-center">
            <div className="h-24 w-full rounded-lg bg-white/[0.07] md:w-36" />

            <div className="flex-1 space-y-3">
              <div className="h-2 w-28 rounded bg-white/10" />
              <div className="h-5 w-48 max-w-full rounded bg-white/10" />
              <div className="h-3 w-36 rounded bg-white/[0.06]" />
            </div>

            <div className="space-y-3 md:w-48 md:text-right">
              <div className="ml-auto h-2 w-20 rounded bg-white/10" />
              <div className="ml-auto h-6 w-36 rounded bg-white/10" />
            </div>
          </div>

          <div className="mt-5 grid gap-5 border-t border-white/10 pt-4 sm:grid-cols-3">
            <div className="space-y-2">
              <div className="h-2 w-28 rounded bg-white/10" />
              <div className="h-4 w-32 rounded bg-white/[0.07]" />
            </div>
            <div className="space-y-2">
              <div className="h-2 w-16 rounded bg-white/10" />
              <div className="h-4 w-36 rounded bg-white/[0.07]" />
            </div>
            <div className="space-y-2">
              <div className="h-2 w-24 rounded bg-white/10" />
              <div className="h-4 w-20 rounded bg-white/[0.07]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function BidMonitoringClient() {
  const [bids, setBids] = useState<Bid[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");

  const requestController = useRef<AbortController | null>(null);

  const loadBids = useCallback(async () => {
    requestController.current?.abort();

    const controller = new AbortController();
    requestController.current = controller;

    setError("");
    setRefreshing(true);

    try {
      const response = await fetch("/api/admin/auctions/bids", {
        method: "GET",
        cache: "no-store",
        signal: controller.signal,
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        throw new Error(
          result?.error || "Failed to load bidding history."
        );
      }

      if (!Array.isArray(result.bids)) {
        throw new Error("Invalid bidding history response.");
      }

      setBids(result.bids as Bid[]);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      if (requestController.current === controller) {
        requestController.current = null;
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadBids();

    return () => {
      requestController.current?.abort();
    };
  }, [loadBids]);

  const filteredBids = useMemo(() => {
    const keyword = filter.trim().toLowerCase();

    if (!keyword) {
      return bids;
    }

    return bids.filter((bid) => {
      const vehicle = bid.auction?.vehicle;

      return (
        (bid.bidder_display_name ?? "")
          .toLowerCase()
          .includes(keyword) ||
        bid.auction_id.toLowerCase().includes(keyword) ||
        vehicle?.name.toLowerCase().includes(keyword) ||
        vehicle?.brand.toLowerCase().includes(keyword)
      );
    });
  }, [bids, filter]);

  const highestBid = useMemo(
    () =>
      bids.reduce(
        (highest, bid) =>
          Math.max(highest, Number(bid.amount) || 0),
        0
      ),
    [bids]
  );

  const auctionCount = useMemo(
    () => new Set(bids.map((bid) => bid.auction_id)).size,
    [bids]
  );

  return (
    <div>
      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-[#111] p-6 transition duration-300 hover:border-white/20">
          <p className="text-[10px] tracking-[0.2em] text-white/40">
            TOTAL BIDS
          </p>

          <p className="mt-4 text-3xl font-light tabular-nums">
            {loading ? "—" : bids.length}
          </p>

          <p className="mt-2 text-xs text-white/30">
            Recorded bidding activities
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111] p-6 transition duration-300 hover:border-white/20">
          <p className="text-[10px] tracking-[0.2em] text-white/40">
            AUCTIONS WITH BIDS
          </p>

          <p className="mt-4 text-3xl font-light tabular-nums">
            {loading ? "—" : auctionCount}
          </p>

          <p className="mt-2 text-xs text-white/30">
            Auctions with recorded offers
          </p>
        </div>

        <div className="rounded-xl border border-[#c5a46d]/20 bg-[#c5a46d]/5 p-6 transition duration-300 hover:border-[#c5a46d]/40 sm:col-span-2 xl:col-span-1">
          <p className="text-[10px] tracking-[0.2em] text-[#c5a46d]/70">
            HIGHEST RECORDED BID
          </p>

          <p className="mt-4 break-words text-2xl font-light text-[#c5a46d]">
            {loading ? "—" : formatRupiah(highestBid)}
          </p>

          <p className="mt-2 text-xs text-white/30">
            Highest single bid across loaded records
          </p>
        </div>
      </div>

      {/* Heading and refresh */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[10px] tracking-[0.25em] text-[#c5a46d]">
            LIVE DATABASE RECORDS
          </p>

          <h2 className="mt-2 text-xl font-light">
            Bidding History
          </h2>

          <p className="mt-1 text-xs text-white/30">
            Monitor recorded auction bidding activities.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadBids()}
          disabled={refreshing}
          className="group inline-flex items-center gap-3 rounded-full border border-white/15 px-5 py-3 text-[10px] tracking-widest text-white/70 transition duration-300 hover:border-[#c5a46d] hover:bg-[#c5a46d]/5 hover:text-[#c5a46d] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <svg
            className={`h-3.5 w-3.5 transition-transform duration-500 ${
              refreshing ? "animate-spin" : "group-hover:rotate-180"
            }`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path
              d="M20 7v5h-5M4 17v-5h5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M5.6 9a7 7 0 0 1 12.1-2L20 12M4 12l2.3 5a7 7 0 0 0 12.1-2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          {refreshing ? "REFRESHING..." : "REFRESH DATA"}
        </button>
      </div>

      {/* Search */}
      <div className="mt-6 flex items-center rounded-xl border border-white/10 bg-[#111] px-4 transition duration-300 focus-within:border-[#c5a46d]/50">
        <svg
          className="h-4 w-4 shrink-0 text-white/30"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path
            d="m16 16 4 4"
            strokeLinecap="round"
          />
        </svg>

        <input
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Search bidder, vehicle, or auction ID..."
          aria-label="Search bidding history"
          className="w-full bg-transparent px-3 py-4 text-sm text-white outline-none placeholder:text-white/25"
        />

        {filter && (
          <button
            type="button"
            onClick={() => setFilter("")}
            className="shrink-0 px-2 py-1 text-[10px] tracking-widest text-white/40 transition hover:text-[#c5a46d]"
          >
            CLEAR
          </button>
        )}
      </div>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-red-500/20 bg-red-500/5 p-4"
        >
          <p className="text-sm text-red-300">{error}</p>

          <button
            type="button"
            onClick={() => void loadBids()}
            disabled={refreshing}
            className="text-[10px] tracking-widest text-red-200 transition hover:text-white disabled:opacity-40"
          >
            TRY AGAIN
          </button>
        </div>
      )}

      {/* Bid history */}
      {loading ? (
        <BidSkeleton />
      ) : filteredBids.length === 0 ? (
        <div className="mt-8 rounded-xl border border-white/10 bg-[#111] px-6 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#c5a46d]/20 bg-[#c5a46d]/5">
            <svg
              className="h-5 w-5 text-[#c5a46d]/70"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
              aria-hidden="true"
            >
              <path
                d="M8 7h12M8 12h12M8 17h8M4 7h.01M4 12h.01M4 17h.01"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <p className="mt-5 text-sm tracking-widest text-[#c5a46d]">
            NO BID RECORDS
          </p>

          <p className="mt-3 text-xs text-white/35">
            {bids.length === 0
              ? "No bids have been recorded yet."
              : "No records match your search."}
          </p>

          {bids.length === 0 && (
            <button
              type="button"
              onClick={() => void loadBids()}
              disabled={refreshing}
              className="mt-6 rounded-full border border-white/15 px-5 py-3 text-[10px] tracking-widest text-white/60 transition hover:border-[#c5a46d] hover:text-[#c5a46d] disabled:opacity-40"
            >
              REFRESH RECORDS
            </button>
          )}
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {filteredBids.map((bid) => (
            <article
              key={bid.id}
              className="rounded-xl border border-white/10 bg-[#111] p-5 transition duration-300 hover:border-[#c5a46d]/30 hover:bg-[#141414] sm:p-6"
            >
              <div className="flex flex-col gap-5 md:flex-row md:items-center">
                {/* Vehicle image */}
                <div className="h-24 w-full shrink-0 overflow-hidden rounded-lg bg-white/5 md:w-36">
                  {bid.auction?.vehicle?.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={bid.auction.vehicle.image}
                      alt={bid.auction.vehicle.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[10px] tracking-widest text-white/25">
                      NO IMAGE
                    </div>
                  )}
                </div>

                {/* Vehicle details */}
                <div className="min-w-0 flex-1">
                  <p className="text-[9px] tracking-[0.2em] text-[#c5a46d]">
                    {bid.auction?.vehicle?.brand ?? "UNKNOWN BRAND"}{" "}
                    · {bid.auction?.vehicle?.year ?? "—"}
                  </p>

                  <h3 className="mt-2 break-words text-lg font-light">
                    {bid.auction?.vehicle?.name ??
                      "Vehicle unavailable"}
                  </h3>

                  <p className="mt-2 break-all text-[10px] text-white/25">
                    AUCTION ID: {bid.auction_id}
                  </p>
                </div>

                {/* Bid amount */}
                <div className="md:min-w-[190px] md:text-right">
                  <p className="text-[9px] tracking-[0.2em] text-white/35">
                    BID AMOUNT
                  </p>

                  <p className="mt-2 break-words text-xl font-light text-[#c5a46d]">
                    {formatRupiah(bid.amount)}
                  </p>
                </div>
              </div>

              {/* Bid metadata */}
              <div className="mt-5 grid gap-5 border-t border-white/10 pt-4 sm:grid-cols-2 xl:grid-cols-3">
                <div>
                  <p className="text-[9px] tracking-[0.2em] text-white/30">
                    BIDDER DISPLAY NAME
                  </p>

                  <p className="mt-1 break-words text-sm text-white/85">
                    {bid.bidder_display_name || "Unknown bidder"}
                  </p>
                </div>

                <div>
                  <p className="text-[9px] tracking-[0.2em] text-white/30">
                    BID TIME
                  </p>

                  <p className="mt-1 text-xs text-white/65">
                    {formatDate(bid.created_at)}
                  </p>
                </div>

                <div>
                  <p className="text-[9px] tracking-[0.2em] text-white/30">
                    AUCTION STATUS
                  </p>

                  <p className="mt-1 text-xs uppercase tracking-widest text-[#c5a46d]">
                    {bid.auction?.status ?? "Unavailable"}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[10px] text-white/25">
          Showing up to 500 most recent bid records.
        </p>

        <p className="text-[10px] text-white/25">
          {loading
            ? "Loading records..."
            : `${filteredBids.length} RECORDS DISPLAYED`}
        </p>
      </div>
    </div>
  );
}
