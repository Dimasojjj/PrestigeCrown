"use client";

import { useState, type FormEvent } from "react";

type BidFormProps = {
  auctionId: string;
  minimumBid: number;
  bidIncrement: number;
  isLive: boolean;
};

type BidResponse = {
  success?: boolean;
  message?: string;
  bid?: {
    amount?: string;
    bidder_display_name?: string;
  };
};

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function BidForm({
  auctionId,
  minimumBid,
  bidIncrement,
  isLive,
}: BidFormProps) {
  const [amount, setAmount] = useState(String(minimumBid));
  const [latestOffer, setLatestOffer] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submitOffer(value: number) {
    setMessage("");
    setIsError(false);

    if (!isLive) {
      setIsError(true);
      setMessage("This auction session is not currently active.");
      return;
    }

    if (
      !Number.isSafeInteger(value) ||
      value < minimumBid ||
      bidIncrement <= 0 ||
      (value - minimumBid) % bidIncrement !== 0
    ) {
      setIsError(true);
      setMessage(
        `Enter an amount starting at ${formatRupiah(minimumBid)} in increments of ${formatRupiah(bidIncrement)}.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/auctions/${auctionId}/bid`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: String(value) }),
      });

      const result = (await response.json()) as BidResponse;
      if (!response.ok || !result.success) {
        setIsError(true);
        setMessage(
          result.message || "Your bid could not be recorded. Refresh the page and try again."
        );
        return;
      }

      const recordedAmount = Number(result.bid?.amount ?? value);
      setLatestOffer(recordedAmount);
      setAmount(String(recordedAmount + bidIncrement));
      setMessage("Bid successfully recorded. Bid history has been updated.");
    } catch {
      setIsError(true);
      setMessage("Connection issue. Check your bid history before trying again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitOffer(Number(amount));
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      <div className="border-l-[3px] border border-[#D8D4CA] bg-[#F3F0E8] px-4 py-3">
        <p className="text-xs font-semibold text-[#8B6E3F]">Bid Submission</p>
        <p className="mt-1 text-xs leading-5 text-[#666B67]">
          Bids submitted here are recorded for account activity only. They do not create a binding offer or process a payment.
          executed.
        </p>
      </div>

      <div>
        <label htmlFor="bid-amount" className="block text-xs font-semibold text-[#666B67]">
          Bid Amount (IDR)
        </label>
        <div className="mt-2 flex items-center rounded-[2px] border border-[#D8D4CA] bg-[#FCFAF5]">
          <span className="border-r border-[#D8D4CA] px-3.5 py-3 text-xs font-semibold text-[#666B67]">
            IDR
          </span>
          <input
            id="bid-amount"
            type="number"
            min={minimumBid}
            step={bidIncrement}
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            disabled={!isLive || isSubmitting}
            required
            className="pc-numeric min-h-11 w-full min-w-0 bg-transparent px-3.5 text-sm font-semibold text-[#202527] outline-none disabled:opacity-50"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={!isLive || isSubmitting}
          onClick={() => void submitOffer(minimumBid)}
          className="pc-btn pc-btn-outline-dark disabled:opacity-45"
        >
          Quick Bid ({formatRupiah(minimumBid)})
        </button>
        <button
          type="submit"
          disabled={!isLive || isSubmitting}
          className="pc-btn pc-btn-signal disabled:opacity-45"
        >
          {isSubmitting ? "Submitting..." : "Submit Bid"}
        </button>
      </div>

      {latestOffer !== null && (
        <p className="pc-numeric text-xs text-[#666B67]">
          Last recorded bid: <strong className="text-[#202527]">{formatRupiah(latestOffer)}</strong>
        </p>
      )}

      {message && (
        <p
          role="status"
          aria-live="polite"
          className={`rounded-[2px] px-3.5 py-2.5 text-xs font-medium ${
            isError
              ? "bg-[#B42824]/20 text-[#F06459]"
              : "bg-[#1E6B4B]/25 text-[#8EE0B8]"
          }`}
        >
          {message}
        </p>
      )}
    </form>
  );
}
