
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import AdminLogoutButton from "../components/AdminLogoutButton";
import DepositVerificationClient from "./DepositVerificationClient";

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

async function DepositVerificationContent() {
  await connection();

  const supabase = await createSupabaseAuthServer();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const adminEmails = (process.env.ADMIN_EMAIL || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!user?.email || !adminEmails.includes(user.email.toLowerCase())) {
    redirect("/login");
  }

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
              const active = item.href === "/admin/auction-deposits";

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

          <div className="mt-auto border-t border-white/10 pt-6">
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
                const active = item.href === "/admin/auction-deposits";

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

          <div className="mx-auto max-w-[1500px] px-5 py-7 sm:px-8 lg:px-12 lg:py-10">
            {/* PAGE HEADER */}
            <div className="mb-8 flex flex-wrap items-end justify-between gap-5 border-b border-[#dedbd3] pb-7">
              <div>
                <p className="text-[9px] tracking-[0.3em] text-[#9b8055]">
                  AUCTION / DEPOSIT REVIEW
                </p>

                <h1 className="mt-3 max-w-3xl text-[clamp(1.8rem,4vw,3.1rem)] font-light tracking-[-0.045em]">
                  Demonstration Deposit Review
                </h1>

                <p className="mt-2 text-xs text-black/45">
                  Tinjau file contoh fiktif. Persetujuan ini hanya untuk demonstrasi dan bukan verifikasi pembayaran nyata.
                </p>
              </div>

              <Link
                href="/admin/auctions"
                className="border border-black/15 px-5 py-3 text-[9px] tracking-[0.15em] transition-all duration-300 hover:border-[#a98a59] hover:bg-[#a98a59] hover:text-white"
              >
                BACK TO AUCTIONS
              </Link>
            </div>

            {/* VERIFICATION CONTENT */}
            <DepositVerificationClient />
          </div>
        </section>
      </div>
    </main>
  );
}

function DepositVerificationSkeleton() {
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

          <div className="mt-12 h-36 rounded bg-black/[0.06]" />
          <div className="mt-6 h-64 rounded bg-black/[0.06]" />
        </section>
      </div>
    </main>
  );
}

export default function AuctionDepositsPage() {
  return (
    <Suspense fallback={<DepositVerificationSkeleton />}>
      <DepositVerificationContent />
    </Suspense>
  );
}
