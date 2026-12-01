
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../lib/supabase/server";
import AdminLogoutButton from "../components/AdminLogoutButton";
import AuctionApprovalActions from "./AuctionApprovalActions";
import AuctionVerificationReview from "./AuctionVerificationReview";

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
];

function AdminBrand() {
  return (
    <Link href="/admin" className="block">
      <p className="text-[10px] tracking-[0.35em] text-[#c5a46d]">
        PRESTIGE
      </p>
      <p className="text-xl font-light tracking-[0.18em]">
        CROWN
      </p>
      <p className="mt-2 text-[8px] tracking-[0.3em] text-white/40">
        ADMINISTRATION
      </p>
    </Link>
  );
}

async function ApprovalContent() {
  await connection();

  const authSupabase = await createSupabaseAuthServer();

  const {
    data: { user },
    error: authError,
  } = await authSupabase.auth.getUser();

  if (authError || !user) {
    redirect("/admin/login");
  }

  const adminEmails = (process.env.ADMIN_EMAIL || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!user.email || !adminEmails.includes(user.email.toLowerCase())) {
    redirect("/admin/login?error=unauthorized");
  }

  const db = createSupabaseServer();

  const { data: customers, error } = await db
    .from("customers")
    .select(
      "id, auction_verified, auction_access_status"
    )
    .order("created_at", { ascending: false });

  const customerList = customers ?? [];

  const pendingCount = customerList.filter(
    (customer) => customer.auction_access_status === "pending"
  ).length;

  const approvedCount = customerList.filter(
    (customer) =>
      customer.auction_access_status === "approved" &&
      customer.auction_verified === true
  ).length;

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

          <nav className="space-y-1">
            {adminNavigation.map((item) => {
              const active = item.href === "/admin/auction-approval";

              return (
                <Link
                  key={item.href}
                  href={item.href}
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

          <div className="mt-auto space-y-5 border-t border-white/10 pt-6">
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
          {/* MOBILE HEADER */}
          <div className="border-b border-black/10 bg-[#171817] px-5 py-5 text-white lg:hidden">
            <div className="flex items-center justify-between gap-4">
              <AdminBrand />
              <AdminLogoutButton />
            </div>

            <nav className="mt-6 flex gap-2 overflow-x-auto pb-2">
              {adminNavigation.map((item) => {
                const active = item.href === "/admin/auction-approval";

                return (
                  <Link
                    key={item.href}
                    href={item.href}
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

          {/* PAGE HEADER */}
          <header className="border-b border-[#dedbd3] bg-white/70 px-5 py-7 sm:px-8 lg:px-12 lg:py-9">
            <p className="text-[9px] tracking-[0.3em] text-[#9b8055]">
              PRESTIGE CROWN / AUCTION MANAGEMENT
            </p>

            <h1 className="mt-3 text-[clamp(1.8rem,4vw,3.1rem)] font-light tracking-[-0.045em]">
              Participant Management
            </h1>

            <p className="mt-2 text-xs text-black/45">
              Review participant profiles and manage auction access.
            </p>
          </header>

          <div className="mx-auto max-w-[1400px] px-5 py-7 sm:px-8 lg:px-12 lg:py-10">
            {/* STATISTICS */}
            <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="group border border-[#dedbd3] bg-white p-5 shadow-[0_12px_40px_-32px_rgba(0,0,0,.28)] transition duration-300 hover:-translate-y-0.5 hover:border-[#c5a46d]/60 sm:p-6">
                <p className="text-[9px] tracking-[0.18em] text-[#85867f]">
                  PENDING REQUESTS
                </p>
                <p className="mt-3 text-4xl font-light tabular-nums">
                  {pendingCount}
                </p>
                <p className="mt-2 text-[10px] text-black/40">
                  Awaiting administrator review
                </p>
              </div>

              <div className="group border border-[#dedbd3] bg-white p-5 shadow-[0_12px_40px_-32px_rgba(0,0,0,.28)] transition duration-300 hover:-translate-y-0.5 hover:border-[#c5a46d]/60 sm:p-6">
                <p className="text-[9px] tracking-[0.18em] text-[#85867f]">
                  APPROVED MEMBERS
                </p>
                <p className="mt-3 text-4xl font-light tabular-nums">
                  {approvedCount}
                </p>
                <p className="mt-2 text-[10px] text-black/40">
                  Verified auction participants
                </p>
              </div>
            </div>

        {/* PARTICIPANT REGISTRATION REVIEW */}
<AuctionVerificationReview />
          </div>
        </section>
      </div>
    </main>
  );
}

function ApprovalSkeleton() {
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

          <div className="mt-12 grid gap-4 sm:grid-cols-2">
            <div className="h-32 rounded bg-black/[0.06]" />
            <div className="h-32 rounded bg-black/[0.06]" />
          </div>

          <div className="mt-8 h-16 rounded bg-black/[0.06]" />

          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="mt-3 h-28 rounded bg-black/[0.06]"
            />
          ))}
        </section>
      </div>
    </main>
  );
}

export default function AuctionApprovalPage() {
  return (
    <Suspense fallback={<ApprovalSkeleton />}>
      <ApprovalContent />
    </Suspense>
  );
}
