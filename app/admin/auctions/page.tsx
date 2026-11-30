
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import AdminLogoutButton from "../components/AdminLogoutButton";
import AuctionAdminActions from "./AuctionAdminActions";
import { createSupabaseServer } from "../../../lib/supabase/server";

const adminNavigation = [
  { label: "OVERVIEW", href: "/admin" },
  { label: "CONCIERGE INBOX", href: "/admin/concierge" },
  { label: "INVENTORY", href: "/admin/inventory" },
  { label: "ADD VEHICLE", href: "/admin/inventory/new" },
  { label: "AUCTION", href: "/admin/auctions" },
  { label: "BID MONITORING", href: "/admin/auctions/bids" },
  { label: "PARTICIPANT MANAGEMENT", href: "/admin/auction-approval" },
  { label: "DEPOSIT REVIEW", href: "/admin/auction-deposits" },
  { label: "AUCTION RESULTS", href: "/admin/auction-results" },
  { label: "SETTLEMENT RECORDS", href: "/admin/auction-settlements" },
  { label: "POST-SALE OPERATIONS", href: "/admin/post-sale" },
  { label: "AUCTION TERMS", href: "/auctions/terms" },
];

function AdminBrand() {
  return (
    <Link href="/admin" className="block">
      <p className="text-[10px] tracking-[0.35em] text-[#c5a46d]">
        PRESTIGE
      </p>
      <p className="text-xl font-light tracking-[0.18em]">CROWN</p>
      <p className="mt-2 text-[8px] tracking-[0.3em] text-white/40">
        ADMINISTRATION
      </p>
    </Link>
  );
}

