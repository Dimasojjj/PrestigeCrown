"use client";

import Link from "next/link";
import SiteHeader from "./SiteHeader";

type InteriorPageProps = {
  eyebrow: string;
  title: string;
  description: string;
  current: string;
};

const principles = [
  {
    number: "01",
    title: "A considered collection",
    description:
      "A focused selection of vehicles, presented with the specifications and condition information available for each individual car.",
  },
  {
    number: "02",
    title: "Clarity before decisions",
    description:
      "Actual photographs, recorded specifications, and disclosed condition notes help visitors understand what is being presented.",
  },
  {
    number: "03",
    title: "A personal point of contact",
    description:
      "The Concierge experience gives every enquiry a clear place to begin, without making the journey feel like a generic checkout.",
  },
];

const contactPaths = [
  {
    number: "01",
    title: "Pertanyaan kendaraan",
    description:
      "Tanyakan ketersediaan, spesifikasi yang tercatat, atau detail pada halaman kendaraan.",
    href: "/shop",
    action: "JELAJAHI COLLECTION",
  },
  {
    number: "02",
    title: "Kunjungan showroom",
    description:
      "Bicarakan pengaturan kunjungan untuk melihat kendaraan bersama tim Concierge.",
    href: "/concierge",
    action: "HUBUNGI CONCIERGE",
  },
  {
    number: "03",
    title: "Bantuan umum",
    description:
      "Temukan jalur yang tepat untuk pertanyaan mengenai layanan showroom.",
    href: "/account/concierge",
    action: "BUKA CONCIERGE",
  },
];

