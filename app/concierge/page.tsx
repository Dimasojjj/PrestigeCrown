"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import SiteHeader from "../components/SiteHeader";

const services = [
  {
    number: "01",
    title: "Vehicle enquiries",
    description:
      "Ask about availability, specifications, condition information, pricing, or the details you would like clarified before making a decision.",
    detail: "START WITH A CONVERSATION",
  },
  {
    number: "02",
    title: "Personal consultation",
    description:
      "Discuss your preferences and shortlist. The Concierge team can help you navigate the information available for each vehicle.",
    detail: "MAKE YOUR SHORTLIST",
  },
  {
    number: "03",
    title: "Test drive arrangement",
    description:
      "When you are ready to experience a vehicle, contact the team to discuss a suitable schedule and the arrangements for your visit.",
    detail: "ARRANGE A VIEWING",
  },
  {
    number: "04",
    title: "Reservation guidance",
    description:
      "If you decide to proceed, the team can explain the next steps, reservation requirements, and any deposit information relevant to that vehicle.",
    detail: "UNDERSTAND THE NEXT STEP",
  },
  {
    number: "05",
    title: "Auction assistance",
    description:
      "For auction-related questions, receive guidance about registration, participation requirements, auction terms, and post-auction information.",
    detail: "EXPLORE AUCTION SUPPORT",
  },
  {
    number: "06",
    title: "Customer assistance",
    description:
      "Continue your conversations and review relevant updates through your customer account when you have an active request.",
    detail: "CUSTOMER ACCOUNT",
  },
];

const steps = [
  { number: "01", title: "Tell us what matters", text: "Share the vehicle you are interested in and the questions you want answered." },
  { number: "02", title: "Explore the details", text: "Review the available vehicle information and discuss anything that needs clarification." },
  { number: "03", title: "Choose your next step", text: "Arrange a viewing or test drive, continue your enquiry, or discuss reservation requirements." },
];

