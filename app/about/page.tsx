"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import SiteHeader from "../components/SiteHeader";

const principles = [
  {
    number: "01",
    title: "Karakter di atas jumlah",
    description:
      "Koleksi dibentuk oleh karakter setiap kendaraan, bukan banyaknya daftar unit. Setiap kendaraan perlu disajikan dengan konteks dan informasi yang jelas.",
  },
  {
    number: "02",
    title: "Kejelasan adalah bagian dari pengalaman",
    description:
      "Foto, spesifikasi yang tercatat, informasi kondisi, dan ketersediaan membantu pengunjung memahami kendaraan yang ditampilkan.",
  },
  {
    number: "03",
    title: "Pendampingan tetap penting",
    description:
      "Pertanyaan mengenai kendaraan perlu mendapat tindak lanjut yang jelas. Concierge menjadi titik kontak untuk pertanyaan, kunjungan, dan informasi tambahan.",
  },
];

const identity = [
  {
    code: "THE CROWN",
    title: "Simbol perhatian pada detail",
    text: "Crown mewakili standar yang ingin kami jaga dalam setiap interaksi: kepedulian, tanggung jawab, dan perhatian pada detail.",
  },
  {
    code: "THE DOSSIER",
    title: "Setiap kendaraan memiliki cerita",
    text: "Catatan setiap unit menggabungkan foto, spesifikasi, keterangan kondisi, dan detail yang membantu pengunjung menilai kendaraan dengan lebih baik.",
  },
  {
    code: "THE ATELIER",
    title: "Ketelitian pada setiap detail",
    text: "Bahasa visual kami mengambil inspirasi dari rekayasa otomotif, material, dan desain editorial. Tampil tegas, terarah, dan tidak berlebihan.",
  },
];

const reveal = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0 },
};