function AdminNavigation() {
  return (
    <nav className="space-y-1">
      {adminNavigation.map((item) => {
        const active = item.href === "/admin/auctions";

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`group block rounded-sm border px-4 py-3 text-[10px] tracking-[0.12em] transition-all duration-300 ${
              active
                ? "border-[#c5a46d]/30 bg-[#c5a46d]/10 text-[#d6bd91]"
                : "border-transparent text-white/55 hover:border-white/10 hover:bg-white/[0.06] hover:text-white"
            }`}
          >
            <span className="flex items-center justify-between gap-2">
              {item.label}
              {active && (
                <span className="h-1 w-1 rounded-full bg-[#c5a46d]" />
              )}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

async function AuctionManagementContent() {
  await connection();

  const supabase = await createSupabaseAuthServer();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const adminEmails = (process.env.ADMIN_EMAIL || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!user.email || !adminEmails.includes(user.email.toLowerCase())) {
    redirect("/login?error=unauthorized");
  }

  const db = createSupabaseServer();

  const { data: auctionRows, error: auctionError } = await db
    .from("auctions")
    .select(
      "id, vehicle_id, starting_bid, reserve_price, bid_increment, start_at, end_at, status, result_status, winner_bid_id, ended_at, created_at"
    )
    .order("created_at", { ascending: false });

  const auctionIds = (auctionRows ?? []).map((item) => item.id);
  const vehicleIds = (auctionRows ?? []).map((item) => item.vehicle_id);

  const { data: vehicleRows, error: vehicleError } = vehicleIds.length
    ? await db
        .from("vehicles")
        .select("id, name, brand, year, image, slug")
        .in("id", vehicleIds)
    : { data: [], error: null };

  const { data: bidRows, error: bidError } = auctionIds.length
    ? await db
        .from("auction_bids")
        .select("auction_id, amount")
        .in("auction_id", auctionIds)
    : { data: [], error: null };

  const vehiclesMap = new Map(
    (vehicleRows ?? []).map((vehicle) => [vehicle.id, vehicle])
  );

  const winnerBidIds = (auctionRows ?? [])
    .map((auction) => auction.winner_bid_id)
    .filter((id): id is string => Boolean(id));

  const { data: winnerBidRows, error: winnerError } = winnerBidIds.length
    ? await db
        .from("auction_bids")
        .select("id, bidder_display_name, amount")
        .in("id", winnerBidIds)
    : { data: [], error: null };

  const winnerBidsMap = new Map(
    (winnerBidRows ?? []).map((bid) => [bid.id, bid])
  );

  const highestBids = new Map<string, number>();

  (bidRows ?? []).forEach((bid) => {
    const current = highestBids.get(bid.auction_id) ?? 0;
    const amount = Number(bid.amount);

    if (amount > current) {
      highestBids.set(bid.auction_id, amount);
    }
  });

  const auctions = (auctionRows ?? []).map((auction) => ({
    ...auction,
    vehicle: vehiclesMap.get(auction.vehicle_id),
    currentBid: highestBids.get(auction.id) ?? 0,
    winner: auction.winner_bid_id
      ? winnerBidsMap.get(auction.winner_bid_id) ?? null
      : null,
  }));

  const formatRupiah = (amount: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(amount);

  const formatDate = (date: string) =>
    new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(date));

  const stats = [
    {
      label: "TOTAL AUCTIONS",
      value: auctions.length,
      note: "All registered auctions",
      mark: "◇",
    },
    {
      label: "LIVE AUCTIONS",
      value: auctions.filter((a) => a.status === "live").length,
      note: "Currently accepting bids",
      mark: "◉",
    },
    {
      label: "UPCOMING",
      value: auctions.filter((a) => a.status === "scheduled").length,
      note: "Scheduled auctions",
      mark: "◷",
    },
    {
      label: "COMPLETED",
      value: auctions.filter((a) => a.status === "ended").length,
      note: "Finished auctions",
      mark: "✓",
    },
  ];

  const hasQueryError =
    auctionError || vehicleError || bidError || winnerError;

  return (
    <main className="min-h-screen overflow-x-clip bg-[#f4f2ed] text-[#20201e]">
      <div className="min-h-screen lg:grid lg:grid-cols-[236px_minmax(0,1fr)]">
        {/* DESKTOP SIDEBAR */}
        <aside className="hidden min-w-0 flex-col bg-[#171817] p-6 text-white lg:sticky lg:top-0 lg:flex lg:h-screen">
          <div className="mb-12">
            <AdminBrand />
          </div>

          <p className="mb-4 text-[9px] tracking-[0.25em] text-white/35">
            MAIN NAVIGATION
          </p>

          <AdminNavigation />

          <div className="mt-auto space-y-5 border-t border-white/10 pt-6">
            <div>
              <p className="text-[8px] tracking-[0.18em] text-white/35">
                AUCTION SYSTEM
              </p>
              <p className="mt-2 flex items-center gap-2 text-xs text-white/75">
                <span className="h-1.5 w-1.5 rounded-full bg-[#c5a46d]" />
                Management Center
              </p>
            </div>

            <Link
              href="/"
              className="block text-[9px] tracking-[0.15em] text-[#c5a46d] transition hover:text-white"
            >
              ← BACK TO WEBSITE
            </Link>

            <AdminLogoutButton />
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <section className="min-w-0 flex-1">
          {/* MOBILE NAVIGATION */}
          <div className="border-b border-black/10 bg-[#171817] px-5 py-5 text-white lg:hidden">
            <div className="flex items-center justify-between gap-4">
              <AdminBrand />
              <AdminLogoutButton />
            </div>

            <nav className="mt-6 flex gap-2 overflow-x-auto pb-2">
              {adminNavigation.map((item) => {
                const active = item.href === "/admin/auctions";

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`shrink-0 rounded-sm border px-3 py-2 text-[9px] tracking-[0.12em] transition ${
                      active
                        ? "border-[#c5a46d]/40 bg-[#c5a46d]/10 text-[#d6bd91]"
                        : "border-white/10 text-white/55 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* HEADER */}
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#dedbd3] bg-white px-5 py-6 sm:px-8 lg:px-12">
            <div>
              <p className="text-[9px] tracking-[0.3em] text-[#9b8055]">
                PRESTIGE CROWN / AUCTION CENTER
              </p>
              <h1 className="mt-3 text-[clamp(1.6rem,3vw,2.35rem)] font-light tracking-[-0.045em]">
                Auction Management
              </h1>
            </div>

            <span className="flex items-center gap-2 text-[9px] tracking-[0.12em] text-[#777873]">
              <span className="h-2 w-2 rounded-full bg-[#c5a46d]" />
              ADMIN WORKSPACE
            </span>
          </header>

          <div className="mx-auto max-w-[1500px] px-5 py-7 sm:px-8 lg:px-12 lg:py-10">
            {/* INTRO */}
            <div className="flex flex-col justify-between gap-6 border-b border-[#d9d8d1] pb-8 sm:flex-row sm:items-end">
              <div>
                <p className="text-[9px] font-semibold tracking-[0.22em] text-[#9b8252]">
                  EXCLUSIVE VEHICLE AUCTIONS
                </p>

                <h2 className="mt-3 text-[clamp(1.9rem,4vw,3.2rem)] font-light tracking-[-0.05em]">
                  The art of the{" "}
                  <span className="italic">winning bid.</span>
                </h2>

                <p className="mt-3 max-w-xl text-xs leading-6 text-[#777873]">
                  Kelola proses lelang kendaraan eksklusif PRESTIGE CROWN.
                  Atur jadwal, pantau penawaran, dan tentukan pemenang
                  melalui sistem yang transparan.
                </p>
              </div>

              <Link
                href="/admin/auctions/new"
                className="inline-flex w-fit items-center gap-3 bg-[#171817] px-5 py-4 text-[9px] font-semibold tracking-[0.15em] text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#806a3d] hover:shadow-lg"
              >
                <span className="text-base">＋</span>
                CREATE NEW AUCTION
              </Link>
            </div>

            {/* STATISTICS */}
            <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((item) => (
                <div
                  key={item.label}
                  className="border border-[#dedbd3] bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#b3975c] hover:shadow-md md:p-6"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-[8px] font-semibold tracking-[0.18em] text-[#85867f]">
                      {item.label}
                    </p>
                    <span className="text-lg text-[#b3975c]">
                      {item.mark}
                    </span>
                  </div>

                  <p className="mt-5 text-4xl font-light tracking-tight tabular-nums">
                    {item.value}
                  </p>

                  <p className="mt-2 text-[10px] text-[#999a94]">
                    {item.note}
                  </p>
                </div>
              ))}
            </div>

            {/* AUCTION OPERATIONS */}
            <div className="mt-9">
              <div className="mb-5">
                <p className="text-[8px] font-semibold tracking-[0.2em] text-[#9b8252]">
                  AUCTION OPERATIONS
                </p>
                <h3 className="mt-2 text-xl font-light">
                  Manage your auctions.
                </h3>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {[
                  {
                    href: "/admin/auctions",
                    mark: "◇",
                    title: "All Auctions",
                    description:
                      "Lihat dan kelola seluruh daftar kendaraan yang masuk ke dalam sistem lelang.",
                    action: "VIEW AUCTIONS",
                  },
                  {
                    href: "/admin/auctions/new",
                    mark: "＋",
                    title: "Create Auction",
                    description:
                      "Pilih kendaraan dari inventory dan buat jadwal lelang baru.",
                    action: "CREATE NOW",
                  },
                  {
                    href: "/admin/auctions/bids",
                    mark: "⌁",
                    title: "Bid Monitoring",
                    description:
                      "Pantau aktivitas penawaran, riwayat bid, dan perkembangan setiap lelang.",
                    action: "MONITOR BIDS",
                  },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group border border-[#dedbd3] bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#b3975c] hover:shadow-md"
                  >
                    <span className="text-2xl text-[#b3975c]">
                      {item.mark}
                    </span>

                    <h4 className="mt-6 text-sm font-medium tracking-wide">
                      {item.title}
                    </h4>

                    <p className="mt-2 text-xs leading-6 text-[#85867f]">
                      {item.description}
                    </p>

                    <p className="mt-6 text-[9px] font-semibold tracking-[0.15em] text-[#806a3d] transition group-hover:text-[#b3975c]">
                      {item.action} →
                    </p>
                  </Link>
                ))}
              </div>
            </div>

            {/* AUCTION REGISTRY */}
            <div className="mt-9 border border-[#dedbd3] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e8e7e2] px-5 py-5 sm:px-7">
                <div>
                  <p className="text-[8px] font-semibold tracking-[0.2em] text-[#9b8252]">
                    AUCTION REGISTRY
                  </p>
                  <h3 className="mt-2 text-lg font-light">
                    Auction listings
                  </h3>
                </div>

                <span className="border border-[#dedbd3] px-3 py-2 text-[8px] tracking-[0.14em] text-[#85867f]">
                  {auctions.length} REGISTERED AUCTIONS
                </span>
              </div>

              {hasQueryError ? (
                <div className="p-10 text-center">
                  <p className="text-sm text-red-700">
                    Failed to load auction data.
                  </p>
                  <p className="mt-2 text-xs text-[#85867f]">
                    Periksa tabel auctions, vehicles, dan auction_bids.
                  </p>
                </div>
              ) : auctions.length === 0 ? (
                <div className="px-5 py-16 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center border border-[#d7b76a]/50 text-2xl text-[#b3975c]">
                    ♛
                  </div>

                  <h4 className="mt-6 text-lg font-light">
                    No auctions registered yet.
                  </h4>

                  <p className="mt-3 text-xs text-[#85867f]">
                    Semua lelang yang dibuat akan muncul di sini.
                  </p>

                  <Link
                    href="/admin/auctions/new"
                    className="mt-7 inline-flex bg-[#171817] px-6 py-4 text-[9px] font-semibold tracking-[0.15em] text-white transition hover:bg-[#806a3d]"
                  >
                    CREATE YOUR FIRST AUCTION →
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-[#e8e7e2]">
                  {auctions.map((auction) => (
                    <div
                      key={auction.id}
                      className="grid gap-5 p-5 transition-colors duration-200 hover:bg-[#faf9f6] sm:p-7 xl:grid-cols-[1.2fr_1fr_1fr_auto] xl:items-center"
                    >
                      {/* VEHICLE */}
                      <div className="flex min-w-0 items-center gap-4">
                        {auction.vehicle?.image ? (
                          <img
                            src={auction.vehicle.image}
                            alt={auction.vehicle.name ?? "Auction vehicle"}
                            className="h-20 w-28 shrink-0 object-cover"
                          />
                        ) : (
                          <div className="flex h-20 w-28 shrink-0 items-center justify-center bg-[#f4f3ef] text-2xl text-[#b3975c]">
                            ♛
                          </div>
                        )}

                        <div className="min-w-0">
                          <p className="text-[8px] tracking-widest text-[#9b8252]">
                            {auction.vehicle?.brand ?? "UNKNOWN BRAND"}
                          </p>
                          <h4 className="mt-2 text-sm font-medium">
                            {auction.vehicle?.name ?? "Vehicle unavailable"}
                          </h4>
                          <p className="mt-1 text-[10px] text-[#85867f]">
                            {auction.vehicle?.year ?? "—"}
                          </p>
                        </div>
                      </div>

                      {/* BID INFORMATION */}
                      <div className="space-y-3">
                        <div>
                          <p className="text-[8px] tracking-widest text-[#999a94]">
                            STARTING BID
                          </p>
                          <p className="mt-1 text-sm">
                            {formatRupiah(Number(auction.starting_bid))}
                          </p>
                        </div>

                        <div>
                          <p className="text-[8px] tracking-widest text-[#999a94]">
                            HIGHEST BID
                          </p>
                          <p className="mt-1 text-sm font-medium text-[#9b8252]">
                            {auction.currentBid > 0
                              ? formatRupiah(auction.currentBid)
                              : "No bids yet"}
                          </p>
                        </div>

                        {auction.reserve_price != null && (
                          <p className="text-[9px] text-[#85867f]">
                            Reserve:{" "}
                            {formatRupiah(Number(auction.reserve_price))}
                          </p>
                        )}
                      </div>

                      {/* SCHEDULE */}
                      <div className="space-y-3">
                        <div>
                          <p className="text-[8px] tracking-widest text-[#999a94]">
                            START DATE
                          </p>
                          <p className="mt-1 text-[10px]">
                            {formatDate(auction.start_at)}
                          </p>
                        </div>

                        <div>
                          <p className="text-[8px] tracking-widest text-[#999a94]">
                            END DATE
                          </p>
                          <p className="mt-1 text-[10px]">
                            {formatDate(auction.end_at)}
                          </p>
                        </div>
                      </div>

                      {/* STATUS AND RESULT */}
                      <div className="flex flex-col items-start gap-3">
                        <span className="border border-[#d7b76a]/40 bg-[#d7b76a]/10 px-3 py-2 text-[8px] font-semibold tracking-widest text-[#806a3d]">
                          {auction.status.toUpperCase()}
                        </span>

                        {auction.status === "ended" && (
                          <div className="border-t border-[#e8e7e2] pt-3">
                            <p className="text-[8px] tracking-widest text-[#999a94]">
                              AUCTION RESULT
                            </p>

                            <p className="mt-2 text-[10px] font-semibold text-[#806a3d]">
                              {auction.result_status === "winner_selected"
                                ? "WINNER SELECTED"
                                : auction.result_status === "reserve_not_met"
                                  ? "RESERVE NOT MET"
                                  : "NO BIDS"}
                            </p>

                            {auction.winner && (
                              <div className="mt-3">
                                <p className="text-[8px] tracking-widest text-[#999a94]">
                                  WINNING BIDDER
                                </p>

                                <p className="mt-1 text-xs font-medium">
                                  {auction.winner.bidder_display_name}
                                </p>

                                <p className="mt-1 text-xs text-[#9b8252]">
                                  {formatRupiah(
                                    Number(auction.winner.amount)
                                  )}
                                </p>
                              </div>
                            )}

                            {auction.ended_at && (
                              <p className="mt-3 text-[9px] text-[#85867f]">
                                Ended: {formatDate(auction.ended_at)}
                              </p>
                            )}
                          </div>
                        )}

                        <p className="text-[9px] text-[#85867f]">
                          ID: {auction.id.slice(0, 8)}
                        </p>

                        <AuctionAdminActions
                          auction={{
                            id: auction.id,
                            status: auction.status,
                            starting_bid: auction.starting_bid,
                            reserve_price: auction.reserve_price,
                            bid_increment: auction.bid_increment,
                            start_at: auction.start_at,
                            end_at: auction.end_at,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* AUCTION INFORMATION */}
            <div className="mt-8 grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
              <div className="border border-[#dedbd3] bg-[#1b1d1f] p-6 text-white md:p-8">
                <p className="text-[8px] font-semibold tracking-[0.2em] text-[#d7b76a]">
                  AUCTION INTEGRITY
                </p>

                <h3 className="mt-4 text-2xl font-light">
                  Trust is part of the experience.
                </h3>

                <p className="mt-3 max-w-xl text-xs leading-6 text-white/55">
                  Setiap aktivitas lelang harus memiliki aturan yang jelas,
                  proses penawaran yang tercatat, dan hasil yang dapat
                  diverifikasi oleh administrator maupun peserta.
                </p>

                <div className="mt-7 grid gap-4 sm:grid-cols-2">
                  {[
                    "Verified bidder eligibility",
                    "Transparent bid history",
                    "Minimum bid increments",
                    "Automatic winner determination",
                  ].map((item) => (
                    <div key={item} className="flex items-center gap-3">
                      <span className="text-[#d7b76a]">✓</span>
                      <span className="text-[10px] tracking-wide text-white/75">
                        {item}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border border-[#dedbd3] bg-white p-6 md:p-8">
                <p className="text-[8px] font-semibold tracking-[0.2em] text-[#9b8252]">
                  SYSTEM INFORMATION
                </p>

                <h3 className="mt-4 text-xl font-light">
                  Auction infrastructure.
                </h3>

                <div className="mt-6 space-y-4">
                  {[
                    ["Auction database", "Connected"],
                    ["Real-time bidding", "RPC configured"],
                    ["Bid audit trail", "Database enabled"],
                    ["Winner management", "Configured"],
                    ["Bid monitoring", "Available"],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="flex items-center justify-between gap-3 border-b border-[#eeede8] pb-3"
                    >
                      <span className="text-[10px] text-[#777873]">
                        {label}
                      </span>
                      <span className="text-[9px] font-medium text-[#9b8252]">
                        {value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function AuctionLoading() {
  return (
    <main className="min-h-screen animate-pulse bg-[#f3f0e9]">
      <div className="min-h-screen lg:grid lg:grid-cols-[236px_minmax(0,1fr)]">
        <aside className="hidden w-[250px] shrink-0 bg-[#171817] p-7 lg:block">
          <div className="h-10 w-32 rounded bg-white/10" />
          <div className="mt-14 h-3 w-28 rounded bg-white/10" />

          <div className="mt-6 space-y-3">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="h-10 rounded bg-white/[0.06]"
              />
            ))}
          </div>
        </aside>

        <section className="min-w-0 flex-1 p-5 sm:p-10 lg:p-12">
          <div className="h-3 w-48 rounded bg-black/10" />
          <div className="mt-5 h-10 w-72 max-w-full rounded bg-black/10" />
          <div className="mt-3 h-3 w-64 max-w-full rounded bg-black/5" />

          <div className="mt-12 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-36 rounded border border-[#dedbd3] bg-white"
              />
            ))}
          </div>

          <div className="mt-8 h-48 rounded border border-[#dedbd3] bg-white" />
          <div className="mt-8 h-72 rounded border border-[#dedbd3] bg-white" />
        </section>
      </div>
    </main>
  );
}

export default function AuctionManagementPage() {
  return (
    <Suspense fallback={<AuctionLoading />}>
      <AuctionManagementContent />
    </Suspense>
  );
}
