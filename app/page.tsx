"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import SiteHeader from "./components/SiteHeader";
import SiteFooter from "./components/SiteFooter";
import VehicleModelViewer from "./components/VehicleModelViewer";

type HomeVehicle = {
  slug: string;
  name: string;
  brand: string;
  type: string;
  year: string;
  power: string;
  mileage: string;
  transmission: string;
  price: string;
  image: string;
  model3dUrl: string;
};

function ArrowIcon({ diagonal = false }: { diagonal?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {diagonal ? (
        <path
          d="M7 17 17 7M7 7h10v10"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M4 12h15m-6-6 6 6-6 6"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export default function Home() {
  const [cars, setCars] = useState<HomeVehicle[]>([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);
  const [activeCar, setActiveCar] = useState(0);
  const [displayMode, setDisplayMode] = useState<"3d" | "photo">("photo");
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const collectionThumbRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const heroRef = useRef<HTMLElement | null>(null);
  const storyRef = useRef<HTMLElement | null>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let active = true;
    async function loadFeaturedVehicles() {
      try {
        const response = await fetch("/api/selected-collection", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok || !result.success || !Array.isArray(result.data)) {
          throw new Error("Unable to load featured vehicles.");
        }

        const featured: HomeVehicle[] = result.data
          .map((vehicle: Record<string, unknown>) => {
            const price = Number(vehicle.price || 0);
            return {
              slug: String(vehicle.slug || ""),
              name: String(vehicle.name || ""),
              brand: String(vehicle.brand || ""),
              type: String(vehicle.category || "Pre-Owned"),
              year: String(vehicle.year || "—"),
              power: String(vehicle.power || "—"),
              mileage: String(vehicle.mileage || "—"),
              transmission: String(vehicle.transmission || "—"),
              price:
                price > 0
                  ? new Intl.NumberFormat("id-ID", {
                      style: "currency",
                      currency: "IDR",
                      maximumFractionDigits: 0,
                    }).format(price)
                  : "Price on enquiry",
              image: String(vehicle.image || ""),
              model3dUrl: String(vehicle.model_3d_url || ""),
            };
          })
          .filter((vehicle: HomeVehicle) => Boolean(vehicle.slug && vehicle.image))
          .slice(0, 8);

        if (active) {
          setCars(featured);
          setActiveCar(0);
          setDisplayMode("photo");
        }
      } catch {
        if (active) setCars([]);
      } finally {
        if (active) setVehiclesLoading(false);
      }
    }
    void loadFeaturedVehicles();
    return () => {
      active = false;
    };
  }, []);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  // Protected hero motion: restrained scroll recession only.
  const heroImageY = useTransform(scrollYProgress, [0, 1], ["0%", "7%"]);
  const heroImageScale = useTransform(scrollYProgress, [0, 1], [1, 0.97]);

  const { scrollYProgress: storyProgress } = useScroll({
    target: storyRef,
    offset: ["start end", "end start"],
  });
  const storyImageY = useTransform(storyProgress, [0, 1], ["-4%", "4%"]);
  const storyImageScale = useTransform(storyProgress, [0, 1], [1.06, 1]);

  const selectCar = (index: number) => {
    const nextVehicle = cars[index];
    if (!nextVehicle) return;
    setActiveCar(index);
    setDisplayMode("photo");
    setQuickViewOpen(false);
  };

  const nextCar = () => {
    if (cars.length < 2) return;
    selectCar((activeCar + 1) % cars.length);
  };

  const previousCar = () => {
    if (cars.length < 2) return;
    selectCar((activeCar - 1 + cars.length) % cars.length);
  };

  const activeVehicle = cars[activeCar];

  return (
    <main className="min-h-screen overflow-x-clip bg-[#F3F0E8] text-[#202527]">
      <SiteHeader />

      {/* 1. LOCKED HERO — exact photograph, crop, and scroll recession */}
      <section
        id="home"
        ref={heroRef}
        aria-label="Prestige Crown showroom"
        className="relative h-[75svh] min-h-[500px] max-h-[920px] overflow-hidden bg-[#11161C] sm:h-[84svh] md:h-screen"
      >
        <motion.div
          style={reduceMotion ? undefined : { y: heroImageY, scale: heroImageScale }}
          className="hero-image-layer absolute inset-0"
        >
          <div
            className="hero-background-image absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: "url('/images/hero-prestige.jpg')" }}
          />
        </motion.div>
      </section>

      {/* 2. ARCHITECTURAL OPENING BAND — asymmetric 12-col exhibition statement */}
      <section className="pc-home-opening border-b border-[#111519]/15 bg-[#FCFAF5] px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
        <div className="mx-auto grid max-w-[1440px] gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <h1 className="pc-display text-[clamp(2.25rem,5vw,4.5rem)] font-bold leading-[0.98] tracking-[-0.03em] text-[#111519]">
              Curated pre-owned vehicles, documented down to the chassis record.
            </h1>
          </div>
          <div className="flex flex-col justify-between gap-6 lg:col-span-4 lg:border-l lg:border-[#111519]/15 lg:pl-8">
            <p className="text-base leading-7 text-[#4E565E]">
              Every car in the Prestige Crown gallery is presented with real photographs, recorded
              mileage and drivetrain specifications, and a direct path to our concierge desk.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/shop" className="pc-btn pc-btn-signal">
                Explore Collection
                <ArrowIcon diagonal />
              </Link>
              <Link href="/services" className="pc-btn pc-btn-outline-light">
                Services
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. SELECTED COLLECTION — full-bleed exhibition stage + hairline dossier rail */}
      <section id="collection" className="pc-home-collection py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[#111519]/15 pb-6 md:flex-row md:items-end">
            <h2 className="pc-display text-2xl font-semibold tracking-[-0.025em] text-[#202527] sm:text-4xl">
              Selected Collection
            </h2>
            <Link href="/shop" className="pc-text-link shrink-0">
              Full showroom index
              <ArrowIcon diagonal />
            </Link>
          </div>

          {activeVehicle ? (
            <>
              <p className="sr-only" aria-live="polite" aria-atomic="true">
                Selected vehicle {activeVehicle.brand} {activeVehicle.name}, item {activeCar + 1} of{" "}
                {cars.length}.
              </p>

              {/* Split-bleed stage: 68% media, 32% architectural dossier rail */}
              <div className="grid overflow-hidden rounded-[4px] border border-[#111519]/15 bg-[#FFFFFF] lg:grid-cols-[1.55fr_0.85fr]">
                <div className="relative min-h-[320px] bg-[#11161C] sm:min-h-[460px] lg:min-h-[580px]">
                  <div
                    id="pc-home-vehicle-visual"
                    className="absolute inset-0"
                    aria-label={
                      displayMode === "3d" && activeVehicle.model3dUrl
                        ? "Interactive 3D vehicle reference"
                        : `${activeVehicle.brand} ${activeVehicle.name} photograph`
                    }
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {activeVehicle.model3dUrl && displayMode === "3d" ? (
                        <motion.div
                          key={`${activeVehicle.slug}-3d`}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: reduceMotion ? 0.08 : 0.28 }}
                          className="absolute inset-0"
                        >
                          <VehicleModelViewer
                            modelUrl={activeVehicle.model3dUrl}
                            imageUrl={activeVehicle.image}
                            alt={`${activeVehicle.brand} ${activeVehicle.name} 3D model`}
                          />
                        </motion.div>
                      ) : (
                        <motion.img
                          key={activeVehicle.slug}
                          src={activeVehicle.image}
                          alt={`${activeVehicle.brand} ${activeVehicle.name}`}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: reduceMotion ? 0.08 : 0.3 }}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </AnimatePresence>
                  </div>

                  <div className="absolute inset-x-4 top-4 flex flex-wrap items-center justify-between gap-2 sm:inset-x-6 sm:top-6">
                    <span className="pc-mono rounded-[2px] bg-[#11161C]/90 px-3 py-1.5 text-xs font-medium text-[#F7F7F4]">
                      {String(activeCar + 1).padStart(2, "0")} /{" "}
                      {String(cars.length).padStart(2, "0")}
                    </span>

                    <div
                      className="flex items-center gap-1 rounded-[2px] border border-white/20 bg-[#11161C]/90 p-1"
                      role="group"
                      aria-label="Choose vehicle view"
                    >
                      <button
                        type="button"
                        onClick={() => setDisplayMode("photo")}
                        aria-controls="pc-home-vehicle-visual"
                        aria-pressed={displayMode === "photo" || !activeVehicle.model3dUrl}
                        className={`min-h-9 rounded-[2px] px-3 text-xs font-semibold transition-colors ${
                          displayMode === "photo" || !activeVehicle.model3dUrl
                            ? "bg-[#F7F7F4] text-[#111519]"
                            : "text-[#F7F7F4] hover:bg-white/10"
                        }`}
                      >
                        Photo
                      </button>
                      <button
                        type="button"
                        onClick={() => setDisplayMode("3d")}
                        aria-controls="pc-home-vehicle-visual"
                        disabled={!activeVehicle.model3dUrl}
                        aria-pressed={displayMode === "3d" && Boolean(activeVehicle.model3dUrl)}
                        className={`min-h-9 rounded-[2px] px-3 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                          displayMode === "3d" && activeVehicle.model3dUrl
                            ? "bg-[#C5A66A] text-[#101416]"
                            : "text-[#F7F7F4] hover:bg-white/10"
                        }`}
                      >
                        3D View
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Dossier Rail */}
                <div className="flex flex-col justify-between border-t border-[#111519]/12 p-6 sm:p-8 lg:border-l lg:border-t-0">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#C5A66A]">
                        {activeVehicle.brand}
                      </span>
                      <span className="rounded-[2px] bg-[#E6E4DD] px-2.5 py-1 text-xs font-medium text-[#111519]">
                        {activeVehicle.type}
                      </span>
                    </div>

                    <h3 className="pc-display mt-3 text-2xl font-semibold tracking-[-0.02em] text-[#202527] sm:text-[2rem]">
                      {activeVehicle.name}
                    </h3>

                    <dl className="mt-6 divide-y divide-[#111519]/12 border-y border-[#111519]/12 text-sm">
                      <div className="flex justify-between py-3">
                        <dt className="text-[#4E565E]">Year</dt>
                        <dd className="pc-numeric font-semibold">{activeVehicle.year}</dd>
                      </div>
                      <div className="flex justify-between py-3">
                        <dt className="text-[#4E565E]">Mileage</dt>
                        <dd className="pc-numeric font-semibold">
                          {activeVehicle.mileage !== "—" ? `${activeVehicle.mileage} km` : "—"}
                        </dd>
                      </div>
                      <div className="flex justify-between py-3">
                        <dt className="text-[#4E565E]">Transmission</dt>
                        <dd className="font-semibold">{activeVehicle.transmission}</dd>
                      </div>
                      <div className="flex justify-between py-3">
                        <dt className="text-[#4E565E]">Power</dt>
                        <dd className="font-semibold">{activeVehicle.power}</dd>
                      </div>
                    </dl>

                    <div className="mt-6">
                      <p className="text-xs font-medium text-[#4E565E]">Listed price</p>
                      <p className="pc-numeric mt-1 text-2xl font-bold text-[#111519]">
                        {activeVehicle.price}
                      </p>
                    </div>
                  </div>

                  <div className="mt-8 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={previousCar}
                          aria-label="Previous vehicle"
                          disabled={cars.length < 2}
                          className="flex h-11 w-11 items-center justify-center rounded-[2px] border border-[#111519]/20 text-[#111519] transition-colors hover:border-[#C5A66A] hover:bg-[#C5A66A] hover:text-[#F7F7F4] disabled:opacity-40"
                        >
                          <span className="rotate-180">
                            <ArrowIcon />
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={nextCar}
                          aria-label="Next vehicle"
                          disabled={cars.length < 2}
                          className="flex h-11 w-11 items-center justify-center rounded-[2px] border border-[#111519]/20 text-[#111519] transition-colors hover:border-[#C5A66A] hover:bg-[#C5A66A] hover:text-[#F7F7F4] disabled:opacity-40"
                        >
                          <ArrowIcon />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setQuickViewOpen((open) => !open)}
                        aria-expanded={quickViewOpen}
                        className="pc-btn pc-btn-outline-light"
                      >
                        {quickViewOpen ? "Hide specs" : "Quick specs"}
                      </button>
                    </div>

                    <Link href={`/shop/${activeVehicle.slug}`} className="pc-btn pc-btn-cobalt w-full">
                      View vehicle dossier
                      <ArrowIcon diagonal />
                    </Link>
                  </div>
                </div>
              </div>

              <AnimatePresence initial={false}>
                {quickViewOpen && (
                  <motion.section
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-3 grid overflow-hidden rounded-[4px] border border-[#111519]/15 bg-[#11161C] text-[#F7F7F4] sm:grid-cols-2 lg:grid-cols-4"
                  >
                    {[
                      { label: "Engine / Power", value: activeVehicle.power },
                      { label: "Model Year", value: activeVehicle.year },
                      { label: "Transmission", value: activeVehicle.transmission },
                      {
                        label: "Odometer",
                        value:
                          activeVehicle.mileage && activeVehicle.mileage !== "—"
                            ? `${activeVehicle.mileage} km`
                            : "—",
                      },
                    ].map((item) => (
                      <div key={item.label} className="border-b border-white/12 p-5 sm:border-r lg:border-b-0">
                        <p className="text-xs font-medium text-[#E0CCA0]">{item.label}</p>
                        <p className="pc-numeric mt-1 text-lg font-semibold">{item.value || "—"}</p>
                      </div>
                    ))}
                  </motion.section>
                )}
              </AnimatePresence>

              {cars.length > 1 && (
                <div className="mt-5 flex gap-3 overflow-x-auto pb-2" role="group" aria-label="Featured vehicles">
                  {cars.map((car, index) => {
                    const selected = activeCar === index;
                    return (
                      <button
                        key={car.slug}
                        ref={(element) => {
                          collectionThumbRefs.current[index] = element;
                        }}
                        type="button"
                        onClick={() => selectCar(index)}
                        aria-pressed={selected}
                        className={`flex min-w-[205px] max-w-[235px] flex-1 items-center gap-3 rounded-[4px] border p-2.5 text-left transition-colors ${
                          selected
                            ? "border-[#C5A66A] bg-[#FCFAF5] shadow-[0_5px_22px_rgba(16,20,22,0.09)]"
                            : "border-[#111519]/15 bg-[#FAF9F6] hover:border-[#111519]/35"
                        }`}
                      >
                        <span className="h-14 w-20 shrink-0 overflow-hidden rounded-[2px] bg-[#E6E4DD]">
                          <img src={car.image} alt="" loading="lazy" className="h-full w-full object-cover" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs text-[#4E565E]">{car.brand}</span>
                          <span className="mt-0.5 block truncate text-sm font-semibold text-[#111519]">
                            {car.name}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : vehiclesLoading ? (
            <div className="pc-skeleton pc-skeleton--light h-[480px] rounded-[4px]" aria-busy="true" />
          ) : (
            <div className="rounded-[4px] border border-[#111519]/15 bg-white px-6 py-14 text-center">
              <h3 className="pc-display text-2xl font-bold">Featured units are being updated</h3>
              <Link href="/shop" className="pc-btn pc-btn-cobalt mt-5">
                Open Collection
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 4. CINEMATIC STORY — three-act editorial experience */}
      <section
        ref={storyRef}
        className="pc-home-story relative overflow-x-clip bg-[#101416] px-4 py-20 text-[#F3F0E8] sm:px-6 sm:py-28 lg:px-10 lg:py-36"
        aria-labelledby="cinematic-story-title"
      >
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-14 grid gap-8 border-b border-white/15 pb-8 lg:grid-cols-[1fr_0.65fr] lg:items-end lg:pb-10">
            <div>
              <p className="pc-mono text-[10px] tracking-[0.24em] text-[#C5A66A]">
                THE PRESTIGE CROWN FILM
              </p>
              <h2
                id="cinematic-story-title"
                className="pc-display mt-4 max-w-3xl text-4xl font-medium leading-[1.02] tracking-[-0.035em] sm:text-5xl lg:text-6xl"
              >
                Every machine has
                <span className="block text-[#C5A66A]">a story to tell.</span>
              </h2>
            </div>
            <p className="max-w-lg text-sm leading-7 text-white/60 lg:justify-self-end">
              A considered journey from first impression to informed discovery.
              Explore the identity, recorded details, and possibilities of a vehicle
              selected for the Prestige Crown collection.
            </p>
          </div>

          {activeVehicle ? (
            <div className="grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-start lg:gap-20">
              <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">
                <div className="relative aspect-[4/5] overflow-hidden bg-[#171D20] sm:aspect-[5/4] lg:aspect-auto lg:h-[72vh] lg:min-h-[520px]">
                  <motion.div
                    className="absolute inset-0"
                    style={reduceMotion ? undefined : { y: storyImageY, scale: storyImageScale }}
                  >
                    <img
                      src={activeVehicle.image}
                      alt={`${activeVehicle.brand} ${activeVehicle.name}`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </motion.div>
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101416]/85 via-transparent to-[#101416]/10" />
                  <div className="absolute bottom-6 left-6 right-6 sm:bottom-9 sm:left-9 sm:right-9">
                    <p className="pc-mono text-[10px] tracking-[0.22em] text-[#E0CCA0]">
                      SELECTED COLLECTION / {activeVehicle.year || "YEAR UNLISTED"}
                    </p>
                    <h3 className="pc-display mt-3 text-3xl font-medium leading-tight text-white sm:text-5xl">
                      {activeVehicle.brand}
                    </h3>
                    <p className="mt-2 text-sm tracking-wide text-white/70">
                      {activeVehicle.name}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between gap-4">
                  <span className="pc-mono text-[9px] tracking-[0.18em] text-white/40">
                    ONE VEHICLE. THREE CHAPTERS.
                  </span>
                  <span className="pc-mono text-[9px] tracking-[0.18em] text-[#C5A66A]">
                    PRESTIGE CROWN
                  </span>
                </div>
              </div>

              <div className="flex min-w-0 flex-col">
                <motion.article
                  className="border-b border-white/15 pb-12 sm:pb-16"
                  initial={reduceMotion ? false : { opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: false, amount: 0.25 }}
                  transition={{ duration: 0.65, ease: "easeOut" }}
                >
                  <div className="mb-8 flex items-center justify-between gap-4">
                    <p className="pc-mono text-[10px] tracking-[0.2em] text-[#C5A66A]">
                      CHAPTER 01 / THE FIRST ENCOUNTER
                    </p>
                    <span className="pc-mono text-xs text-white/35">01 — 03</span>
                  </div>
                  <h3 className="pc-display max-w-xl text-3xl font-medium leading-[1.08] tracking-[-0.02em] sm:text-4xl">
                    Presence is the beginning.
                  </h3>
                  <p className="mt-6 max-w-xl text-sm leading-8 text-white/65">
                    Before specifications and figures, there is the vehicle itself.
                    Its name, design, and proportions create the first impression.
                    Meet the {activeVehicle.brand} {activeVehicle.name} — a selected
                    piece of the Prestige Crown collection.
                  </p>
                  <div className="mt-8 flex flex-wrap gap-3 text-[10px] tracking-[0.14em] text-[#E0CCA0]">
                    <span className="border border-white/15 px-3 py-2">
                      {activeVehicle.type || "VEHICLE"}
                    </span>
                    <span className="border border-white/15 px-3 py-2">
                      {activeVehicle.year || "YEAR UNLISTED"}
                    </span>
                  </div>
                </motion.article>

                <motion.article
                  className="border-b border-white/15 py-12 sm:py-16"
                  initial={reduceMotion ? false : { opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: false, amount: 0.25 }}
                  transition={{ duration: 0.65, ease: "easeOut", delay: 0.05 }}
                >
                  <div className="mb-8 flex items-center justify-between gap-4">
                    <p className="pc-mono text-[10px] tracking-[0.2em] text-[#C5A66A]">
                      CHAPTER 02 / BEYOND THE SURFACE
                    </p>
                    <span className="pc-mono text-xs text-white/35">02 — 03</span>
                  </div>
                  <h3 className="pc-display max-w-xl text-3xl font-medium leading-[1.08] tracking-[-0.02em] sm:text-4xl">
                    Character lives in the details.
                  </h3>
                  <p className="mt-6 max-w-xl text-sm leading-8 text-white/65">
                    A closer understanding comes from the information behind the
                    impression. Review the specifications and recorded mileage
                    available for this vehicle before arranging a closer inspection.
                  </p>

                  <dl className="mt-8 divide-y divide-white/10 border-y border-white/15">
                    {[
                      { label: "Power output", value: activeVehicle.power },
                      { label: "Transmission", value: activeVehicle.transmission },
                      {
                        label: "Recorded mileage",
                        value:
                          activeVehicle.mileage && activeVehicle.mileage !== "—"
                            ? `${activeVehicle.mileage} km`
                            : null,
                      },
                    ]
                      .filter((fact) => fact.value && fact.value !== "—")
                      .map((fact) => (
                        <div
                          key={fact.label}
                          className="flex items-baseline justify-between gap-5 py-4"
                        >
                          <dt className="text-xs text-white/45">{fact.label}</dt>
                          <dd className="pc-numeric text-right text-sm font-medium text-[#F3F0E8]">
                            {fact.value}
                          </dd>
                        </div>
                      ))}
                  </dl>
                </motion.article>

                <motion.article
                  className="pt-12 sm:pt-16"
                  initial={reduceMotion ? false : { opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: false, amount: 0.25 }}
                  transition={{ duration: 0.65, ease: "easeOut", delay: 0.05 }}
                >
                  <div className="mb-8 flex items-center justify-between gap-4">
                    <p className="pc-mono text-[10px] tracking-[0.2em] text-[#C5A66A]">
                      CHAPTER 03 / THE NEXT CHAPTER
                    </p>
                    <span className="pc-mono text-xs text-white/35">03 — 03</span>
                  </div>
                  <h3 className="pc-display max-w-xl text-3xl font-medium leading-[1.08] tracking-[-0.02em] sm:text-4xl">
                    The next move is yours.
                  </h3>
                  <p className="mt-6 max-w-xl text-sm leading-8 text-white/65">
                    Discovery should lead to clarity. Explore the complete vehicle
                    dossier, review its available information, and speak with our
                    Concierge team when you are ready to consider the next step.
                  </p>

                  <div className="mt-9 border-t border-white/15 pt-7">
                    <p className="pc-mono text-[9px] tracking-[0.18em] text-white/40">
                      COLLECTION PRICE
                    </p>
                    <p className="pc-numeric mt-2 text-2xl font-semibold text-[#F3F0E8] sm:text-3xl">
                      {activeVehicle.price}
                    </p>
                    <Link
                      href={`/shop/${activeVehicle.slug}`}
                      className="pc-btn pc-btn-signal mt-7 w-fit"
                    >
                      Discover This Vehicle
                      <ArrowIcon diagonal />
                    </Link>
                  </div>
                </motion.article>
              </div>
            </div>
          ) : (
            <div className="border-y border-white/15 py-14">
              <p className="pc-mono text-[10px] tracking-[0.2em] text-[#C5A66A]">
                THE COLLECTION
              </p>
              <p className="pc-display mt-4 text-3xl text-white">
                A new story awaits.
              </p>
              <p className="mt-3 text-sm text-white/55">
                Selected vehicle stories will appear here when a collection item is available.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* SHOWROOM EXPERIENCE */}
      <section className="pc-home-experience bg-[#101416] px-5 py-16 text-white sm:px-8 sm:py-20 lg:px-20">
        <div className="mx-auto max-w-[1400px]">
          <div className="grid gap-8 border-b border-white/12 pb-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
            <div>
              <p className="text-[10px] font-semibold tracking-[.24em] text-[#C5A66A]">
                THE PRESTIGE CROWN EXPERIENCE
              </p>
              <h2 className="pc-display mt-4 max-w-2xl text-3xl font-medium leading-[1.08] tracking-[-0.025em] sm:text-4xl lg:text-5xl">
                A more considered way to find your next drive.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-7 text-white/55">
              Every journey begins with curiosity. Discover clear vehicle information,
              room to explore, and personal guidance from our Concierge team.
            </p>
          </div>

          <div className="mt-8 grid gap-px bg-white/15 sm:grid-cols-3">
            {[
              {
                number: "01",
                title: "Discover",
                description: "Explore available vehicles, specifications, photographs, and details.",
              },
              {
                number: "02",
                title: "Explore",
                description: "Explore each vehicle’s character through its gallery and selected 3D experience.",
              },
              {
                number: "03",
                title: "Connect",
                description: "Discuss your questions and arrange the next step with our Concierge team.",
              },
            ].map((item) => (
              <article
                key={item.number}
                className="group min-h-[220px] bg-[#171D20] p-6 transition-colors duration-300 hover:bg-[#252D30] sm:p-8 lg:min-h-[250px] lg:p-10"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] tracking-[.2em] text-[#C5A66A]">
                    {item.number} / JOURNEY
                  </span>
                  <span className="text-white/30 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-[#C5A66A]">
                    ↗
                  </span>
                </div>
                <h3 className="pc-display mt-12 text-3xl font-medium tracking-[-.03em] text-white sm:text-4xl">
                  {item.title}
                </h3>
                <p className="mt-3 max-w-xs text-xs leading-6 text-white/55">
                  {item.description}
                </p>
              </article>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-lg text-[10px] leading-6 tracking-[.08em] text-white/40">
              PERSONAL ATTENTION. CLEAR INFORMATION. A MORE CONSIDERED WAY TO EXPLORE.
            </p>
            <Link href="/services" className="pc-btn pc-btn-outline-dark w-fit">
              Explore Our Experience
              <ArrowIcon diagonal />
            </Link>
          </div>
        </div>
      </section>

      {/* SHORTCUTS TO DEDICATED PAGES */}
      <section className="pc-home-shortcuts bg-[#F3F0E8] px-5 py-16 sm:px-8 sm:py-20 lg:px-20">
        <div className="mx-auto max-w-[1400px]">
          <div className="flex flex-col justify-between gap-5 border-b border-[#D9D5CA] pb-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-[10px] font-semibold tracking-[.24em] text-[#A88A50]">
                EXPLORE PRESTIGE CROWN
              </p>
              <h2 className="pc-display mt-3 max-w-2xl text-4xl font-medium tracking-[-.04em] text-[#202527] sm:text-5xl">
                Discover the World of Prestige Crown.
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-6 text-[#626B70]">
              Explore our information and services through dedicated pages, each designed to make your journey clearer.
            </p>
          </div>

          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { number: "01", title: "Collection", description: "Explore vehicle listings, photographs, specifications, and available condition details.", href: "/shop" },
              { number: "02", title: "Experience", description: "Discover our showroom services and arrange a private visit.", href: "/services" },
              { number: "03", title: "Concierge", description: "Make an enquiry, request further information, or arrange a test drive.", href: "/concierge" },
              { number: "04", title: "Compare", description: "Compare up to three vehicles side by side.", href: "/compare" },
              { number: "05", title: "About Us", description: "Discover our approach to vehicle selection and showroom identity.", href: "/about" },
              { number: "06", title: "Auction", description: "Review auction schedules, procedures, and terms.", href: "/auctions" },
            ].map((item) => (
              <Link
                key={item.number}
                href={item.href}
                className="group flex min-h-[170px] flex-col justify-between border border-[#D9D5CA] bg-white p-5 transition-colors duration-300 hover:border-[#C5A66A] sm:p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[9px] tracking-[.2em] text-[#A88A50]">
                    {item.number} / PRESTIGE CROWN
                  </span>
                  <ArrowIcon diagonal />
                </div>
                <div>
                  <h3 className="pc-display text-2xl font-medium tracking-[-.04em] text-[#202527] transition-colors group-hover:text-[#8C6D35]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-5 text-[#626B70]">
                    {item.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
