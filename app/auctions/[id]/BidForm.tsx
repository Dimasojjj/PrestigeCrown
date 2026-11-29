"use client";

import { useEffect, useState, type FormEvent } from "react";

type BidFormProps = {
  auctionId: string;
  minimumBid: number;
  bidIncrement: number;
  isLive: boolean;
};

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function BidForm({
  minimumBid,
  bidIncrement,
  isLive,
}: BidFormProps) {
  const [amount, setAmount] = useState(String(minimumBid));
  const [latestOffer, setLatestOffer] = useState<number | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setAmount((current) => {
      const parsed = Number(current);
      return Number.isSafeInteger(parsed) && parsed >= minimumBid
        ? current
        : String(minimumBid);
    });
  }, [minimumBid]);

  function previewOffer(value: number, mode: "quick" | "manual") {
    setMessage("");

    if (!isLive) {
      setMessage("Lelang belum aktif atau sudah berakhir.");
      return;
    }

    if (
      !Number.isSafeInteger(value) ||
      value < minimumBid ||
      bidIncrement <= 0 ||
      (value - minimumBid) % bidIncrement !== 0
    ) {
      setMessage(`Masukkan nilai mulai ${formatRupiah(minimumBid)} dengan kelipatan ${formatRupiah(bidIncrement)}.`);
      return;
    }

    setLatestOffer(value);
    setMessage(
      mode === "quick"
        ? "Quick Bid berhasil ditampilkan pada pratinjau."
        : "Penawaran berhasil ditampilkan pada pratinjau."
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    previewOffer(Number(amount), "manual");
  }

  return (
    <form onSubmit={handleSubmit} className="mt-7">
      <div className="mb-5 border border-[#c5a46d]/30 bg-[#c5a46d]/[0.07] px-4 py-3">
        <p className="text-[9px] font-semibold tracking-[0.16em] text-[#c5a46d]">
          PRATINJAU PENAWARAN
        </p>
        <p className="mt-1 text-xs leading-5 text-white/55">
          Penawaran di sini hanya untuk pratinjau tampilan dan tidak dikirim,
          disimpan, atau mengikat peserta.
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
          disabled={!isLive}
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
          onClick={() => previewOffer(minimumBid, "quick")}
          disabled={!isLive}
          className="flex min-h-14 items-center justify-center border border-[#806a3d] bg-transparent px-4 py-4 text-[9px] font-semibold tracking-[0.16em] text-[#c5a46d] transition hover:bg-[#c5a46d]/10 disabled:cursor-not-allowed disabled:opacity-40"
        >
          QUICK BID · {formatRupiah(minimumBid)}
        </button>

        <button
          type="submit"
          disabled={!isLive}
          className="flex min-h-14 items-center justify-center bg-[#c5a46d] px-5 py-4 text-[9px] font-semibold tracking-[0.2em] text-[#171817] transition hover:bg-[#dec18e] disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/35"
        >
          PREVIEW MANUAL BID →
        </button>
      </div>

      {latestOffer !== null && (
        <div className="mt-5 border border-white/10 bg-white/[0.03] p-4">
          <p className="text-[9px] tracking-[0.16em] text-white/40">
            LATEST PREVIEW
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
