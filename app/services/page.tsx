"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";

const journey = [
  {
    id: "discover",
    step: "Step 1",
    title: "Discover",
    statement: "Start with documented inventory, not guesswork.",
    description:
      "Browse our single verified showroom Collection. Real photographs, recorded mileage, transmission, and condition disclosures help you narrow your options quickly.",
    actionLabel: "Browse Collection",
    actionHref: "/shop",
    image:
      "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1800&q=88",
    imageAlt: "Sports car parked inside an architectural showroom",
  },
  {
    id: "curate",
    step: "Step 2",
    title: "Shortlist & Compare",
    statement: "Place up to three contenders side by side.",
    description:
      "Save vehicles to your Wishlist and open the Compare matrix to weigh power output, odometer readings, exterior finish, and asking price without switching tabs.",
    actionLabel: "Open Compare Matrix",
    actionHref: "/compare",
    image:
      "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1800&q=88",
    imageAlt: "Curated performance vehicle presented in profile",
  },
  {
    id: "inspect",
    step: "Step 3",
    title: "Inspect & Verify",
    statement: "Examine the dossier before committing.",
    description:
      "Review full galleries, technical specifications, and condition notes on each vehicle dossier. Where an illustrative 3D model is linked, explore angles alongside actual photos.",
    actionLabel: "View Auction Terms",
    actionHref: "/auctions/terms",
    image:
      "https://images.unsplash.com/photo-1489824904134-891ab64532f1?auto=format&fit=crop&w=1800&q=88",
    imageAlt: "Close-up of automotive bodywork and finish",
  },
  {
    id: "concierge",
    step: "Step 4",
    title: "Concierge Consultation",
    statement: "A direct conversation with the showroom team.",
    description:
      "Submit an enquiry directly from any vehicle dossier to ask about provenance, schedule a private viewing, or discuss sourcing a specific specification.",
    actionLabel: "Contact Concierge",
    actionHref: "/contact",
    image:
      "https://images.unsplash.com/photo-1504215680853-026ed2a45def?auto=format&fit=crop&w=1800&q=88",
    imageAlt: "Vehicle prepared for a private viewing appointment",
  },
];

const serviceScopes = [
  {
    title: "Private Showroom Viewing",
    detail:
      "Request an unhurried appointment to inspect a specific vehicle in person via the enquiry form on its dossier page.",
    route: "/shop",
    cta: "Select a vehicle to book",
  },
  {
    title: "Vehicle Sourcing Enquiry",
    detail:
      "Looking for a particular marque, model year, or trim not yet listed? Message our concierge desk with your criteria.",
    route: "/contact",
    cta: "Send sourcing note",
  },
  {
    title: "Condition & Specification Review",
    detail:
      "Ask for clarification on recorded mileage, paintwork, wheel finish, or interior trim directly with our team.",
    route: "/account/concierge",
    cta: "Open client concierge",
  },
  {
    title: "Demonstration Auction Guidance",
    detail:
      "Understand how lot disclosures, bid increments, and post-session statuses operate in our demonstration auction flow.",
    route: "/auctions",
    cta: "Explore auctions",
  },
];

export default function ServicesPage() {
  const [activeStep, setActiveStep] = useState(0);
  const reduceMotion = useReducedMotion();
  const active = journey[activeStep];

  return (
    <main className="min-h-screen bg-[#F4F3EE] text-[#111519]">
      <SiteHeader />

      <section className="pc-dark-surface px-4 pb-14 pt-28 sm:px-6 sm:pb-20 sm:pt-32 lg:px-10">
        <div className="mx-auto grid max-w-[1440px] gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
          <div>
            <h1 className="pc-display max-w-4xl text-4xl font-bold text-[#F7F7F4] sm:text-6xl lg:text-[4.25rem]">
              Showroom services built around clear information.
            </h1>
          </div>
          <div className="max-w-lg lg:justify-self-end">
            <p className="text-base leading-7 text-[#B5BEC7]">
              Services are distinct from our vehicle inventory. Use this guide to understand how
              private viewings, vehicle sourcing, and concierge support work at Prestige Crown.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/shop" className="pc-btn pc-btn-signal">
                Explore Collection
              </Link>
              <Link href="/contact" className="pc-btn pc-btn-outline-dark">
                Contact Desk
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE 4-STAGE JOURNEY */}
      <section className="px-4 py-14 sm:px-6 sm:py-20 lg:px-10" aria-label="Showroom journey stages">
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[#111519]/14 pb-6 md:flex-row md:items-end">
            <div>
              <h2 className="pc-display text-3xl font-bold text-[#111519] sm:text-4xl">
                From first look to private viewing
              </h2>
              <p className="mt-2 text-sm text-[#4E565E] sm:text-base">
                Select a stage to inspect how each part of the showroom workflow supports your decision.
              </p>
            </div>
          </div>

          <div className="grid gap-8 lg:grid-cols-[0.42fr_0.58fr]">
            <div className="flex flex-col gap-2" role="tablist" aria-label="Showroom service stages">
              {journey.map((item, index) => {
                const selected = index === activeStep;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveStep(index)}
                    className={`flex min-h-14 flex-col rounded-[4px] border p-4 text-left transition-colors sm:p-5 ${
                      selected
                        ? "border-[#1C3D6E] bg-[#11161C] text-[#F7F7F4]"
                        : "border-[#111519]/15 bg-[#FFFFFF] text-[#111519] hover:border-[#1C3D6E]/50"
                    }`}
                  >
                    <span
                      className={`text-xs font-semibold ${
                        selected ? "text-[#82AEEB]" : "text-[#1C3D6E]"
                      }`}
                    >
                      {item.step}
                    </span>
                    <span className="pc-display mt-1 text-xl font-bold">{item.title}</span>
                  </button>
                );
              })}
            </div>

            <div className="overflow-hidden rounded-[4px] border border-[#111519]/15 bg-[#FFFFFF]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active.id}
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduceMotion ? 0.08 : 0.24 }}
                >
                  <div className="aspect-[16/9] overflow-hidden bg-[#E6E4DD]">
                    <img
                      src={active.image}
                      alt={active.imageAlt}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-6 sm:p-8">
                    <p className="text-xs font-semibold text-[#1C3D6E]">{active.step}</p>
                    <h3 className="pc-display mt-2 text-2xl font-bold text-[#111519] sm:text-3xl">
                      {active.statement}
                    </h3>
                    <p className="mt-3 text-base leading-7 text-[#4E565E]">{active.description}</p>
                    <Link href={active.actionHref} className="pc-btn pc-btn-cobalt mt-6">
                      {active.actionLabel}
                    </Link>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* DISTINCT DEALERSHIP ASSISTANCE LIST */}
      <section className="border-t border-[#111519]/12 bg-[#E6E4DD] px-4 py-14 sm:px-6 sm:py-20 lg:px-10">
        <div className="mx-auto max-w-[1440px]">
          <h2 className="pc-display text-3xl font-bold text-[#111519] sm:text-4xl">
            How our concierge assists
          </h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {serviceScopes.map((scope) => (
              <article
                key={scope.title}
                className="flex flex-col justify-between rounded-[4px] border border-[#111519]/15 bg-[#FFFFFF] p-6"
              >
                <div>
                  <h3 className="pc-display text-xl font-bold text-[#111519]">{scope.title}</h3>
                  <p className="mt-2.5 text-sm leading-6 text-[#4E565E]">{scope.detail}</p>
                </div>
                <Link href={scope.route} className="pc-text-link mt-5 w-fit">
                  {scope.cta}
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
