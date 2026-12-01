
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../lib/supabase/server";
import AuctionVerificationReview from "./AuctionVerificationReview";
import AdminShell from "../components/AdminShell";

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
    <AdminShell
      activeHref="/admin/auction-approval"
      title="Participant Management"
      eyebrow="AUCTION MANAGEMENT"
      description="Tinjau profil peserta dan kelola akses mereka ke sesi lelang."
    >
      <div className="mx-auto max-w-[1400px]">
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
    </AdminShell>
  );
}

function ApprovalSkeleton() {
  return (
    <AdminShell
      activeHref="/admin/auction-approval"
      title="Participant Management"
      eyebrow="AUCTION MANAGEMENT"
      description="Loading participant information..."
    >
      <div className="animate-pulse space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-32 rounded-sm bg-black/[0.06]" />
          <div className="h-32 rounded-sm bg-black/[0.06]" />
        </div>
        <div className="h-16 rounded-sm bg-black/[0.06]" />
        <div className="h-64 rounded-sm bg-black/[0.06]" />
      </div>
    </AdminShell>
  );
}

export default function AuctionApprovalPage() {
  return (
    <Suspense fallback={<ApprovalSkeleton />}>
      <ApprovalContent />
    </Suspense>
  );
}
