import Link from "next/link";
import SiteHeader from "../components/SiteHeader";
import { connection } from "next/server";
import { headers } from "next/headers";
import { Suspense } from "react";

type Auction = {
  id: string;
  starting_bid: number;
  current_bid: number;
  bid_increment: number;
  start_at: string;
  end_at: string;
  status: "scheduled" | "live" | "ended";
  vehicle: {
    id: string;
    slug: string;
    name: string;
    brand: string;
    category: string | null;
    year: number;
    image: string | null;
    mileage: number | null;
    transmission: string | null;
  };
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
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}


async function AuctionContent() {
  await connection();

  const requestHeaders = await headers();

  const host =
    requestHeaders.get("x-forwarded-host") ||
    requestHeaders.get("host");

  const protocol =
    requestHeaders.get("x-forwarded-proto") ||
    (host?.includes("localhost") ? "http" : "https");

  let auctions: Auction[] = [];
  let errorMessage = "";

  try {
    if (!host) {
      throw new Error("Unable to determine website address.");
    }

    const apiUrl = new URL(
      "/api/auctions",
      `${protocol}://${host}`
    );

    const response = await fetch(apiUrl.toString(), {
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    });

    const contentType =
      response.headers.get("content-type") || "";

    const responseText = await response.text();

    if (!contentType.includes("application/json")) {
      console.error(
        "Auction API returned non-JSON response:",
        response.status,
        responseText.slice(0, 500)
      );

      throw new Error(
        `Auction API returned an invalid response (HTTP ${response.status}).`
      );
    }

    let result;

    try {
      result = JSON.parse(responseText);
    } catch {
      throw new Error("Auction API returned invalid JSON.");
    }

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || "Unable to load auctions."
      );
    }

    if (!Array.isArray(result.auctions)) {
      throw new Error("Invalid auction data received.");
    }

    auctions = result.auctions as Auction[];
  } catch (error) {
    console.error("Auction page error:", error);

    errorMessage =
      error instanceof Error
        ? error.message
        : "Auction listings are temporarily unavailable.";
  }

  return (
    <>
      <SiteHeader />
      <main className="min-h-screen bg-[#f4f2ed] text-[#20201e]">
      {/* HERO */}
      <section className="relative overflow-hidden bg-[#171817] px-6 py-24 text-white sm:px-10 lg:px-16 lg:py-32">
        <div className="absolute -right-20 -top-32 h-96 w-96 rounded-full border border-[#c5a46d]/10" />
        <div className="absolute -right-5 -top-16 h-64 w-64 rounded-full border border-[#c5a46d]/10" />

        <div className="relative mx-auto max-w-[1400px]">
          <p className="text-[9px] tracking-[0.4em] text-[#c5a46d]">
            PRESTIGE CROWN / EXCLUSIVE COLLECTION
          </p>

          <h1 className="mt-7 max-w-3xl text-5xl font-light leading-tight tracking-tight sm:text-6xl lg:text-7xl">
            The art of
            <br />
            <span className="italic text-[#c5a46d]">the auction.</span>
          </h1>

          <p className="mt-7 max-w-xl text-xs leading-7 text-white/55 sm:text-sm">
            Discover exceptional vehicles and take part in an exclusive
            bidding experience. Every opportunity begins with the right bid.
          </p>

          <div className="mt-10 flex flex-wrap gap-3">
            <a
              href="#auction-list"
              className="inline-flex border border-[#c5a46d]/50 px-7 py-4 text-[9px] tracking-[0.2em] text-[#e0c99e] transition hover:bg-[#c5a46d] hover:text-[#171817]"
            >
              EXPLORE AUCTIONS ↓
            </a>
            <Link
              href="/auctions/register"
              className="inline-flex border border-white/25 bg-white px-7 py-4 text-[9px] font-semibold tracking-[0.2em] text-[#171817] transition hover:bg-[#e8dfcf]"
            >
              REGISTER FOR AUCTION →
            </Link>
          </div>
        </div>
      </section>

      {/* AUCTION LIST */}
      <section
        id="auction-list"
        className="mx-auto max-w-[1400px] px-5 py-16 sm:px-10 lg:px-16 lg:py-24"
      >
        <div className="flex flex-wrap items-end justify-between gap-5 border-b border-[#dcd9d1] pb-7">
          <div>
            <p className="text-[9px] tracking-[0.25em] text-[#9b8252]">
              THE AUCTION COLLECTION
            </p>
            <h2 className="mt-3 text-3xl font-light sm:text-4xl">
              Exceptional opportunities.
            </h2>
          </div>

          <p className="text-[9px] tracking-[0.15em] text-[#85867f]">
            {auctions.length} AUCTIONS AVAILABLE
          </p>
        </div>

        {errorMessage ? (
          <div className="py-24 text-center">
            <p className="text-sm text-red-700">{errorMessage}</p>
            <p className="mt-3 text-xs text-[#85867f]">
              Please try again later.
            </p>
          </div>
        ) : auctions.length === 0 ? (
          <div className="py-28 text-center">
            <p className="text-3xl text-[#b3975c]">♛</p>
            <h3 className="mt-6 text-xl font-light">
              No auctions available.
            </h3>
            <p className="mt-3 text-xs text-[#85867f]">
              Our next exclusive auction will be announced soon.
            </p>
            <Link
              href="/shop"
              className="mt-8 inline-flex bg-[#171817] px-7 py-4 text-[9px] tracking-[0.15em] text-white transition hover:bg-[#806a3d]"
            >
              EXPLORE COLLECTION →
            </Link>
          </div>
        ) : (
          <div className="mt-9 grid gap-7 sm:grid-cols-2 xl:grid-cols-3">
            {auctions.map((auction) => (
              <article
                key={auction.id}
                className="group overflow-hidden border border-[#dedbd3] bg-white transition duration-500 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-[#e9e7e1]">
                  {auction.vehicle.image ? (
                    <img
                      src={auction.vehicle.image}
                      alt={auction.vehicle.name}
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-4xl text-[#b3975c]">
                      ♛
                    </div>
                  )}

                  <span
                    className={`absolute left-4 top-4 px-3 py-2 text-[8px] font-semibold tracking-[0.15em] ${
                      auction.status === "live"
                        ? "bg-[#8c3027] text-white"
                        : "bg-[#171817] text-[#d9c49a]"
                    }`}
                  >
                    {auction.status === "live" ? "● LIVE AUCTION" : auction.status === "ended" ? "PAST AUCTION" : "UPCOMING"}
                  </span>
                </div>

                <div className="p-6 sm:p-7">
                  <p className="text-[8px] tracking-[0.25em] text-[#9b8252]">
                    {auction.vehicle.brand}
                  </p>

                  <h3 className="mt-2 text-xl font-light">
                    {auction.vehicle.name}
                  </h3>

                  <p className="mt-2 text-[10px] text-[#85867f]">
                    {auction.vehicle.year}
                    {auction.vehicle.transmission
                      ? ` / ${auction.vehicle.transmission}`
                      : ""}
                    {auction.vehicle.mileage != null
                      ? ` / ${Number(auction.vehicle.mileage).toLocaleString("id-ID")} km`
                      : ""}
                  </p>

                  <div className="mt-7 grid grid-cols-2 gap-4 border-y border-[#eeede8] py-5">
                    <div>
                      <p className="text-[8px] tracking-[0.15em] text-[#999a94]">
                        {auction.current_bid > auction.starting_bid
                          ? "CURRENT BID"
                          : "STARTING BID"}
                      </p>
                      <p className="mt-2 text-sm font-medium text-[#806a3d]">
                        {formatRupiah(auction.current_bid)}
                      </p>
                    </div>

                    <div>
                      <p className="text-[8px] tracking-[0.15em] text-[#999a94]">
                        BID INCREMENT
                      </p>
                      <p className="mt-2 text-sm">
                        {formatRupiah(auction.bid_increment)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5">
                    <p className="text-[8px] tracking-[0.15em] text-[#999a94]">
                      {auction.status === "ended" ? "AUCTION ENDED" : auction.status === "live" ? "AUCTION ENDS" : "AUCTION STARTS"}
                    </p>
                    <p className="mt-2 text-xs">
                      {formatDate(
                        auction.status === "live"
                          ? auction.end_at
                          : auction.start_at
                      )}
                    </p>
                  </div>

                  <Link
                    href={`/auctions/${auction.id}`}
                    className="mt-7 flex items-center justify-between border border-[#171817] px-5 py-4 text-[9px] font-semibold tracking-[0.15em] transition duration-300 hover:bg-[#171817] hover:text-white"
                  >
                    VIEW AUCTION DETAILS
                    <span>→</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* FOOTER CTA */}
      <section className="bg-[#e9e6de] px-6 py-16 text-center sm:px-10">
        <p className="text-[9px] tracking-[0.3em] text-[#9b8252]">
          PRESTIGE CROWN
        </p>
        <h2 className="mt-4 text-2xl font-light sm:text-3xl">
          Your next opportunity awaits.
        </h2>
        <Link
          href="/shop"
          className="mt-7 inline-flex bg-[#171817] px-7 py-4 text-[9px] tracking-[0.15em] text-white transition hover:bg-[#806a3d]"
        >
          DISCOVER OUR COLLECTION →
        </Link>
      </section>
      </main>
    </>
  );
}


function AuctionLoading() {
  return (
    <main className="min-h-screen animate-pulse bg-[#f4f2ed]">
      <div className="bg-[#171817] px-8 py-28">
        <div className="h-3 w-48 rounded bg-white/10" />
        <div className="mt-8 h-16 max-w-xl rounded bg-white/10" />
        <div className="mt-5 h-3 max-w-sm rounded bg-white/10" />
      </div>

      <div className="mx-auto max-w-[1400px] px-6 py-16">
        <div className="h-8 w-64 rounded bg-black/10" />
        <div className="mt-9 grid gap-7 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="overflow-hidden border border-[#dedbd3] bg-white"
            >
              <div className="aspect-[16/10] bg-black/10" />
              <div className="space-y-4 p-6">
                <div className="h-3 w-24 rounded bg-black/10" />
                <div className="h-6 w-48 rounded bg-black/10" />
                <div className="h-16 rounded bg-black/5" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

export default function AuctionsPage() {
  return (
    <Suspense fallback={<AuctionLoading />}>
      <AuctionContent />
    </Suspense>
  );
}
