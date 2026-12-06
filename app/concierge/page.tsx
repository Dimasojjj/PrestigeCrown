import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "../components/SiteHeader";

export const metadata: Metadata = {
  title: "Concierge",
  description: "Hubungi Concierge Prestige Crown untuk pertanyaan kendaraan, kunjungan showroom, test drive, dan bantuan lelang.",
};

const enquiryPaths = [
  {
    title: "Pertanyaan kendaraan",
    detail: "Tanyakan ketersediaan unit, harga, spesifikasi, jarak tempuh, atau informasi kondisi yang tercantum pada halaman kendaraan.",
    action: "Buka Collection",
    href: "/shop",
  },
  {
    title: "Kunjungan dan test drive",
    detail: "Untuk kunjungan showroom, hubungi tim Concierge. Untuk test drive, pilih unit dan kirim tanggal serta waktu yang diinginkan melalui formulir pada halaman detail kendaraan. Permintaan test drive memerlukan akun customer dan menunggu konfirmasi tim.",
    action: "Pilih kendaraan",
    href: "/shop",
  },
  {
    title: "Informasi konfigurasi",
    detail: "Untuk unit yang tersedia, kirim pertanyaan mengenai warna eksterior, desain roda, atau trim interior berdasarkan informasi yang tercatat.",
    action: "Lihat detail kendaraan",
    href: "/shop",
  },
  {
    title: "Bantuan akun dan lelang",
    detail: "Gunakan pusat Concierge pada akun untuk pertanyaan seputar pendaftaran, aktivitas penawaran, catatan administrasi, dan tindak lanjut lelang.",
    action: "Masuk ke Concierge akun",
    href: "/account/concierge",
  },
];

