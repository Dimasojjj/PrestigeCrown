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
  return new Intl.DateTimeFormat("id-ID", {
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
      className="mt-8 overflow-hidden border border-[#D8D4CA] bg-[#FCFAF5]"
    >
      <div className="flex items-center justify-between gap-4 border-b border-[#D8D4CA] px-5 py-5 sm:px-6">
        <h2 id="auction-bid-history-title" className="pc-display text-xl font-bold text-[#202527]">
          Bid History
        </h2>
        <span className="pc-numeric text-xs font-semibold text-[#666B67]">
          {bids.length} recorded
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
              <p className="text-sm font-semibold text-[#202527]">No bids yet</p>
              <p className="mt-1.5 text-xs text-[#666B67]">
                Recorded bids will appear here.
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
                      isOwn ? "bg-[#C5A66A]/10" : ""
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="pc-mono flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] bg-[#E6E4DD] text-xs font-semibold text-[#202527]">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#202527]">
                          {bid.bidder_display_name}
                          {isOwn ? " (You)" : ""}
                        </p>
                        <p className="pc-numeric mt-0.5 text-xs text-[#666B67]">
                          {formatDate(bid.created_at)}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      {index === 0 && (
                        <span className="mb-1 inline-block bg-[#C5A66A]/20 px-2 py-1 text-[10px] font-semibold text-[#8B6E3F]">
                          Highest
                        </span>
                      )}
                      <p className="pc-numeric text-sm font-bold text-[#202527]">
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
