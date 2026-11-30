
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { createSupabaseServer } from "../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import BidForm from "./BidForm";
import AuctionRealtime from "./AuctionRealtime";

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
      throw new Error("Failed to load demonstration deposit status.");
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
      <AuctionRealtime auctionId={auction.id} />

      {/* HEADER */}
      <section className="relative isolate overflow-hidden bg-[#151918] px-5 pb-10 pt-8 text-white sm:px-8 sm:pb-14 sm:pt-10 lg:px-14 lg:pb-16">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-[#D7B76A]/10" />
        <div className="relative mx-auto max-w-[1440px]">
          <Link
            href="/auctions"
            className="text-[9px] tracking-[0.2em] text-white/50 transition hover:text-[#C8A96E]"
          >
            ← KEMBALI KE RUANG LELANG
          </Link>

          <div className="mt-7 flex flex-wrap items-center gap-2.5">
            <span className="border border-[#C8A96E]/40 px-3 py-2 text-[8px] tracking-[0.2em] text-[#C8A96E]">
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
              {isLive ? "● SEDANG BERLANGSUNG" : isCurrentUserWinner ? "PEMENANG" : hasAnotherWinner ? "ANDA TIDAK MENANG" : isEnded ? "LELANG SELESAI" : "AKAN DATANG"}
            </span>
          </div>

          <h1 className="mt-5 max-w-4xl text-[clamp(2rem,5.4vw,4.6rem)] font-light leading-[1.02] tracking-[-0.05em]">
            {vehicle.name}
          </h1>

          <p className="mt-3 text-xs tracking-wide text-white/45">
            {vehicle.brand} / {vehicle.year}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-5 pt-5 sm:px-8 lg:px-14">
        <p className="border border-[#C8A96E]/25 bg-[#16181D] px-4 py-3 text-[10px] leading-5 text-white/60">
          Catatan penawaran pada halaman ini hanya untuk demonstrasi. Tidak ada pembayaran atau perpindahan dana melalui situs ini.
        </p>
      </div>

      {/* MAIN CONTENT */}
      <section className="mx-auto grid max-w-[1440px] items-start gap-7 px-5 py-8 sm:px-8 sm:py-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(320px,.75fr)] lg:gap-10 lg:px-14 lg:py-14">
        <div>
          {/* GALERI KENDARAAN */}
          <div className="grid gap-3">
            {gallery.length > 0 ? (
              <>
                <div className="aspect-[4/3] overflow-hidden bg-[#e8e5de] sm:aspect-[16/9]">
                  <img
                    src={gallery[0]}
                    alt={vehicle.name}
                    className="h-full w-full object-cover"
                  />
                </div>

                {gallery.length > 1 && (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
                    {gallery.slice(1).map((image, index) => (
                      <div
                        key={`${image}-${index}`}
                        className="aspect-[16/10] overflow-hidden bg-[#e8e5de]"
                      >
                        <img
                          src={image}
                          alt={`${vehicle.name} gallery ${index + 2}`}
                          className="h-full w-full object-cover"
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
          <div className="mt-8 border-b border-[#dcd9d1] pb-6 sm:mt-10">
            <p className="text-[9px] tracking-[0.25em] text-[#9b8252]">
              INFORMASI LOT
            </p>

            <h2 className="mt-3 text-xl font-light tracking-[-0.025em] sm:text-2xl">
              Ringkasan kendaraan
            </h2>

            {vehicle.description && (
              <p className="mt-5 whitespace-pre-line text-xs leading-7 text-[#777873]">
                {vehicle.description}
              </p>
            )}
          </div>

          {/* SPECIFICATIONS */}
          <div className="mt-8">
            <p className="text-[9px] tracking-[0.2em] text-[#9b8252]">
              SPESIFIKASI KENDARAAN
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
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
                  className="min-w-0 border border-[#dedbd3] bg-white p-4 sm:p-5"
                >
                  <p className="text-[8px] tracking-[0.18em] text-[#999a94]">
                    {label}
                  </p>
                  <p className="mt-3 text-sm">{value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* PERSONAL AUCTION POSITION */}
          {customer && (
            <section className={`mt-10 border p-6 sm:p-7 ${
              isEnded
                ? isCurrentUserWinner
                  ? "border-[#b89b5e] bg-[#f7f2e6]"
                  : hasAnotherWinner
                    ? "border-[#d9b9b4] bg-[#faf1ef]"
                    : "border-[#dedbd3] bg-white"
                : isCurrentUserLeading
                  ? "border-[#b89b5e] bg-[#f7f2e6]"
                  : hasOwnBid
                    ? "border-[#d9b9b4] bg-[#faf1ef]"
                    : "border-[#dedbd3] bg-white"
            }`}>
              <p className="text-[9px] tracking-[0.22em] text-[#9b8252]">POSISI PENAWARAN ANDA</p>
              {isEnded ? (
                isCurrentUserWinner ? (
                  <>
                    <p className="mt-3 text-2xl font-semibold tracking-wide text-[#806a3d]">PEMENANG</p>
                    <p className="mt-2 text-xs leading-6 text-[#777873]">Selamat, akun Anda tercatat sebagai pemenang pada hasil akhir lelang ini.</p>
                    <div className="mt-5 border-t border-[#b89b5e]/30 pt-4">
                      <p className="text-[8px] tracking-[0.18em] text-[#9b8252]">TAHAP SELANJUTNYA</p>
                      <p className="mt-2 text-sm font-medium">Lanjut ke menu pelunasan</p>
                      <p className="mt-2 text-[10px] leading-6 text-[#777873]">Lihat catatan hasil dan status tahap berikutnya melalui halaman Pelunasan di akun Anda.</p>
                      <Link href="/account/auction-settlements" className="mt-4 inline-flex border border-[#806a3d] bg-[#806a3d] px-5 py-3 text-[9px] tracking-[0.16em] text-white transition hover:bg-[#171817]">BUKA MENU PELUNASAN →</Link>
                    </div>
                  </>
                ) : hasAnotherWinner ? (
                  <>
                    <p className="mt-3 text-2xl font-semibold tracking-wide text-[#963f35]">ANDA TIDAK MENANG</p>
                    <p className="mt-2 text-xs leading-6 text-[#777873]">Akun Anda tidak tercatat sebagai pemenang pada hasil akhir lelang ini.</p>
                    <div className="mt-5 border-t border-[#d9b9b4] pt-4">
                      <p className="text-[8px] tracking-[0.18em] text-[#963f35]">TAHAP SELANJUTNYA</p>
                      <p className="mt-2 text-sm font-medium">Lihat status deposit dan riwayat lelang Anda</p>
                      <p className="mt-2 text-[10px] leading-6 text-[#777873]">Hasil lelang ini tersimpan pada riwayat akun. Buka riwayat deposit untuk melihat catatan status pengembalian yang tersedia.</p>
                      <Link href="/account/auction-deposits#deposit-history" className="mt-4 inline-flex border border-[#963f35] px-5 py-3 text-[9px] tracking-[0.16em] text-[#963f35] transition hover:bg-[#963f35] hover:text-white">LIHAT RIWAYAT DEPOSIT →</Link><Link href="/auctions" className="mt-4 inline-flex border border-[#171817] px-5 py-3 text-[9px] tracking-[0.16em] transition hover:bg-[#171817] hover:text-white">JELAJAHI LELANG LAIN</Link>
                    </div>
                  </>
                ) : auction.result_status === "reserve_not_met" ? (
                  <>
                    <p className="mt-3 text-xl font-medium text-[#806a3d]">BELUM ADA HASIL PEMENANG</p>
                    <p className="mt-2 text-xs leading-6 text-[#777873]">Harga cadangan belum tercapai sehingga belum ada pemenang yang ditetapkan. Periksa riwayat deposit untuk melihat catatan status akun Anda.</p>
                    <Link href="/account/auction-deposits#deposit-history" className="mt-4 inline-flex border border-[#806a3d] px-5 py-3 text-[9px] tracking-[0.16em] text-[#806a3d] transition hover:bg-[#806a3d] hover:text-white">LIHAT RIWAYAT DEPOSIT →</Link>
                  </>
                ) : (
                  <>
                    <p className="mt-3 text-xl font-medium">LELANG TELAH BERAKHIR</p>
                    <p className="mt-2 text-xs leading-6 text-[#777873]">Tidak ada penawaran dari akun Anda pada lelang ini.</p>
                  </>
                )
              ) : isCurrentUserLeading ? (
                <>
                  <p className="mt-3 text-xl font-medium text-[#806a3d]">ANDA MEMIMPIN PENAWARAN</p>
                  <p className="mt-2 text-xs leading-6 text-[#777873]">Penawaran akun Anda saat ini berada di posisi tertinggi. Posisi dapat berubah jika ada penawaran berikutnya sebelum waktu berakhir.</p>
                  <p className="mt-4 text-lg font-medium text-[#806a3d]">{formatRupiah(highestBid)}</p>
                </>
              ) : hasOwnBid ? (
                <>
                  <p className="mt-3 text-xl font-medium text-[#963f35]">PENAWARAN ANDA TELAH TERLAMPAUI</p>
                  <p className="mt-2 text-xs leading-6 text-[#777873]">Peserta lain telah mengajukan penawaran yang lebih tinggi. Anda masih dapat mengirim penawaran baru selama lelang berlangsung.</p>
                  <p className="mt-4 text-lg font-medium text-[#963f35]">Penawaran tertinggi: {formatRupiah(highestBid)}</p>
                </>
              ) : (
                <>
                  <p className="mt-3 text-xl font-medium">ANDA BELUM MENAWAR</p>
                  <p className="mt-2 text-xs leading-6 text-[#777873]">Status akun Anda akan diperbarui setelah penawaran pertama tercatat.</p>
                </>
              )}
            </section>
          )}

          {/* BID HISTORY */}
          <div className="mt-9 overflow-hidden border border-[#dedbd3] bg-white sm:mt-12">
            <div className="flex items-center justify-between border-b border-[#e8e7e2] px-6 py-5">
              <div>
                <p className="text-[8px] tracking-[0.2em] text-[#9b8252]">
                  AKTIVITAS PENAWARAN
                </p>
                <h2 className="mt-2 text-xl font-light">
                  Riwayat penawaran
                </h2>
              </div>

              <span className="text-[8px] tracking-[0.15em] text-[#999a94]">
                {bidRows.length} PENAWARAN TERBARU
              </span>
            </div>

            {bidRows.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-2xl text-[#b3975c]">PRESTIGE CROWN</p>
                <p className="mt-3 text-xs text-[#85867f]">
                  Belum ada penawaran.
                </p>
                <p className="mt-2 text-[9px] text-[#aaa9a2]">
                  Penawaran akan tercatat setelah akses peserta disetujui.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#eeede8]">
                {bidRows.map((bid, index) => (
                  <div
                    key={bid.id}
                    className={`flex items-center justify-between gap-4 px-6 py-5 ${customer && bid.bidder_id === customer.id ? "bg-[#f7f2e6]" : ""}`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-[#f4f2ed] text-[10px] text-[#9b8252]">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium">
                          {bid.bidder_display_name}
                        </p>
                        <p className="mt-1 text-[9px] text-[#999a94]">
                          {formatDate(bid.created_at)}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      {index === 0 && (
                        <p className="mb-1 text-[8px] tracking-widest text-[#9b8252]">
                          PENAWARAN TERTINGGI
                        </p>
                      )}
                      <p className="text-sm font-medium">
                        {formatRupiah(Number(bid.amount))}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* AUCTION PANEL */}
        <aside>
          <div className="border border-[#dedbd3] bg-white p-5 shadow-[0_18px_50px_rgba(30,29,25,0.045)] sm:p-7 lg:sticky lg:top-6">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[9px] tracking-[0.2em] text-[#9b8252]">
                RINGKASAN LELANG
              </p>

              <span
                className={`px-3 py-2 text-[8px] tracking-widest ${
                  isLive
                    ? "bg-[#8c3027] text-white"
                    : isEnded
                      ? "bg-[#e8e5de] text-[#777873]"
                      : "bg-[#f0ede5] text-[#806a3d]"
                }`}
              >
                {isLive ? "● LIVE" : isCurrentUserWinner ? "PEMENANG" : hasAnotherWinner ? "NOT WON" : isEnded ? "ENDED" : "AKAN DATANG"}
              </span>
            </div>

            <p className="mt-9 text-[8px] tracking-[0.2em] text-[#999a94]">
              {bidRows.length > 0 ? "PENAWARAN TERTINGGI" : "HARGA PEMBUKA"}
            </p>

            <p className="mt-3 break-words text-[clamp(1.65rem,3vw,2.25rem)] font-light tracking-tight text-[#806a3d]">
              {formatRupiah(
                bidRows.length > 0
                  ? highestBid
                  : Number(auction.starting_bid)
              )}
            </p>

            <div className="mt-7 space-y-5 border-y border-[#eeede8] py-6">
              <div className="flex justify-between gap-4">
                <span className="text-[10px] text-[#85867f]">
                  Harga pembuka
                </span>
                <span className="text-xs">
                  {formatRupiah(Number(auction.starting_bid))}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-[10px] text-[#85867f]">
                  Kelipatan penawaran
                </span>
                <span className="text-xs">
                  {formatRupiah(Number(auction.bid_increment))}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-[10px] text-[#85867f]">
                  Minimum penawaran berikutnya
                </span>
                <span className="text-xs font-semibold text-[#806a3d]">
                  {formatRupiah(nextMinimumBid)}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-[10px] text-[#85867f]">Participation</span>
                <span className="text-xs">Approved access</span>
              </div>
            </div>

            {/* AUCTION SCHEDULE */}
            <div className="mt-7 space-y-5">
              <div>
                <p className="text-[8px] tracking-[0.15em] text-[#999a94]">
                  LELANG DIMULAI
                </p>
                <p className="mt-2 text-xs">
                  {formatDate(auction.start_at)}
                </p>
              </div>

              <div>
                <p className="text-[8px] tracking-[0.15em] text-[#999a94]">
                  LELANG BERAKHIR
                </p>
                <p className="mt-2 text-xs">
                  {formatDate(auction.end_at)}
                </p>
              </div>
            </div>

            {isEnded && (
              <div className="mt-7 border border-[#dedbd3] bg-[#f8f7f3] p-5">
                <p className="text-[8px] tracking-[0.2em] text-[#9b8252]">
                  HASIL LELANG
                </p>

                {auction.result_status === "winner_selected" && winnerBid ? (
                  <>
                    <p className="mt-3 text-sm font-semibold text-[#806a3d]">
                      PENAWARAN TERTINGGI RECORDED
                    </p>
                    <div className="mt-4 space-y-3">
                      <div>
                        <p className="text-[8px] tracking-[0.15em] text-[#999a94]">
                          PENAWAR TERTINGGI
                        </p>
                        <p className="mt-1 text-sm font-medium">
                          {winnerBid.bidder_display_name}
                        </p>
                      </div>
                      <div>
                        <p className="text-[8px] tracking-[0.15em] text-[#999a94]">
                          PENAWARAN AKHIR
                        </p>
                        <p className="mt-1 text-xl font-semibold text-[#806a3d]">
                          {formatRupiah(Number(winnerBid.amount))}
                        </p>
                      </div>
                    </div>
                  </>
                ) : auction.result_status === "reserve_not_met" ? (
                  <>
                    <p className="mt-3 text-sm font-semibold text-[#806a3d]">
                      HARGA RESERVASI TIDAK TERCAPAI
                    </p>
                    <p className="mt-2 text-[10px] leading-6 text-[#85867f]">
                      Lelang telah berakhir, tetapi penawaran tertinggi belum mencapai harga minimum yang ditetapkan.
                    </p>
                  </>
                ) : auction.result_status === "no_bids" ? (
                  <>
                    <p className="mt-3 text-sm font-semibold text-[#806a3d]">
                      BELUM ADA PENAWARAN
                    </p>
                    <p className="mt-2 text-[10px] leading-6 text-[#85867f]">
                      Tidak ada penawaran yang tercatat pada lelang ini.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mt-3 text-sm font-semibold text-[#806a3d]">
                      HASIL SEDANG DITINJAU
                    </p>
                    <p className="mt-2 text-[10px] leading-6 text-[#85867f]">
                      Lelang telah melewati waktu berakhir. Hasil resmi sedang menunggu pemrosesan sistem.
                    </p>
                  </>
                )}

                {auction.ended_at && (
                  <p className="mt-4 border-t border-[#dedbd3] pt-3 text-[9px] text-[#999a94]">
                    ENDED: {formatDate(auction.ended_at)}
                  </p>
                )}
              </div>
            )}

            {/* PARTISIPASI STATUS */}
            <div className="mt-8 border-t border-[#eeede8] pt-7">
              <p className="text-[9px] tracking-[0.2em] text-[#9b8252]">
                PARTISIPASI
              </p>

              {!user ? (
                <>
                  <h3 className="mt-3 text-lg font-light">
                    Masuk untuk berpartisipasi
                  </h3>
                  <p className="mt-2 text-[10px] leading-6 text-[#85867f]">
                    Masuk dan daftarkan akun sebagai peserta untuk mengikuti proses penawaran.
                  </p>
                  <Link
                    href="/login"
                    className="mt-6 flex items-center justify-center bg-[#171817] px-5 py-4 text-[9px] font-semibold tracking-[0.15em] text-white transition hover:bg-[#806a3d]"
                  >
                    MASUK UNTUK MELANJUTKAN →
                  </Link>
                </>
              ) : !customer ? (
                <>
                  <h3 className="mt-3 text-lg font-light">
                    Pendaftaran peserta
                  </h3>
                  <p className="mt-2 text-[10px] leading-6 text-[#85867f]">
                    Anda belum memiliki profil peserta lelang. Silakan
                    melakukan registrasi terlebih dahulu.
                  </p>
                  <Link
                    href="/auctions/register"
                    className="mt-6 flex items-center justify-center bg-[#171817] px-5 py-4 text-[9px] font-semibold tracking-[0.15em] text-white transition hover:bg-[#806a3d]"
                  >
                    REGISTER TO PARTICIPATE →
                  </Link>
                </>
              ) : !isApproved ? (
                <>
                  <h3 className="mt-3 text-lg font-light">
                    {customer.auction_access_status === "suspended"
                      ? "Auction access suspended"
                      : customer.auction_access_status === "pending"
                        ? "Application under review"
                        : customer.auction_access_status === "rejected"
                          ? "Registration not approved"
                          : "Complete your registration"}
                  </h3>

                  <p className="mt-2 text-[10px] leading-6 text-[#85867f]">
                    {customer.auction_access_status === "suspended"
                      ? "Akses lelang akun Anda sedang ditangguhkan oleh Admin. Hubungi Concierge untuk informasi lebih lanjut."
                      : customer.auction_access_status === "pending"
                        ? "Registrasi Anda sedang menunggu pemeriksaan dan persetujuan admin. Anda belum dapat melakukan penawaran."
                        : customer.auction_access_status === "rejected"
                          ? "Registrasi peserta Anda belum disetujui. Silakan periksa kembali informasi registrasi."
                          : "Anda perlu menyelesaikan registrasi dan mendapatkan persetujuan admin sebelum dapat melakukan penawaran."}
                  </p>

                  {customer.auction_access_status === "suspended" ? (
                    <Link href="/account/concierge" className="mt-6 flex items-center justify-center bg-[#171817] px-5 py-4 text-[9px] font-semibold tracking-[0.15em] text-white transition hover:bg-[#806a3d]">
                      CONTACT CONCIERGE →
                    </Link>
                  ) : customer.auction_access_status !== "pending" && (
                    <Link
                      href="/auctions/register"
                      className="mt-6 flex items-center justify-center border border-[#171817] px-5 py-4 text-[9px] font-semibold tracking-[0.15em] transition hover:bg-[#171817] hover:text-white"
                    >
                      {customer.auction_access_status === "rejected"
                        ? "REVIEW REGISTRATION →"
                        : "REGISTER TO PARTICIPATE →"}
                    </Link>
                  )}
                </>
              ) : !hasVerifiedDemoDeposit && !isEnded ? (
                <>
                  <h3 className="mt-3 text-lg font-light">
                    Participant requirements
                  </h3>
                  <p className="mt-2 text-[10px] leading-6 text-[#85867f]">
                    Persyaratan administrasi untuk lot ini belum tercatat lengkap. Periksa informasi administrasi peserta melalui pusat akun sebelum mengikuti sesi.
                  </p>
                  <Link
                    href="/account/auction-deposits"
                    className="mt-6 flex items-center justify-center bg-[#171817] px-5 py-4 text-[9px] font-semibold tracking-[0.15em] text-white transition hover:bg-[#806a3d]"
                  >
                    VIEW PARTICIPANT REQUIREMENTS →
                  </Link>
                </>
              ) : !isLive ? (
                <>
                  <h3 className="mt-3 text-lg font-light">
                    {isEnded
                      ? "Auction has ended"
                      : "You are ready to participate"}
                  </h3>
                  <p className="mt-2 text-[10px] leading-6 text-[#85867f]">
                    {isEnded
                      ? "Periode penawaran untuk lelang ini telah berakhir."
                      : hasVerifiedDemoDeposit
                      ? "Persyaratan peserta telah disetujui. Ruang penawaran akan tersedia ketika lelang dimulai."
                      : "Selesaikan persyaratan administrasi peserta sebelum lelang dimulai."}
                  </p>
                </>
              ) : (
                <>
                  <h3 className="mt-3 text-lg font-light">
                    Akses penawaran aktif
                  </h3>
                  <p className="mt-2 text-[10px] leading-6 text-[#85867f]">
                    Akses penawaran Anda telah aktif. Pastikan setiap nilai penawaran telah diperiksa sebelum dikirim. Penetapan hasil dan tindak lanjut mengikuti konfirmasi resmi penyelenggara.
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

              <p className="mt-5 border-t border-[#eeede8] pt-4 text-[9px] leading-5 text-[#999a94]">
                Riwayat pada halaman ini merupakan catatan aktivitas penawaran. Pencatatan tersebut bukan bukti pembayaran atau perjanjian jual beli; hasil akhir dan tindak lanjut wajib mengikuti konfirmasi resmi penyelenggara.
              </p>
            </div>
          </div>
        </aside>
      </section>
    </main>
  );
}

function AuctionDetailLoading() {
  return (
    <main className="min-h-screen animate-pulse bg-[#f4f2ed]">
      <div className="bg-[#171817] px-6 py-16 sm:px-10">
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