export default function ConciergePage() {
  return (
    <main className="min-h-screen bg-[#F3F0E8] text-[#202527]">
      <SiteHeader />

      <section className="relative overflow-hidden bg-[#101416] px-5 pb-16 pt-32 text-[#FCFAF5] sm:px-8 sm:pb-24 sm:pt-40 lg:px-20">
        <div className="pointer-events-none absolute -right-16 top-16 hidden select-none font-[family-name:var(--font-cormorant)] text-[28rem] leading-none text-white/[0.035] lg:block" aria-hidden="true">C</div>
        <div className="relative mx-auto grid max-w-[1400px] gap-10 lg:grid-cols-[1.2fr_.8fr] lg:items-end">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.18em] text-[#C5A66A]">PRESTIGE CROWN / PERSONAL ASSISTANCE</p>
            <h1 className="pc-display mt-6 max-w-4xl text-[clamp(3.2rem,8vw,7.5rem)] leading-[0.9] tracking-[-0.055em]">
              Concierge
              <span className="mt-2 block font-light italic text-[#D8C49A]">starts with a conversation.</span>
            </h1>
          </div>
          <div className="max-w-xl lg:justify-self-end">
            <p className="text-sm leading-7 text-white/70 sm:text-base sm:leading-8">
              Tim Concierge membantu Anda memahami informasi kendaraan dan menentukan langkah berikutnya, mulai dari pertanyaan awal hingga pengaturan kunjungan.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/shop" className="pc-gold-button">Pilih kendaraan</Link>
              <Link href="/contact" className="pc-outline-button !border-white/35 !text-white hover:!border-[#C5A66A] hover:!text-[#C5A66A]">Hubungi showroom</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 py-14 sm:px-8 sm:py-20 lg:px-20 lg:py-24">
        <div className="mx-auto grid max-w-[1400px] gap-10 lg:grid-cols-[.7fr_1.3fr] lg:gap-20">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.18em] text-[#8B7652]">HOW WE CAN HELP</p>
            <h2 className="pc-display mt-4 max-w-md text-4xl leading-[0.98] tracking-[-0.04em] sm:text-5xl">
              Pilih bantuan yang Anda perlukan.
            </h2>
            <p className="mt-5 max-w-sm text-sm leading-7 text-[#626B70]">
              Setiap permintaan memiliki jalur yang sesuai agar informasi kendaraan, jadwal, dan catatan akun tetap berada pada konteks yang tepat.
            </p>
          </div>

          <div className="border-t border-[#CFCBC0]">
            {enquiryPaths.map((item) => (
              <article key={item.title} className="group grid gap-4 border-b border-[#CFCBC0] py-6 transition-colors sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-8 sm:py-8">
                <div>
                  <h3 className="text-2xl font-light tracking-[-0.035em] sm:text-3xl">{item.title}</h3>
                  <p className="mt-3 max-w-2xl text-sm leading-7 text-[#626B70]">{item.detail}</p>
                </div>
                <Link href={item.href} className="inline-flex min-h-11 w-fit items-center border-b border-[#C5A66A] text-[10px] font-semibold tracking-[0.1em] transition-colors hover:text-[#8B7652]">
                  {item.action}
                  <span className="ml-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true">↗</span>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#171D20] px-5 py-14 text-[#FCFAF5] sm:px-8 sm:py-20 lg:px-20">
        <div className="mx-auto grid max-w-[1400px] gap-8 lg:grid-cols-[1fr_1fr] lg:items-center">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.18em] text-[#C5A66A]">BEFORE YOUR VISIT</p>
            <h2 className="pc-display mt-4 max-w-xl text-4xl leading-[0.98] tracking-[-0.04em] sm:text-5xl">
              Informasi yang membantu kami menyiapkan percakapan.
            </h2>
          </div>
          <div className="border-l border-white/15 pl-6 sm:pl-8">
            <ul className="space-y-4 text-sm leading-7 text-white/65">
              <li>Nama atau tautan kendaraan yang ingin Anda bahas.</li>
              <li>Pertanyaan spesifik mengenai harga, spesifikasi, atau kondisi yang tercatat.</li>
              <li>Untuk test drive, siapkan tanggal dan waktu yang diinginkan melalui formulir pada detail kendaraan.</li>
              <li>Untuk aktivitas lelang, masuk ke akun agar riwayat dan percakapan dapat ditampilkan bersama catatan Anda.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="px-5 py-14 sm:px-8 sm:py-20 lg:px-20">
        <div className="mx-auto flex max-w-[1400px] flex-col justify-between gap-7 border-b border-[#D9D5CA] pb-9 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.18em] text-[#8B7652]">CONTINUE</p>
            <h2 className="pc-display mt-4 max-w-2xl text-4xl leading-[0.98] tracking-[-0.04em] sm:text-5xl">
              Mulai dari kendaraan yang ingin Anda kenal lebih dekat.
            </h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/shop" className="pc-dark-button">Jelajahi Collection</Link>
            <Link href="/account/concierge" className="pc-outline-button">Masuk ke Concierge akun</Link>
          </div>
        </div>
      </section>

      <footer className="bg-[#101416] px-5 py-7 text-white/45 sm:px-8 lg:px-20">
        <div className="mx-auto flex max-w-[1400px] flex-col justify-between gap-4 text-[10px] sm:flex-row sm:items-center">
          <span>PRESTIGE CROWN</span>
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            <Link href="/shop" className="transition-colors hover:text-[#C5A66A]">Collection</Link>
            <Link href="/services" className="transition-colors hover:text-[#C5A66A]">Experience</Link>
            <Link href="/compare" className="transition-colors hover:text-[#C5A66A]">Compare</Link>
            <Link href="/wishlist" className="transition-colors hover:text-[#C5A66A]">Wishlist</Link>
            <Link href="/contact" className="transition-colors hover:text-[#C5A66A]">Contact</Link>
            <Link href="/account" className="transition-colors hover:text-[#C5A66A]">Customer Portal</Link>
            <Link href="/auctions" className="transition-colors hover:text-[#C5A66A]">Auction</Link>
            <Link href="/about" className="transition-colors hover:text-[#C5A66A]">About</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
