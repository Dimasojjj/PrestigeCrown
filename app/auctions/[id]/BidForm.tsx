"use client";

import { useEffect, useState, type FormEvent } from "react";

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
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setAmount((current) => {
      const parsed = Number(current);
      return Number.isSafeInteger(parsed) &&
        parsed >= minimumBid &&
        bidIncrement > 0 &&
        (parsed - minimumBid) % bidIncrement === 0
        ? current
        : String(minimumBid);
    });
  }, [minimumBid, bidIncrement]);

  async function submitOffer(value: number) {
    setMessage("");

    if (!isLive) {
      setMessage("Lelang tidak sedang berlangsung.");
      return;
    }

    if (
      !Number.isSafeInteger(value) ||
      value < minimumBid ||
      bidIncrement <= 0 ||
      (value - minimumBid) % bidIncrement !== 0
    ) {
      setMessage(
        `Masukkan nominal mulai ${formatRupiah(minimumBid)} dengan kelipatan ${formatRupiah(bidIncrement)}.`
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
        setMessage(result.message || "Penawaran belum dapat dicatat. Muat ulang halaman dan coba kembali.");
        return;
      }

      const recordedAmount = Number(result.bid?.amount ?? value);
      setLatestOffer(recordedAmount);
      setAmount(String(recordedAmount + bidIncrement));
      setMessage("Penawaran demonstrasi berhasil dicatat. Riwayat lelang akan diperbarui.");
    } catch {
      setMessage("Koneksi terganggu. Periksa riwayat sebelum mengirim ulang.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitOffer(Number(amount));
  }

  return (
    <form onSubmit={handleSubmit} className="mt-7">
      <div className="mb-5 border border-[#c5a46d]/30 bg-[#c5a46d]/[0.07] px-4 py-3">
        <p className="text-[9px] font-semibold tracking-[0.16em] text-[#c5a46d]">
          DEMONSTRATION BIDDING
        </p>
        <p className="mt-1 text-xs leading-5 text-white/55">
          Penawaran dicatat ke riwayat website untuk demonstrasi proyek. Semua nominal dan data peserta bersifat fiktif, tidak mengikat, dan bukan transaksi kendaraan sungguhan.
        </p>
      </div>

      <label
        htmlFor="bid-amount"
        className="text-[9px] tracking-[0.15em] text-[#85867f]"
      >
        YOUR OFFER (IDR)
      </label>

      <div className="mt-3 flex items-center border border-white/15 bg-[#111]">
        <span className="border-r border-white/10 px-4 py-4 text-xs text-white/45">
          Rp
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
          className="w-full min-w-0 bg-transparent px-4 py-4 text-sm text-white outline-none disabled:opacity-50"
          placeholder="Enter your bid"
        />
      </div>

      <p className="mt-3 text-[9px] text-white/40">
        Minimum offer: {formatRupiah(minimumBid)} · Increment: {formatRupiah(bidIncrement)}
      </p>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => void submitOffer(minimumBid)}
          disabled={!isLive || isSubmitting}
          className="flex min-h-14 items-center justify-center border border-[#806a3d] bg-transparent px-4 py-4 text-[9px] font-semibold tracking-[0.16em] text-[#c5a46d] transition hover:bg-[#c5a46d]/10 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isSubmitting ? "RECORDING..." : `QUICK BID · ${formatRupiah(minimumBid)}`}
        </button>

        <button
          type="submit"
          disabled={!isLive || isSubmitting}
          className="flex min-h-14 items-center justify-center bg-[#c5a46d] px-5 py-4 text-[9px] font-semibold tracking-[0.2em] text-[#171817] transition hover:bg-[#dec18e] disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/35"
        >
          {isSubmitting ? "RECORDING..." : "SUBMIT DEMO BID →"}
        </button>
      </div>

      {latestOffer !== null && (
        <div className="mt-5 border border-white/10 bg-white/[0.03] p-4">
          <p className="text-[9px] tracking-[0.16em] text-white/40">
            LAST RECORDED DEMO BID
          </p>
          <p className="mt-2 text-lg font-semibold text-[#d5b77f]">
            {formatRupiah(latestOffer)}
          </p>
        </div>
      )}

      {message && (
        <p role="status" aria-live="polite" className="mt-4 text-center text-xs text-[#c5a46d]">
          {message}
        </p>
      )}
    </form>
  );
}
