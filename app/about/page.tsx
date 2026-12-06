"use client";

import Link from "next/link";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";

const standards = [
  {
    title: "Character over volume",
    description:
      "Every vehicle enters the catalogue because of its condition, provenance, and mechanical specification—never to pad a listing count.",
  },
  {
    title: "Photographic truth first",
    description:
      "Real vehicle photography documents paintwork, trim, and stance. Optional 3D viewers serve purely as supplementary angle references.",
  },
  {
    title: "Human concierge accountability",
    description:
      "Enquiries do not disappear into generic forms. Each request opens a tracked conversation with our showroom team.",
  },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[#F4F3EE] text-[#111519]">
      <SiteHeader />

      <section className="pc-dark-surface px-4 pb-14 pt-28 sm:px-6 sm:pb-20 sm:pt-32 lg:px-10">
        <div className="mx-auto grid max-w-[1440px] gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
          <div>
            <h1 className="pc-display max-w-4xl text-4xl font-bold text-[#F7F7F4] sm:text-6xl lg:text-[4.25rem]">
              An automotive gallery shaped by engineering clarity.
            </h1>
          </div>
          <div className="max-w-lg lg:justify-self-end">
            <p className="text-base leading-7 text-[#B5BEC7]">
              Prestige Crown is a curated showroom for pre-owned collector and performance vehicles,
              built around verified photography, technical transparency, and direct concierge care.
            </p>
          </div>
        </div>
      </section>

      <section className="px-4 py-14 sm:px-6 sm:py-20 lg:px-10">
        <div className="mx-auto grid max-w-[1440px] gap-10 lg:grid-cols-[0.45fr_1fr] lg:gap-16">
          <div>
            <h2 className="pc-display text-2xl font-bold text-[#1C3D6E] sm:text-3xl">
              A collector&apos;s point of view
            </h2>
          </div>
          <div>
            <p className="pc-display text-2xl font-semibold leading-snug text-[#111519] sm:text-4xl">
              The right vehicle is a balance of design, mechanical integrity, and documented history.
            </p>
            <p className="mt-6 max-w-3xl text-base leading-7 text-[#4E565E]">
              We bring essential facts forward—odometer readings, gearbox configurations, colour
              records, and condition disclosures—so visitors can ask sharper questions before ever
              stepping into the showroom. We never claim perfection; we present what is recorded.
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-[#111519]/12 bg-[#FFFFFF] px-4 py-14 sm:px-6 sm:py-20 lg:px-10">
        <div className="mx-auto max-w-[1440px]">
          <h2 className="pc-display text-3xl font-bold text-[#111519] sm:text-4xl">
            How we curate
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {standards.map((item) => (
              <article
                key={item.title}
                className="rounded-[4px] border border-[#111519]/15 bg-[#F4F3EE] p-6 sm:p-7"
              >
                <h3 className="pc-display text-xl font-bold text-[#111519]">{item.title}</h3>
                <p className="mt-3 text-sm leading-6 text-[#4E565E]">{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-[#111519]/12 bg-[#E6E4DD] px-4 py-12 sm:px-6 sm:py-16 lg:px-10">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="pc-display text-2xl font-bold text-[#111519] sm:text-3xl">
              Explore the current showroom inventory
            </h2>
            <p className="mt-2 text-sm text-[#4E565E]">
              View every published vehicle or speak directly with our concierge team.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/shop" className="pc-btn pc-btn-signal">
              Explore Collection
            </Link>
            <Link href="/contact" className="pc-btn pc-btn-outline-light">
              Contact Showroom
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
