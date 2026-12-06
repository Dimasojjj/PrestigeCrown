"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";

const principles = [
  {
    number: "01",
    title: "Character over quantity",
    description:
      "Our collection is shaped by the character of each vehicle, not the size of the inventory. Every vehicle deserves clear context and well-presented information.",
  },
  {
    number: "02",
    title: "Clarity is part of the experience",
    description:
      "Photography, recorded specifications, condition information, and availability help visitors understand each vehicle.",
  },
  {
    number: "03",
    title: "Personal guidance matters",
    description:
      "Vehicle enquiries deserve clear follow-up. Our Concierge team provides a point of contact for questions, visits, and additional information.",
  },
];

const identity = [
  {
    code: "THE CROWN",
    title: "A symbol of attention to detail",
    text: "The Crown represents the standards we aim to uphold in every interaction: care, responsibility, and attention to detail.",
  },
  {
    code: "THE DOSSIER",
    title: "Every vehicle has a story",
    text: "Each vehicle dossier brings together photography, specifications, condition notes, and details that help visitors make a more informed assessment.",
  },
  {
    code: "THE ATELIER",
    title: "Precision in every detail",
    text: "Our visual language draws inspiration from automotive engineering, materials, and editorial design. The result is considered, purposeful, and understated.",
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
        <div className="pc-about-opening__monogram" aria-hidden="true">
          C
        </div>
        <div className="pc-about-opening__rule" aria-hidden="true" />

        <div className="relative mx-auto grid max-w-[1400px] gap-12 lg:grid-cols-[1.15fr_.85fr] lg:items-end">
          <motion.div
            initial={
              reduceMotion
                ? false
                : { opacity: 0, y: 28, clipPath: "inset(0 0 16% 0)" }
            }
            animate={{ opacity: 1, y: 0, clipPath: "inset(0 0 0% 0)" }}
            transition={{
              duration: reduceMotion ? 0.01 : 0.8,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            <p className="text-[9px] font-semibold tracking-[.24em] text-[#D8C49A]">
              PRESTIGE CROWN / ABOUT US
            </p>

            <h1 className="pc-about-display mt-6 max-w-5xl text-[clamp(3rem,8vw,7.6rem)] font-light leading-[.88] tracking-[-.07em]">
              A world shaped by{" "}
              <span className="font-serif italic text-[#D8C49A]">
                automotive character.
              </span>
            </h1>
          </motion.div>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, x: 22 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{
              duration: reduceMotion ? 0.01 : 0.65,
              delay: reduceMotion ? 0 : 0.16,
            }}
            className="max-w-lg lg:justify-self-end"
          >
            <p className="text-sm leading-7 text-white/65 sm:text-base sm:leading-8">
              Prestige Crown is an automotive showroom focused on
              distinctive vehicles, clear information, and a more
              personal way to explore the collection.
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
            <p className="text-[9px] font-semibold tracking-[.22em] text-[#C5A66A]">
              01 / WHO WE ARE
            </p>
            <p className="mt-5 max-w-xs font-serif text-3xl italic leading-tight text-[#101416]">
              A showroom with a collector's point of view.
            </p>
          </motion.div>

          <motion.div
            variants={reveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            transition={{
              duration: reduceMotion ? 0.01 : 0.7,
              delay: reduceMotion ? 0 : 0.08,
            }}
          >
            <h2 className="pc-about-display max-w-5xl text-3xl font-light leading-[1.08] tracking-[-.05em] sm:text-4xl lg:text-6xl">
              We see every vehicle as a combination of design, engineering,
              condition, and driving experience—not simply a list of
              specifications.
            </h2>

            <p className="mt-8 max-w-3xl text-sm leading-7 text-[#626B70] sm:text-base sm:leading-8">
              These principles shape how Prestige Crown presents its
              collection. We highlight essential details, make room for
              closer inspection, and provide a direct point of contact for
              every enquiry. Our information is presented to help
              visitors make more informed decisions.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="bg-[#F3F0E8] px-5 py-16 sm:px-8 sm:py-24 lg:px-20 lg:py-28">
        <div className="mx-auto max-w-[1400px]">
          <div className="flex flex-col justify-between gap-5 border-b border-[#202527]/20 pb-7 sm:flex-row sm:items-end">
            <div>
              <p className="text-[9px] font-semibold tracking-[.22em] text-[#C5A66A]">
                02 / OUR PRINCIPLES
              </p>
              <h2 className="pc-about-display mt-4 max-w-3xl text-3xl font-light tracking-[-.05em] sm:text-5xl">
                The principles behind how we work.
              </h2>
            </div>

            <p className="max-w-sm text-xs leading-6 text-[#626B70]">
              The same standards guide our collection, vehicle information,
              and personal assistance.
            </p>
          </div>

          <motion.div
            className="pc-about-principles grid gap-8 pt-8 md:grid-cols-3 md:gap-10"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={{
              visible: {
                transition: {
                  staggerChildren: reduceMotion ? 0 : 0.12,
                },
              },
            }}
          >
            {principles.map((item) => (
              <motion.article
                key={item.number}
                variants={reveal}
                transition={{
                  duration: reduceMotion ? 0.01 : 0.55,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="pc-about-principle border-t border-[#202527]/20 pt-5"
              >
                <p className="text-[10px] font-semibold tracking-[.18em] text-[#C5A66A]">
                  {item.number}
                </p>
                <h3 className="mt-5 text-2xl font-light tracking-[-.04em]">
                  {item.title}
                </h3>
                <p className="mt-4 text-sm leading-7 text-[#626B70]">
                  {item.description}
                </p>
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
            <p className="text-[9px] font-semibold tracking-[.22em] text-[#D8C49A]">
              03 / BRAND IDENTITY
            </p>
            <h2 className="pc-about-display mt-4 text-3xl font-light tracking-[-.05em] sm:text-5xl">
              The meaning behind the Crown.
            </h2>
          </motion.div>

          <motion.div
            className="mt-10 grid gap-0 border-y border-white/20 md:grid-cols-3 md:divide-x md:divide-white/20"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={{
              visible: {
                transition: {
                  staggerChildren: reduceMotion ? 0 : 0.12,
                },
              },
            }}
          >
            {identity.map((item) => (
              <motion.article
                key={item.code}
                variants={reveal}
                transition={{ duration: reduceMotion ? 0.01 : 0.55 }}
                className="pc-about-identity-card py-7 md:px-7 md:first:pl-0 md:last:pr-0"
              >
                <p className="text-[9px] font-semibold tracking-[.2em] text-[#D8C49A]">
                  {item.code}
                </p>
                <h3 className="mt-5 text-2xl font-light">{item.title}</h3>
                <p className="mt-4 text-sm leading-7 text-white/60">
                  {item.text}
                </p>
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
            <p className="text-[9px] font-semibold tracking-[.22em] text-[#C5A66A]">
              CONTINUE EXPLORING
            </p>
            <h2 className="pc-about-display mt-4 max-w-3xl text-3xl font-light tracking-[-.05em] sm:text-5xl">
              Kenali koleksi dan layanan Prestige Crown.
            </h2>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/shop"
              className="pc-about-cta pc-about-cta--primary"
            >
              JELAJAHI COLLECTION <span aria-hidden="true">↗</span>
            </Link>
            <Link
              href="/services"
              className="pc-about-cta pc-about-cta--secondary"
            >
              THE EXPERIENCE <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </motion.div>
      </section>

      <SiteFooter />
    </main>
  );
}
