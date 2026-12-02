
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Vehicle = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  year: number;
  price: number;
  image: string | null;
  mileage: string | null;
  transmission: string | null;
  status: string;
};

type AuctionStatus = "draft" | "scheduled";

function formatRupiah(value: string | number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function getLocalDateTime() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

async function readResponse(response: Response) {
  const text = await response.text();

  if (!text) return {};

  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Server memberikan respons yang tidak valid.");
  }
}

function LoadingSkeleton() {
  return (
    <div className="grid animate-pulse gap-6 lg:grid-cols-[1.5fr_0.8fr]">
      <div className="border border-black/10 bg-white p-6 md:p-9">
        <div className="h-3 w-32 rounded bg-black/10" />
        <div className="mt-4 h-6 w-56 rounded bg-black/10" />

        <div className="mt-10 space-y-6">
          <div className="h-12 rounded bg-black/5" />
          <div className="h-36 rounded bg-black/5" />
          <div className="grid gap-5 sm:grid-cols-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="h-14 rounded bg-black/5" />
            ))}
          </div>
          <div className="h-12 rounded bg-black/10" />
        </div>
      </div>

      <div className="space-y-6">
        <div className="h-72 rounded bg-[#171714]/10" />
        <div className="h-56 rounded bg-black/5" />
      </div>
    </div>
  );
}

export default function CreateAuctionForm() {
  const router = useRouter();
  const submitLock = useRef(false);
  const redirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehicleId, setVehicleId] = useState("");
  const [startingBid, setStartingBid] = useState("");
  const [bidIncrement, setBidIncrement] = useState("");
  const [reservePrice, setReservePrice] = useState("");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [status, setStatus] = useState<AuctionStatus>("draft");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [minimumDateTime, setMinimumDateTime] = useState("");

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadVehicles() {
      try {
        const response = await fetch("/api/admin/auctions", {
          cache: "no-store",
          signal: controller.signal,
        });

        const result = await readResponse(response);

        if (!response.ok) {
          throw new Error(result.error || "Unable to retrieve vehicles.");
        }

        if (!Array.isArray(result.vehicles)) {
          throw new Error("The vehicle data format is invalid.");
        }

        if (active) {
          setVehicles(result.vehicles);
        }
      } catch (err) {
        if (active && !controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to retrieve vehicle data."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    const minimumDateTimer = window.setTimeout(() => {
      setMinimumDateTime(getLocalDateTime());
    }, 0);
    loadVehicles();

    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(minimumDateTimer);

      if (redirectTimer.current) {
        clearTimeout(redirectTimer.current);
      }
    };
  }, []);

  const selectedVehicle = useMemo(
    () => vehicles.find((vehicle) => vehicle.id === vehicleId) ?? null,
    [vehicles, vehicleId]
  );

  const startingBidNumber = Number(startingBid);
  const bidIncrementNumber = Number(bidIncrement);
  const reservePriceNumber = Number(reservePrice);

  const validStartingBid =
    startingBid.trim() !== "" &&
    Number.isSafeInteger(startingBidNumber) &&
    startingBidNumber > 0;

  const validBidIncrement =
    bidIncrement.trim() !== "" &&
    Number.isSafeInteger(bidIncrementNumber) &&
    bidIncrementNumber > 0;

  const validReservePrice =
    reservePrice.trim() === "" ||
    (Number.isSafeInteger(reservePriceNumber) &&
      reservePriceNumber >= startingBidNumber &&
      reservePriceNumber > 0);

  const validDates =
    Boolean(startAt && endAt) &&
    new Date(startAt).getTime() > (minimumDateTime ? new Date(minimumDateTime).getTime() : Number.POSITIVE_INFINITY) &&
    new Date(endAt).getTime() > new Date(startAt).getTime();

  const canSubmit =
    Boolean(vehicleId) &&
    !loading &&
    !saving &&
    !success &&
    validStartingBid &&
    validBidIncrement &&
    validReservePrice &&
    validDates;

