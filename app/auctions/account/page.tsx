import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createSupabaseAuthServer } from "@/lib/supabase/auth-server";

const sections = [
  { title: "Auction history", eyebrow: "01 / ACTIVITY", description: "Review the lots you have joined, your bid history, and the final outcome of each auction.", href: "/auctions/history", action: "OPEN HISTORY", mark: "↗" },
  { title: "Deposit records", eyebrow: "02 / RECORDS", description: "Review deposit records and their latest verification status.", href: "/auctions/deposits", action: "VIEW RECORDS", mark: "◈" },
  { title: "Return status", eyebrow: "03 / FOLLOW-UP", description: "Track updates to your deposit return status.", href: "/auctions/returns", action: "VIEW STATUS", mark: "↘" },
  { title: "Winner follow-up", eyebrow: "04 / WINNER", description: "Review winning results and the next administrative steps.", href: "/auctions/settlement", action: "VIEW FOLLOW-UP", mark: "◎" },
  { title: "Auction case center", eyebrow: "05 / CASE MANAGEMENT", description: "Track auction results, administrator notes, and follow-up conversations in one place.", href: "/auctions/follow-up", action: "OPEN CASE CENTER", mark: "▤" },
  { title: "Crown Concierge", eyebrow: "06 / ASSISTANCE", description: "Contact the PRESTIGE CROWN team for showroom assistance and enquiries.", href: "/account/concierge", action: "CONTACT CONCIERGE", mark: "✳" },
];

async function CustomerAuctionCenterContent() {
  await connection();
  const supabase = await createSupabaseAuthServer();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");

  return (
    <main className="relative min-h-screen overflow-x-clip bg-[#F4F6FA] px-5 pb-14 pt-8 text-[#172033] sm:px-8 sm:pb-16 sm:pt-12 lg:px-14 lg:pb-20">
      <div className="pointer-events-none absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full border border-[#E3E8F0]" />
      <div className="pointer-events-none absolute -right-20 -top-20 h-[24rem] w-[24rem] rounded-full border border-[#E3E8F0]" />
      <div className="relative mx-auto max-w-[1440px]">
        <Link href="/account" className="inline-flex min-h-10 items-center text-[8px] font-semibold tracking-[0.22em] text-[#946B24] transition hover:text-[#172033]">← BACK TO MY ACCOUNT</Link>

        <header className="mt-8 grid gap-8 border-b border-[#E3E8F0] pb-8 lg:grid-cols-[minmax(0,1fr)_minmax(240px,.48fr)] lg:items-end lg:pb-10">
          <div>
            <p className="text-[8px] font-semibold tracking-[0.3em] text-[#946B24]">PRESTIGE CROWN / PRIVATE MOTOR AUCTIONS</p>
            <h1 className="mt-4 text-[clamp(2.25rem,5vw,4.4rem)] font-light leading-[1.02] tracking-[-0.055em]">Your auction<br /><span className="italic text-[#946B24]">workspace.</span></h1>
            <p className="mt-5 max-w-2xl text-xs leading-6 text-[#657087] sm:text-sm sm:leading-7">Your auction activity is organised in one account centre. Access records, status updates, and follow-up details separately.</p>
          </div>
          <aside className="border border-[#E3E8F0] bg-white p-5 sm:p-6">
            <p className="text-[8px] font-semibold tracking-[0.22em] text-[#946B24]">ACCOUNT OVERVIEW</p>
            <p className="mt-3 text-sm font-light text-[#172033]">Auction records & assistance</p>
            <p className="mt-2 text-[10px] leading-5 text-[#778399]">Information shown here reflects your account records and the latest administrator updates.</p>
            <Link href="/auctions" className="mt-5 inline-flex min-h-10 items-center border border-[#8B6828]/50 px-4 py-3 text-[8px] font-semibold tracking-[0.15em] text-[#946B24] transition hover:bg-[#8B6828] hover:text-white">EXPLORE AUCTIONS ↗</Link>
          </aside>
        </header>

        <section className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 xl:gap-4">
          {sections.map((item, index) => (
            <Link key={item.href} href={item.href} className={`group relative flex min-h-[220px] min-w-0 flex-col overflow-hidden border border-[#E3E8F0] bg-white p-5 transition duration-500 hover:-translate-y-1 hover:border-[#8B6828]/50 hover:bg-[#F8FAFD] sm:p-6 ${index === 0 ? "xl:col-span-2 xl:min-h-[250px]" : ""}`}>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[8px] font-semibold tracking-[0.2em] text-[#946B24]">{item.eyebrow}</span>
                <span className="flex h-9 w-9 items-center justify-center border border-[#E3E8F0] text-sm text-[#946B24] transition duration-300 group-hover:border-[#8B6828]/50 group-hover:bg-[#8B6828] group-hover:text-white">{item.mark}</span>
              </div>
              <h2 className="mt-8 text-xl font-light tracking-[-0.025em] sm:text-2xl">{item.title}</h2>
              <p className="mt-3 max-w-md flex-1 text-[11px] leading-6 text-[#172033]/45 sm:text-xs">{item.description}</p>
              <div className="mt-6 flex items-center justify-between border-t border-[#E3E8F0] pt-4">
                <span className="text-[8px] font-semibold tracking-[0.17em] text-[#946B24]">{item.action}</span>
                <span className="text-xs text-[#172033]/45 transition group-hover:translate-x-1 group-hover:text-[#946B24]">→</span>
              </div>
            </Link>
          ))}
        </section>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E3E8F0] pt-6">
          <p className="max-w-xl text-[10px] leading-5 text-[#8A94A7]">For questions about your records or status, contact Crown Concierge so our team can review the relevant details.</p>
          <Link href="/account" className="inline-flex min-h-10 items-center border border-[#DCE2EC] px-5 py-3 text-[8px] font-semibold tracking-[0.15em] text-[#526078] transition hover:border-[#8B6828]/60 hover:text-[#172033]">ACCOUNT PROFILE ↗</Link>
        </footer>
      </div>
    </main>
  );
}


function CustomerAuctionCenterSkeleton() {
  return (
    <main className="min-h-screen bg-[#F4F6FA] px-5 pb-14 pt-8 text-[#172033] sm:px-8 sm:pt-12 lg:px-14">
      <div className="mx-auto max-w-[1440px] animate-pulse">
        <div className="h-3 w-32 bg-[#E8EDF5]" />
        <div className="mt-12 h-14 max-w-xl bg-[#E8EDF5]" />
        <div className="mt-5 h-4 max-w-2xl bg-[#EDF1F7]" />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div key={item} className="min-h-[220px] border border-[#E3E8F0] bg-white p-6">
              <div className="h-3 w-24 bg-[#E8EDF5]" />
              <div className="mt-12 h-6 w-2/3 bg-[#E8EDF5]" />
              <div className="mt-5 h-3 w-full bg-[#EDF1F7]" />
              <div className="mt-3 h-3 w-4/5 bg-[#EDF1F7]" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

export default function CustomerAuctionCenterPage() {
  return (
    <Suspense fallback={<CustomerAuctionCenterSkeleton />}>
      <CustomerAuctionCenterContent />
    </Suspense>
  );
}
