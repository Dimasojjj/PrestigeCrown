"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

type AuctionBid = {
  id: string;
  bidder_id: string;
  bidder_display_name: string;
  amount: number;
  created_at: string;
};

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function AuctionBidHistory({
  bids,
  customerId,
}: {
  bids: AuctionBid[];
  customerId: string | null;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <section
      aria-labelledby="auction-bid-history-title"
      className="mt-8 overflow-hidden rounded-[4px] border border-[#111519]/15 bg-[#FFFFFF]"
    >
      <div className="flex items-center justify-between gap-4 border-b border-[#111519]/12 px-6 py-4">
        <h2 id="auction-bid-history-title" className="pc-display text-xl font-bold text-[#111519]">
          Bid History
        </h2>
        <span className="pc-numeric text-xs font-semibold text-[#4E565E]">
          {bids.length} recorded {bids.length === 1 ? "bid" : "bids"}
        </span>
      </div>

      <div className="relative">
        <AnimatePresence initial={false} mode="popLayout">
          {bids.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="px-6 py-12 text-center"
            >
              <p className="text-sm font-semibold text-[#111519]">No bids recorded yet</p>
              <p className="mt-1.5 text-xs text-[#4E565E]">
                Demonstration bids will appear here in server-recorded order once submitted.
              </p>
            </motion.div>
          ) : (
            <motion.div key="bids" className="divide-y divide-[#111519]/10">
              {bids.map((bid, index) => {
                const isOwn = Boolean(customerId && bid.bidder_id === customerId);
                return (
                  <motion.div
                    key={bid.id}
                    layout={!reduceMotion}
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className={`flex items-center justify-between gap-4 px-6 py-4 ${
                      isOwn ? "bg-[#1C3D6E]/6" : ""
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="pc-mono flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] bg-[#E6E4DD] text-xs font-semibold text-[#111519]">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#111519]">
                          {bid.bidder_display_name}
                          {isOwn ? " (You)" : ""}
                        </p>
                        <p className="pc-numeric mt-0.5 text-xs text-[#4E565E]">
                          {formatDate(bid.created_at)}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      {index === 0 && (
                        <span className="mb-1 inline-block rounded-[2px] bg-[#1E6B4B]/12 px-2 py-0.5 text-[11px] font-semibold text-[#1E6B4B]">
                          Highest bid
                        </span>
                      )}
                      <p className="pc-numeric text-sm font-bold text-[#111519]">
                        {formatRupiah(Number(bid.amount))}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
