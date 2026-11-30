
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import AdminLogoutButton from "../components/AdminLogoutButton";
import SettlementManagementClient from "./SettlementManagementClient";

export const metadata = {
  title: "Auction Settlements | PRESTIGE CROWN",
};

function SettlementLoading() {
  return (
    <main className="min-h-screen bg-[#090909] px-5 py-20 text-center text-white">
      <p className="text-xs tracking-[0.25em] text-[#c5a46d]">
        PRESTIGE CROWN
      </p>
      <p className="mt-5 text-sm text-white/40">
        Memuat halaman settlement...
      </p>
    </main>
  );
}

async function AuctionSettlementsContent() {
  await connection();

  const supabase = await createSupabaseAuthServer();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user?.email) {
    redirect("/admin/login");
  }

  const allowedEmails = (process.env.ADMIN_EMAIL ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!allowedEmails.includes(user.email.toLowerCase())) {
    redirect("/admin/login");
  }

  return (
    <main className="min-h-screen overflow-x-clip bg-[#101315] text-white">
      <header className="border-b border-white/10 bg-[#0d0d0d]">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 px-5 py-5 md:px-8">
          <div>
            <Link href="/admin/auctions" className="mb-3 inline-flex text-[9px] tracking-[0.18em] text-[#c5a46d] transition hover:text-white">← AUCTION CENTER</Link>
            <p className="text-[10px] font-semibold tracking-[0.35em] text-[#c5a46d]">
              PRESTIGE CROWN
            </p>
            <h1 className="mt-2 text-[clamp(1.5rem,3vw,2.2rem)] font-semibold tracking-[-0.035em]">
              AUCTION HISTORY
            </h1>
            <p className="mt-1 text-xs text-white/40">
              Read-only historical auction results. No payment or settlement processing.
            </p>
          </div>

          <AdminLogoutButton />
        </div>
      </header>

      <div className="mx-auto max-w-[1600px] px-5 py-7 md:px-8 md:py-10">
        <SettlementManagementClient />
      </div>
    </main>
  );
}

export default function AuctionSettlementsPage() {
  return (
    <Suspense fallback={<SettlementLoading />}>
      <AuctionSettlementsContent />
    </Suspense>
  );
}
