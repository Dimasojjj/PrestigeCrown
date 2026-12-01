
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import DepositVerificationClient from "./DepositVerificationClient";
import AdminShell from "../components/AdminShell";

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
    redirect("/admin/login");
  }

  return (
    <AdminShell
      activeHref="/admin/auction-deposits"
      title="Deposit Review"
      eyebrow="AUCTION MANAGEMENT"
      description="Review participant deposit evidence and manage auction deposit verification."
    >
      <div className="mx-auto max-w-[1500px]">
        <div className="mb-8 flex justify-end">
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
    </AdminShell>
  );
}

function DepositVerificationSkeleton() {
  return (
    <AdminShell
      activeHref="/admin/auction-deposits"
      title="Deposit Review"
      eyebrow="AUCTION MANAGEMENT"
      description="Loading deposit records..."
    >
      <div className="animate-pulse space-y-6">
        <div className="h-12 rounded-sm bg-black/[0.06]" />
        <div className="h-36 rounded-sm bg-black/[0.06]" />
        <div className="h-64 rounded-sm bg-black/[0.06]" />
      </div>
    </AdminShell>
  );
}

export default function AuctionDepositsPage() {
  return (
    <Suspense fallback={<DepositVerificationSkeleton />}>
      <DepositVerificationContent />
    </Suspense>
  );
}