console.log("AUCTION FORM DEBUG", {
  vehicleId,
  loading,
  saving,
  success,
  startingBid,
  startingBidNumber,
  validStartingBid,
  bidIncrement,
  bidIncrementNumber,
  validBidIncrement,
  reservePrice,
  reservePriceNumber,
  validReservePrice,
  startAt,
  endAt,
  validDates,
  canSubmit,
});

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitLock.current || saving) return;

    setError("");
    setSuccess("");

    if (!vehicleId) {
      setError("Select a vehicle first.");
      return;
    }

    if (!validStartingBid) {
      setError("Harga awal harus berupa angka bulat lebih dari nol.");
      return;
    }

    if (!validBidIncrement) {
      setError("Kenaikan bid harus berupa angka bulat lebih dari nol.");
      return;
    }

    if (!validReservePrice) {
      setError("Reserve price tidak boleh di bawah harga awal.");
      return;
    }

    const startDate = new Date(startAt);
    const endDate = new Date(endAt);

    if (!startAt || !endAt || Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      setError("Enter valid start and end times.");
      return;
    }

    if (startDate.getTime() <= Date.now()) {
      setError("The auction start time must be in the future.");
      return;
    }

    if (endDate.getTime() <= startDate.getTime()) {
      setError("The end time must be later than the start time.");
      return;
    }

    submitLock.current = true;
    setSaving(true);

    try {
      const response = await fetch("/api/admin/auctions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          vehicle_id: vehicleId,
          starting_bid: startingBidNumber,
          bid_increment: bidIncrementNumber,
          reserve_price: reservePrice.trim()
            ? reservePriceNumber
            : null,
          start_at: startDate.toISOString(),
          end_at: endDate.toISOString(),
          status,
        }),
      });

      const result = await readResponse(response);

      if (!response.ok) {
        throw new Error(result.error || "Unable to create the auction.");
      }

      setSuccess("Auction created successfully. Redirecting to Auction Registry...");

      redirectTimer.current = setTimeout(() => {
        router.push("/admin/auctions");
        router.refresh();
      }, 900);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while creating the auction."
      );

      submitLock.current = false;
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <LoadingSkeleton />;
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid items-start gap-6 lg:grid-cols-[1.5fr_0.8fr]"
    >
      <div className="border border-black/10 bg-white p-6 shadow-[0_12px_45px_rgba(0,0,0,0.025)] md:p-9">
        <div className="border-b border-black/10 pb-5">
          <p className="text-[10px] tracking-[0.3em] text-[#a48754]">
            AUCTION DETAILS
          </p>
          <h3 className="mt-3 text-xl font-medium">
            Auction Configuration
          </h3>
          <p className="mt-2 text-xs leading-6 text-black/45">
            Configure the vehicle, bidding structure and auction schedule.
          </p>
        </div>

        <div className="mt-8">
          <label
            htmlFor="vehicle"
            className="text-[10px] tracking-[0.18em] text-black/65"
          >
            SELECT VEHICLE
          </label>

          <select
            id="vehicle"
            value={vehicleId}
            onChange={(event) => setVehicleId(event.target.value)}
            disabled={vehicles.length === 0 || saving}
            required
            className="mt-2 w-full border border-black/15 bg-[#faf9f6] px-4 py-3.5 text-sm outline-none transition focus:border-[#a48754] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <option value="">
              {vehicles.length
                ? "Select an inventory vehicle"
                : "No eligible vehicles available"}
            </option>

            {vehicles.map((vehicle) => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicle.brand} {vehicle.name} ({vehicle.year})
              </option>
            ))}
          </select>

          {!vehicles.length && (
            <p className="mt-3 text-xs leading-5 text-black/45">
              No eligible vehicles found. Make sure the vehicle is published
              and does not already have an active auction.
            </p>
          )}
        </div>

        {selectedVehicle && (
          <div className="mt-5 grid gap-5 border border-black/10 bg-[#faf9f6] p-4 sm:grid-cols-[180px_1fr]">
            {selectedVehicle.image ? (
              <img
                src={selectedVehicle.image}
                alt={`${selectedVehicle.brand} ${selectedVehicle.name}`}
                className="h-36 w-full object-cover"
              />
            ) : (
              <div className="flex h-36 items-center justify-center bg-[#eae6dd] text-[10px] tracking-widest text-black/40">
                NO VEHICLE IMAGE
              </div>
            )}

            <div className="flex flex-col justify-center">
              <p className="text-[10px] tracking-[0.2em] text-[#a48754]">
                SELECTED INVENTORY
              </p>

              <h4 className="mt-2 text-lg">
                {selectedVehicle.brand} {selectedVehicle.name}
              </h4>

              <p className="mt-2 text-xs text-black/50">
                {selectedVehicle.year} · {selectedVehicle.category}
              </p>

              {selectedVehicle.mileage && (
                <p className="mt-1 text-xs text-black/50">
                  Mileage: {selectedVehicle.mileage}
                </p>
              )}

              {selectedVehicle.transmission && (
                <p className="mt-1 text-xs text-black/50">
                  Transmission: {selectedVehicle.transmission}
                </p>
              )}

              <p className="mt-3 text-sm">
                Inventory Price: {formatRupiah(selectedVehicle.price)}
              </p>
            </div>
          </div>
        )}

        <div className="mt-9 border-b border-black/10 pb-5">
          <p className="text-[10px] tracking-[0.3em] text-[#a48754]">
            BIDDING STRUCTURE
          </p>
          <h3 className="mt-2 text-lg font-medium">
            Configure Auction Prices
          </h3>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="startingBid"
              className="text-[10px] tracking-wider text-black/65"
            >
              STARTING BID (IDR)
            </label>
            <input
              id="startingBid"
              type="number"
              min="1"
              step="1"
              required
              value={startingBid}
              onChange={(event) => setStartingBid(event.target.value)}
              placeholder="1500000000"
              disabled={saving}
              className="mt-2 w-full border border-black/15 bg-[#faf9f6] px-4 py-3.5 text-sm outline-none transition focus:border-[#a48754] disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="bidIncrement"
              className="text-[10px] tracking-wider text-black/65"
            >
              BID INCREMENT (IDR)
            </label>
            <input
              id="bidIncrement"
              type="number"
              min="1"
              step="1"
              required
              value={bidIncrement}
              onChange={(event) => setBidIncrement(event.target.value)}
              placeholder="25000000"
              disabled={saving}
              className="mt-2 w-full border border-black/15 bg-[#faf9f6] px-4 py-3.5 text-sm outline-none transition focus:border-[#a48754] disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="reservePrice"
              className="text-[10px] tracking-wider text-black/65"
            >
              RESERVE PRICE (OPTIONAL)
            </label>
            <input
              id="reservePrice"
              type="number"
              min={startingBidNumber > 0 ? startingBidNumber : 1}
              step="1"
              value={reservePrice}
              onChange={(event) => setReservePrice(event.target.value)}
              placeholder="Optional minimum price"
              disabled={saving}
              className="mt-2 w-full border border-black/15 bg-[#faf9f6] px-4 py-3.5 text-sm outline-none transition focus:border-[#a48754] disabled:opacity-60"
            />
            <p className="mt-2 text-[10px] text-black/40">
              Must be equal to or higher than the starting bid.
            </p>
          </div>

          <div>
            <label
              htmlFor="status"
              className="text-[10px] tracking-wider text-black/65"
            >
              AUCTION STATUS
            </label>
            <select
              id="status"
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as AuctionStatus)
              }
              disabled={saving}
              className="mt-2 w-full border border-black/15 bg-[#faf9f6] px-4 py-3.5 text-sm outline-none transition focus:border-[#a48754] disabled:opacity-60"
            >
              <option value="draft">Draft</option>
              <option value="scheduled">Scheduled</option>
            </select>
          </div>
        </div>

        <div className="mt-9 border-b border-black/10 pb-5">
          <p className="text-[10px] tracking-[0.3em] text-[#a48754]">
            AUCTION SCHEDULE
          </p>
          <h3 className="mt-2 text-lg font-medium">
            Set Auction Period
          </h3>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="startAt"
              className="text-[10px] tracking-wider text-black/65"
            >
              START DATE & TIME
            </label>
            <input
              id="startAt"
              type="datetime-local"
              required
              min={minimumDateTime}
              value={startAt}
              onChange={(event) => setStartAt(event.target.value)}
              disabled={saving}
              className="mt-2 w-full border border-black/15 bg-[#faf9f6] px-4 py-3.5 text-sm outline-none transition focus:border-[#a48754] disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="endAt"
              className="text-[10px] tracking-wider text-black/65"
            >
              END DATE & TIME
            </label>
            <input
              id="endAt"
              type="datetime-local"
              required
              min={startAt || minimumDateTime}
              value={endAt}
              onChange={(event) => setEndAt(event.target.value)}
              disabled={saving}
              className="mt-2 w-full border border-black/15 bg-[#faf9f6] px-4 py-3.5 text-sm outline-none transition focus:border-[#a48754] disabled:opacity-60"
            />
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-7 border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <p className="font-medium">Unable to create auction</p>
            <p className="mt-1 leading-6">{error}</p>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mt-7 border border-green-200 bg-green-50 p-4 text-sm text-green-700"
          >
            {success}
          </div>
        )}

        <div className="mt-8 border-t border-black/10 pt-6">
          <button
            type="submit"
            disabled={!canSubmit}
            className="group flex w-full items-center justify-center gap-3 bg-[#171714] px-6 py-4 text-[10px] tracking-[0.25em] text-white transition-all duration-300 hover:bg-[#a48754] hover:text-[#101416] hover:shadow-lg hover:shadow-[#a48754]/15 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-[#171714] disabled:hover:shadow-none"
          >
            {saving && (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            )}
            <span>
              {saving ? "CREATING AUCTION..." : "CREATE AUCTION"}
            </span>
          </button>

          <p className="mt-3 text-center text-[10px] leading-5 text-black/40">
            Auction configuration will be saved to the PRESTIGE CROWN database.
          </p>
        </div>
      </div>

      <aside className="space-y-6">
        <div className="bg-[#171714] p-7 text-white shadow-lg shadow-black/5">
          <p className="text-[10px] tracking-[0.3em] text-[#c6a66b]">
            AUCTION GUIDELINES
          </p>

          <h3 className="mt-4 text-2xl font-light leading-snug">
            Exclusive. Transparent. Competitive.
          </h3>

          <ul className="mt-7 space-y-5 text-xs leading-6 text-white/65">
            <li>
              <span className="mr-3 text-[#c6a66b]">01</span>
              Only eligible published vehicles can be auctioned.
            </li>
            <li>
              <span className="mr-3 text-[#c6a66b]">02</span>
              Every auction has a defined starting bid.
            </li>
            <li>
              <span className="mr-3 text-[#c6a66b]">03</span>
              Every bid follows the minimum increment.
            </li>
            <li>
              <span className="mr-3 text-[#c6a66b]">04</span>
              Start and end times define the auction period.
            </li>
            <li>
              <span className="mr-3 text-[#c6a66b]">05</span>
              Bid history is recorded in the database.
            </li>
          </ul>
        </div>

        <div className="border border-black/10 bg-white p-7">
          <p className="text-[10px] tracking-[0.25em] text-[#a48754]">
            AUCTION SUMMARY
          </p>

          <div className="mt-6 space-y-5 text-xs">
            <div className="flex justify-between gap-4">
              <span className="text-black/45">Vehicle</span>
              <span className="max-w-[65%] text-right">
                {selectedVehicle
                  ? `${selectedVehicle.brand} ${selectedVehicle.name}`
                  : "Not selected"}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-black/45">Starting Bid</span>
              <span className="text-right">
                {startingBid ? formatRupiah(startingBid) : "—"}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-black/45">Bid Increment</span>
              <span className="text-right">
                {bidIncrement ? formatRupiah(bidIncrement) : "—"}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-black/45">Reserve Price</span>
              <span className="text-right">
                {reservePrice ? formatRupiah(reservePrice) : "Not set"}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-black/45">Status</span>
              <span className="uppercase">{status}</span>
            </div>

            <div className="border-t border-black/10 pt-5">
              <p className="text-black/45">Auction Period</p>
              <p className="mt-2 leading-6">
                {startAt
                  ? new Date(startAt).toLocaleString("id-ID")
                  : "Start time not set"}
              </p>
              <p className="mt-1 leading-6 text-black/50">
                Until{" "}
                {endAt
                  ? new Date(endAt).toLocaleString("id-ID")
                  : "End time not set"}
              </p>
            </div>
          </div>
        </div>
      </aside>
    </form>
  );
}
