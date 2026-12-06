"use client";

import Link from "next/link";
import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";

type InteriorPageProps = {
  eyebrow?: string;
  title: string;
  description: string;
  current: string;
};

const principles = [
  {
    title: "Curated inventory",
    description:
      "A focused selection of pre-owned collector and performance vehicles, presented with recorded specifications and disclosed condition notes.",
  },
  {
    title: "Evidence before decisions",
    description:
      "Real photography, documented mileage, and specification records give prospective buyers clarity before booking an inspection.",
  },
  {
    title: "Direct concierge contact",
    description:
      "Every vehicle enquiry routes directly to our showroom desk for scheduling, technical clarifications, or sourcing requests.",
  },
];

const contactPaths = [
  {
    title: "Vehicle availability & dossier enquiry",
    description:
      "Select any vehicle from the Collection to submit an availability question, configuration note, or inspection request.",
    href: "/shop",
    action: "Browse Collection",
  },
  {
    title: "Private showroom viewing",
    description:
      "Review our showroom viewing, sourcing, and pre-purchase consultation services before arranging a visit.",
    href: "/services",
    action: "View Services",
  },
  {
    title: "Client portal & open conversations",
    description:
      "Returning customers can sign in to view active concierge threads, saved vehicles, and auction statuses.",
    href: "/account/concierge",
    action: "Open Customer Concierge",
  },
];

export default function InteriorPage({
  title,
  description,
  current,
}: InteriorPageProps) {
  const isContact = current === "CONTACT";

  return (
    <main className="min-h-screen bg-[#F4F3EE] text-[#111519]">
      <SiteHeader />

      <section className="pc-dark-surface px-4 pb-12 pt-28 sm:px-6 sm:pb-16 sm:pt-32 lg:px-10">
        <div className="mx-auto grid max-w-[1440px] gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
          <div>
            <h1 className="pc-display max-w-3xl text-3xl font-bold text-[#F7F7F4] sm:text-5xl lg:text-6xl">
              {title}
            </h1>
          </div>
          <div className="max-w-xl lg:justify-self-end">
            <p className="text-base leading-7 text-[#B5BEC7]">{description}</p>
          </div>
        </div>
      </section>

      {isContact ? (
        <>
          <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-10">
            <div className="mx-auto max-w-[1440px]">
              <div className="mb-8 border-b border-[#111519]/14 pb-5">
                <h2 className="pc-display text-2xl font-bold text-[#111519] sm:text-3xl">
                  Choose where to begin
                </h2>
                <p className="mt-2 text-sm text-[#4E565E]">
                  Connect with the Prestige Crown team through the path that fits your inquiry.
                </p>
              </div>

              <div className="divide-y divide-[#111519]/14 border-y border-[#111519]/14 bg-[#FFFFFF] px-5 sm:px-8">
                {contactPaths.map((item) => (
                  <article
                    key={item.title}
                    className="grid gap-4 py-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-8"
                  >
                    <div>
                      <h3 className="pc-display text-xl font-bold text-[#111519]">
                        {item.title}
                      </h3>
                      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#4E565E]">
                        {item.description}
                      </p>
                    </div>
                    <Link href={item.href} className="pc-btn pc-btn-cobalt w-fit shrink-0">
                      {item.action}
                    </Link>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section className="border-t border-[#111519]/12 bg-[#E6E4DD] px-4 py-12 sm:px-6 sm:py-14 lg:px-10">
            <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <h2 className="pc-display text-2xl font-bold text-[#111519] sm:text-3xl">
                  Prefer direct email?
                </h2>
                <p className="mt-2 text-sm text-[#4E565E]">
                  Reach our showroom desk directly at{" "}
                  <a
                    href="mailto:hello@prestigecrown.example"
                    className="font-semibold text-[#1C3D6E] underline underline-offset-4"
                  >
                    hello@prestigecrown.example
                  </a>
                  .
                </p>
              </div>
              <Link href="/shop" className="pc-btn pc-btn-signal w-fit">
                Explore Collection
              </Link>
            </div>
          </section>
        </>
      ) : (
        <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-10">
          <div className="mx-auto grid max-w-[1440px] gap-6 md:grid-cols-3">
            {principles.map((item) => (
              <article
                key={item.title}
                className="rounded-[4px] border border-[#111519]/15 bg-[#FFFFFF] p-6"
              >
                <h2 className="pc-display text-xl font-bold text-[#111519]">{item.title}</h2>
                <p className="mt-3 text-sm leading-6 text-[#4E565E]">{item.description}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      <SiteFooter />
    </main>
  );
}
