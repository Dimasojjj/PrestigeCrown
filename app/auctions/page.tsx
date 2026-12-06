import Link from "next/link";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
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

    if (customerError || !customer) return "not_registered";

    const { data: submission, error: submissionError } = await adminSupabase
      .from("auction_verification_submissions")
      .select("status")
      .eq("customer_id", customer.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (submissionError) return "not_registered";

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
  } catch {
    return "guest";
  }
}

async function AuctionContent() {
  await connection();

  const participantStatus = await getAuctionParticipantStatus();
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") || requestHeaders.get("host");
  const protocol =
    requestHeaders.get("x-forwarded-proto") ||
    (host?.includes("localhost") ? "http" : "https");

  let auctions: Auction[] = [];
  let errorMessage = "";

  try {
    if (!host) throw new Error("Unable to determine website address.");

    const apiUrl = new URL("/api/auctions", `${protocol}://${host}`);
    const response = await fetch(apiUrl.toString(), {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });

    const contentType = response.headers.get("content-type") || "";
    const responseText = await response.text();
    if (!contentType.includes("application/json")) {
      throw new Error(`Auction API returned an invalid response (HTTP ${response.status}).`);
    }

    const result = JSON.parse(responseText);
    if (!response.ok || !result.success) {
      throw new Error(result.message || "Unable to load auctions.");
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
        : "The auction list is temporarily unavailable.";
  }

  return (
    <main className="min-h-screen bg-[#F4F3EE] text-[#111519]">
      <SiteHeader />

      {/* HERO */}
      <section className="pc-dark-surface px-4 pb-12 pt-28 sm:px-6 sm:pb-16 sm:pt-32 lg:px-10">
        <div className="mx-auto grid max-w-[1440px] items-end gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:gap-12">
          <div>
            <h1 className="pc-display mt-4 max-w-3xl text-4xl font-bold text-[#F7F7F4] sm:text-5xl lg:text-[4rem]">
              Prestige Crown Auctions
            </h1>
                       <p className="mt-6 max-w-xl text-sm leading-7 text-white/60">
              Explore auction vehicles, review the schedule, and follow recorded bidding activity through the Prestige Crown Auction Centre.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#auction-list" className="pc-btn pc-btn-signal">
                Explore Auction Lots
              </a>
              <Link href="/auctions/account" className="pc-btn pc-btn-outline-dark">
                Auction Centre
              </Link>
              <Link href="/auctions/terms" className="pc-btn pc-btn-outline-dark">
                Terms &amp; Procedures
              </Link>

              {participantStatus === "suspended" ? (
                <Link href="/account/concierge" className="pc-btn bg-[#B42824] text-white">
                  Access Suspended · Contact Concierge
                </Link>
              ) : participantStatus === "approved" ? (
                <Link href="/account" className="pc-btn pc-btn-signal">
                  Approved Participant · Account
                </Link>
              ) : participantStatus === "guest" ? (
                <Link href="/login" className="pc-btn bg-[#F7F7F4] text-[#111519] hover:bg-[#E6E4DD]">
                  Sign In to Participate
                </Link>
              ) : (
                <Link
                  href="/auctions/register"
                  className="pc-btn bg-[#F7F7F4] text-[#111519] hover:bg-[#E6E4DD]"
                >
                  {participantStatus === "not_registered"
                    ? "Register as a Participant"
                    : "Check Registration Status"}
                </Link>
              )}
            </div>
          </div>

          <aside className="rounded-[4px] border border-white/15 bg-[#171D20] p-6">
            <h2 className="pc-display text-lg font-bold text-[#F7F7F4]">How to Participate</h2>
            <ol className="mt-4 space-y-3 text-sm">
              <li className="flex gap-3">
                <span className="pc-mono font-semibold text-[#C5A66A]">01</span>
                <span className="text-[#A5ADAE]">
                  <strong className="text-[#F7F7F4]">Review the Vehicle</strong> — review photographs, specifications, and auction terms before placing a bid.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="pc-mono font-semibold text-[#C5A66A]">02</span>
                <span className="text-[#A5ADAE]">
                  <strong className="text-[#F7F7F4]">Complete Participant Review</strong> — complete your participant information for administrative review.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="pc-mono font-semibold text-[#C5A66A]">03</span>
                <span className="text-[#A5ADAE]">
                  <strong className="text-[#F7F7F4]">Follow the Results</strong> — follow the recorded bidding sequence and status updates after the session ends.
                </span>
              </li>
            </ol>
          </aside>
        </div>
      </section>

      <AuctionCollection auctions={auctions} errorMessage={errorMessage} />

      <SiteFooter />
    </main>
  );
}

function AuctionLoading() {
  return (
    <main className="min-h-screen bg-[#F4F3EE]">
      <div className="bg-[#11161C] px-6 py-28">
        <div className="mx-auto max-w-[1440px] space-y-4">
          <div className="pc-skeleton h-10 w-72" />
          <div className="pc-skeleton h-5 w-96 max-w-full" />
        </div>
      </div>
      <div className="mx-auto max-w-[1440px] px-6 py-12">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="pc-skeleton pc-skeleton--light h-80 rounded-[4px]" />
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
