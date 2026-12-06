"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";

const journey = [
  {
    id: "discover",
    number: "01",
    title: "Discover",
    statement: "Begin with a vehicle that captures your attention.",
    description:
      "Explore our pre-owned collection. Photographs, specifications, and available vehicle information help you understand each option before contacting the showroom.",
    detail: "THE COLLECTION",
    actionLabel: "EXPLORE COLLECTION",
    actionHref: "/shop",
    image:
      "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1800&q=88",
    imageAlt: "Sports car presented in a quiet architectural setting",
  },
  {
    id: "curate",
    number: "02",
    title: "Curate",
    statement: "Make informed choices with greater clarity.",
    description:
      "Save vehicles to your Wishlist and compare key details side by side. Review your shortlist without moving between multiple pages.",
    detail: "YOUR SHORTLIST",
    actionLabel: "OPEN COMPARE",
    actionHref: "/compare",
    image:
      "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1800&q=88",
    imageAlt: "Detailed view of a curated performance vehicle",
  },
  {
    id: "consider",
    number: "03",
    title: "Consider",
    statement: "Review the details before deciding on your next step.",
    description:
      "Review the photo gallery, specifications, and available condition information. A 3D model, when available, is an additional reference and does not replace actual vehicle photographs.",
    detail: "VEHICLE DETAILS",
    actionLabel: "VIEW COLLECTION",
    actionHref: "/shop",
    image:
      "https://images.unsplash.com/photo-1489824904134-891ab64532f1?auto=format&fit=crop&w=1800&q=88",
    imageAlt: "Close-up of automotive craftsmanship",
  },
  {
    id: "connect",
    number: "04",
    title: "Connect",
    statement: "Continue with a conversation.",
    description:
      "Contact our Concierge team about availability, showroom visits, test drives, or any vehicle information that needs clarification.",
    detail: "PERSONAL CONCIERGE",
    actionLabel: "CONTACT CONCIERGE",
    actionHref: "/concierge",
    image:
      "https://images.unsplash.com/photo-1504215680853-026ed2a45def?auto=format&fit=crop&w=1800&q=88",
    imageAlt: "Premium vehicle prepared for a private viewing",
  },
];

const serviceScopes = [
  {
    title: "Private Showroom Viewing",
    detail:
      "Arrange a private viewing to see a vehicle in person. Select the vehicle you would like to inspect and contact our team through its detail page or Concierge.",
    route: "/shop",
    cta: "SELECT A VEHICLE",
  },
  {
    title: "Vehicle Sourcing Enquiry",
    detail:
      "Looking for a particular marque, model year, or trim that is not currently listed? Share your requirements with our Concierge team.",
    route: "/concierge",
    cta: "SEND SOURCING ENQUIRY",
  },
  {
    title: "Condition & Specification Review",
    detail:
      "Request further information about mileage, vehicle condition, exterior colour, wheel design, or interior details.",
    route: "/concierge",
    cta: "CONTACT CONCIERGE",
  },
  {
    title: "Auction Guidance",
    detail:
      "Review the auction terms, registration requirements, bidding rules, and auction status information before taking part.",
    route: "/auctions/terms",
    cta: "READ AUCTION TERMS",
  },
];

const experiencePrinciples = [
  {
    title: "Information before impressions.",
    description:
      "Vehicle photographs and available condition information provide the foundation for understanding each listing.",
  },
  {
    title: "Guidance, without pressure.",
    description:
      "Explore independently, then contact our team whenever you need assistance.",
  },
  {
    title: "Every detail within reach.",
    description:
      "Specifications, photo galleries, and available 3D views support a more informed search.",
  },
  {
    title: "Every vehicle has its own details.",
    description:
      "Our collection is presented with attention to each vehicle's character and available condition information.",
  },
];

