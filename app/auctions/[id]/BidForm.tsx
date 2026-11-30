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
  const [isSubmitting, setIsSubmitting] = useState(false);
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
      setMessage("Catatan penawaran demonstrasi berhasil disimpan. Riwayat lelang telah diperbarui.");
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
      <div className="mb-5 border border-[#c8a96e]/30 bg-[#c8a96e]/[0.07] px-4 py-3">
        <p className="text-[9px] font-semibold tracking-[0.16em] text-[#c8a96e]">
          PENAWARAN DEMONSTRASI
        </p>
        <p className="mt-1 text-xs leading-5 text-white/55">
          Nominal di bawah ini hanya dicatat sebagai data demonstrasi. Catatan ini bukan penawaran mengikat dan tidak memproses pembayaran.
        </p>
      </div>

      <label
        htmlFor="bid-amount"
        className="text-[9px] tracking-[0.15em] text-[#85867f]"
      >
        NOMINAL PENAWARAN (RP)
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
          placeholder="Masukkan nominal penawaran"
        />
      </div>

      <p className="mt-3 text-[9px] text-white/40">
        Minimum berikutnya: {formatRupiah(minimumBid)} · Kelipatan: {formatRupiah(bidIncrement)}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            const steps = Math.ceil(5_000_000 / bidIncrement);
            setAmount(String(minimumBid + steps * bidIncrement));
          }}
          disabled={!isLive || isSubmitting || bidIncrement <= 0}
          className="flex min-h-12 items-center justify-center border border-[#c8a96e]/55 px-3 py-3 text-[9px] font-semibold tracking-[0.1em] text-[#e4d1a5] transition-colors hover:bg-[#c8a96e]/10 disabled:cursor-not-allowed disabled:opacity-40"
        >
          MIN. + RP5 JUTA
        </button>
        <button
          type="button"
          onClick={() => {
            const steps = Math.ceil(10_000_000 / bidIncrement);
            setAmount(String(minimumBid + steps * bidIncrement));
          }}
          disabled={!isLive || isSubmitting || bidIncrement <= 0}
          className="flex min-h-12 items-center justify-center border border-[#c8a96e]/55 px-3 py-3 text-[9px] font-semibold tracking-[0.1em] text-[#e4d1a5] transition-colors hover:bg-[#c8a96e]/10 disabled:cursor-not-allowed disabled:opacity-40"
        >
          MIN. + RP10 JUTA
        </button>
        <button
          type="submit"
          disabled={!isLive || isSubmitting}
          className="col-span-2 flex min-h-14 items-center justify-center bg-[#c8a96e] px-5 py-4 text-[9px] font-semibold tracking-[0.2em] text-[#0d0e11] transition-colors hover:bg-[#e4d1a5] disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/35"
        >
          {isSubmitting ? "MENYIMPAN..." : "SIMPAN CATATAN PENAWARAN"}
        </button>
      </div>

      {latestOffer !== null && (
        <div className="mt-5 border border-white/10 bg-white/[0.03] p-4">
          <p className="text-[9px] tracking-[0.16em] text-white/40">
            LAST RECORDED BID
          </p>
          <p className="mt-2 text-lg font-semibold text-[#e4d1a5]">
            {formatRupiah(latestOffer)}
          </p>
        </div>
      )}

      {message && (
        <p role="status" aria-live="polite" className="mt-4 text-center text-xs text-[#c8a96e]">
          {message}
        </p>
      )}
    </form>
  );
}