export default function AboutPage() {
  const reduceMotion = useReducedMotion();

  return (
    <main className="pc-about-page min-h-screen bg-[#F3F0E8] text-[#202527]">
      <SiteHeader />

      <section className="pc-about-opening relative isolate overflow-hidden bg-[#101416] px-5 pb-16 pt-32 text-[#F3F0E8] sm:px-8 sm:pb-24 sm:pt-36 lg:px-20 lg:pb-28">
        <div className="pc-about-opening__monogram" aria-hidden="true">C</div>
        <div className="pc-about-opening__rule" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-[1400px] gap-12 lg:grid-cols-[1.15fr_.85fr] lg:items-end">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 28, clipPath: "inset(0 0 16% 0)" }}
            animate={{ opacity: 1, y: 0, clipPath: "inset(0 0 0% 0)" }}
            transition={{ duration: reduceMotion ? 0.01 : 0.8, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="text-[9px] font-semibold tracking-[.24em] text-[#D8C49A]">PRESTIGE CROWN / ABOUT US</p>
            <h1 className="pc-about-display mt-6 max-w-5xl text-[clamp(3rem,8vw,7.6rem)] font-light leading-[.88] tracking-[-.07em]">
              Dunia yang dibentuk oleh <span className="font-serif italic text-[#D8C49A]">karakter otomotif.</span>
            </h1>
          </motion.div>
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, x: 22 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.65, delay: reduceMotion ? 0 : 0.16 }}
            className="max-w-lg lg:justify-self-end"
          >
            <p className="text-sm leading-7 text-white/65 sm:text-base sm:leading-8">
              Prestige Crown adalah showroom otomotif yang berfokus pada kendaraan berkarakter, informasi yang jelas, dan cara yang lebih personal untuk menjelajahi koleksi.
            </p>
            <p className="mt-7 border-t border-white/20 pt-4 text-[9px] font-semibold tracking-[.2em] text-white/45">
              OUR STORY / OUR POINT OF VIEW
            </p>
          </motion.div>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 sm:py-24 lg:px-20 lg:py-28">
        <div className="mx-auto grid max-w-[1400px] gap-10 lg:grid-cols-[.55fr_1.45fr] lg:gap-20">
          <motion.div
            variants={reveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.65 }}
          >
            <p className="text-[9px] font-semibold tracking-[.22em] text-[#C5A66A]">01 / WHO WE ARE</p>
            <p className="mt-5 max-w-xs font-serif text-3xl italic leading-tight text-[#101416]">Showroom dengan sudut pandang seorang kolektor.</p>
          </motion.div>
          <motion.div
            variants={reveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.7, delay: reduceMotion ? 0 : 0.08 }}
          >
            <h2 className="pc-about-display max-w-5xl text-3xl font-light leading-[1.08] tracking-[-.05em] sm:text-4xl lg:text-6xl">
              Kami melihat kendaraan sebagai perpaduan desain, rekayasa, kondisi, dan pengalaman berkendara, bukan sekadar lembar spesifikasi.
            </h2>
            <p className="mt-8 max-w-3xl text-sm leading-7 text-[#626B70] sm:text-base sm:leading-8">
              Prinsip tersebut membentuk cara Prestige Crown menyajikan koleksi. Kami menampilkan detail penting, memberi ruang untuk pemeriksaan lebih dekat, dan menyediakan jalur percakapan untuk setiap pertanyaan. Kami tidak menyebut kendaraan selalu sempurna; informasi yang tersedia disajikan agar pengunjung dapat mempertimbangkan unit dengan lebih baik.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="bg-[#F3F0E8] px-5 py-16 sm:px-8 sm:py-24 lg:px-20 lg:py-28">
        <div className="mx-auto max-w-[1400px]">
          <div className="flex flex-col justify-between gap-5 border-b border-[#202527]/20 pb-7 sm:flex-row sm:items-end">
            <div>
              <p className="text-[9px] font-semibold tracking-[.22em] text-[#C5A66A]">02 / OUR PRINCIPLES</p>
              <h2 className="pc-about-display mt-4 max-w-3xl text-3xl font-light tracking-[-.05em] sm:text-5xl">Prinsip yang membentuk cara kami bekerja.</h2>
            </div>
            <p className="max-w-sm text-xs leading-6 text-[#626B70]">Standar yang sama diterapkan pada koleksi, informasi kendaraan, dan pendampingan yang tersedia.</p>
          </div>
          <motion.div
            className="pc-about-principles grid gap-8 pt-8 md:grid-cols-3 md:gap-10"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={{ visible: { transition: { staggerChildren: reduceMotion ? 0 : 0.12 } } }}
          >
            {principles.map((item) => (
              <motion.article
                key={item.number}
                variants={reveal}
                transition={{ duration: reduceMotion ? 0.01 : 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="pc-about-principle border-t border-[#202527]/20 pt-5"
              >
                <p className="text-[10px] font-semibold tracking-[.18em] text-[#C5A66A]">{item.number}</p>
                <h3 className="mt-5 text-2xl font-light tracking-[-.04em]">{item.title}</h3>
                <p className="mt-4 text-sm leading-7 text-[#626B70]">{item.description}</p>
              </motion.article>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="pc-about-identity overflow-hidden bg-[#101416] px-5 py-16 text-[#F3F0E8] sm:px-8 sm:py-24 lg:px-20 lg:py-28">
        <div className="mx-auto max-w-[1400px]">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            variants={reveal}
            transition={{ duration: reduceMotion ? 0.01 : 0.6 }}
            className="max-w-3xl"
          >
            <p className="text-[9px] font-semibold tracking-[.22em] text-[#D8C49A]">03 / BRAND IDENTITY</p>
            <h2 className="pc-about-display mt-4 text-3xl font-light tracking-[-.05em] sm:text-5xl">Makna di balik Crown.</h2>
          </motion.div>
          <motion.div
            className="mt-10 grid gap-0 border-y border-white/20 md:grid-cols-3 md:divide-x md:divide-white/20"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={{ visible: { transition: { staggerChildren: reduceMotion ? 0 : 0.12 } } }}
          >
            {identity.map((item) => (
              <motion.article
                key={item.code}
                variants={reveal}
                transition={{ duration: reduceMotion ? 0.01 : 0.55 }}
                className="pc-about-identity-card py-7 md:px-7 md:first:pl-0 md:last:pr-0"
              >
                <p className="text-[9px] font-semibold tracking-[.2em] text-[#D8C49A]">{item.code}</p>
                <h3 className="mt-5 text-2xl font-light">{item.title}</h3>
                <p className="mt-4 text-sm leading-7 text-white/60">{item.text}</p>
              </motion.article>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 sm:py-20 lg:px-20">
        <motion.div
          className="mx-auto flex max-w-[1400px] flex-col justify-between gap-7 border-b border-[#202527]/20 pb-8 sm:flex-row sm:items-end"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          variants={reveal}
          transition={{ duration: reduceMotion ? 0.01 : 0.65 }}
        >
          <div>
            <p className="text-[9px] font-semibold tracking-[.22em] text-[#C5A66A]">CONTINUE EXPLORING</p>
            <h2 className="pc-about-display mt-4 max-w-3xl text-3xl font-light tracking-[-.05em] sm:text-5xl">Kenali koleksi dan layanan Prestige Crown.</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/shop" className="pc-about-cta pc-about-cta--primary">JELAJAHI COLLECTION <span aria-hidden="true">↗</span></Link>
            <Link href="/services" className="pc-about-cta pc-about-cta--secondary">THE EXPERIENCE <span aria-hidden="true">↗</span></Link>
          </div>
        </motion.div>
      </section>

      <footer className="bg-[#101416] px-5 py-8 text-white/45 sm:px-8 lg:px-20">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-3 text-[9px] tracking-[.14em] sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 PRESTIGE CROWN</span>
          <span>DRIVE YOUR PRESTIGE</span>
        </div>
      </footer>
    </main>
  );
}