export default function InteriorPage({
  eyebrow,
  title,
  description,
  current,
}: InteriorPageProps) {
  const isContact = current === "CONTACT";

  return (
    <main className="min-h-screen bg-[#F3F0E8] text-[#202527]">
      <SiteHeader />

      <section className="bg-[#101416] px-5 pb-12 pt-32 text-white sm:px-8 sm:pb-16 sm:pt-36 lg:px-14 lg:pb-20">
        <div className="mx-auto grid max-w-[1320px] gap-8 lg:grid-cols-[1.1fr_.9fr] lg:items-end">
          <div>
            <p className="text-[9px] font-semibold tracking-[.24em] text-[#C5A66A]">
              PRESTIGE CROWN / {eyebrow}
            </p>
            <h1 className="mt-5 max-w-4xl text-[clamp(2.2rem,6vw,5.2rem)] font-light leading-[.98] tracking-[-.055em]">
              {title}
            </h1>
          </div>
          <div className="max-w-xl lg:justify-self-end">
            <p className="text-xs leading-6 text-white/60 sm:text-[13px] sm:leading-7">
              {description}
            </p>
            <p className="mt-5 text-[9px] tracking-[.18em] text-white/35">
              {isContact
                ? "JALUR KOMUNIKASI PRESTIGE CROWN"
                : "PENGALAMAN SHOWROOM YANG TERARAH"}
            </p>
          </div>
        </div>
      </section>

      {isContact ? (
        <>
          <section className="px-5 py-10 sm:px-8 sm:py-14 lg:px-14 lg:py-16">
            <div className="mx-auto max-w-[1320px]">
              <div className="mb-7 flex flex-col justify-between gap-3 border-b border-[#D9D5CA] pb-5 sm:flex-row sm:items-end">
                <div>
                  <p className="text-[9px] font-semibold tracking-[.22em] text-[#8B7652]">
                    PILIH KEBUTUHAN ANDA
                  </p>
                  <h2 className="mt-2 text-2xl font-light tracking-[-.04em] sm:text-3xl">
                    Pilih kebutuhan yang ingin Anda sampaikan.
                  </h2>
                </div>
                <span className="text-[9px] tracking-[.16em] text-[#92918a]">
                  CONTACT / 01—03
                </span>
              </div>

              <div className="divide-y divide-[#D9D5CA] border-y border-[#D9D5CA]">
                {contactPaths.map((item) => (
                  <article
                    key={item.number}
                    className="grid gap-4 py-6 sm:grid-cols-[60px_minmax(0,1fr)_auto] sm:items-center sm:gap-6 sm:py-7"
                  >
                    <span className="text-[10px] tracking-[.18em] text-[#8B7652]">
                      {item.number}
                    </span>
                    <div>
                      <h3 className="text-xl font-light tracking-[-.035em] sm:text-2xl">
                        {item.title}
                      </h3>
                      <p className="mt-2 max-w-2xl text-xs leading-6 text-[#747A73] sm:text-[13px]">
                        {item.description}
                      </p>
                    </div>
                    <Link
                      href={item.href}
                      className="inline-flex min-h-11 w-fit items-center gap-3 border-b border-[#8B7652] text-[9px] font-semibold tracking-[.14em] transition hover:gap-5"
                    >
                      {item.action} <span aria-hidden="true">↗</span>
                    </Link>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section className="bg-[#E7E3D9] px-5 py-10 sm:px-8 sm:py-14 lg:px-14">
            <div className="mx-auto grid max-w-[1320px] gap-5 sm:grid-cols-[1fr_auto] sm:items-end">
              <div>
                <p className="text-[9px] font-semibold tracking-[.2em] text-[#8B7652]">
                  THE PRESTIGE COLLECTION
                </p>
                <h2 className="mt-3 max-w-2xl text-2xl font-light leading-tight tracking-[-.04em] sm:text-3xl">
                  Percakapan yang baik dimulai dari informasi yang jelas.
                </h2>
              </div>
              <Link
                href="/shop"
                className="inline-flex min-h-11 w-fit items-center justify-center bg-[#202527] px-5 py-3 text-[9px] font-semibold tracking-[.15em] text-white transition hover:bg-[#8B7652]"
              >
                JELAJAHI COLLECTION <span className="ml-4">↗</span>
              </Link>
            </div>
          </section>
        </>
      ) : (
        <>
          <section className="px-5 py-10 sm:px-8 sm:py-14 lg:px-14 lg:py-16">
            <div className="mx-auto grid max-w-[1320px] gap-8 lg:grid-cols-[.8fr_1.2fr] lg:gap-14">
              <div className="relative min-h-[250px] overflow-hidden bg-[#D9D5CA] sm:min-h-[360px]">
                <div
                  className="absolute inset-0 bg-cover bg-center"
                  style={{
                    backgroundImage:
                      "url('https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1600&q=85')",
                  }}
                  role="img"
                  aria-label="Luxury automobile in a curated showroom"
                />
                <span className="absolute bottom-4 left-4 bg-[#101416]/80 px-3 py-2 text-[8px] tracking-[.18em] text-white">
                  PRESTIGE CROWN / OUR PERSPECTIVE
                </span>
              </div>
              <div className="flex flex-col justify-center">
                <p className="text-[9px] font-semibold tracking-[.22em] text-[#8B7652]">
                  THE PRESTIGE PERSPECTIVE
                </p>
                <h2 className="mt-4 max-w-2xl text-3xl font-light leading-[1.05] tracking-[-.05em] sm:text-4xl lg:text-5xl">
                  More than a listing.
                  <span className="block text-[#8B7652]">
                    A considered experience.
                  </span>
                </h2>
                <p className="mt-5 max-w-2xl text-xs leading-6 text-[#747A73] sm:text-[13px] sm:leading-7">
                  PRESTIGE CROWN brings together a curated vehicle collection,
                  clear vehicle information, and a personal Concierge point
                  of contact. The aim is simple: make exploration feel
                  considered, informative, and easy to navigate.
                </p>
                <Link
                  href="/shop"
                  className="mt-6 inline-flex min-h-11 w-fit items-center gap-4 border-b border-[#8B7652] text-[9px] font-semibold tracking-[.15em] transition hover:gap-6"
                >
                  EXPLORE THE COLLECTION <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </div>
          </section>

          <section className="bg-[#E7E3D9] px-5 py-10 sm:px-8 sm:py-14 lg:px-14 lg:py-16">
            <div className="mx-auto max-w-[1320px]">
              <p className="text-[9px] font-semibold tracking-[.22em] text-[#8B7652]">
                WHAT DEFINES THE EXPERIENCE
              </p>
              <div className="mt-6 grid gap-0 border-y border-[#d0ccc2] md:grid-cols-3 md:divide-x md:divide-[#d0ccc2]">
                {principles.map((item) => (
                  <article
                    key={item.number}
                    className="py-6 md:px-6 md:py-7 first:md:pl-0 last:md:pr-0"
                  >
                    <p className="text-[10px] tracking-[.18em] text-[#8B7652]">
                      {item.number}
                    </p>
                    <h3 className="mt-4 text-xl font-light tracking-[-.035em]">
                      {item.title}
                    </h3>
                    <p className="mt-3 max-w-sm text-xs leading-6 text-[#747A73]">
                      {item.description}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section className="px-5 py-10 sm:px-8 sm:py-14 lg:px-14 lg:py-16">
            <div className="mx-auto flex max-w-[1320px] flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[9px] font-semibold tracking-[.22em] text-[#8B7652]">
                  DISCOVER PRESTIGE CROWN
                </p>
                <h2 className="mt-3 text-2xl font-light tracking-[-.04em] sm:text-3xl">
                  Explore the collection or speak with our team.
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/services"
                  className="inline-flex min-h-11 items-center justify-center border border-[#202527]/20 px-4 py-3 text-[9px] font-semibold tracking-[.13em] transition hover:border-[#8B7652]"
                >
                  OUR SERVICES
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex min-h-11 items-center justify-center bg-[#202527] px-4 py-3 text-[9px] font-semibold tracking-[.13em] text-white transition hover:bg-[#8B7652]"
                >
                  CONTACT
                </Link>
              </div>
            </div>
          </section>
        </>
      )}

      <footer className="bg-[#101416] px-5 py-7 text-white/45 sm:px-8 lg:px-14">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-3 text-[9px] tracking-[.12em] sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 PRESTIGE CROWN</span>
          <span>DRIVE YOUR PRESTIGE.</span>
        </div>
      </footer>
    </main>
  );
}
