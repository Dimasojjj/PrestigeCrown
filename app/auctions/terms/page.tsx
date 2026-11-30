import Link from "next/link";
import SiteHeader from "../../components/SiteHeader";

const sections = [
  {
    number: "01",
    title: "Pendaftaran dan kelayakan peserta",
    body: [
      "Peserta wajib memiliki akun PRESTIGE CROWN dan melengkapi informasi pendaftaran yang diminta. Setiap peserta bertanggung jawab atas keakuratan informasi yang disampaikan.",
      "Penyelenggara berhak melakukan verifikasi kelayakan, meminta klarifikasi, serta menyetujui atau menolak pendaftaran berdasarkan persyaratan yang berlaku. Akses penawaran hanya diberikan kepada peserta yang telah memperoleh persetujuan.",
    ],
  },
  {
    number: "02",
    title: "Informasi lot dan kondisi kendaraan",
    body: [
      "Informasi setiap lot dapat mencakup merek, model, tahun, jarak tempuh, transmisi, spesifikasi, foto, riwayat, serta keterangan kondisi kendaraan.",
      "Peserta wajib menelaah deskripsi, foto, catatan inspeksi, kelengkapan dokumen, dan pengungkapan kondisi sebelum mengajukan penawaran. Kendaraan ditawarkan berdasarkan kondisi dan keterangan yang dicantumkan pada lot. Visualisasi 3D, apabila tersedia, merupakan referensi tampilan dan bukan pengganti pemeriksaan kendaraan.",
      "Peserta disarankan melakukan pemeriksaan langsung atau meminta klarifikasi melalui Concierge sebelum sesi penawaran dimulai.",
    ],
  },
  {
    number: "03",
    title: "Harga awal, kenaikan, dan harga cadangan",
    body: [
      "Setiap lot menampilkan harga awal, kenaikan minimum, jadwal sesi, serta harga cadangan apabila ditetapkan. Nilai penawaran harus memenuhi batas minimum yang ditampilkan pada ruang lelang.",
      "Penawaran berikutnya wajib mengikuti kelipatan kenaikan yang berlaku. Sistem dapat menolak penawaran yang berada di bawah batas minimum, tidak sesuai kelipatan, atau diterima setelah sesi berakhir.",
      "Apabila harga cadangan belum tercapai, penawaran tertinggi tidak otomatis menetapkan penjualan kendaraan.",
    ],
  },
  {
    number: "04",
    title: "Penyampaian dan pencatatan penawaran",
    body: [
      "Penawaran disampaikan melalui ruang lelang pada lot terkait. Peserta dapat memasukkan nilai penawaran atau menggunakan fitur Quick Bid sesuai kenaikan minimum yang tersedia.",
      "Waktu penerimaan yang tercatat pada server menjadi acuan urutan penawaran. Jam pada perangkat peserta tidak digunakan sebagai dasar penentuan urutan.",
      "Peserta bertanggung jawab memeriksa kembali nominal sebelum mengirimkan penawaran. Riwayat penawaran menampilkan nama tampilan peserta, nilai, dan waktu pencatatan.",
    ],
  },
  {
    number: "05",
    title: "Penutupan sesi dan penetapan hasil",
    body: [
      "Sesi lelang ditutup berdasarkan jadwal yang tercantum pada lot dan status waktu yang dicatat sistem. Penawaran yang diterima setelah batas waktu tidak termasuk dalam urutan penawaran.",
      "Penawaran tertinggi menjadi dasar evaluasi hasil sepanjang memenuhi harga cadangan dan persyaratan lelang. Penetapan pemenang dapat melalui pemeriksaan administratif sebelum hasil dinyatakan final.",
      "Hasil sesi dapat berupa pemenang ditetapkan, harga cadangan belum tercapai, atau tidak terdapat penawaran yang memenuhi ketentuan.",
    ],
  },
  {
    number: "06",
    title: "Administrasi pemenang dan penyelesaian",
    body: [
      "Peserta yang ditetapkan sebagai pemenang akan menerima informasi tindak lanjut melalui kanal komunikasi resmi PRESTIGE CROWN. Informasi tersebut dapat mencakup dokumen administrasi, jadwal penyelesaian, dan persiapan serah terima.",
      "Ketentuan pembayaran, batas waktu, biaya yang berlaku, serta mekanisme penyelesaian wajib mengikuti instruksi tertulis resmi penyelenggara untuk lot terkait. Peserta harus memastikan keaslian instruksi dan tidak mengirimkan dana ke rekening pribadi atau tujuan yang tidak terverifikasi.",
      "Pencatatan penawaran pada situs ini merupakan catatan aktivitas. Kewajiban jual beli dan penyelesaian transaksi hanya timbul setelah konfirmasi resmi serta dokumen transaksi yang sah dari penyelenggara.",
    ],
  },
  {
    number: "07",
    title: "Jaminan peserta dan pengembalian",
    body: [
      "Apabila suatu lot mensyaratkan jaminan partisipasi, besaran, tenggat, ketentuan penggunaan, dan mekanisme pengembaliannya wajib diinformasikan secara tertulis oleh penyelenggara sebelum peserta mengikuti sesi.",
      "Ketentuan pengembalian bagi peserta yang tidak ditetapkan sebagai pemenang, pembatalan sesi, atau kondisi khusus mengikuti kebijakan tertulis untuk lot terkait. Status administrasi yang tampil pada akun bukan bukti penerimaan atau pengembalian dana.",
    ],
  },
  {
    number: "08",
    title: "Gangguan sistem, pembatalan, dan pengaduan",
    body: [
      "Apabila terjadi gangguan teknis, perbedaan informasi, atau dugaan ketidaksesuaian pencatatan, peserta dapat menghubungi Concierge dengan menyertakan nomor lot dan kronologi kejadian.",
      "Penyelenggara dapat menunda, membatalkan, atau mengoreksi sesi apabila ditemukan gangguan sistem, kesalahan data material, pelanggaran ketentuan, atau keadaan lain yang memengaruhi keabsahan proses. Setiap keputusan dan tindak lanjut disampaikan melalui kanal resmi.",
    ],
  },
];

