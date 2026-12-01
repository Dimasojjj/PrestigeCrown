
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";
import AdminLogoutButton from "../../components/AdminLogoutButton";
import BidMonitoringClient from "./BidMonitoringClient";
async function BidMonitoringContent() {
  await connection();

  const authSupabase = await createSupabaseAuthServer();

  const {
    data: { user },
    error,
  } = await authSupabase.auth.getUser();

  const adminEmails = (process.env.ADMIN_EMAIL ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (
    error ||
    !user ||
    !adminEmails.includes(user.email?.toLowerCase() ?? "")
  ) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen overflow-x-clip bg-[#18211D] text-white">
      <div className="min-h-screen lg:grid lg:grid-cols-[236px_minmax(0,1fr)]">
        <aside className="hidden min-w-0 border-r border-white/10 bg-[#252D28] px-6 py-8 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
          <Link
            href="/admin"
            className="text-xl font-semibold tracking-[0.25em] text-[#C5A66A]"
          >
            PRESTIGE CROWN
          </Link>

          <p className="mt-2 text-[9px] tracking-[0.3em] text-white/35">
            ADMINISTRATION
          </p>

          <div className="mt-14 space-y-3">
            <Link
              href="/admin"
              className="block rounded-lg px-4 py-3 text-xs tracking-widest text-white/50 transition hover:bg-white/5 hover:text-white"
            >
              OVERVIEW
            </Link>

            <Link
              href="/admin/auctions"
              className="block rounded-lg px-4 py-3 text-xs tracking-widest text-white/50 transition hover:bg-white/5 hover:text-white"
            >
              AUCTION REGISTRY
            </Link>

            <Link
              href="/admin/auctions/bids"
              className="block rounded-lg border border-[#C5A66A]/20 bg-[#C5A66A]/10 px-4 py-3 text-xs tracking-widest text-[#C5A66A]"
            >
              BID MONITORING
            </Link>
          </div>

          <div className="mt-auto">
            <AdminLogoutButton />
          </div>
        </aside>

        <section className="min-w-0 px-5 py-7 sm:px-8 lg:px-12 lg:py-10">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-7">
            <div>
              <p className="text-[10px] tracking-[0.3em] text-[#C5A66A]">
                AUCTION MANAGEMENT
              </p>
              <h1 className="mt-2 text-[clamp(1.7rem,3vw,2.5rem)] font-light tracking-[-0.04em]">
                Bid Monitoring
              </h1>
              <p className="mt-2 text-sm text-white/40">
                Pantau setiap lelang secara terpisah, lihat penawaran tertinggi, dan buka riwayat aktivitas per lelang.
              </p>
            </div>

            <Link
              href="/admin/auctions"
              className="rounded-full border border-[#C5A66A]/40 px-5 py-3 text-[10px] tracking-[0.2em] text-[#C5A66A] transition hover:bg-[#C5A66A] hover:text-black"
            >
              AUCTION REGISTRY
            </Link>
          </header>

          <div className="mt-8">
            <BidMonitoringClient />
          </div>
        </section>
      </div>
    </main>
  );
}

export default function BidMonitoringPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#080808] p-10 text-sm text-white/50">
          Loading Bid Monitoring...
        </div>
      }
    >
      <BidMonitoringContent />
    </Suspense>
  );
}
