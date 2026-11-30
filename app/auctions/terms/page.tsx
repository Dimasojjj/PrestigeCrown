import Link from "next/link";
import SiteHeader from "../../components/SiteHeader";

const sections = [
  {
    number: "01",
    title: "Status dan kelayakan peserta",
    body: [
      "Halaman lelang pada PRESTIGE CROWN merupakan bagian dari prototipe demonstrasi. Status akun dan persetujuan peserta yang ditampilkan adalah data demonstrasi.",
      "Untuk penyelenggaraan lelang nyata, penyelenggara wajib menetapkan persyaratan usia, identitas, kewenangan, dan kepatuhan hukum yang berlaku. Prototipe ini tidak meminta atau menyimpan dokumen identitas asli.",
    ],
  },
  {
    number: "02",
    title: "Informasi dan kondisi kendaraan",
    body: [
      "Setiap kendaraan ditampilkan dengan informasi yang tersedia, seperti merek, model, tahun, jarak tempuh, transmisi, foto, dan keterangan kondisi.",
      "Peserta perlu membaca seluruh deskripsi, foto, catatan inspeksi, serta pengungkapan kekurangan yang dicantumkan. Model 3D, jika tersedia, hanya alat visualisasi dan bukan bukti kondisi aktual kendaraan.",
    ],
  },
  {
    number: "03",
    title: "Harga awal, kenaikan, dan batas penawaran",
    body: [
      "Setiap sesi menampilkan harga awal, nilai kenaikan minimum, waktu mulai, dan waktu berakhir. Penawaran berikutnya harus memenuhi nilai minimum yang ditentukan sistem.",
      "Harga batas atau reserve price, apabila ditetapkan, menentukan apakah hasil tertinggi memenuhi ketentuan penjualan. Penawaran tertinggi tidak otomatis berarti kendaraan terjual apabila reserve belum terpenuhi.",
    ],
  },
  {
    number: "04",
    title: "Pencatatan waktu dan riwayat penawaran",
    body: [
      "Urutan penawaran pada prototipe mengacu pada waktu yang dicatat server. Riwayat penawaran digunakan untuk menampilkan nilai dan urutan aktivitas pada sesi.",
      "Jika terdapat penawaran dengan nilai sama, catatan waktu server menjadi referensi urutan. Peserta tidak boleh mencoba mengganggu sistem atau memanipulasi waktu perangkat.",
    ],
  },
  {
    number: "05",
    title: "Penutupan sesi dan hasil",
    body: [
      "Sesi berakhir berdasarkan waktu akhir yang tercatat pada sistem. Hasil yang tampil dapat memerlukan pemeriksaan administratif sebelum ditandai final.",
      "Status pemenang, belum memenuhi reserve, atau tidak ada penawaran harus ditampilkan dengan jelas pada halaman hasil dan pusat aktivitas peserta.",
    ],
  },
  {
    number: "06",
    title: "Tindak lanjut setelah sesi",
    body: [
      "Pusat aktivitas dapat menampilkan status tindak lanjut secara informatif, termasuk status yang menunggu pemeriksaan atau pembaruan dari administrator.",
      "Seluruh tampilan deposit, pengembalian, dan pelunasan pada prototipe ini hanya status demonstrasi. Tidak ada pembayaran, transfer, pengembalian dana, atau pemrosesan rekening nyata yang dilakukan melalui website ini.",
    ],
  },
  {
    number: "07",
    title: "Gangguan sistem dan koreksi data",
    body: [
      "Jika informasi kendaraan atau status sesi terlihat tidak konsisten, pengguna dapat menghubungi Concierge melalui kanal kontak yang tersedia.",
      "Penyelenggara nyata perlu memiliki prosedur tertulis untuk gangguan teknis, koreksi hasil, pengaduan, pembatalan, dan penyelesaian sengketa sebelum sistem digunakan secara operasional.",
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
            Pelajari prinsip informasi kendaraan, penawaran, pencatatan hasil,
            dan tahapan setelah sesi sebelum menggunakan fitur demonstrasi.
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
              ON THIS PAGE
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
                CATATAN PENTING — PROTOTIPE
              </p>
              <p className="mt-2 text-xs leading-6 text-[#686861]">
                Dokumen ini merupakan materi informasi untuk demonstrasi proyek,
                bukan nasihat hukum atau dasar transaksi nyata. Jangan masukkan
                data rekening, kredensial pembayaran, atau dokumen identitas asli.
                Ketentuan operasional wajib ditinjau oleh pihak yang berwenang
                sebelum penggunaan di dunia nyata.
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
              Versi demonstrasi PRESTIGE CROWN · Informasi dapat diperbarui
              sebagai bagian dari pengembangan proyek.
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
