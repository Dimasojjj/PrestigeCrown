
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { createSupabaseServer } from "../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import BidForm from "./BidForm";
import AuctionRealtime from "./AuctionRealtime";
import AuctionBidHistory from "./AuctionBidHistory";
import SiteHeader from "../../components/SiteHeader";
import SiteFooter from "../../components/SiteFooter";

type AuctionPageProps = {
  params: Promise<{ id: string }>;
};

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

async function AuctionDetailContent({ params }: AuctionPageProps) {
  await connection();

  const { id } = await params;

  const db = createSupabaseServer();
  const authSupabase = await createSupabaseAuthServer();

  const {
    data: { user },
  } = await authSupabase.auth.getUser();

  const { data: auction, error } = await db
    .from("auctions")
    .select(
      "id, vehicle_id, starting_bid, reserve_price, bid_increment, deposit_amount, start_at, end_at, status, result_status, winner_bid_id, ended_at"
    )
    .eq("id", id)
    .in("status", ["scheduled", "live", "ended"])
    .maybeSingle();

  if (error) {
    console.error("Auction detail error:", error);
    throw new Error("Failed to load auction.");
  }

  if (!auction) notFound();

  const { data: vehicle, error: vehicleError } = await db
    .from("vehicles")
    .select(
      "id, slug, name, brand, category, year, image, image_2, image_3, image_4, mileage, transmission, description, power"
    )
    .eq("id", auction.vehicle_id)
    .maybeSingle();

  if (vehicleError) {
    console.error("Auction vehicle error:", vehicleError);
    throw new Error("Failed to load auction vehicle.");
  }

  if (!vehicle) notFound();

  const { data: bids, error: bidError } = await db
    .from("auction_bids")
    .select("id, bidder_id, bidder_display_name, amount, created_at")
    .eq("auction_id", auction.id)
    .order("amount", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(10);

  if (bidError) {
    console.error("Auction bid history error:", bidError);
    throw new Error("Failed to load bid history.");
  }

  const bidRows = (bids ?? []) as AuctionBid[];

  let winnerBid: AuctionBid | null = null;

  if (auction.winner_bid_id) {
    const { data: winnerBidData, error: winnerBidError } = await db
      .from("auction_bids")
      .select("id, bidder_id, bidder_display_name, amount, created_at")
      .eq("id", auction.winner_bid_id)
      .eq("auction_id", auction.id)
      .maybeSingle();

    if (winnerBidError) {
      console.error("Auction winner query error:", winnerBidError);
    } else {
      winnerBid = winnerBidData as AuctionBid | null;
    }
  }

  const highestBid =
    bidRows.length > 0
      ? Number(bidRows[0].amount)
      : 0;

  const nextMinimumBid =
    bidRows.length > 0
      ? highestBid + Number(auction.bid_increment)
      : Number(auction.starting_bid);

  // This is a request-time server render after connection(), so a fresh clock value is intentional.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  const startTime = new Date(auction.start_at).getTime();
  const endTime = new Date(auction.end_at).getTime();

  const isLive =
    auction.status === "live" &&
    startTime <= now &&
    endTime > now;

  const isEnded =
    auction.status === "ended" ||
    (auction.status === "live" && endTime <= now);

  const isUpcoming =
    auction.status === "scheduled" ||
    (auction.status === "live" && startTime > now);

  // STATUS PESERTA
  let customer: {
    id: string;
    auction_verified: boolean | null;
    auction_access_status: string | null;
    auction_display_name: string | null;
  } | null = null;

  if (user) {
    const { data: customerData, error: customerError } = await db
      .from("customers")
      .select(
        "id, auction_verified, auction_access_status, auction_display_name"
      )
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (customerError) {
      console.error("Auction participant error:", customerError);
    } else {
      customer = customerData;
    }
  }

  let demoDepositStatus: string | null = null;
  if (customer) {
    const { data: demoDeposit, error: demoDepositError } = await db
      .from("auction_deposits")
      .select("status, amount")
      .eq("auction_id", auction.id)
      .eq("customer_id", customer.id)
      .maybeSingle();

    if (demoDepositError) {
      console.error("Auction demo deposit error:", demoDepositError);
      throw new Error("Failed to load deposit status.");
    }

    demoDepositStatus =
      demoDeposit?.status === "verified" &&
      Number(demoDeposit.amount) === Number(auction.deposit_amount)
        ? "verified"
        : demoDeposit?.status ?? null;
  }

  const hasVerifiedDemoDeposit = demoDepositStatus === "verified";

  let customerHighestBid: { id: string; amount: number } | null = null;
  if (customer) {
    const { data: ownBid, error: ownBidError } = await db
      .from("auction_bids")
      .select("id, amount")
      .eq("auction_id", auction.id)
      .eq("bidder_id", customer.id)
      .order("amount", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (ownBidError) {
      console.error("Customer auction position error:", ownBidError);
    } else {
      customerHighestBid = ownBid as { id: string; amount: number } | null;
    }
  }

  const currentHighestBid = bidRows[0] ?? null;
  const isCurrentUserLeading =
    Boolean(customer) &&
    Boolean(currentHighestBid) &&
    currentHighestBid.bidder_id === customer?.id;

  const isCurrentUserWinner =
    isEnded &&
    Boolean(customer) &&
    Boolean(winnerBid) &&
    winnerBid?.bidder_id === customer?.id;

  const hasOwnBid = Boolean(customerHighestBid);

  const hasAnotherWinner =
    isEnded &&
    hasOwnBid &&
    Boolean(winnerBid) &&
    Boolean(customer) &&
    winnerBid?.bidder_id !== customer?.id;

  const isApproved =
    customer?.auction_access_status === "approved" &&
    customer?.auction_verified === true &&
    Boolean(customer.auction_display_name?.trim());

  const canBid =
    Boolean(user) &&
    Boolean(customer) &&
    isApproved &&
    hasVerifiedDemoDeposit &&
    isLive;

  const gallery = [
    vehicle.image,
    vehicle.image_2,
    vehicle.image_3,
    vehicle.image_4,
  ].filter(
    (image): image is string =>
      typeof image === "string" && image.trim().length > 0
  );

  return (
    <main className="min-h-screen overflow-x-clip bg-[#f4f2ed] text-[#20201e]">
      <SiteHeader />
      <AuctionRealtime auctionId={auction.id} />

      {/* HEADER */}
      <section className="relative isolate overflow-hidden bg-[#101416] px-5 pb-12 pt-10 text-white sm:px-8 sm:pb-16 sm:pt-12 lg:px-14 lg:pb-20">
        <div className="relative mx-auto max-w-[1440px]">
          <Link
            href="/auctions"
            className="text-[10px] tracking-[0.16em] text-[#A5ADAE] transition-colors hover:text-[#E0CCA0]"
          >
            ← KEMBALI KE RUANG LELANG
          </Link>

          <div className="mt-7 flex flex-wrap items-center gap-2.5">
            <span className="border border-[#C5A66A]/45 px-3 py-2 text-[9px] tracking-[0.16em] text-[#E0CCA0]">
              LELANG PRESTIGE CROWN
            </span>

            <span
              className={`px-3 py-2 text-[8px] tracking-[0.2em] ${
                isLive
                  ? "bg-[#8c3027] text-white"
                  : isEnded
                    ? "bg-white/10 text-white/60"
                    : "bg-[#C8A96E]/15 text-[#C8A96E]"
              }`}
            >
              {isLive ? "● LIVE NOW" : isCurrentUserWinner ? "WINNER" : hasAnotherWinner ? "YOU DID NOT WIN" : isEnded ? "AUCTION ENDED" : "UPCOMING"}
            </span>
          </div>

          <h1 className="pc-display mt-6 max-w-4xl text-[clamp(2.4rem,5.6vw,5rem)] font-medium leading-[0.98] tracking-[-0.035em]">
            {vehicle.name}
          </h1>

          <p className="mt-4 text-[11px] font-medium tracking-[0.14em] text-[#A5ADAE]">
            {vehicle.brand} / {vehicle.year}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-5 pt-6 sm:px-8 lg:px-14">
        <p className="border-l-2 border-[#C5A66A] bg-[#EAE7DE] px-5 py-4 text-[11px] leading-6 text-[#555A57]">
          This page records bidding activity. No payments or fund transfers are processed through this website.
        </p>
      </div>

      {/* MAIN CONTENT */}
      <section className="mx-auto grid max-w-[1440px] items-start gap-7 px-5 py-8 sm:px-8 sm:py-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(320px,.75fr)] lg:gap-10 lg:px-14 lg:py-14">
        <div>
          {/* GALERI KENDARAAN */}
          <div className="grid gap-4">
            <div className="flex items-center justify-between border-b border-[#D8D4CA] pb-3">
              <p className="text-[10px] font-semibold tracking-[0.2em] text-[#8B6E3F]">VISUAL ARCHIVE</p>
              <p className="text-[9px] tracking-[0.12em] text-[#92948E]">{gallery.length} PHOTOGRAPHS</p>
            </div>
            {gallery.length > 0 ? (
              <>
                <div className="group relative aspect-[4/3] overflow-hidden bg-[#E7E3D9] sm:aspect-[16/9]">
                  <img
                    src={gallery[0]}
                    alt={vehicle.name}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.025]"
                  />
                </div>

                {gallery.length > 1 && (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
                    {gallery.slice(1).map((image, index) => (
                      <div
                        key={`${image}-${index}`}
                        className="group aspect-[16/10] overflow-hidden border border-[#D8D4CA] bg-[#E7E3D9]"
                      >
                        <img
                          src={image}
                          alt={`${vehicle.name} gallery ${index + 2}`}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="flex aspect-[16/9] items-center justify-center bg-[#e8e5de] text-5xl text-[#b3975c]">
                PRESTIGE CROWN
              </div>
            )}
          </div>

          {/* VEHICLE INFORMATION */}
          <div className="mt-12 border-b border-[#D8D4CA] pb-8 sm:mt-14">
            <p className="text-[10px] font-semibold tracking-[0.2em] text-[#8B6E3F]">
              VEHICLE DOSSIER
            </p>

            <h2 className="pc-display mt-3 text-3xl font-medium tracking-[-0.025em] text-[#202527] sm:text-4xl">
              Vehicle Overview
            </h2>

            {vehicle.description && (
              <p className="mt-6 max-w-3xl whitespace-pre-line text-sm leading-8 text-[#666B67]">
                {vehicle.description}
              </p>
            )}
          </div>

          {/* SPECIFICATIONS */}
          <div className="mt-10">
            <p className="text-[10px] font-semibold tracking-[0.2em] text-[#8B6E3F]">
              SPESIFIKASI KENDARAAN
            </p>

            <div className="mt-5 grid grid-cols-2 gap-px border border-[#D8D4CA] bg-[#D8D4CA] sm:grid-cols-3">
              {[
                ["YEAR", vehicle.year],
                ["CATEGORY", vehicle.category || "—"],
                [
                  "MILEAGE",
                  vehicle.mileage != null
                    ? `${Number(vehicle.mileage).toLocaleString("id-ID")} km`
                    : "—",
                ],
                ["TRANSMISSION", vehicle.transmission || "—"],
                ["POWER", vehicle.power || "—"],
              ].map(([label, value]) => (
                <div
                  key={String(label)}
                  className="min-w-0 bg-[#FCFAF5] p-4 sm:p-5"
                >
                  <p className="text-[9px] font-medium tracking-[0.14em] text-[#8A8E88]">
                    {label}
                  </p>
                  <p className="mt-3 break-words text-sm font-semibold text-[#202527]">{value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* PERSONAL AUCTION POSITION */}
          {customer && (
            <section className={`mt-10 border p-6 sm:p-7 ${
              isEnded
                ? isCurrentUserWinner
                  ? "border-[#C5A66A] bg-[#F3F0E8]"
                  : hasAnotherWinner
                    ? "border-[#D8D4CA] bg-[#F5EFEC]"
                    : "border-[#D8D4CA] bg-white"
                : isCurrentUserLeading
                  ? "border-[#C5A66A] bg-[#F3F0E8]"
                  : hasOwnBid
                    ? "border-[#D8D4CA] bg-[#F5EFEC]"
                    : "border-[#D8D4CA] bg-white"
            }`}>
              <p className="text-[9px] font-semibold tracking-[0.2em] text-[#8B6E3F]">YOUR BID POSITION</p>
              {isEnded ? (
                isCurrentUserWinner ? (
                  <>
                    <p className="mt-3 text-2xl font-semibold tracking-wide text-[#8B6E3F]">WINNER</p>
                    <p className="mt-2 text-xs leading-6 text-[#666B67]">Congratulations. Your account is recorded as the winner of this auction.</p>
                    <div className="mt-5 border-t border-[#C5A66A]/30 pt-4">
                      <p className="text-[8px] font-semibold tracking-[0.18em] text-[#8B6E3F]">NEXT STEPS</p>
                      <p className="mt-2 text-sm font-medium">Continue to Settlement</p>
                      <p className="mt-2 text-[11px] leading-6 text-[#666B67]">View the result records and next-step status on the Settlement page in your account.</p>
                      <Link href="/account/auction-settlements" className="mt-4 inline-flex border border-[#8B6E3F] bg-[#8B6E3F] px-5 py-3 text-[9px] font-semibold tracking-[0.16em] text-white transition hover:bg-[#202527]">OPEN SETTLEMENT →</Link>
                    </div>
                  </>
                ) : hasAnotherWinner ? (
                  <>
                    <p className="mt-3 text-2xl font-semibold tracking-wide text-[#8F5148]">YOU DID NOT WIN</p>
                    <p className="mt-2 text-xs leading-6 text-[#666B67]">Your account is not recorded as the winner of this auction.</p>
                    <div className="mt-5 border-t border-[#D8D4CA] pt-4">
                      <p className="text-[8px] font-semibold tracking-[0.18em] text-[#8F5148]">NEXT STEPS</p>
                      <p className="mt-2 text-sm font-medium">View your deposit status and auction history</p>
                      <p className="mt-2 text-[11px] leading-6 text-[#666B67]">This auction result is saved in your account history. Open Deposit History to view available refund status records.</p>
                      <Link href="/account/auction-deposits#deposit-history" className="mt-4 inline-flex border border-[#8F5148] px-5 py-3 text-[9px] font-semibold tracking-[0.16em] text-[#8F5148] transition hover:bg-[#8F5148] hover:text-white">VIEW DEPOSIT STATUS →</Link><Link href="/auctions" className="mt-4 inline-flex border border-[#202527] px-5 py-3 text-[9px] font-semibold tracking-[0.16em] transition hover:bg-[#202527] hover:text-white">EXPLORE OTHER AUCTIONS</Link>
                    </div>
                  </>
                ) : auction.result_status === "reserve_not_met" ? (
                  <>
                    <p className="mt-3 text-xl font-medium text-[#8B6E3F]">NO WINNER DECLARED</p>
                    <p className="mt-2 text-xs leading-6 text-[#666B67]">The reserve price was not met, so no winner has been appointed. Check Deposit History to view your account status records.</p>
                    <Link href="/account/auction-deposits#deposit-history" className="mt-4 inline-flex border border-[#8B6E3F] px-5 py-3 text-[9px] font-semibold tracking-[0.16em] text-[#8B6E3F] transition hover:bg-[#8B6E3F] hover:text-white">VIEW DEPOSIT STATUS →</Link>
                  </>
                ) : (
                  <>
                    <p className="mt-3 text-xl font-medium">AUCTION ENDED</p>
                    <p className="mt-2 text-xs leading-6 text-[#666B67]">There are no bids from your account in this auction.</p>
                  </>
                )
              ) : isCurrentUserLeading ? (
                <>
                  <p className="mt-3 text-xl font-medium text-[#8B6E3F]">YOU ARE LEADING THE BIDDING</p>
                  <p className="mt-2 text-xs leading-6 text-[#666B67]">Your bid is currently the highest. This position may change if another bid is placed before the auction ends.</p>
                  <p className="mt-4 text-lg font-medium text-[#8B6E3F]">{formatRupiah(highestBid)}</p>
                </>
              ) : hasOwnBid ? (
                <>
                  <p className="mt-3 text-xl font-medium text-[#8F5148]">YOU HAVE BEEN OUTBID</p>
                  <p className="mt-2 text-xs leading-6 text-[#666B67]">Another participant has placed a higher bid. You can still submit a new bid while the auction is active.</p>
                  <p className="mt-4 text-lg font-medium text-[#8F5148]">Highest Bid: {formatRupiah(highestBid)}</p>
                </>
              ) : (
                <>
                  <p className="mt-3 text-xl font-medium">YOU HAVE NOT PLACED A BID</p>
                  <p className="mt-2 text-xs leading-6 text-[#666B67]">Your account status will be updated once your first bid is recorded.</p>
                </>
              )}
            </section>
          )}

          <AuctionBidHistory
            bids={bidRows}
            customerId={customer?.id ?? null}
          />
        </div>

        {/* AUCTION PANEL */}
        <aside>
          <div className="overflow-hidden border border-[#D8D4CA] border-t-[3px] border-t-[#C5A66A] bg-[#FCFAF5] p-5 shadow-[0_20px_55px_rgba(32,37,39,0.07)] sm:p-7 lg:sticky lg:top-24">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] font-semibold tracking-[0.18em] text-[#8B6E3F]">
                RINGKASAN LELANG
              </p>

              <span
                className={`px-3 py-2 text-[8px] tracking-widest ${
                  isLive
                    ? "bg-[#8c3027] text-white"
                    : isEnded
                      ? "bg-[#F3F0E8] text-[#666B67]"
                      : "bg-[#F3F0E8] text-[#8B6E3F]"
                }`}
              >
                {isLive ? "● LIVE" : isCurrentUserWinner ? "WINNER" : hasAnotherWinner ? "DID NOT WIN" : isEnded ? "ENDED" : "UPCOMING"}
              </span>
            </div>

            <p className="mt-10 text-[9px] font-semibold tracking-[0.18em] text-[#8A8E88]">
              {bidRows.length > 0 ? "PENAWARAN TERTINGGI" : "HARGA PEMBUKA"}
            </p>

            <p className="pc-display mt-3 break-words text-[clamp(2rem,3.5vw,2.8rem)] font-medium leading-tight tracking-[-0.035em] text-[#8B6E3F]">
              {formatRupiah(
                bidRows.length > 0
                  ? highestBid
                  : Number(auction.starting_bid)
              )}
            </p>

            <div className="mt-8 space-y-5 border-y border-[#D8D4CA] py-6">
              <div className="flex justify-between gap-4">
                <span className="text-[10px] text-[#666B67]">
                  Starting Price
                </span>
                <span className="text-xs">
                  {formatRupiah(Number(auction.starting_bid))}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-[10px] text-[#666B67]">
                  Bid Increment
                </span>
                <span className="text-xs">
                  {formatRupiah(Number(auction.bid_increment))}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-[10px] text-[#666B67]">
                  Next Minimum Bid
                </span>
                <span className="text-xs font-semibold text-[#8B6E3F]">
                  {formatRupiah(nextMinimumBid)}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-[10px] text-[#666B67]">Status peserta</span>
                <span className="text-xs font-medium text-[#8B6E3F]">Disetujui</span>
              </div>
            </div>

            {/* AUCTION SCHEDULE */}
            <div className="mt-8 space-y-6">
              <div>
                <p className="text-[8px] tracking-[0.15em] text-[#85867F]">
                  LELANG DIMULAI
                </p>
                <p className="mt-2 text-xs">
                  {formatDate(auction.start_at)}
                </p>
              </div>

              <div>
                <p className="text-[8px] tracking-[0.15em] text-[#85867F]">
                  LELANG ENDED
                </p>
                <p className="mt-2 text-xs">
                  {formatDate(auction.end_at)}
                </p>
              </div>
            </div>

            {isEnded && (
              <div className="mt-7 border border-[#D8D4CA] border-t-[2px] border-t-[#C5A66A] bg-[#F3F0E8] p-5 sm:p-6">
                <p className="text-[9px] font-semibold tracking-[0.2em] text-[#8B6E3F]">
                  HASIL LELANG
                </p>

                {auction.result_status === "winner_selected" && winnerBid ? (
                  <>
                    <p className="mt-3 text-sm font-semibold text-[#8B6E3F]">
                      PENAWARAN TERTINGGI TERCATAT
                    </p>
                    <div className="mt-4 space-y-3">
                      <div>
                        <p className="text-[9px] font-medium tracking-[0.15em] text-[#85867F]">
                          PENAWAR TERTINGGI
                        </p>
                        <p className="mt-1 text-sm font-medium">
                          {winnerBid.bidder_display_name}
                        </p>
                      </div>
                      <div>
                        <p className="text-[9px] font-medium tracking-[0.15em] text-[#85867F]">
                          PENAWARAN AKHIR
                        </p>
                        <p className="mt-1 text-xl font-semibold text-[#8B6E3F]">
                          {formatRupiah(Number(winnerBid.amount))}
                        </p>
                      </div>
                    </div>
                  </>
                ) : auction.result_status === "reserve_not_met" ? (
                  <>
                    <p className="mt-3 text-sm font-semibold text-[#8B6E3F]">
                      RESERVE PRICE NOT MET
                    </p>
                    <p className="mt-2 text-[11px] leading-6 text-[#666B67]">
                      The auction has ended, but the highest bid did not meet the required reserve price.
                    </p>
                  </>
                ) : auction.result_status === "no_bids" ? (
                  <>
                    <p className="mt-3 text-sm font-semibold text-[#8B6E3F]">
                      NO BIDS PLACED
                    </p>
                    <p className="mt-2 text-[11px] leading-6 text-[#666B67]">
                      No bids were recorded in this auction.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mt-3 text-sm font-semibold text-[#8B6E3F]">
                      RESULT UNDER REVIEW
                    </p>
                    <p className="mt-2 text-[11px] leading-6 text-[#666B67]">
                      The auction has passed its end time. The official result is awaiting system processing.
                    </p>
                  </>
                )}

                {auction.ended_at && (
                  <p className="mt-4 border-t border-[#D8D4CA] pt-3 text-[9px] text-[#85867F]">
                    ENDED: {formatDate(auction.ended_at)}
                  </p>
                )}
              </div>
            )}

            {/* PARTISIPASI STATUS */}
            <div className="mt-8 border-t border-[#D8D4CA] pt-7">
              <p className="text-[9px] font-semibold tracking-[0.2em] text-[#8B6E3F]">
                PARTISIPASI
              </p>

              {!user ? (
                <>
                  <h3 className="mt-3 text-lg font-light">
                    Sign In to Participate
                  </h3>
                  <p className="mt-2 text-[11px] leading-6 text-[#666B67]">
                    Sign in and register your account as a participant to take part in bidding.
                  </p>
                  <Link
                    href="/login"
                    className="mt-6 flex items-center justify-center bg-[#202527] px-5 py-4 text-[9px] font-semibold tracking-[0.15em] text-white transition-colors hover:bg-[#8B6E3F]"
                  >
                    MASUK UNTUK MELANJUTKAN →
                  </Link>
                </>
              ) : !customer ? (
                <>
                  <h3 className="mt-3 text-lg font-light">
                    Participant Registration
                  </h3>
                  <p className="mt-2 text-[11px] leading-6 text-[#666B67]">
                    You do not have an auction participant profile yet. Please
                    melakukan registrasi terlebih dahulu.
                  </p>
                  <Link
                    href="/auctions/register"
                    className="mt-6 flex items-center justify-center bg-[#202527] px-5 py-4 text-[9px] font-semibold tracking-[0.15em] text-white transition-colors hover:bg-[#8B6E3F]"
                  >
                    DAFTAR SEBAGAI PESERTA →
                  </Link>
                </>
              ) : !isApproved ? (
                <>
                  <h3 className="mt-3 text-lg font-light">
                    {customer.auction_access_status === "suspended"
                      ? "Auction Access Suspended"
                      : customer.auction_access_status === "pending"
                        ? "Pendaftaran sedang ditinjau"
                        : customer.auction_access_status === "rejected"
                          ? "Registration Not Approved"
                          : "Complete Registration"}
                  </h3>

                  <p className="mt-2 text-[11px] leading-6 text-[#666B67]">
                    {customer.auction_access_status === "suspended"
                      ? "Auction access for your account has been suspended by the administrator. Contact Concierge for more information."
                      : customer.auction_access_status === "pending"
                        ? "Your registration is awaiting administrator review and approval. You cannot place bids yet."
                        : customer.auction_access_status === "rejected"
                          ? "Your participant registration has not been approved. Please review your registration information."
                          : "You must complete registration and receive administrator approval before placing bids."}
                  </p>

                  {customer.auction_access_status === "suspended" ? (
                    <Link href="/account/concierge" className="mt-6 flex items-center justify-center bg-[#202527] px-5 py-4 text-[9px] font-semibold tracking-[0.15em] text-white transition-colors hover:bg-[#8B6E3F]">
                      HUBUNGI CONCIERGE →
                    </Link>
                  ) : customer.auction_access_status !== "pending" && (
                    <Link
                      href="/auctions/register"
                      className="mt-6 flex items-center justify-center border border-[#202527] px-5 py-4 text-[9px] font-semibold tracking-[0.15em] transition-colors hover:bg-[#202527] hover:text-white"
                    >
                      {customer.auction_access_status === "rejected"
                        ? "PERIKSA REGISTRASI →"
                        : "DAFTAR SEBAGAI PESERTA →"}
                    </Link>
                  )}
                </>
              ) : !hasVerifiedDemoDeposit && !isEnded ? (
                <>
                  <h3 className="mt-3 text-lg font-light">
                    Participant Requirements
                  </h3>
                  <p className="mt-2 text-[11px] leading-6 text-[#666B67]">
                    The administrative requirements for this lot are not yet complete. Review your participant information in the account center before joining the session.
                  </p>
                  <Link
                    href="/account/auction-deposits"
                    className="mt-6 flex items-center justify-center bg-[#202527] px-5 py-4 text-[9px] font-semibold tracking-[0.15em] text-white transition-colors hover:bg-[#8B6E3F]"
                  >
                    LIHAT PERSYARATAN PESERTA →
                  </Link>
                </>
              ) : !isLive ? (
                <>
                  <h3 className="mt-3 text-lg font-light">
                    {isEnded
                      ? "Auction Ended"
                      : "You Are Ready to Participate"}
                  </h3>
                  <p className="mt-2 text-[11px] leading-6 text-[#666B67]">
                    {isEnded
                      ? "The bidding period for this auction has ended."
                      : hasVerifiedDemoDeposit
                      ? "Your participant requirements have been approved. The bidding room will be available when the auction begins."
                      : "Complete the participant requirements before the auction begins."}
                  </p>
                </>
              ) : (
                <>
                  <h3 className="mt-3 text-lg font-light">
                    Bidding Access Active
                  </h3>
                  <p className="mt-2 text-[11px] leading-6 text-[#666B67]">
                    Your bidding access is active. Review each bid amount before submitting. Results and follow-up actions are subject to official confirmation from the organizer.
                  </p>

                  {canBid && (
                    <BidForm
                      key={auction.id + "-" + nextMinimumBid}
                      auctionId={auction.id}
                      minimumBid={nextMinimumBid}
                      bidIncrement={Number(auction.bid_increment)}
                      isLive={isLive}
                    />
                  )}
                </>
              )}

              <p className="mt-5 border-t border-[#D8D4CA] pt-4 text-[9px] leading-5 text-[#85867F]">
                The history on this page records bidding activity only. It is not proof of payment or a purchase agreement. Final results and follow-up actions are subject to official confirmation from the organizer.
              </p>
            </div>
          </div>
        </aside>
      </section>

      <SiteFooter />
    </main>
  );
}

function AuctionDetailLoading() {
  return (
    <main className="min-h-screen animate-pulse bg-[#f4f2ed]">
      <div className="bg-[#101416] px-6 py-16 sm:px-10">
        <div className="h-3 w-40 rounded bg-white/10" />
        <div className="mt-10 h-10 max-w-md rounded bg-white/10" />
        <div className="mt-4 h-3 w-48 rounded bg-white/10" />
      </div>

      <div className="mx-auto grid max-w-[1400px] gap-8 px-5 py-10 sm:px-10 lg:grid-cols-[1.3fr_.7fr] lg:px-16">
        <div>
          <div className="aspect-[16/9] bg-black/10" />
          <div className="mt-8 h-24 bg-black/5" />
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="h-24 bg-black/5" />
            ))}
          </div>
        </div>

        <div className="h-[500px] bg-white" />
      </div>
    </main>
  );
}

export default function AuctionDetailPage({
  params,
}: AuctionPageProps) {
  return (
    <Suspense fallback={<AuctionDetailLoading />}>
      <AuctionDetailContent params={params} />
    </Suspense>
  );
}
