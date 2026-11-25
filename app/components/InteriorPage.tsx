"use client";

import Link from "next/link";

type InteriorPageProps = {
  eyebrow: string;
  title: string;
  description: string;
  current: string;
};

const links = [
  { label: "HOME", href: "/" },
  { label: "SHOP", href: "/shop" },
  { label: "NEW CARS", href: "/new-cars" },
  { label: "PRE-OWNED", href: "/used-cars" },
  { label: "COMPARE", href: "/compare" },
];

export default function InteriorPage({
  eyebrow,
  title,
  description,
  current,
}: InteriorPageProps) {
  return (
    <main className="min-h-screen bg-[#F4F2EC] pt-[82px] text-[#151719]">
      <section className="relative overflow-hidden bg-[#111416] px-6 py-28 text-white md:px-12 md:py-40 lg:px-20">
        <div className="pointer-events-none absolute -right-24 -top-24 h-[520px] w-[520px] rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-8 -top-8 h-[360px] w-[360px] rounded-full border border-[#D7B76A]/20" />
        <div className="relative mx-auto max-w-[1400px]">
          <p className="flex items-center gap-3 text-[9px] font-semibold tracking-[0.28em] text-[#D7B76A]">
            <span className="h-px w-8 bg-[#D7B76A]" /> {eyebrow}
          </p>
          <h1 className="mt-8 max-w-5xl text-5xl font-semibold leading-[0.95] tracking-[-0.07em] md:text-7xl lg:text-8xl">
            {title}
          </h1>
          <p className="mt-8 max-w-xl text-sm leading-7 text-white/60">{description}</p>
          <p className="mt-12 text-[9px] tracking-[0.22em] text-white/35">
            PRESTIGE CROWN <span className="mx-2 text-[#D7B76A]">/</span> {current}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-6 py-16 md:px-12 lg:px-20">
        <p className="text-[10px] tracking-[0.2em] text-[#9B804C]">EXPLORE PRESTIGE CROWN</p>
        <h2 className="mt-4 text-3xl font-medium tracking-[-0.05em] md:text-4xl">
          Continue your journey.
        </h2>
        <div className="mt-8 flex flex-wrap gap-3">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`border px-5 py-3 text-[9px] font-semibold tracking-[0.16em] transition ${
                current === link.label
                  ? "border-[#D7B76A] bg-[#D7B76A] text-[#151719]"
                  : "border-[#151719]/15 hover:border-[#D7B76A] hover:bg-white"
              }`}
            >
              {link.label}
            </Link>
          ))}
          <Link href="/about" className="border border-[#151719]/15 px-5 py-3 text-[9px] font-semibold tracking-[0.16em] transition hover:border-[#D7B76A] hover:bg-white">
            ABOUT US
          </Link>
          <Link href="/contact" className="border border-[#151719]/15 px-5 py-3 text-[9px] font-semibold tracking-[0.16em] transition hover:border-[#D7B76A] hover:bg-white">
            CONTACT
          </Link>
        </div>
        <p className="mt-10 max-w-2xl text-xs leading-6 text-[#777A7B]">
          Halaman ini merupakan kerangka awal navigasi. Konten inventaris, detail kendaraan,
          formulir, dan data showroom akan dikembangkan pada tahap berikutnya.
        </p>
      </section>

      <footer className="bg-[#101315] px-6 py-8 text-[9px] tracking-[0.15em] text-white/40 md:px-12 lg:px-20">
        <div className="mx-auto flex max-w-[1400px] flex-col justify-between gap-3 md:flex-row">
          <span>© 2026 PRESTIGE CROWN. ALL RIGHTS RESERVED.</span>
          <span>DRIVE YOUR PRESTIGE.</span>
        </div>
      </footer>
    </main>
  );
}
