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
        throw new Error(result.message || "Unable to load auction activity.");
      }

      setBids(result.bids ?? []);
      setAuctions(result.auctions ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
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
    <main className="relative min-h-screen overflow-x-clip bg-[#F4F6FA] px-5 pb-16 pt-8 text-[#172033] sm:px-8 sm:pb-20 sm:pt-10 lg:px-14">
      <div className="pointer-events-none absolute -right-28 -top-20 h-80 w-80 rounded-full border border-[#D7B76A]/10" />
      <div className="relative mx-auto max-w-[1200px]">
        <Link href="/auctions/account" className="text-[10px] tracking-[0.2em] text-[#946B24] transition hover:text-[#172033]">
          ← BACK TO AUCTION CENTER
        </Link>

        <header className="mt-8 grid gap-8 border-b border-[#E3E8F0] pb-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <p className="text-[9px] tracking-[0.35em] text-[#946B24]">
            CUSTOMER AUCTION RECORD
          </p>
          <h1 className="mt-4 text-[clamp(2rem,5vw,4rem)] font-light leading-[1.02] tracking-[-0.045em]">
            MY AUCTION HISTORY
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#657087]">
            A record of bids and auction results associated with your account.
          </p>
          <div className="mt-6 flex flex-wrap gap-6 lg:mt-0">
            <div>
              <p className="text-[9px] tracking-[0.2em] text-[#8A94A7]">RECORDED BIDS</p>
              <p className="mt-2 text-2xl font-light text-[#946B24]">{bids.length}</p>
            </div>
            <div>
              <p className="text-[9px] tracking-[0.2em] text-[#8A94A7]">AUCTIONS IN HISTORY</p>
              <p className="mt-2 text-2xl font-light text-[#946B24]">{auctions.length}</p>
            </div>
          </div>
        </header>

        <div className="mt-6 border border-[#E3D5B7] bg-[#FBF8F0] p-4 sm:p-5">
          <p className="text-[9px] font-semibold tracking-[0.2em] text-[#946B24]">RECORDED AUCTION ACTIVITY</p>
          <p className="mt-2 text-xs leading-6 text-[#657087]">
            This page displays recorded bidding activity and published auction outcomes associated with your account.
          </p>
        </div>

        {error && (
          <div className="mt-7 border border-[#F2C8C5] bg-[#FFF3F2] p-4 text-sm text-[#B42318]">
            {error}
            <button onClick={() => void loadActivity()} className="ml-3 underline">Try again</button>
          </div>
        )}

        {loading ? (
          <div className="mt-8 space-y-5" aria-label="Loading auction activity">
            {[1, 2, 3].map((item) => (
              <div key={item} className="animate-pulse border border-[#E3E8F0] bg-white p-7">
                <div className="h-3 w-36 rounded bg-white/10" />
                <div className="mt-5 h-6 w-2/3 rounded bg-white/10" />
                <div className="mt-6 h-20 rounded bg-white/5" />
              </div>
            ))}
          </div>
        ) : grouped.length === 0 ? (
          <div className="mt-8 border border-[#E3E8F0] bg-white px-6 py-16 text-center">
            <p className="text-lg font-light tracking-wider">NO AUCTION ACTIVITY YET</p>
            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-[#778399]">
              Your recorded auction activity will appear here when available.
            </p>
            <Link href="/auctions" className="mt-7 inline-flex border border-[#946B24] px-7 py-4 text-[9px] tracking-[0.2em] text-[#946B24] transition hover:bg-[#2457C5] hover:text-white">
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
                <article key={auction.id} className="group border border-[#E3E8F0] bg-white p-5 transition duration-300 hover:border-[#2457C5]/60/30 sm:p-7 lg:p-8">
                  <div className="flex flex-col justify-between gap-4 border-b border-[#E3E8F0] pb-5 sm:flex-row sm:items-start">
                    <div>
                      <p className="text-[9px] tracking-[0.25em] text-[#946B24]">
                        {auction.vehicle?.brand || "PRESTIGE CROWN"}
                      </p>
                      <h2 className="mt-2 text-xl font-light tracking-wider">
                        {auction.vehicle?.name || "Vehicle auction"}
                      </h2>
                      <p className="mt-2 text-[10px] text-[#8A94A7]">
                        Auction ID: {auction.id}
                      </p>
                    </div>
                    <span className={`w-fit border px-3 py-2 text-[9px] tracking-wider ${won ? "border-[#D7B76A]/40 bg-[#FBF8F0] text-[#946B24]" : lost ? "border-[#F2C8C5] bg-[#FFF3F2] text-[#B42318]" : reserveNotMet ? "border-[#DCE2EC] text-[#657087]" : auction.status === "ended" ? "border-[#DCE2EC] text-[#657087]" : "border-[#B9DCCB] bg-[#EFFAF4] text-[#176B45]"}`}>
                      {won ? "THE WINNER" : lost ? "YOU DID NOT WIN" : reserveNotMet ? "RESERVE NOT MET" : auction.status === "ended" ? "ENDED" : auction.status.replaceAll("_", " ").toUpperCase()}
                    </span>
                  </div>

                  <div className="grid gap-5 py-6 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <p className="text-[9px] tracking-[0.2em] text-[#8A94A7]">TOTAL BIDS</p>
                      <p className="mt-2 text-xl font-light">{auctionBids.length}</p>
                    </div>
                    <div>
                      <p className="text-[9px] tracking-[0.2em] text-[#8A94A7]">YOUR HIGHEST BID</p>
                      <p className="mt-2 text-lg font-light text-[#946B24]">{rupiah(highestOwnBid)}</p>
                    </div>
                    <div>
                      <p className="text-[9px] tracking-[0.2em] text-[#8A94A7]">AUCTION PERIOD</p>
                      <p className="mt-2 text-xs text-[#526078]">{date(auction.start_at)}</p>
                      <p className="mt-1 text-xs text-[#778399]">to {date(auction.end_at)}</p>
                    </div>
                  </div>

                  {won ? (
                    <div className="border-t border-[#E3D5B7] bg-[#FBF8F0] px-5 py-5">
                      <p className="text-[9px] tracking-[0.2em] text-[#946B24]">NEXT STEP</p>
                      <p className="mt-2 text-sm font-medium text-[#172033]">Proceed to settlement</p>
                      <p className="mt-2 text-xs leading-6 text-[#657087]">Open Settlement to review the result record and the status of the next steps.</p>
                      <div className="mt-4 flex flex-wrap gap-3">
                        <Link href={`/auctions/${auction.id}`} className="inline-flex border border-[#946B24]/60 px-4 py-3 text-[9px] tracking-[0.15em] text-[#946B24] transition hover:bg-[#2457C5] hover:text-white">VIEW AUCTION RESULT →</Link>
                        <Link href="/auctions/settlement" className="inline-flex border border-[#946B24] bg-[#946B24] px-4 py-3 text-[9px] tracking-[0.15em] text-white transition hover:bg-white hover:text-[#946B24]">OPEN SETTLEMENT →</Link>
                      </div>
                    </div>
                  ) : lost ? (
                    <div className="border-t border-[#F2C8C5] bg-[#FFF3F2] px-5 py-5">
                      <p className="text-[9px] tracking-[0.2em] text-[#B42318]">NEXT STEP</p>
                      <p className="mt-2 text-sm font-medium text-[#172033]">Review deposit status and auction history</p>
                      <p className="mt-2 text-xs leading-6 text-[#657087]">Your bid history remains available. Open deposit history to review any recorded return-status updates.</p>
                      <div className="mt-4 flex flex-wrap gap-3">
                        <Link href={`/auctions/${auction.id}`} className="inline-flex border border-[#DCE2EC] px-4 py-3 text-[9px] tracking-[0.15em] text-[#526078] transition hover:border-[#2457C5]/60 hover:text-[#946B24]">VIEW AUCTION RESULT</Link>
                        <Link href="/auctions/deposits#deposit-history" className="inline-flex border border-red-300/40 px-4 py-3 text-[9px] tracking-[0.15em] text-[#B42318] transition hover:bg-[#B42318] hover:text-white">VIEW DEPOSIT HISTORY →</Link><Link href="/auctions" className="inline-flex border border-[#946B24]/60 px-4 py-3 text-[9px] tracking-[0.15em] text-[#946B24] transition hover:bg-[#2457C5] hover:text-white">EXPLORE AUCTIONS</Link>
                      </div>
                    </div>
                  ) : reserveNotMet ? (
                    <div className="border-t border-[#E3E8F0] px-5 py-5">
                      <p className="text-[9px] tracking-[0.2em] text-[#946B24]">NEXT STEP</p>
                      <p className="mt-2 text-sm font-medium text-[#172033]">Awaiting result update</p>
                      <p className="mt-2 text-xs leading-6 text-[#657087]">The reserve price was not met, so no winner has been recorded. Check deposit history for the latest account status.</p>
                      <Link href="/auctions/deposits#deposit-history" className="mt-4 inline-flex border border-[#946B24]/60 px-4 py-3 text-[9px] tracking-[0.15em] text-[#946B24] transition hover:bg-[#2457C5] hover:text-white">VIEW DEPOSIT HISTORY →</Link>
                    </div>
                  ) : null}

                  <div className="border-t border-[#E3E8F0] pt-5">
                    <p className="mb-4 text-[9px] tracking-[0.2em] text-[#8A94A7]">YOUR BID HISTORY</p>
                    <div className="space-y-3">
                      {auctionBids.map((bid) => (
                        <div key={bid.id} className="flex flex-col justify-between gap-1 border-b border-[#EDF0F5] pb-3 last:border-0 sm:flex-row sm:items-center">
                          <span className="text-sm font-medium">{rupiah(bid.amount)}</span>
                          <span className="text-[10px] text-[#778399]">{date(bid.created_at)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Link href={`/auctions/${auction.id}`} className="mt-5 inline-flex text-[9px] tracking-[0.2em] text-[#946B24] transition hover:text-[#172033]">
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