export default function AuctionTermsPage() {
  return (
    <main className="min-h-screen bg-[#f4f2ec] text-[#17191b]">
      <SiteHeader />

      <section className="bg-[#111416] px-5 pb-12 pt-32 text-white sm:px-8 sm:pb-16 sm:pt-36 lg:px-14">
        <div className="mx-auto max-w-[1120px]">
          <p className="text-[9px] font-semibold tracking-[.24em] text-[#d7b76a]">
            PRESTIGE CROWN / AUCTION INFORMATION
          </p>
          <h1 className="mt-5 max-w-3xl text-[clamp(2.1rem,5.5vw,4.6rem)] font-light leading-[1.02] tracking-[-.05em]">
            Syarat, ketentuan
            <span className="block text-[#d7b76a]">dan tata cara lelang.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-xs leading-6 text-white/60 sm:text-sm sm:leading-7">
            Panduan pendaftaran peserta, pemeriksaan lot, tata cara penawaran,
            penetapan hasil, serta administrasi setelah sesi lelang.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/auctions"
              className="inline-flex min-h-11 items-center justify-center border border-[#d7b76a]/70 px-5 py-3 text-[9px] font-semibold tracking-[.15em] text-[#e8d6ac] transition hover:bg-[#d7b76a] hover:text-[#17191b]"
            >
              KEMBALI KE LELANG
            </Link>
            <Link
              href="/account/concierge"
              className="inline-flex min-h-11 items-center justify-center border border-white/20 px-5 py-3 text-[9px] font-semibold tracking-[.15em] text-white/75 transition hover:border-white/50 hover:text-white"
            >
              HUBUNGI CONCIERGE
            </Link>
          </div>
        </div>
      </section>

      <section className="px-5 py-10 sm:px-8 sm:py-14 lg:px-14 lg:py-16">
        <div className="mx-auto grid max-w-[1120px] gap-8 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-14">
          <aside className="h-fit border-y border-[#d8d5cc] py-5 lg:sticky lg:top-28 lg:border-y-0 lg:border-r lg:pr-7">
            <p className="text-[9px] font-semibold tracking-[.2em] text-[#9b8252]">
              DAFTAR KETENTUAN
            </p>
            <ol className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-1">
              {sections.map((section) => (
                <li key={section.number}>
                  <a
                    href={`#auction-term-${section.number}`}
                    className="flex min-h-9 items-center gap-2 text-[10px] leading-4 text-[#777873] transition hover:text-[#806a3d]"
                  >
                    <span className="text-[9px] text-[#a18a5c]">{section.number}</span>
                    <span>{section.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </aside>

          <div className="min-w-0">
            <div className="mb-7 border-l-2 border-[#b49a62] bg-[#ebe7dc] px-4 py-4 sm:px-5">
              <p className="text-[9px] font-semibold tracking-[.18em] text-[#806a3d]">
                INFORMASI PENYELENGGARAAN
              </p>
              <p className="mt-2 text-xs leading-6 text-[#686861]">
                Ketentuan khusus setiap lot, termasuk persyaratan administrasi,
                jaminan partisipasi, jadwal, dan penyelesaian, mengikuti
                pemberitahuan tertulis resmi dari penyelenggara. Pencatatan
                aktivitas pada situs ini tidak dengan sendirinya menjadi bukti
                pembayaran, pengembalian dana, atau perjanjian jual beli.
              </p>
            </div>

            <div className="divide-y divide-[#d8d5cc] border-y border-[#d8d5cc]">
              {sections.map((section) => (
                <article
                  id={`auction-term-${section.number}`}
                  key={section.number}
                  className="scroll-mt-28 py-6 sm:py-8"
                >
                  <div className="grid gap-3 sm:grid-cols-[52px_minmax(0,1fr)] sm:gap-5">
                    <p className="text-[10px] font-semibold tracking-[.16em] text-[#a18a5c]">
                      {section.number}
                    </p>
                    <div>
                      <h2 className="text-xl font-light tracking-[-.035em] sm:text-2xl">
                        {section.title}
                      </h2>
                      <div className="mt-3 space-y-3">
                        {section.body.map((paragraph) => (
                          <p
                            key={paragraph}
                            className="max-w-3xl text-xs leading-6 text-[#6f706b] sm:text-[13px] sm:leading-7"
                          >
                            {paragraph}
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <p className="mt-6 text-[10px] leading-5 text-[#92918a]">
              PRESTIGE CROWN · Ketentuan umum lelang kendaraan
            </p>
          </div>
        </div>
      </section>
      <footer className="bg-[#111416] px-5 py-7 text-white/45 sm:px-8 lg:px-14">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-3 text-[9px] tracking-[.12em] sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 PRESTIGE CROWN</span>
          <span>DRIVE YOUR PRESTIGE.</span>
        </div>
      </footer>
    </main>
  );
}
