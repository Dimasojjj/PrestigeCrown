import Link from "next/link";
import SiteHeader from "../components/SiteHeader";

const principles = [
  {
    number: "01",
    title: "Character over quantity",
    description:
      "A collection should be shaped by the character of each vehicle, not by the number of listings. Every unit deserves clear context and considered presentation.",
  },
  {
    number: "02",
    title: "Clarity is part of the experience",
    description:
      "Photography, recorded specifications, condition information, and availability should help visitors understand what is being presented.",
  },
  {
    number: "03",
    title: "People make the difference",
    description:
      "A vehicle enquiry should lead to a useful conversation. Our Concierge is the point of contact for questions, viewing requests, and further information.",
  },
];

const identity = [
  {
    code: "THE CROWN",
    title: "A mark of consideration",
    text: "The crown represents the standard we aim to bring to every interaction: care, responsibility, and attention to detail.",
  },
  {
    code: "THE DOSSIER",
    title: "Every vehicle has a story",
    text: "A considered record brings together imagery, specifications, condition notes, and the details that help a visitor make an informed assessment.",
  },
  {
    code: "THE ATELIER",
    title: "Precision in every detail",
    text: "Our visual language draws from automotive engineering, material craft, and editorial design—confident, purposeful, and never excessive.",
  },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[#F4F2EC] text-[#151719]">
      <SiteHeader />

      <section className="relative overflow-hidden bg-[#101315] px-5 pb-12 pt-28 text-[#F4F2EC] sm:px-8 sm:pb-16 sm:pt-32 lg:px-20 lg:pb-20">
        <div className="pointer-events-none absolute -right-20 -top-24 select-none font-serif text-[22rem] leading-none text-white/[.035] sm:text-[32rem]">C</div>
        <div className="relative mx-auto grid max-w-[1400px] gap-12 lg:grid-cols-[1.15fr_.85fr] lg:items-end">
          <div>
            <p className="text-[9px] font-semibold tracking-[.24em] text-[#D7B76A]">PRESTIGE CROWN / ABOUT US</p>
            <h1 className="mt-6 max-w-5xl text-[clamp(2.65rem,6.2vw,6rem)] font-light leading-[.88] tracking-[-.07em]">
              A world shaped by <span className="font-serif italic text-[#D7B76A]">automotive character.</span>
            </h1>
          </div>
          <div className="max-w-lg lg:justify-self-end">
            <p className="text-sm leading-7 text-white/65 sm:text-base sm:leading-8">
              Prestige Crown is a considered automotive showroom built around the appreciation of distinctive vehicles, clear information, and a more personal way to explore a collection.
            </p>
            <p className="mt-7 border-t border-white/20 pt-4 text-[9px] font-semibold tracking-[.2em] text-white/45">
              OUR STORY / OUR POINT OF VIEW
            </p>
          </div>
        </div>
      </section>

      <section className="px-5 py-12 sm:px-8 sm:py-16 lg:px-20 lg:py-20">
        <div className="mx-auto grid max-w-[1400px] gap-10 lg:grid-cols-[.55fr_1.45fr] lg:gap-20">
          <div>
            <p className="text-[9px] font-semibold tracking-[.22em] text-[#D7B76A]">01 / WHO WE ARE</p>
            <p className="mt-5 max-w-xs font-serif text-3xl italic leading-tight text-[#1B2022]">A showroom with a collector's point of view.</p>
          </div>
          <div>
            <h2 className="max-w-5xl text-3xl font-light leading-[1.08] tracking-[-.05em] sm:text-4xl lg:text-6xl">
              We believe the right vehicle is more than a specification sheet. It is a combination of design, engineering, condition, and the feeling it creates.
            </h2>
            <p className="mt-8 max-w-3xl text-sm leading-7 text-[#777A78] sm:text-base sm:leading-8">
              That belief shapes how Prestige Crown presents its collection. We bring the important details forward, make room for a closer look, and give every enquiry a clear path to a real conversation. We do not claim a vehicle is perfect; we aim to present the information available so each visitor can ask better questions.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-[#F4F2EC] px-5 py-16 sm:px-8 sm:py-24 lg:px-20 lg:py-28">
        <div className="mx-auto max-w-[1400px]">
          <div className="flex flex-col justify-between gap-5 border-b border-[#151719]/20 pb-7 sm:flex-row sm:items-end">
            <div>
              <p className="text-[9px] font-semibold tracking-[.22em] text-[#D7B76A]">02 / OUR PRINCIPLES</p>
              <h2 className="mt-4 max-w-3xl text-3xl font-light tracking-[-.05em] sm:text-5xl">What defines the way we work.</h2>
            </div>
            <p className="max-w-sm text-xs leading-6 text-[#777A78]">A consistent standard across the collection, the information, and the people who help you explore it.</p>
          </div>
          <div className="grid gap-8 pt-8 md:grid-cols-3 md:gap-10">
            {principles.map((item) => (
              <article key={item.number} className="border-t border-[#151719]/20 pt-5">
                <p className="text-[10px] font-semibold tracking-[.18em] text-[#D7B76A]">{item.number}</p>
                <h3 className="mt-5 text-2xl font-light tracking-[-.04em]">{item.title}</h3>
                <p className="mt-4 text-sm leading-7 text-[#777A78]">{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#1B2022] px-5 py-12 text-[#F4F2EC] sm:px-8 sm:py-16 lg:px-20 lg:py-20">
        <div className="mx-auto max-w-[1400px]">
          <div className="max-w-3xl">
            <p className="text-[9px] font-semibold tracking-[.22em] text-[#D7B76A]">03 / BRAND IDENTITY</p>
            <h2 className="mt-4 text-3xl font-light tracking-[-.05em] sm:text-5xl">The meaning behind the Crown.</h2>
          </div>
          <div className="mt-10 grid gap-0 border-y border-white/20 md:grid-cols-3 md:divide-x md:divide-white/20">
            {identity.map((item) => (
              <article key={item.code} className="py-7 md:px-7 md:first:pl-0 md:last:pr-0">
                <p className="text-[9px] font-semibold tracking-[.2em] text-[#D7B76A]">{item.code}</p>
                <h3 className="mt-5 text-2xl font-light">{item.title}</h3>
                <p className="mt-4 text-sm leading-7 text-white/60">{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 sm:py-20 lg:px-20">
        <div className="mx-auto flex max-w-[1400px] flex-col justify-between gap-7 border-b border-[#151719]/20 pb-8 sm:flex-row sm:items-end">
          <div>
            <p className="text-[9px] font-semibold tracking-[.22em] text-[#D7B76A]">CONTINUE EXPLORING</p>
            <h2 className="mt-4 max-w-3xl text-3xl font-light tracking-[-.05em] sm:text-5xl">Discover the collection. Experience the difference.</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/shop" className="inline-flex min-h-12 items-center justify-center bg-[#101315] px-6 text-[9px] font-semibold tracking-[.16em] text-white transition hover:bg-[#D7B76A]">EXPLORE COLLECTION ↗</Link>
            <Link href="/services" className="inline-flex min-h-12 items-center justify-center border border-[#151719]/25 px-6 text-[9px] font-semibold tracking-[.16em] transition hover:border-[#D7B76A] hover:text-[#D7B76A]">THE EXPERIENCE ↗</Link>
          </div>
        </div>
      </section>

      <footer className="bg-[#101315] px-5 py-8 text-white/45 sm:px-8 lg:px-20">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-3 text-[9px] tracking-[.14em] sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 PRESTIGE CROWN</span>
          <span>THE COLLECTOR'S WORLD</span>
        </div>
      </footer>
    </main>
  );
}
