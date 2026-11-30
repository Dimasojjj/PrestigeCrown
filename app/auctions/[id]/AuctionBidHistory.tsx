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
    dateStyle: "long",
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
      className="mt-9 overflow-hidden border border-[#dedbd3] bg-white sm:mt-12"
    >
      <div className="flex items-center justify-between gap-4 border-b border-[#e8e7e2] px-6 py-5">
        <div>
          <p className="text-[8px] tracking-[0.2em] text-[#9b8252]">
            AKTIVITAS PENAWARAN
          </p>
          <h2 id="auction-bid-history-title" className="mt-2 text-xl font-light">
            Riwayat penawaran
          </h2>
        </div>
        <span className="shrink-0 text-[8px] tracking-[0.15em] text-[#999a94]">
          {bids.length} PENAWARAN TERBARU
        </span>
      </div>

      <div className="relative">
        <AnimatePresence initial={false} mode="popLayout">
          {bids.length === 0 ? (
            <motion.div
              key="empty"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="px-6 py-12 text-center"
            >
              <p className="text-2xl text-[#b3975c]">PRESTIGE CROWN</p>
              <p className="mt-3 text-xs text-[#85867f]">
                Belum ada penawaran.
              </p>
              <p className="mt-2 text-[9px] text-[#aaa9a2]">
                Penawaran demonstrasi akan tercatat setelah akses peserta disetujui.
              </p>
            </motion.div>
          ) : (
            <motion.div key="bids" className="divide-y divide-[#eeede8]">
              {bids.map((bid, index) => (
                <motion.div
                  key={bid.id}
                  layout={!reduceMotion}
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{
                    duration: 0.2,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`flex items-center justify-between gap-4 px-6 py-5 ${customerId && bid.bidder_id === customerId ? "bg-[#f7f2e6]" : ""}`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-[#f4f2ed] text-[10px] text-[#9b8252]">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium">
                        {bid.bidder_display_name}
                      </p>
                      <p className="mt-1 text-[9px] text-[#999a94]">
                        {formatDate(bid.created_at)}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    {index === 0 && (
                      <p className="mb-1 text-[8px] tracking-widest text-[#9b8252]">
                        PENAWARAN TERTINGGI
                      </p>
                    )}
                    <p className="text-sm font-medium tabular-nums">
                      {formatRupiah(Number(bid.amount))}
                    </p>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