export default function ConciergePage() {
  const reduceMotion = useReducedMotion();

  return (
    <main className="min-h-screen overflow-hidden bg-[#F3F0E8] text-[#202527]">
      <SiteHeader />

      <section className="relative flex min-h-[76svh] items-end overflow-hidden bg-[#101416] px-5 pb-14 pt-36 text-white sm:px-8 sm:pb-20 lg:px-20">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-45"
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=2400&q=90')" }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#101416]/95 via-[#101416]/65 to-[#101416]/15" aria-hidden="true" />
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0.01 : 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto w-full max-w-[1400px]"
        >
          <p className="text-[10px] font-semibold tracking-[.28em] text-[#D8C49A]">PRESTIGE CROWN / PERSONAL ASSISTANCE</p>
          <h1 className="pc-display mt-6 max-w-4xl text-5xl leading-[.94] tracking-[-.045em] sm:text-7xl lg:text-8xl">
            A more personal
            <span className="block italic text-[#D8C49A]">way to move forward.</span>
          </h1>
          <p className="mt-7 max-w-xl text-sm leading-7 text-white/65 sm:text-base">
            From your first vehicle question to arranging a viewing, the Prestige Crown Concierge gives every enquiry a clear next step.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/contact" className="pc-gold-button">START AN ENQUIRY <span aria-hidden="true">↗</span></Link>
            <Link href="/login" className="pc-outline-button">CUSTOMER ACCOUNT <span aria-hidden="true">↗</span></Link>
          </div>
        </motion.div>
      </section>

      <section className="border-b border-[#D9D5CA] bg-white px-5 py-10 sm:px-8 lg:px-20">
        <div className="mx-auto grid max-w-[1400px] gap-5 md:grid-cols-[.7fr_1.3fr] md:items-center">
          <p className="text-[9px] font-bold tracking-[.22em] text-[#9A7940]">PERSONAL ATTENTION / CLEAR INFORMATION</p>
          <p className="max-w-3xl text-lg leading-8 text-[#454D50] sm:text-xl">
            You do not need to figure out every detail alone. Tell us what you are looking for, and let the conversation guide the next step.
          </p>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 sm:py-24 lg:px-20">
        <div className="mx-auto max-w-[1400px]">
          <div className="grid gap-6 border-b border-[#D9D5CA] pb-8 md:grid-cols-[1fr_.65fr] md:items-end">
            <div>
              <p className="text-[9px] font-bold tracking-[.24em] text-[#9A7940]">HOW WE CAN ASSIST</p>
              <h2 className="pc-display mt-4 text-4xl leading-none tracking-[-.04em] sm:text-6xl">One point of contact.<br /><span className="italic text-[#9A7940]">Many ways forward.</span></h2>
            </div>
            <p className="max-w-md text-sm leading-7 text-[#626B70]">
              Choose the kind of assistance you need. Each service is designed to make the information and next steps easier to understand.
            </p>
          </div>

          <div className="mt-8 grid gap-px bg-[#D9D5CA] sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service, index) => (
              <motion.article
                key={service.number}
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: .2 }}
                transition={{ duration: reduceMotion ? .01 : .45, delay: reduceMotion ? 0 : index * .035 }}
                className="group flex min-h-[260px] flex-col bg-[#F8F6F0] p-6 transition-colors duration-300 hover:bg-white sm:p-8"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] tracking-[.2em] text-[#9A7940]">{service.number} / CONCIERGE</span>
                  <span className="text-xl text-[#9A7940] transition-transform group-hover:translate-x-1">↗</span>
                </div>
                <h3 className="pc-display mt-12 text-3xl tracking-[-.025em] sm:text-4xl">{service.title}</h3>
                <p className="mt-3 flex-1 text-xs leading-6 text-[#626B70] sm:text-sm">{service.description}</p>
                <p className="mt-7 border-t border-[#D9D5CA] pt-4 text-[8px] font-bold tracking-[.17em] text-[#9A7940]">{service.detail}</p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#101416] px-5 py-16 text-white sm:px-8 sm:py-24 lg:px-20">
        <div className="mx-auto max-w-[1400px]">
          <div className="max-w-2xl">
            <p className="text-[9px] font-bold tracking-[.24em] text-[#D8C49A]">THE CONCIERGE JOURNEY</p>
            <h2 className="pc-display mt-4 text-4xl leading-none tracking-[-.04em] sm:text-6xl">From first question<br /><span className="italic text-[#D8C49A]">to the right next step.</span></h2>
          </div>
          <div className="mt-12 grid gap-0 md:grid-cols-3">
            {steps.map((step) => (
              <article key={step.number} className="border-t border-white/20 py-7 md:mr-8 md:py-9">
                <p className="text-[10px] tracking-[.2em] text-[#D8C49A]">{step.number} / YOUR JOURNEY</p>
                <h3 className="pc-display mt-7 text-3xl sm:text-4xl">{step.title}</h3>
                <p className="mt-3 max-w-xs text-xs leading-6 text-white/50 sm:text-sm">{step.text}</p>
              </article>
            ))}
          </div>
          <div className="mt-10 flex flex-col gap-5 border-t border-white/15 pt-8 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-xl text-xs leading-6 text-white/45">Availability, viewing arrangements, and reservation requirements are confirmed with the Concierge team.</p>
            <Link href="/contact" className="pc-gold-button w-fit">TALK TO OUR TEAM <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 sm:py-20 lg:px-20">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-6 border border-[#D9D5CA] bg-white p-7 sm:p-10 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-[9px] font-bold tracking-[.22em] text-[#9A7940]">CONTINUE YOUR JOURNEY</p>
            <h2 className="pc-display mt-3 text-3xl sm:text-4xl">Your enquiry, kept in one place.</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#626B70]">Sign in to access your customer account and review the conversations and updates available to you.</p>
          </div>
          <Link href="/login" className="pc-dark-button w-fit">OPEN CUSTOMER PORTAL <span aria-hidden="true">↗</span></Link>
        </div>
      </section>

      <footer className="bg-[#101416] px-5 py-8 text-white/45 sm:px-8 lg:px-20">
        <div className="mx-auto flex max-w-[1400px] flex-col justify-between gap-3 text-[9px] tracking-[.14em] sm:flex-row">
          <span>© 2026 PRESTIGE CROWN</span>
          <div className="flex flex-wrap gap-5">
            <Link href="/shop" className="transition hover:text-[#D8C49A]">COLLECTION</Link>
            <Link href="/auctions" className="transition hover:text-[#D8C49A]">AUCTION</Link>
            <Link href="/about" className="transition hover:text-[#D8C49A]">ABOUT</Link>
            <Link href="/contact" className="transition hover:text-[#D8C49A]">CONTACT</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
