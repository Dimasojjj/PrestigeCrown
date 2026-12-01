import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";
import AdminShell from "../../components/AdminShell";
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
    redirect("/admin/login");
  }

  return (
    <AdminShell
      activeHref="/admin/auctions/bids"
      title="Bid Monitoring"
      eyebrow="AUCTION MANAGEMENT"
      description="Pantau setiap lelang secara terpisah, lihat penawaran tertinggi, dan periksa riwayat aktivitas peserta."
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[9px] font-semibold tracking-[0.2em] text-[#A88B52]">
            LIVE AUCTION OVERSIGHT
          </p>
          <p className="mt-2 text-sm text-[#77746B]">
            Pantau aktivitas penawaran dan perkembangan setiap sesi lelang.
          </p>
        </div>

        <Link
          href="/admin/auctions"
          className="border border-[#D9D5CA] bg-white px-5 py-3 text-[9px] font-semibold tracking-[0.15em] text-[#343630] transition hover:border-[#C5A66A] hover:bg-[#101416] hover:text-white"
        >
          AUCTION REGISTRY
        </Link>
      </div>

      <BidMonitoringClient />
    </AdminShell>
  );
}

function BidMonitoringLoading() {
  return (
    <AdminShell
      activeHref="/admin/auctions/bids"
      title="Bid Monitoring"
      eyebrow="AUCTION MANAGEMENT"
      description="Memuat aktivitas penawaran lelang."
    >
      <div className="animate-pulse space-y-5">
        <div className="h-10 w-64 max-w-full bg-[#D9D5CA]" />
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-28 border border-[#D9D5CA] bg-white"
            />
          ))}
        </div>
        <div className="h-72 border border-[#D9D5CA] bg-white" />
      </div>
    </AdminShell>
  );
}

export default function BidMonitoringPage() {
  return (
    <Suspense fallback={<BidMonitoringLoading />}>
      <BidMonitoringContent />
    </Suspense>
  );
}
