"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  auction: {
    id: string;
    status: string;
    starting_bid: number | string;
    reserve_price: number | string | null;
    bid_increment: number | string;
    start_at: string;
    end_at: string;
  };
};

function toLocalInput(value: string) {
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
}

export default function AuctionAdminActions({ auction }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [startingBid, setStartingBid] = useState(String(auction.starting_bid));
  const [reservePrice, setReservePrice] = useState(
    auction.reserve_price == null ? "" : String(auction.reserve_price)
  );
  const [bidIncrement, setBidIncrement] = useState(String(auction.bid_increment));
  const [startAt, setStartAt] = useState(toLocalInput(auction.start_at));
  const [endAt, setEndAt] = useState(toLocalInput(auction.end_at));
  const [status, setStatus] = useState(auction.status);

  if (!["draft", "scheduled"].includes(auction.status)) return null;

  async function saveChanges(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/admin/auctions/${auction.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          starting_bid: Number(startingBid),
          reserve_price: reservePrice.trim() ? Number(reservePrice) : null,
          bid_increment: Number(bidIncrement),
          start_at: new Date(startAt).toISOString(),
          end_at: new Date(endAt).toISOString(),
          status,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save changes.");

      setMessage("Changes saved successfully.");
      setEditing(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  async function cancelAuction() {
    if (!window.confirm("Cancel this auction? The auction record will remain in the history.")) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/admin/auctions/${auction.id}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to cancel the auction.");

      setMessage("Auction cancelled successfully.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="w-full border-t border-[#e8e7e2] pt-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={saving}
          onClick={() => {
            setEditing((value) => !value);
            setError("");
            setMessage("");
          }}
          className="border border-[#b3975c]/50 px-3 py-2 text-[8px] font-semibold tracking-[0.12em] text-[#806a3d] transition hover:bg-[#b3975c]/10 disabled:opacity-50"
        >
          {editing ? "CLOSE EDIT" : "EDIT AUCTION"}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={cancelAuction}
          className="border border-red-200 px-3 py-2 text-[8px] font-semibold tracking-[0.12em] text-red-700 transition hover:bg-red-50 disabled:opacity-50"
        >
          CANCEL AUCTION
        </button>
      </div>

      {editing && (
        <form onSubmit={saveChanges} className="mt-4 grid gap-3 border border-[#e8e7e2] bg-[#faf9f6] p-4 sm:grid-cols-2">
          <label className="text-[9px] tracking-wider text-[#777873]">
            STARTING BID (IDR)
            <input required min="1" step="1" type="number" value={startingBid} onChange={(event) => setStartingBid(event.target.value)} className="mt-2 w-full border border-black/15 bg-white px-3 py-2 text-xs text-[#20201e] outline-none focus:border-[#b3975c]" />
          </label>
          <label className="text-[9px] tracking-wider text-[#777873]">
            BID INCREMENT (IDR)
            <input required min="1" step="1" type="number" value={bidIncrement} onChange={(event) => setBidIncrement(event.target.value)} className="mt-2 w-full border border-black/15 bg-white px-3 py-2 text-xs text-[#20201e] outline-none focus:border-[#b3975c]" />
          </label>
          <label className="text-[9px] tracking-wider text-[#777873]">
            RESERVE PRICE (OPTIONAL)
            <input min={startingBid || "1"} step="1" type="number" value={reservePrice} onChange={(event) => setReservePrice(event.target.value)} className="mt-2 w-full border border-black/15 bg-white px-3 py-2 text-xs text-[#20201e] outline-none focus:border-[#b3975c]" />
          </label>
          <label className="text-[9px] tracking-wider text-[#777873]">
            STATUS
            <select value={status} onChange={(event) => setStatus(event.target.value)} className="mt-2 w-full border border-black/15 bg-white px-3 py-2 text-xs text-[#20201e] outline-none focus:border-[#b3975c]">
              <option value="draft">Draft</option>
              <option value="scheduled">Scheduled</option>
            </select>
          </label>
          <label className="text-[9px] tracking-wider text-[#777873]">
            START DATE & TIME
            <input required type="datetime-local" value={startAt} onChange={(event) => setStartAt(event.target.value)} className="mt-2 w-full border border-black/15 bg-white px-3 py-2 text-xs text-[#20201e] outline-none focus:border-[#b3975c]" />
          </label>
          <label className="text-[9px] tracking-wider text-[#777873]">
            END DATE & TIME
            <input required type="datetime-local" min={startAt} value={endAt} onChange={(event) => setEndAt(event.target.value)} className="mt-2 w-full border border-black/15 bg-white px-3 py-2 text-xs text-[#20201e] outline-none focus:border-[#b3975c]" />
          </label>

          {error && <p role="alert" className="text-xs text-red-700 sm:col-span-2">{error}</p>}
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <button type="submit" disabled={saving} className="bg-[#171817] px-4 py-3 text-[8px] font-semibold tracking-widest text-white transition hover:bg-[#806a3d] disabled:opacity-50">
              {saving ? "SAVING..." : "SAVE CHANGES"}
            </button>
            <button type="button" disabled={saving} onClick={() => setEditing(false)} className="px-3 py-3 text-[8px] tracking-widest text-[#777873] hover:text-black">DISCARD</button>
          </div>
        </form>
      )}

      {message && <p role="status" className="mt-3 text-[10px] text-green-700">{message}</p>}
      {error && !editing && <p role="alert" className="mt-3 text-[10px] text-red-700">{error}</p>}
      <p className="mt-2 text-[9px] leading-5 text-[#999a94]">
        Editing or cancellation is blocked once a participant deposit or bid has been recorded.
      </p>
    </div>
  );
}
