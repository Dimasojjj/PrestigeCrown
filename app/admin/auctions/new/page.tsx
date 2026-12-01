
import Link from "next/link";
import AdminShell from "../../components/AdminShell";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";
import CreateAuctionForm from "./CreateAuctionForm";

async function CreateAuctionContent() {
  await connection();

  const supabase = await createSupabaseAuthServer();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const adminEmails = (process.env.ADMIN_EMAIL ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!user.email || !adminEmails.includes(user.email.toLowerCase())) {
    redirect("/admin/login?error=unauthorized");
  }

  return (
    <AdminShell
      activeHref="/admin/auctions/new"
      title="Create New Auction"
      eyebrow="AUCTION MANAGEMENT"
      description="Create an auction schedule and define the vehicle bidding terms."
    >
      <section className="mx-auto max-w-[1600px] px-5 py-9 md:px-10 md:py-14">
        <div className="mb-10 border-b border-black/10 pb-8">
          <p className="text-[10px] tracking-[0.32em] text-[#a48754]">
            AUCTION MANAGEMENT / NEW
          </p>

          <div className="mt-4 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <h2 className="text-2xl font-light tracking-wide md:text-3xl">
                Auction Configuration
              </h2>

              <p className="mt-4 max-w-2xl text-sm leading-7 text-black/55">
                Create and configure a new exclusive vehicle auction for
                PRESTIGE CROWN members.
              </p>
            </div>

            <span className="w-fit border border-[#c6a66b]/40 px-4 py-2 text-[9px] tracking-[0.2em] text-[#987947]">
              AUCTION OPERATIONS
            </span>
          </div>
        </div>

        <div className="rounded-sm border border-black/[0.07] bg-white p-5 shadow-[0_12px_45px_rgba(0,0,0,0.035)] md:p-9">
          <CreateAuctionForm />
        </div>
      </section>
    </AdminShell>
  );
}

function CreateAuctionSkeleton() {
  return (
    <AdminShell
      activeHref="/admin/auctions/new"
      title="Create New Auction"
      eyebrow="AUCTION MANAGEMENT"
      description="Loading the auction creation form..."
    >
      <div className="animate-pulse space-y-6 rounded-sm border border-[#D9D5CA] bg-white p-8">
        <div className="h-6 w-48 rounded bg-black/10" />
        <div className="grid gap-5 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-14 rounded bg-black/5" />
          ))}
        </div>
        <div className="h-12 w-44 rounded bg-black/10" />
      </div>
    </AdminShell>
  );
}

export default function CreateAuctionPage() {
  return (
    <Suspense fallback={<CreateAuctionSkeleton />}>
      <CreateAuctionContent />
    </Suspense>
  );
}