export default function ServicesPage() {
  const [activeStep, setActiveStep] = useState(0);
  const reduceMotion = useReducedMotion();
  const journeyRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: journeyRef,
    offset: ["start 72%", "end 62%"],
  });

  const progress = useSpring(scrollYProgress, {
    stiffness: 90,
    damping: 24,
    mass: 0.35,
  });

  const active = journey[activeStep];

  const previousStep = () => {
    setActiveStep((current) => (current + journey.length - 1) % journey.length);
  };

  const nextStep = () => {
    setActiveStep((current) => (current + 1) % journey.length);
  };

  return (
    <main className="pc-experience-page min-h-screen overflow-hidden bg-[#F3F0E8] text-[#202527]">
      <SiteHeader />

      <section className="pc-experience-opening relative flex min-h-[76svh] items-end overflow-hidden bg-[#101416] px-5 pb-14 pt-36 text-[#FCFAF5] sm:min-h-[82svh] sm:px-8 sm:pb-20 lg:px-14">
        <div className="pc-experience-ambient" aria-hidden="true" />
        <div className="pc-experience-opening__line" aria-hidden="true" />

        <div className="relative z-10 mx-auto grid w-full max-w-[1320px] gap-10 lg:grid-cols-[1.15fr_.85fr] lg:items-end">
          <motion.div
            initial={
              reduceMotion
                ? false
                : { opacity: 0, y: 28, clipPath: "inset(0 0 18% 0)" }
            }
            animate={{ opacity: 1, y: 0, clipPath: "inset(0 0 0% 0)" }}
            transition={{
              duration: reduceMotion ? 0.01 : 0.85,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            <p className="mb-6 text-[10px] tracking-[.2em] text-[#C5A66A]">
              PRESTIGE CROWN · THE EXPERIENCE
            </p>

            <h1 className="pc-experience-display max-w-4xl text-[clamp(3.4rem,9.5vw,9rem)] font-light leading-[.83] tracking-[-.055em]">
              More than just
              <span className="block">a moment</span>
              <span className="block text-[#C5A66A]">of arrival.</span>
            </h1>
          </motion.div>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{
              duration: reduceMotion ? 0.01 : 0.65,
              delay: reduceMotion ? 0 : 0.18,
            }}
            className="max-w-md lg:justify-self-end lg:pb-2"
          >
            <p className="text-base leading-8 text-white/70 sm:text-lg">
              Discover vehicles with clear information at every stage.
              Explore at your own pace, review the details, and contact our team
              when you are ready to take the next step.
            </p>

            <a
              href="#journey"
              className="pc-experience-discover mt-8 inline-flex min-h-12 items-center gap-5 border-b border-[#C5A66A] pb-3 text-[10px] font-semibold tracking-[.16em] text-[#FCFAF5]"
            >
              EXPLORE THE EXPERIENCE JOURNEY
              <span aria-hidden="true">↓</span>
            </a>
          </motion.div>
        </div>

        <div className="pointer-events-none absolute bottom-7 right-5 hidden text-[9px] tracking-[.2em] text-white/30 md:block lg:right-14">
          A MORE PERSONAL WAY TO EXPLORE
        </div>
      </section>

      <section
        id="journey"
        ref={journeyRef}
        className="pc-experience-journey relative px-5 py-20 sm:px-8 sm:py-28 lg:px-14 lg:py-32"
      >
        <div className="mx-auto max-w-[1320px]">
          <div className="grid gap-5 border-b border-[#202527]/15 pb-8 sm:grid-cols-[1fr_auto] sm:items-end sm:pb-10">
            <div>
              <h2 className="pc-experience-display max-w-3xl text-4xl font-light leading-[.98] tracking-[-.045em] sm:text-6xl">
                A journey that gives
                <span className="block">you room to choose.</span>
              </h2>
            </div>

            <p className="max-w-sm text-sm leading-7 text-[#626B70]">
              Four stages to explore at your own pace, with
              support available whenever you need it.
            </p>
          </div>

          <div
            className="pc-experience-selector mt-8 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3"
            role="tablist"
            aria-label="Experience stages"
          >
            {journey.map((step, index) => (
              <button
                key={step.id}
                id={`experience-tab-${step.id}`}
                type="button"
                role="tab"
                aria-selected={activeStep === index}
                aria-controls="experience-panel"
                onClick={() => setActiveStep(index)}
                className={`pc-experience-tab group relative min-h-[94px] overflow-hidden border p-4 text-left transition-colors duration-300 sm:min-h-[116px] sm:p-5 ${
                  activeStep === index
                    ? "is-active border-[#202527] bg-[#202527] text-[#FCFAF5]"
                    : "border-[#202527]/15 bg-transparent text-[#202527] hover:border-[#C5A66A]"
                }`}
              >
                <span
                  className={`block text-[10px] tracking-[.16em] ${
                    activeStep === index
                      ? "text-[#C5A66A]"
                      : "text-[#8B7652]"
                  }`}
                >
                  {step.number}
                </span>

                <span className="mt-3 block text-xl font-light tracking-[-.03em] sm:text-2xl">
                  {step.title}
                </span>

                <span
                  className={`pc-experience-tab__line absolute bottom-0 left-0 h-[2px] bg-[#C5A66A] ${
                    activeStep === index ? "is-active" : ""
                  }`}
                />
              </button>
            ))}
          </div>

          <div
            className="pc-experience-progress mt-4 h-px overflow-hidden bg-[#202527]/10"
            aria-hidden="true"
          >
            <motion.div
              className="h-full origin-left bg-[#C5A66A]"
              style={{ scaleX: progress }}
            />
          </div>

          <div
            id="experience-panel"
            role="tabpanel"
            aria-labelledby={`experience-tab-${active.id}`}
            tabIndex={0}
            className="pc-experience-feature mt-8 grid overflow-hidden bg-[#171D20] text-[#FCFAF5] lg:min-h-[590px] lg:grid-cols-[1.05fr_.95fr]"
          >
            <div className="pc-experience-feature__image relative min-h-[300px] overflow-hidden sm:min-h-[430px] lg:min-h-full">
              <AnimatePresence mode="wait">
                <motion.img
                  key={active.image}
                  src={active.image}
                  alt={active.imageAlt}
                  initial={
                    reduceMotion
                      ? { opacity: 0 }
                      : {
                          opacity: 0,
                          scale: 1.045,
                          filter: "blur(8px)",
                        }
                  }
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 0.985 }}
                  transition={{
                    duration: reduceMotion ? 0.01 : 0.55,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </AnimatePresence>

              <div className="absolute inset-0 bg-gradient-to-t from-[#101416]/60 via-transparent to-transparent" />

              <span className="absolute bottom-5 left-5 text-[9px] tracking-[.2em] text-white/80 sm:bottom-7 sm:left-7">
                {active.detail}
              </span>

              <span className="absolute right-5 top-5 border border-white/35 bg-[#101416]/25 px-3 py-2 text-[9px] tracking-[.16em] text-white backdrop-blur-sm">
                {active.number} / 04
              </span>
            </div>

            <div className="relative flex flex-col justify-between gap-12 p-7 sm:p-10 lg:p-14">
              <div>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={active.id}
                    initial={
                      reduceMotion
                        ? { opacity: 0 }
                        : {
                            opacity: 0,
                            y: 18,
                            clipPath: "inset(0 0 12% 0)",
                          }
                    }
                    animate={{
                      opacity: 1,
                      y: 0,
                      clipPath: "inset(0 0 0% 0)",
                    }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{
                      duration: reduceMotion ? 0.01 : 0.42,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  >
                    <p className="text-[10px] tracking-[.18em] text-[#C5A66A]">
                      {active.number} · {active.title}
                    </p>

                    <h3 className="pc-experience-display mt-6 max-w-xl text-4xl font-light leading-[.98] tracking-[-.045em] sm:text-5xl xl:text-6xl">
                      {active.statement}
                    </h3>

                    <p className="mt-6 max-w-lg text-sm leading-7 text-white/65 sm:text-base sm:leading-8">
                      {active.description}
                    </p>

                    <Link
                      href={active.actionHref}
                      className="pc-experience-cta pc-experience-cta--primary mt-8 w-full sm:w-fit sm:min-w-[230px]"
                    >
                      {active.actionLabel}
                      <span aria-hidden="true">↗</span>
                    </Link>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-white/15 pt-5">
                <span className="text-[9px] tracking-[.16em] text-white/40">
                  SELECT A STAGE TO EXPLORE
                </span>

                <div className="flex gap-2">
                  <button
                    type="button"
                    aria-label="Previous stage"
                    onClick={previousStep}
                    className="pc-experience-arrow"
                  >
                    ←
                  </button>

                  <button
                    type="button"
                    aria-label="Next stage"
                    onClick={nextStep}
                    className="pc-experience-arrow"
                  >
                    →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="visit-and-test-drive"
        className="bg-[#F3F0E8] px-5 py-16 sm:px-8 sm:py-24 lg:px-14 lg:py-28"
      >
        <div className="mx-auto max-w-[1320px]">
          <div className="grid gap-8 border-b border-[#202527]/15 pb-8 lg:grid-cols-[1fr_.8fr] lg:items-end">
            <div>
              <p className="text-[10px] font-semibold tracking-[.18em] text-[#8B7652]">
                PRIVATE VIEWING & TEST DRIVE
              </p>

              <h2 className="pc-experience-display mt-4 max-w-3xl text-4xl font-light leading-[.98] tracking-[-.045em] text-[#202527] sm:text-6xl">
                Experience the vehicle in person.
              </h2>
            </div>

            <p className="max-w-lg text-sm leading-7 text-[#626B70]">
              Contact our Concierge team to discuss a showroom visit. For
              a test drive, submit your preferred schedule through the vehicle detail page. Our team
              will review your request and confirm the schedule.
            </p>
          </div>

          <div className="mt-8 grid gap-7 md:grid-cols-3">
            <article className="border-t border-[#202527]/20 pt-5">
              <p className="text-[10px] tracking-[.16em] text-[#8B7652]">
                01
              </p>
              <h3 className="mt-4 text-2xl font-light">Select a vehicle</h3>
              <p className="mt-3 text-sm leading-7 text-[#626B70]">
                Open the Collection and select the vehicle you would like to inspect
                further.
              </p>
            </article>

            <article className="border-t border-[#202527]/20 pt-5">
              <p className="text-[10px] tracking-[.16em] text-[#8B7652]">
                02
              </p>
              <h3 className="mt-4 text-2xl font-light">Request a schedule</h3>
              <p className="mt-3 text-sm leading-7 text-[#626B70]">
                On the vehicle detail page, select the test drive enquiry and enter
                your preferred date and time.
              </p>
            </article>

            <article className="border-t border-[#202527]/20 pt-5">
              <p className="text-[10px] tracking-[.16em] text-[#8B7652]">
                03
              </p>
              <h3 className="mt-4 text-2xl font-light">Await confirmation</h3>
              <p className="mt-3 text-sm leading-7 text-[#626B70]">
                Sign in to your customer account to submit your request.
                Your schedule is not confirmed until our team provides
                a confirmation.
              </p>
            </article>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-[#202527]/15 pt-6">
            <Link
              href="/shop"
              className="pc-experience-cta pc-experience-cta--primary"
            >
              SELECT A VEHICLE <span aria-hidden="true">↗</span>
            </Link>

            <Link
              href="/concierge"
              className="text-[10px] font-semibold tracking-[.12em] text-[#626B70] transition-colors hover:text-[#8B7652]"
            >
              READ THE CONCIERGE GUIDE
            </Link>
          </div>
        </div>
      </section>

      <section className="border-t border-[#202527]/10 bg-[#EAE7DE] px-5 py-16 sm:px-8 sm:py-24 lg:px-14 lg:py-28">
        <div className="mx-auto max-w-[1320px]">
          <div className="flex flex-col justify-between gap-5 border-b border-[#202527]/15 pb-7 sm:flex-row sm:items-end">
            <div>
              <p className="text-[10px] font-semibold tracking-[.18em] text-[#8B7652]">
                SHOWROOM ASSISTANCE
              </p>
              <h2 className="pc-experience-display mt-4 max-w-3xl text-4xl font-light leading-[.98] tracking-[-.045em] sm:text-5xl">
                Assistance shaped around your needs.
              </h2>
            </div>

            <p className="max-w-sm text-sm leading-7 text-[#626B70]">
              Choose the relevant service and continue through the
              appropriate page.
            </p>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {serviceScopes.map((scope, index) => (
              <article
                key={scope.title}
                className="flex min-h-[220px] flex-col justify-between border border-[#202527]/15 bg-[#F8F6F0] p-6 transition-colors duration-300 hover:border-[#C5A66A] sm:p-8"
              >
                <div>
                  <p className="text-[10px] tracking-[.16em] text-[#8B7652]">
                    0{index + 1}
                  </p>

                  <h3 className="pc-experience-display mt-4 text-2xl font-light text-[#202527]">
                    {scope.title}
                  </h3>

                  <p className="mt-3 max-w-xl text-sm leading-7 text-[#626B70]">
                    {scope.detail}
                  </p>
                </div>

                <Link
                  href={scope.route}
                  className="mt-7 inline-flex w-fit items-center gap-4 border-b border-[#C5A66A] pb-2 text-[10px] font-semibold tracking-[.13em] text-[#202527] transition-colors hover:text-[#8B7652]"
                >
                  {scope.cta}
                  <span aria-hidden="true">↗</span>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="pc-experience-principles relative overflow-hidden bg-[#101416] px-5 py-20 text-[#FCFAF5] sm:px-8 sm:py-28 lg:px-14">
        <div className="pc-experience-principles__orbit" aria-hidden="true" />

        <div className="relative mx-auto grid max-w-[1320px] gap-12 lg:grid-cols-[.9fr_1.1fr] lg:items-end">
          <div>
            <h2 className="pc-experience-display max-w-xl text-4xl font-light leading-[.98] tracking-[-.045em] sm:text-6xl">
              A considered decision
              <span className="block text-[#C5A66A]">
                begins with clarity.
              </span>
            </h2>

            <p className="mt-6 max-w-md text-sm leading-7 text-white/60">
              A considered experience begins with useful information, clear
              vehicle details, and the space to
              consider your options.
            </p>
          </div>

          <div className="grid gap-0 border-y border-white/15 sm:grid-cols-2">
            {experiencePrinciples.map((item) => (
              <article
                key={item.title}
                className="pc-experience-principle"
              >
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="pc-experience-close px-5 py-20 sm:px-8 sm:py-28 lg:px-14">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-10 border-b border-[#202527]/15 pb-12 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-3xl">
            <h2 className="pc-experience-display text-4xl font-light leading-[.98] tracking-[-.045em] sm:text-6xl">
              The next step
              <span className="block">
                can begin with a conversation.
              </span>
            </h2>

            <p className="mt-5 max-w-xl text-sm leading-7 text-[#626B70]">
              Explore the collection or discuss the vehicle and experience
              you are looking for with our Concierge team.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:min-w-[230px]">
            <Link
              href="/shop"
              className="pc-experience-cta pc-experience-cta--primary"
            >
              EXPLORE COLLECTION <span aria-hidden="true">↗</span>
            </Link>

            <Link
              href="/concierge"
              className="pc-experience-cta pc-experience-cta--secondary"
            >
              CONTACT CONCIERGE <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
