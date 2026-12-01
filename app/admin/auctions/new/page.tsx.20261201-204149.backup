
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";
import CreateAuctionForm from "./CreateAuctionForm";

const nav = [
  { label: "OVERVIEW", href: "/admin" },
  { label: "CONCIERGE INBOX", href: "/admin/concierge" },
  { label: "INVENTORY", href: "/admin/inventory" },
  { label: "ADD VEHICLE", href: "/admin/inventory/new" },
  { label: "AUCTION REGISTRY", href: "/admin/auctions" },
  { label: "BID MONITORING", href: "/admin/auctions/bids" },
  { label: "PARTICIPANT APPROVAL", href: "/admin/auction-approval" },
  { label: "PARTICIPANT HISTORY", href: "/admin/auction-deposits" },
];

async function CreateAuctionContent() {
  await connection();

  const supabase = await createSupabaseAuthServer();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/account/login");
  }

  const adminEmails = (process.env.ADMIN_EMAIL ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!user.email || !adminEmails.includes(user.email.toLowerCase())) {
    redirect("/");
  }

  return (
    <main className="min-h-screen overflow-x-clip bg-[#f4f2ed] text-[#171714]">
      <header className="border-b border-white/10 bg-[#11110f] text-white">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 px-5 py-5 md:px-10">
          <div>
            <p className="text-[10px] tracking-[0.4em] text-[#c6a66b]">
              PRESTIGE CROWN
            </p>
            <h1 className="mt-2 text-[clamp(1.4rem,3vw,2rem)] font-light tracking-[0.12em]">
              ADMINISTRATION
            </h1>
          </div>

          <Link
            href="/admin/auctions"
            className="border border-white/20 px-4 py-3 text-[10px] tracking-[0.16em] transition duration-300 hover:border-[#c6a66b] hover:text-[#c6a66b] sm:px-5 sm:text-xs"
          >
            BACK TO AUCTIONS
          </Link>
        </div>

        <nav className="border-t border-white/10">
          <div className="mx-auto flex max-w-[1600px] gap-1 overflow-x-auto px-5 py-3 md:flex-wrap md:px-10">
            {nav.map((item) => {
              const active = item.href === "/admin/auctions";

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`shrink-0 px-4 py-3 text-[9px] tracking-[0.13em] transition duration-300 ${
                    active
                      ? "bg-[#c6a66b]/15 text-[#d9bd88]"
                      : "text-white/50 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      <section className="mx-auto max-w-[1600px] px-5 py-9 md:px-10 md:py-14">
        <div className="mb-10 border-b border-black/10 pb-8">
          <p className="text-[10px] tracking-[0.32em] text-[#a48754]">
            AUCTION MANAGEMENT / NEW
          </p>

          <div className="mt-4 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <h2 className="text-3xl font-light tracking-wide md:text-5xl">
                Create New Auction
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

      <footer className="border-t border-black/10 px-5 py-6 md:px-10">
        <div className="mx-auto flex max-w-[1600px] flex-col justify-between gap-2 text-[9px] tracking-[0.16em] text-black/35 sm:flex-row">
          <span>PRESTIGE CROWN ADMINISTRATION</span>
          <span>AUCTION MANAGEMENT</span>
        </div>
      </footer>
    </main>
  );
}

function CreateAuctionSkeleton() {
  return (
    <main className="min-h-screen animate-pulse bg-[#f5f2eb]">
      <div className="h-28 bg-[#11110f]" />
      <div className="mx-auto max-w-[1600px] space-y-8 px-5 py-12 md:px-10">
        <div className="h-3 w-40 rounded bg-black/10" />
        <div className="h-10 w-72 rounded bg-black/10" />
        <div className="h-4 max-w-xl rounded bg-black/10" />
        <div className="mt-10 space-y-6 border border-black/5 bg-white p-8">
          <div className="h-6 w-48 rounded bg-black/10" />
          <div className="grid gap-5 md:grid-cols-2">
            <div className="h-14 rounded bg-black/5" />
            <div className="h-14 rounded bg-black/5" />
            <div className="h-14 rounded bg-black/5" />
            <div className="h-14 rounded bg-black/5" />
          </div>
          <div className="h-12 w-44 rounded bg-black/10" />
        </div>
      </div>
    </main>
  );
}

export default function CreateAuctionPage() {
  return (
    <Suspense fallback={<CreateAuctionSkeleton />}>
      <CreateAuctionContent />
    </Suspense>
  );
}
