import Link from "next/link";
import SiteHeader from "../components/SiteHeader";
import AuctionCollection from "./AuctionCollection";
import { connection } from "next/server";
import { headers } from "next/headers";
import { Suspense } from "react";
import { createSupabaseAuthServer } from "@/lib/supabase/auth-server";
import { createSupabaseServer } from "@/lib/supabase/server";

type AuctionParticipantStatus =
  | "guest"
  | "not_registered"
  | "pending"
  | "needs_revision"
  | "approved"
  | "rejected"
  | "suspended";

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

async function getAuctionParticipantStatus(): Promise<AuctionParticipantStatus> {
  try {
    const authSupabase = await createSupabaseAuthServer();
    const {
      data: { user },
      error: authError,
    } = await authSupabase.auth.getUser();

    if (authError || !user) return "guest";

    const adminSupabase = createSupabaseServer();
    const { data: customer, error: customerError } = await adminSupabase
      .from("customers")
      .select("id, auction_access_status, auction_verified")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (customerError) {
      console.error("Auction participant status lookup error:", customerError);
      return "not_registered";
    }

    if (!customer) return "not_registered";

    const { data: submission, error: submissionError } = await adminSupabase
      .from("auction_verification_submissions")
      .select("status")
      .eq("customer_id", customer.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (submissionError) {
      console.error("Auction verification submission lookup error:", submissionError);
      return "not_registered";
    }

    if (customer.auction_access_status === "suspended") return "suspended";

    if (
      submission?.status === "pending" ||
      submission?.status === "needs_revision" ||
      submission?.status === "rejected"
    ) {
      return submission.status;
    }

    if (
      submission?.status === "approved" ||
      customer.auction_verified ||
      customer.auction_access_status === "approved"
    ) {
      return "approved";
    }

    return "not_registered";
  } catch (error) {
    console.error("Unable to resolve auction participant status:", error);
    return "guest";
  }
}

async function AuctionContent() {
  await connection();

  const participantStatus = await getAuctionParticipantStatus();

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
      <main className="min-h-screen bg-[#0D0E11] text-[#F3F0E8]">
      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-[#16181D] px-5 pb-12 pt-28 text-white sm:px-8 sm:pb-16 sm:pt-32 lg:px-14 lg:pb-20 lg:pt-36">

        <div className="relative mx-auto grid max-w-[1440px] items-end gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(260px,.75fr)] lg:gap-16">
          <div className="min-w-0">
            <p className="text-[8px] font-semibold tracking-[0.32em] text-[#C8A96E] sm:text-[9px]">
              PRESTIGE CROWN / LELANG KENDARAAN PRESTIGE
            </p>

            <h1 className="mt-5 max-w-3xl text-[clamp(2.6rem,7vw,5.8rem)] font-light leading-[0.98] tracking-[-0.055em]">
              Ruang untuk
              <br />
              <span className="italic text-[#C8A96E]">penawaran pilihan.</span>
            </h1>

            <p className="mt-6 max-w-xl text-xs leading-6 text-white/60 sm:text-sm sm:leading-7">
              Lihat detail kendaraan, jadwal sesi, dan catatan penawaran. Seluruh aktivitas lelang pada situs ini merupakan demonstrasi, bukan transaksi atau penawaran yang mengikat.
            </p>
          </div>

          <aside className="border border-white/10 bg-[#22252C] p-5 sm:p-6">
            <p className="text-[8px] font-semibold tracking-[0.24em] text-[#C8A96E]">CARA MENGIKUTI</p>
            <ol className="mt-5 grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
              <li className="flex gap-3">
                <span className="text-sm font-light text-[#C8A96E]">01</span>
                <span><strong className="block text-[10px] font-medium tracking-wide text-white">Pelajari setiap lot</strong><span className="mt-1 block text-[10px] leading-5 text-white/45">Periksa detail kendaraan, jadwal, dan ketentuan lelang.</span></span>
              </li>
              <li className="flex gap-3">
                <span className="text-sm font-light text-[#C8A96E]">02</span>
                <span><strong className="block text-[10px] font-medium tracking-wide text-white">Periksa akses akun</strong><span className="mt-1 block text-[10px] leading-5 text-white/45">Baca informasi partisipasi sebelum mengikuti sesi.</span></span>
              </li>
              <li className="flex gap-3">
                <span className="text-sm font-light text-[#C8A96E]">03</span>
                <span><strong className="block text-[10px] font-medium tracking-wide text-white">Pantau hasil</strong><span className="mt-1 block text-[10px] leading-5 text-white/45">Lihat aktivitas dan hasil lelang yang telah dicatat.</span></span>
              </li>
            </ol>
            <p className="mt-5 border-t border-white/10 pt-4 text-[10px] leading-5 text-white/45">
              Catatan penawaran hanya untuk demonstrasi. Tidak ada pembayaran atau perpindahan dana melalui situs ini.
            </p>
          </aside>

          <div className="flex flex-wrap gap-2.5 lg:col-span-2">
            <a
              href="#auction-list"
              className="inline-flex border border-[#C8A96E]/50 px-7 py-4 text-[9px] tracking-[0.2em] text-[#E4D1A5] transition hover:bg-[#C8A96E] hover:text-[#0D0E11]"
            >
              LIHAT DAFTAR LELANG ↓
            </a>
            <Link
              href="/auctions/account"
              className="inline-flex border border-white/25 px-7 py-4 text-[9px] tracking-[0.2em] text-white/80 transition hover:border-[#C8A96E] hover:text-[#E4D1A5]"
            >
              PUSAT LELANG SAYA →
            </Link>
            <Link
              href="/auctions/terms"
              className="inline-flex min-h-11 items-center border border-white/15 px-5 py-4 text-[9px] tracking-[0.16em] text-white/65 transition hover:border-[#C8A96E] hover:text-[#E4D1A5]"
            >
              SYARAT &amp; KETENTUAN ↗
            </Link>
            {participantStatus === "suspended" ? (
              <Link
                href="/account/concierge"
                className="inline-flex border border-red-300/40 bg-red-900/30 px-7 py-4 text-[9px] font-semibold tracking-[0.2em] text-red-100 transition hover:bg-red-900/50"
              >
                AKSES LELANG DITANGGUHKAN · HUBUNGI CONCIERGE →
              </Link>
            ) : participantStatus === "approved" ? (
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 border border-[#9ebc9a]/40 bg-[#9ebc9a]/10 px-5 py-4 text-[9px] font-semibold tracking-[0.16em] text-[#c5d9bd]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#a8c99e]" />
                  AKUN TERVERIFIKASI
                </span>
                <Link
                  href="/account"
                  className="inline-flex border border-white/25 px-7 py-4 text-[9px] font-semibold tracking-[0.2em] text-white transition hover:border-[#C8A96E] hover:text-[#E4D1A5]"
                >
                  BUKA AKUN →
                </Link>
              </div>
            ) : participantStatus === "guest" ? (
              <Link
                href="/login"
                className="inline-flex border border-white/25 bg-white px-7 py-4 text-[9px] font-semibold tracking-[0.2em] text-[#0D0E11] transition hover:bg-[#e8dfcf]"
              >
                MASUK UNTUK MELANJUTKAN →
              </Link>
            ) : participantStatus === "not_registered" ? (
              <Link
                href="/auctions/register"
                className="inline-flex border border-white/25 bg-white px-7 py-4 text-[9px] font-semibold tracking-[0.2em] text-[#0D0E11] transition hover:bg-[#e8dfcf]"
              >
                DAFTAR SEBAGAI PESERTA →
              </Link>
            ) : (
              <Link
                href="/auctions/register"
                className="inline-flex border border-white/25 bg-white px-7 py-4 text-[9px] font-semibold tracking-[0.2em] text-[#0D0E11] transition hover:bg-[#e8dfcf]"
              >
                LIHAT STATUS AKUN →
              </Link>
            )}
          </div>
        </div>
      </section>

      <AuctionCollection auctions={auctions} errorMessage={errorMessage} />

      {/* FOOTER CTA */}
      <section className="bg-[#16181D] px-6 py-16 text-center sm:px-10">
        <p className="text-[9px] tracking-[0.3em] text-[#C8A96E]">
          PRESTIGE CROWN
        </p>
        <h2 className="mt-4 text-2xl font-light sm:text-3xl">
          Lihat koleksi kendaraan Prestige Crown.
        </h2>
        <Link
          href="/shop"
          className="mt-7 inline-flex bg-[#C8A96E] px-7 py-4 text-[9px] tracking-[0.15em] text-[#0D0E11] transition hover:bg-[#E4D1A5]"
        >
          JELAJAHI KOLEKSI →
        </Link>
      </section>
      </main>
    </>
  );
}


function AuctionLoading() {
  return (
    <main className="min-h-screen animate-pulse bg-[#f4f2ed]">
      <div className="bg-[#C8A96E] px-8 py-28">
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
