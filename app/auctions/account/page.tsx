import Link from "next/link";

const sections = [
  { title: "AUCTION HISTORY", description: "Riwayat lelang yang pernah diikuti, penawaran Anda, dan hasil akhir.", href: "/auctions/history", action: "OPEN HISTORY", mark: "01" },
  { title: "DEPOSIT RECORDS", description: "Ajukan lampiran data uji dan lihat status catatan deposit.", href: "/auctions/deposits", action: "VIEW DEPOSITS", mark: "02" },
  { title: "DEPOSIT RETURN STATUS", description: "Lihat status tindak lanjut pengembalian pada catatan akun.", href: "/auctions/returns", action: "VIEW RETURN STATUS", mark: "03" },
  { title: "WINNER SETTLEMENT RECORDS", description: "Lihat catatan tahapan administrasi untuk hasil lelang yang dimenangkan.", href: "/auctions/settlement", action: "VIEW SETTLEMENT", mark: "04" },
  { title: "POST-SALE CASE CENTER", description: "Pantau tahapan tindak lanjut, catatan Admin, dan percakapan kasus.", href: "/auctions/follow-up", action: "OPEN CASE CENTER", mark: "05" },
  { title: "CONCIERGE", description: "Hubungi tim PRESTIGE CROWN untuk pertanyaan umum showroom.", href: "/account/concierge", action: "CONTACT TEAM", mark: "06" },
];

export default function CustomerAuctionCenterPage() {
  return (
    <main className="min-h-screen bg-[#151719] px-5 py-12 text-[#F4F2EC] md:px-10 md:py-16">
      <div className="mx-auto max-w-6xl">
        <Link href="/account" className="text-[9px] tracking-[0.25em] text-[#D7B76A] transition hover:text-white">← MY ACCOUNT</Link>
        <header className="mt-9 border-b border-white/10 pb-8">
          <p className="text-[9px] tracking-[0.35em] text-[#D7B76A]">PRESTIGE CROWN / CUSTOMER AUCTIONS</p>
          <h1 className="mt-4 text-3xl font-light tracking-[0.12em] md:text-5xl">AUCTION CENTER</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/45">Pusat untuk seluruh aktivitas lelang Anda. Setiap fungsi memiliki halaman tersendiri agar riwayat, deposit, dan tindak lanjut tidak tercampur.</p>
        </header>
        <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sections.map((item) => (
            <Link key={item.href} href={item.href} className="group flex min-h-56 flex-col border border-white/10 bg-[#202326] p-6 transition duration-300 hover:-translate-y-1 hover:border-[#D7B76A]/60 hover:bg-[#24282a]">
              <div className="flex items-center justify-between">
                <span className="text-[9px] tracking-[0.2em] text-[#D7B76A]">{item.mark} / PRESTIGE CROWN</span>
                <span className="text-xl text-[#D7B76A] transition group-hover:translate-x-1">↗</span>
              </div>
              <h2 className="mt-8 text-sm font-medium tracking-[0.12em]">{item.title}</h2>
              <p className="mt-3 flex-1 text-xs leading-6 text-white/45">{item.description}</p>
              <p className="mt-6 border-t border-white/10 pt-4 text-[9px] font-semibold tracking-[0.18em] text-[#D7B76A]">{item.action} →</p>
            </Link>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/auctions" className="border border-[#D7B76A] bg-[#D7B76A] px-6 py-4 text-[9px] font-semibold tracking-[0.18em] text-[#151719] transition hover:bg-transparent hover:text-[#D7B76A]">EXPLORE AVAILABLE AUCTIONS</Link>
          <Link href="/account" className="border border-white/15 px-6 py-4 text-[9px] tracking-[0.18em] text-white/65 transition hover:border-white/40 hover:text-white">ACCOUNT PROFILE</Link>
        </div>
      </div>
    </main>
  );
}
