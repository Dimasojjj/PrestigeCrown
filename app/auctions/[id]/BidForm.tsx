"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type BidFormProps = {
  auctionId: string;
  minimumBid: number;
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
  auctionId,
  minimumBid,
  isLive,
}: BidFormProps) {
  const router = useRouter();

  const [amount, setAmount] = useState(String(minimumBid));
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    setAmount((current) => {
      const currentAmount = Number(current);
      return Number.isSafeInteger(currentAmount) && currentAmount >= minimumBid
        ? current
        : String(minimumBid);
    });
  }, [minimumBid]);

  async function submitBid(value: number, mode: "quick" | "manual") {
    setMessage("");
    setSuccess(false);

    if (!isLive) {
      setMessage("Lelang belum aktif atau sudah berakhir.");
      return;
    }

    if (
      !Number.isSafeInteger(value) ||
      value < minimumBid
    ) {
      setMessage(
        `Penawaran minimum adalah ${formatRupiah(minimumBid)}.`
      );
      return;
    }

    const isQuickBid = mode === "quick";
    const confirmation = isQuickBid
      ? `Konfirmasi Quick Bid sebesar ${formatRupiah(value)}?`
      : `Konfirmasi penawaran sebesar ${formatRupiah(value)}?`;

    if (!window.confirm(confirmation)) {
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `/api/auctions/${auctionId}/bid`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ amount: value }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Penawaran gagal dikirim."
        );
      }

      setSuccess(true);
      setMessage(
        isQuickBid
          ? "Quick Bid berhasil dikirim."
          : "Penawaran berhasil dikirim."
      );

      router.refresh();
    } catch (error) {
      setSuccess(false);
      setMessage(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat mengirim penawaran."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitBid(Number(amount), "manual");
  }

  return (
    <form onSubmit={handleSubmit} className="mt-7">
      <label
        htmlFor="bid-amount"
        className="text-[9px] tracking-[0.15em] text-[#85867f]"
      >
        YOUR OFFER (IDR)
      </label>

      <div className="mt-3 flex items-center border border-[#dedbd3] bg-[#faf9f6]">
        <span className="border-r border-[#dedbd3] px-4 py-4 text-xs text-[#85867f]">
          Rp
        </span>

        <input
          id="bid-amount"
          type="number"
          min={minimumBid}
          step="1"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          disabled={!isLive || loading}
          required
          className="w-full min-w-0 bg-transparent px-4 py-4 text-sm outline-none disabled:opacity-50"
          placeholder="Enter your bid"
        />
      </div>

      <p className="mt-3 text-[9px] text-[#999a94]">
        Minimum offer: {formatRupiah(minimumBid)}
      </p>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => void submitBid(minimumBid, "quick")}
          disabled={!isLive || loading}
          className="flex min-h-14 items-center justify-center border border-[#806a3d] bg-[#f8f6f0] px-4 py-4 text-[9px] font-semibold tracking-[0.16em] text-[#806a3d] transition hover:bg-[#eee8d9] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <span className="h-2 w-20 animate-pulse rounded bg-[#806a3d]/25" />
          ) : (
            `QUICK BID · ${formatRupiah(minimumBid)}`
          )}
        </button>

        <button
          type="submit"
          disabled={!isLive || loading}
          className="flex min-h-14 items-center justify-center bg-[#171817] px-5 py-4 text-[9px] font-semibold tracking-[0.2em] text-white transition hover:bg-[#806a3d] disabled:cursor-not-allowed disabled:bg-[#999a94]"
        >
          {loading ? (
            <span className="h-2 w-24 animate-pulse rounded bg-white/30" />
          ) : (
            "SUBMIT MANUAL BID →"
          )}
        </button>
      </div>

      {message && (
        <p
          role="status"
          aria-live="polite"
          className={`mt-4 text-center text-xs ${
            success ? "text-green-700" : "text-red-700"
          }`}
        >
          {message}
        </p>
      )}
    </form>
  );
}
