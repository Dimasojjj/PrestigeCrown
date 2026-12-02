import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createSupabaseAuthServer } from "@/lib/supabase/auth-server";

const sections = [
  { title: "Auction history", eyebrow: "01 / ACTIVITY", description: "Telusuri lot yang pernah diikuti, ringkasan penawaran, dan hasil akhir setiap lelang.", href: "/auctions/history", action: "OPEN HISTORY", mark: "↗" },
  { title: "Deposit records", eyebrow: "02 / RECORDS", description: "Lihat catatan status pengajuan dan pemeriksaan yang terkait dengan akun Anda.", href: "/auctions/deposits", action: "VIEW RECORDS", mark: "◈" },
  { title: "Return status", eyebrow: "03 / FOLLOW-UP", description: "Pantau pembaruan status pengembalian yang dicatat pada riwayat lelang.", href: "/auctions/returns", action: "VIEW STATUS", mark: "↘" },
  { title: "Winner follow-up", eyebrow: "04 / WINNER", description: "Lihat hasil kemenangan dan catatan tahapan administrasi berikutnya.", href: "/auctions/settlement", action: "VIEW FOLLOW-UP", mark: "◎" },
  { title: "Auction case center", eyebrow: "05 / CASE MANAGEMENT", description: "Satu tempat untuk memantau hasil, catatan Admin, dan percakapan tindak lanjut.", href: "/auctions/follow-up", action: "OPEN CASE CENTER", mark: "▤" },
  { title: "Crown Concierge", eyebrow: "06 / ASSISTANCE", description: "Hubungi tim PRESTIGE CROWN untuk bantuan dan pertanyaan seputar showroom.", href: "/account/concierge", action: "CONTACT CONCIERGE", mark: "✳" },
];

async function CustomerAuctionCenterContent() {
  await connection();
  const supabase = await createSupabaseAuthServer();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");

  return (
    <main className="relative min-h-screen overflow-x-clip bg-[#101416] px-5 pb-14 pt-8 text-[#F4F2EC] sm:px-8 sm:pb-16 sm:pt-12 lg:px-14 lg:pb-20">
      <div className="pointer-events-none absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full border border-[#D7B76A]/10" />
      <div className="pointer-events-none absolute -right-20 -top-20 h-[24rem] w-[24rem] rounded-full border border-[#D7B76A]/10" />
      <div className="relative mx-auto max-w-[1440px]">
        <Link href="/account" className="inline-flex min-h-10 items-center text-[8px] font-semibold tracking-[0.22em] text-[#D7B76A] transition hover:text-white">← BACK TO ACCOUNT</Link>

        <header className="mt-8 grid gap-8 border-b border-white/10 pb-8 lg:grid-cols-[minmax(0,1fr)_minmax(240px,.48fr)] lg:items-end lg:pb-10">
          <div>
            <p className="text-[8px] font-semibold tracking-[0.3em] text-[#D7B76A]">PRESTIGE CROWN / PRIVATE MOTOR AUCTIONS</p>
            <h1 className="mt-4 text-[clamp(2.25rem,5vw,4.4rem)] font-light leading-[1.02] tracking-[-0.055em]">Your auction<br /><span className="italic text-[#D7B76A]">workspace.</span></h1>
            <p className="mt-5 max-w-2xl text-xs leading-6 text-white/50 sm:text-sm sm:leading-7">Seluruh aktivitas lelang tersusun dalam satu pusat akun. Pilih bagian yang ingin Anda lihat tanpa mencampur riwayat, status, dan tindak lanjut.</p>
          </div>
          <aside className="border border-white/10 bg-white/[0.035] p-5 sm:p-6">
            <p className="text-[8px] font-semibold tracking-[0.22em] text-[#D7B76A]">ACCOUNT ACCESS</p>
            <p className="mt-3 text-sm font-light text-white">Auction records & assistance</p>
            <p className="mt-2 text-[10px] leading-5 text-white/40">Data yang ditampilkan mengikuti catatan akun dan pembaruan status dari Admin.</p>
            <Link href="/auctions" className="mt-5 inline-flex min-h-10 items-center border border-[#D7B76A]/60 px-4 py-3 text-[8px] font-semibold tracking-[0.15em] text-[#D7B76A] transition hover:bg-[#D7B76A] hover:text-[#151719]">EXPLORE AUCTIONS ↗</Link>
          </aside>
        </header>

        <section className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 xl:gap-4">
          {sections.map((item, index) => (
            <Link key={item.href} href={item.href} className={`group relative flex min-h-[220px] min-w-0 flex-col overflow-hidden border border-white/10 bg-[#191f21] p-5 transition duration-500 hover:-translate-y-1 hover:border-[#D7B76A]/45 hover:bg-[#1e2527] sm:p-6 ${index === 0 ? "xl:col-span-2 xl:min-h-[250px]" : ""}`}>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[8px] font-semibold tracking-[0.2em] text-[#D7B76A]">{item.eyebrow}</span>
                <span className="flex h-9 w-9 items-center justify-center border border-white/10 text-sm text-[#D7B76A] transition duration-300 group-hover:border-[#D7B76A]/60 group-hover:bg-[#D7B76A] group-hover:text-[#151719]">{item.mark}</span>
              </div>
              <h2 className="mt-8 text-xl font-light tracking-[-0.025em] sm:text-2xl">{item.title}</h2>
              <p className="mt-3 max-w-md flex-1 text-[11px] leading-6 text-white/45 sm:text-xs">{item.description}</p>
              <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
                <span className="text-[8px] font-semibold tracking-[0.17em] text-[#D7B76A]">{item.action}</span>
                <span className="text-xs text-white/45 transition group-hover:translate-x-1 group-hover:text-[#D7B76A]">→</span>
              </div>
            </Link>
          ))}
        </section>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
          <p className="max-w-xl text-[10px] leading-5 text-white/35">Untuk pertanyaan tentang catatan atau status, gunakan Crown Concierge agar tim dapat meninjau konteks yang tepat.</p>
          <Link href="/account" className="inline-flex min-h-10 items-center border border-white/15 px-5 py-3 text-[8px] font-semibold tracking-[0.15em] text-white/65 transition hover:border-white/40 hover:text-white">ACCOUNT PROFILE ↗</Link>
        </footer>
      </div>
    </main>
  );
}


function CustomerAuctionCenterSkeleton() {
  return (
    <main className="min-h-screen bg-[#101416] px-5 pb-14 pt-8 text-[#F4F2EC] sm:px-8 sm:pt-12 lg:px-14">
      <div className="mx-auto max-w-[1440px] animate-pulse">
        <div className="h-3 w-32 bg-white/10" />
        <div className="mt-12 h-14 max-w-xl bg-white/10" />
        <div className="mt-5 h-4 max-w-2xl bg-white/5" />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div key={item} className="min-h-[220px] border border-white/10 bg-[#191f21] p-6">
              <div className="h-3 w-24 bg-white/10" />
              <div className="mt-12 h-6 w-2/3 bg-white/10" />
              <div className="mt-5 h-3 w-full bg-white/5" />
              <div className="mt-3 h-3 w-4/5 bg-white/5" />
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
