
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import SiteHeader from "./components/SiteHeader";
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
  presentationMode: "photo" | "3d";
};

function ArrowIcon({ diagonal = false }: { diagonal?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {diagonal ? (
        <path
          d="M7 17 17 7M7 7h10v10"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M4 12h15m-6-6 6 6-6 6"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

function CrownMark() {
  return (
    <svg width="30" height="30" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path
        d="m4 10 7 6 5-11 5 11 7-6-3 15H7L4 10Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M8 28h16" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function BrandLogo({ dark = false }: { dark?: boolean }) {
  return (
    <a
      href="#home"
      aria-label="Prestige Crown Home"
      className={`flex items-center gap-3 ${dark ? "text-[#202527]" : "text-white"}`}
    >
      <span className="flex h-10 w-10 items-center justify-center border border-[#C5A66A] text-[#C5A66A]">
        <CrownMark />
      </span>
      <span className="leading-none">
        <span className="block text-[14px] font-semibold tracking-[0.22em]">
          PRESTIGE
        </span>
        <span className="mt-1.5 block text-[9px] tracking-[0.48em] text-[#C5A66A]">
          CROWN
        </span>
      </span>
    </a>
  );
}

function SectionLabel({
  children,
  light = false,
}: {
  children: ReactNode;
  light?: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-3 text-[10px] font-medium tracking-[0.1em] ${
        light ? "text-[#D8C49A]" : "text-[#C5A66A]"
      }`}
    >
      <span className="h-px w-8 bg-[#C5A66A]" />
      {children}
    </div>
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
              type: String(vehicle.category || "PRE-OWNED VEHICLE").toUpperCase(),
              year: String(vehicle.year || "—"),
              power: String(vehicle.power || "—"),
              mileage: String(vehicle.mileage || "—"),
              transmission: String(vehicle.transmission || "—"),
              price: price > 0
                ? new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(price)
                : "Contact us",
              image: String(vehicle.image || ""),
              model3dUrl: String(vehicle.model_3d_url || ""),
              presentationMode: vehicle.presentation_mode === "3d" ? "3d" : "photo",
            };
          })
          // Homepage's interactive vehicle feature is reserved for vehicles with an actual 3D asset.
          // Photo-only vehicles remain available in the full 2D Shop collection.
          .filter((vehicle: HomeVehicle) => Boolean(vehicle.slug && vehicle.image && vehicle.model3dUrl))
          .slice(0, 8);

        if (active) {
          setCars(featured);
          setActiveCar(0);
          setDisplayMode(featured[0]?.presentationMode === "3d" && featured[0]?.model3dUrl ? "3d" : "photo");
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

  // The hero photograph simply recedes into the page while scrolling.
  const heroImageY = useTransform(scrollYProgress, [0, 1], ["0%", "7%"]);
  const heroImageScale = useTransform(scrollYProgress, [0, 1], [1, 0.97]);

  const { scrollYProgress: storyProgress } = useScroll({
    target: storyRef,
    offset: ["start end", "end start"],
  });
  const storyImageY = useTransform(storyProgress, [0, 1], ["-5%", "5%"]);
  const storyImageScale = useTransform(storyProgress, [0, 1], [1.08, 1]);

  const selectCar = (index: number) => {
    const nextVehicle = cars[index];
    if (!nextVehicle) return;

    setActiveCar(index);
    setDisplayMode(nextVehicle.presentationMode === "3d" && nextVehicle.model3dUrl ? "3d" : "photo");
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
    <main className="pc-home-page overflow-hidden bg-[#F3F0E8] text-[#202527]">
      <SiteHeader />

      {/* HERO */}
      <section
        id="home"
        ref={heroRef}
        aria-label="Prestige Crown showroom"
        className="relative h-[75svh] min-h-[520px] max-h-[950px] overflow-hidden bg-[#101416] sm:h-[85svh] md:h-screen"
      >
        <motion.div
          style={
            reduceMotion
              ? undefined
              : { y: heroImageY, scale: heroImageScale }
          }
          className="hero-image-layer absolute inset-0"
        >
          <div
            className="hero-background-image absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: "url('/images/hero-prestige.jpg')",
            }}
          />
        </motion.div>


      </section>
      {/* EDITORIAL INTRO — copy sits below the photograph, never over it */}
      <section className="border-b border-[#D9D5CA] bg-[#F3F0E8] px-5 py-10 text-[#202527] sm:px-8 sm:py-14 lg:px-20">
        <div className="mx-auto grid max-w-[1400px] gap-6 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <p className="text-[9px] font-semibold tracking-[.24em] text-[#8C6D35]">PRESTIGE CROWN / AUTOMOTIVE COLLECTION</p>
            <h1 className="pc-display mt-3 max-w-3xl text-3xl leading-[1.02] tracking-[-.045em] sm:text-4xl md:text-5xl">
              Discover your next <span className="italic text-[#8C6D35]">remarkable drive.</span>
            </h1>
            <p className="mt-3 max-w-xl text-xs leading-6 text-[#626B70] sm:text-sm">
              Explore a considered collection, discover each vehicle in detail, and find the information that matters.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 md:justify-end">
            <Link href="/shop" className="pc-dark-button">EXPLORE 2D COLLECTION <ArrowIcon diagonal /></Link>
            <Link href="/shop/showroom" className="inline-flex min-h-12 items-center gap-3 border border-[#202527] px-5 py-3 text-[10px] font-semibold tracking-[.12em] transition hover:border-[#C5A66A] hover:bg-[#C5A66A] hover:text-[#101416]">ENTER 3D SHOWROOM <ArrowIcon diagonal /></Link>
            <Link href="/about" className="inline-flex min-h-12 items-center gap-3 border border-[#D9D5CA] px-5 py-3 text-[10px] font-semibold tracking-[.12em] transition hover:border-[#C5A66A] hover:text-[#C5A66A]">OUR STORY <ArrowIcon diagonal /></Link>
          </div>
        </div>
      </section>


      {/* CURATED COLLECTION */}
      <section
        id="collection"
        className="bg-white px-4 py-12 sm:px-6 sm:py-20 md:px-12 md:py-32 lg:px-20"
      >
        <div className="mx-auto max-w-[1400px]">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: reduceMotion ? 0.12 : 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="mb-8 flex flex-col justify-between gap-4 sm:mb-14 md:flex-row md:items-end"
          >
            <div>
              <SectionLabel>Selected collection · 3D experience</SectionLabel>
              <h2 className="mt-4 text-3xl font-medium leading-[1.05] tracking-[-0.06em] sm:mt-6 sm:text-5xl md:text-6xl">
                <span>Vehicles with</span>
                <span className="font-light italic text-[#8C6D35]">character.</span>
              </h2>
            </div>

            <p className="max-w-xs text-xs leading-6 text-[#626B70] sm:text-sm sm:leading-7">
              A considered selection, chosen for design, condition, and specification.
            </p>
          </motion.div>

          {activeVehicle ? (
          <>
          <p className="sr-only" aria-live="polite" aria-atomic="true">
            Selected vehicle {activeVehicle.brand} {activeVehicle.name}, item {activeCar + 1} of {cars.length}.
            {activeVehicle.model3dUrl ? " Interactive 3D model available." : " Photo gallery view selected; 3D model unavailable."}
          </p>
          <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr] lg:gap-8">
            <motion.div
              whileHover={reduceMotion ? undefined : { y: -5, rotateX: 1.25, rotateY: -1.5, scale: 1.003 }}
              style={{ transformPerspective: 1400, transformStyle: "preserve-3d" }}
              transition={{ duration: 0.32, ease: [0.2, 0.8, 0.2, 1] }}
              className="pc-card-interactive pc-showroom-3d-stage relative min-h-[300px] overflow-hidden border-[#C5A66A]/45 bg-[#101416] shadow-[0_28px_70px_rgba(16,20,22,.2)] sm:min-h-[400px] md:min-h-[560px]"
            >
              <span id="pc-home-view-mode-help" className="sr-only">
                {activeVehicle.model3dUrl
                  ? "Choose the interactive 3D model or vehicle photography."
                  : "A 3D model is not available. Showing vehicle photography."}
              </span>
              <p className="sr-only" aria-live="polite" aria-atomic="true">
                {displayMode === "3d" && activeVehicle.model3dUrl ? "3D model view selected." : "Photo view selected."}
              </p>
              <div id="pc-home-vehicle-visual" className="absolute inset-0" aria-label={displayMode === "3d" && activeVehicle.model3dUrl ? "Interactive 3D vehicle view" : "Vehicle photograph"}>
              <AnimatePresence mode="wait" initial={false}>
                {activeVehicle.model3dUrl && displayMode === "3d" ? (
                  <motion.div
                    key={`${activeVehicle.name}-3d`}
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 1.02 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: reduceMotion ? 0.12 : 0.38, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0"
                  >
                    <VehicleModelViewer
                      modelUrl={activeVehicle.model3dUrl}
                      imageUrl={activeVehicle.image}
                      alt={`${activeVehicle.brand} ${activeVehicle.name} interactive 3D model`}
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key={activeVehicle.name}
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 1.025, x: 12 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.99, x: -8 }}
                    transition={{ duration: reduceMotion ? 0.12 : 0.42, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 bg-cover bg-center"
                    style={{ backgroundImage: `url('${activeVehicle.image}')` }}
                  />
                )}
              </AnimatePresence>
              </div>

              <div className="absolute left-4 right-4 top-4 flex flex-wrap items-center justify-between gap-3 sm:left-8 sm:right-8 sm:top-8">
                <span className="text-[8px] font-medium tracking-[0.12em] text-white sm:text-[9px]">
                  SELECTED COLLECTION · {String(activeCar + 1).padStart(2, "0")}
                </span>
                <div className="flex items-center gap-1 border border-white/25 bg-[#101416]/70 p-1 backdrop-blur-sm" role="group" aria-label="Choose vehicle view" aria-describedby="pc-home-view-mode-help">
                  <button
                    type="button"
                    onClick={() => setDisplayMode("3d")}
                    aria-controls="pc-home-vehicle-visual"
                    disabled={!activeVehicle.model3dUrl}
                    aria-pressed={displayMode === "3d" && Boolean(activeVehicle.model3dUrl)}
                    title={activeVehicle.model3dUrl ? "Show 3D model" : "3D model unavailable"}
                    className={`min-h-10 px-3 text-[10px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${displayMode === "3d" && activeVehicle.model3dUrl ? "bg-[#C5A66A] text-[#101416]" : "text-white hover:bg-white/10"}`}
                  >
                    3D
                  </button>
                  <button
                    type="button"
                    onClick={() => setDisplayMode("photo")}
                    aria-controls="pc-home-vehicle-visual"
                    aria-pressed={displayMode === "photo" || !activeVehicle.model3dUrl}
                    className={`min-h-10 px-3 text-[10px] font-semibold transition-colors ${displayMode === "photo" || !activeVehicle.model3dUrl ? "bg-[#FCFAF5] text-[#101416]" : "text-white hover:bg-white/10"}`}
                  >
                    Photo
                  </button>
                </div>
              </div>

              <div className="absolute left-5 right-5 top-20 flex items-start justify-between sm:left-8 sm:right-8 sm:top-24">
                <div>
                  <p className="text-[9px] tracking-[0.25em] text-[#C5A66A]">
                    {activeVehicle.brand}
                  </p>
                  <h3 className="mt-2 text-2xl font-medium tracking-[-0.04em] text-white drop-shadow-[0_2px_16px_rgba(0,0,0,.45)] sm:text-4xl md:text-5xl">
                    {activeVehicle.name}
                  </h3>
                </div>

                <span className="hidden text-[9px] tracking-[0.2em] text-white/65 sm:block">
                  {activeVehicle.type}
                </span>
              </div>
            </motion.div>

            <motion.div
              key={`details-${activeVehicle.name}`}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0.12 : 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="pc-card-interactive flex flex-col justify-between border border-[#D9D5CA] p-5 sm:p-8 md:p-9"
            >
              <div>
                <SectionLabel>Vehicle overview</SectionLabel>

                <p className="mt-6 text-[9px] tracking-[0.2em] text-[#626B70] sm:mt-10 sm:text-[10px]">
                  {activeVehicle.brand}
                </p>

                <h3 className="mt-2 text-2xl font-medium tracking-[-0.05em] sm:text-3xl md:text-4xl">
                  {activeVehicle.name}
                </h3>

                <p className="mt-2 text-[9px] tracking-[0.18em] text-[#626B70] sm:text-[10px]">
                  {activeVehicle.type}
                </p>

                <div className="mt-6 grid grid-cols-2 gap-4 border-y border-[#D9D5CA] py-5 sm:mt-10 sm:grid-cols-3 sm:gap-6 sm:py-7">
                  <div>
                    <p className="text-[9px] tracking-[0.18em] text-[#626B70]">
                      YEAR
                    </p>
                    <p className="mt-2 text-base sm:text-lg">
                      {activeVehicle.year}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] tracking-[0.18em] text-[#626B70]">
                      MILEAGE
                    </p>
                    <p className="mt-2 text-base sm:text-lg">
                      {activeVehicle.mileage} km
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-[9px] tracking-[0.18em] text-[#626B70] sm:text-[10px]">TRANSMISSION</p>
                    <p className="mt-2 text-base sm:text-lg">{activeVehicle.transmission}</p>
                  </div>
                </div>

                <p className="mt-6 text-[9px] tracking-[0.2em] text-[#626B70] sm:mt-8">
                  PRICE
                </p>

                <p className="mt-2 text-xl font-semibold tabular-nums sm:text-2xl">
                  {activeVehicle.price}
                </p>
              </div>

              <div className="mt-8 sm:mt-12">
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D9D5CA] pt-5 sm:pt-6">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={previousCar}
                      aria-label="Previous vehicle"
                      title="Previous vehicle"
                      disabled={cars.length < 2}
                      className="pc-carousel-button disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <span className="rotate-180">
                        <ArrowIcon />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={nextCar}
                      aria-label="Next vehicle"
                      title="Next vehicle"
                      disabled={cars.length < 2}
                      className="pc-carousel-button disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ArrowIcon />
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => setQuickViewOpen((open) => !open)} aria-expanded={quickViewOpen} aria-controls="selected-vehicle-quick-view" className="min-h-11 border border-[#D9D5CA] px-3 text-[9px] font-semibold tracking-[.1em] text-[#202527] transition hover:border-[#C5A66A] hover:bg-[#F3F0E8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C5A66A]">
                      {quickViewOpen ? "CLOSE DETAILS" : "QUICK SPECS"}
                    </button>
                    <span className="text-[10px] tracking-[0.18em] text-[#626B70]">
                    {String(activeCar + 1).padStart(2, "0")}
                    <span className="mx-2 text-[#8C6D35]">/</span>
                    {String(cars.length).padStart(2, "0")}
                    </span>
                  </div>
                </div>

                <Link
                  href={`/shop/${activeVehicle.slug}`}
                  className="pc-button-motion pc-dark-button mt-5 w-full !px-4 !py-3 !text-[9px] sm:mt-7 sm:!px-6 sm:!py-4 sm:!text-[10px]"
                >
                  DISCOVER THIS VEHICLE <ArrowIcon diagonal />
                </Link>
              </div>
            </motion.div>
          </div>
          <AnimatePresence initial={false}>
            {quickViewOpen && (
              <motion.section
                id="selected-vehicle-quick-view"
                role="region"
                aria-label={`Quick details ${activeVehicle.name}`}
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0, y: 12 }}
                animate={{ opacity: 1, height: "auto", y: 0 }}
                exit={{ opacity: 0, height: 0, y: 8 }}
                transition={{ duration: reduceMotion ? 0.12 : 0.28, ease: [0.2, 0.8, 0.2, 1] }}
                className="pc-selected-specs mt-4 grid overflow-hidden border border-[#C5A66A]/35 bg-[#171D20] text-[#FCFAF5] sm:grid-cols-2 lg:grid-cols-4"
              >
                {[
                  { label: "ENGINE / POWER", value: activeVehicle.power },
                  { label: "MODEL YEAR", value: activeVehicle.year },
                  { label: "TRANSMISSION", value: activeVehicle.transmission },
                  { label: "MILEAGE", value: activeVehicle.mileage ? `${activeVehicle.mileage} km` : "—" },
                ].map((item) => (
                  <div key={item.label} className="group border-b border-white/10 p-5 transition-colors hover:bg-white/[.04] last:border-b-0 sm:border-r sm:last:border-r-0 lg:border-b-0">
                    <p className="text-[9px] font-semibold tracking-[.12em] text-[#8C6D35]">{item.label}</p>
                    <p className="mt-2 text-lg font-medium tracking-[-.02em] text-[#FCFAF5] sm:text-xl">{item.value || "—"}</p>
                  </div>
                ))}
              </motion.section>
            )}
          </AnimatePresence>
          </>
          ) : vehiclesLoading ? (
            <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr] lg:gap-8" aria-label="Loading featured vehicles" aria-busy="true">
              <div className="pc-skeleton pc-skeleton--light min-h-[300px] sm:min-h-[400px] md:min-h-[560px]" />
              <div className="space-y-5 border border-[#D9D5CA] p-5 sm:p-8">
                <div className="pc-skeleton pc-skeleton--light h-3 w-28" />
                <div className="pc-skeleton pc-skeleton--light h-9 w-3/4" />
                <div className="pc-skeleton pc-skeleton--light h-3 w-1/2" />
                <div className="grid grid-cols-2 gap-4 py-7">
                  <div className="pc-skeleton pc-skeleton--light h-14" />
                  <div className="pc-skeleton pc-skeleton--light h-14" />
                </div>
                <div className="pc-skeleton pc-skeleton--light h-10 w-full" />
              </div>
            </div>
          ) : (
            <div className="border border-[#D9D5CA] px-6 py-16 text-center">
              <p className="text-[9px] tracking-[.2em] text-[#8C6D35]">PRESTIGE CROWN COLLECTION</p>
              <h3 className="mt-4 text-2xl font-light">A considered collection is being prepared.</h3>
              <p className="mt-3 text-sm text-[#626B70]">Visit the shop to explore the current inventory.</p>
              <Link href="/shop" className="pc-button-motion pc-dark-button mt-7">EXPLORE COLLECTION <ArrowIcon diagonal /></Link>
            </div>
          )}

          {cars.length > 1 && (
            <div className="pc-collection-navigation mt-7" aria-label="Selected Collection navigation">
              <div className="mb-3 flex items-center justify-between gap-4">
                <span className="text-[9px] font-semibold tracking-[.18em] text-[#626B70]">COLLECTION INDEX</span>
                <span className="tabular-nums text-[10px] font-semibold tracking-[.16em] text-[#202527]" aria-live="polite">
                  {String(activeCar + 1).padStart(2, "0")}
                  <span className="mx-2 text-[#8C6D35]">/</span>
                  {String(cars.length).padStart(2, "0")}
                </span>
              </div>
              <div className="mb-4 h-[2px] overflow-hidden bg-[#E5E1D8]" aria-hidden="true">
                <motion.div
                  className="h-full origin-left bg-[#C5A66A]"
                  initial={false}
                  animate={{ width: `${((activeCar + 1) / cars.length) * 100}%` }}
                  transition={{ duration: reduceMotion ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
              <p id="pc-collection-keyboard-help" className="sr-only">Use the left and right arrow keys to move between vehicles when a selection is focused.</p>
              <div className="flex gap-3 overflow-x-auto pb-2" role="group" aria-label="Choose a vehicle in the Selected Collection" aria-describedby="pc-collection-keyboard-help">
                {cars.map((car, index) => (
                  <button
                    key={car.slug}
                    ref={(element) => { collectionThumbRefs.current[index] = element; }}
                    type="button"
                    tabIndex={activeCar === index ? 0 : -1}
                    onClick={() => selectCar(index)}
                    onKeyDown={(event) => {
                      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
                      event.preventDefault();
                      const direction = event.key === "ArrowRight" ? 1 : -1;
                      const nextIndex = (index + direction + cars.length) % cars.length;
                      selectCar(nextIndex);
                      collectionThumbRefs.current[nextIndex]?.focus();
                    }}
                    aria-pressed={activeCar === index}
                    aria-current={activeCar === index ? "true" : undefined}
                    aria-label={`Select ${car.brand} ${car.name}, item ${index + 1}`}
                    className={`pc-collection-thumb group relative flex min-w-[180px] max-w-[220px] flex-1 items-center gap-3 border p-2 text-left transition-colors sm:min-w-[205px] ${activeCar === index ? "is-active border-[#C5A66A] bg-[#F3F0E8]" : "border-[#D9D5CA] bg-white hover:border-[#A8B0B2]"}`}
                  >
                    <span className="relative h-14 w-20 shrink-0 overflow-hidden bg-[#252D30]">
                      <img src={car.image} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.06]" />
                      <span className="absolute left-1.5 top-1.5 bg-[#101416]/80 px-1.5 py-1 text-[8px] font-semibold tabular-nums text-white">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[9px] tracking-[.08em] text-[#626B70]">{car.brand}</span>
                      <span className="mt-1 block truncate text-xs font-semibold text-[#202527]">{car.name}</span>
                      <span className="mt-1.5 block text-[8px] font-semibold tracking-[.12em] text-[#A17F42]">
                        {activeCar === index ? "NOW VIEWING" : car.model3dUrl ? "3D AVAILABLE" : "PHOTO PRESENTATION"}
                      </span>
                    </span>
                    <span className="pc-collection-thumb__indicator" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-7 flex flex-col justify-between gap-3 border-t border-[#D9D5CA] pt-5 sm:mt-9 sm:flex-row sm:items-center">
            <p className="max-w-xl text-[9px] leading-5 text-[#626B70] sm:text-[10px]">
              Vehicle details, specifications, pricing, and availability are subject to confirmation with our concierge.
            </p>

            <Link href="/shop" className="pc-text-link">
              VIEW THE FULL COLLECTION <ArrowIcon diagonal />
            </Link>
          </div>
        </div>
      </section>



      {/* CINEMATIC VEHICLE STORY — editorial vehicle feature */}
      <section
        ref={storyRef}
        className="pc-vehicle-story relative overflow-hidden bg-[#101416] text-[#F3F0E8]"
        aria-labelledby="vehicle-story-title"
      >
        <div className="relative mx-auto max-w-[1440px] px-5 py-16 sm:px-8 sm:py-24 lg:px-20 lg:py-32">
          {activeVehicle ? (
            <>
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: reduceMotion ? 0.12 : 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="mb-10 flex flex-wrap items-end justify-between gap-5 border-b border-white/15 pb-6 sm:mb-14 sm:pb-8">
                <div>
                  <p className="pc-section-index !text-[#D8C49A]">A CLOSER LOOK / SELECTED COLLECTION</p>
                  <h2 id="vehicle-story-title" className="pc-editorial-title mt-5 max-w-3xl text-white">
                    Every detail has <span className="font-light italic text-[#D8C49A]">a story.</span>
                  </h2>
                </div>
                <p className="max-w-xs text-xs leading-6 text-white/55 sm:text-sm sm:leading-7">
                  Explore each vehicle through its recorded catalogue information. Get to know the details before deciding what comes next.
                </p>
              </motion.div>

              <div className="grid items-start gap-8 lg:grid-cols-[1.12fr_.88fr] lg:gap-14">
                <div className="lg:sticky lg:top-24">
                  <motion.div
                    initial={reduceMotion ? false : { opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: reduceMotion ? 0.12 : 0.7, ease: [0.22, 1, 0.36, 1] }}
                    className="relative aspect-[5/4] max-h-[720px] overflow-hidden bg-[#171D20] sm:aspect-[16/10] lg:aspect-[4/3]">
                    <motion.div
                      className="absolute inset-0"
                      style={reduceMotion ? undefined : { y: storyImageY, scale: storyImageScale }}
                    >
                      <img
                        src={activeVehicle.image}
                        alt={activeVehicle.brand + " " + activeVehicle.name}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </motion.div>
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101416]/85 via-transparent to-[#101416]/10" />
                    <div className="absolute inset-x-5 bottom-5 sm:inset-x-8 sm:bottom-8">
                      <p className="text-[9px] font-semibold tracking-[.22em] text-[#D8C49A]">THE SELECTED SUBJECT</p>
                      <p className="mt-2 font-[family-name:var(--font-cormorant)] text-4xl font-medium leading-none tracking-[-.025em] text-white sm:text-6xl">
                        {activeVehicle.name}
                      </p>
                      <p className="mt-3 text-[9px] tracking-[.18em] text-white/70 sm:text-[10px]">
                        {activeVehicle.brand} <span className="mx-2 text-[#D8C49A]">/</span> {activeVehicle.year}
                      </p>
                    </div>
                    <div className="absolute right-4 top-4 border border-white/25 bg-[#101416]/70 px-3 py-2 text-[8px] font-semibold tracking-[.2em] text-white sm:right-6 sm:top-6">
                      PRESTIGE / {String(activeCar + 1).padStart(2, "0")}
                    </div>
                  </motion.div>

                  <div className="mt-5 flex items-center justify-between gap-4">
                    <p className="text-[8px] tracking-[.18em] text-white/45">SCROLL TO EXPLORE</p>
                    <div className="h-px w-24 overflow-hidden bg-white/20 sm:w-36" aria-hidden="true">
                      <motion.div
                        className="h-full origin-left bg-[#C5A66A]"
                        style={{ scaleX: reduceMotion ? 1 : storyProgress }}
                      />
                    </div>
                    <span className="text-[8px] tabular-nums tracking-[.16em] text-[#D8C49A]">
                      {String(activeCar + 1).padStart(2, "0")} / {String(cars.length).padStart(2, "0")}
                    </span>
                  </div>
                </div>

                <div className="min-w-0 lg:pt-5">
                  <motion.div
                    initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: reduceMotion ? 0.12 : 0.6, ease: [0.22, 1, 0.36, 1] }}
                    className="mb-10 sm:mb-14"
                  >
                    <p className="text-[9px] font-semibold tracking-[.2em] text-[#D8C49A]">{activeVehicle.brand} / VEHICLE PROFILE</p>
                    <h3 className="mt-4 font-[family-name:var(--font-cormorant)] text-4xl font-medium leading-[.98] tracking-[-.035em] text-white sm:text-6xl">
                      {activeVehicle.name}
                    </h3>
                    <p className="mt-5 max-w-lg text-sm leading-7 text-white/60">
                      {activeVehicle.brand} {activeVehicle.name} is presented through the vehicle details recorded in the Prestige Crown catalogue. Use this information as a starting point to explore the vehicle.
                    </p>
                  </motion.div>

                  <div className="grid grid-cols-1 border-t border-white/15 sm:grid-cols-2 sm:gap-x-7">
                    {[
                      { number: "01", label: "MODEL YEAR", value: activeVehicle.year, note: "Model year as recorded in the catalogue." },
                      { number: "02", label: "POWER OUTPUT", value: activeVehicle.power, note: "Engine output as recorded in the vehicle data." },
                      { number: "03", label: "TRANSMISSION", value: activeVehicle.transmission, note: "Transmission configuration listed in the catalogue." },
                      { number: "04", label: "ODOMETER", value: activeVehicle.mileage && activeVehicle.mileage !== "—" ? activeVehicle.mileage + " km" : "—", note: "Jarak tempuh yang tercatat untuk unit ini." },
                    ].filter((fact) => Boolean(fact.value && fact.value !== "—")).map((fact) => (
                      <motion.article
                        key={fact.number}
                        initial={reduceMotion ? false : { opacity: 0, y: 22 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.3 }}
                        transition={{ duration: reduceMotion ? 0.12 : 0.55, delay: reduceMotion ? 0 : Number(fact.number) * 0.08, ease: [0.22, 1, 0.36, 1] }}
                        className="grid grid-cols-[30px_1fr] gap-3 border-b border-white/15 py-5 sm:grid-cols-[38px_1fr] sm:gap-3 sm:py-6"
                      >
                        <span className="pt-1 text-[9px] tabular-nums tracking-[.18em] text-[#D8C49A]">{fact.number}</span>
                        <div className="grid gap-2">
                          <div>
                            <p className="text-[9px] font-semibold tracking-[.18em] text-white/45">{fact.label}</p>
                            <p className="mt-2 text-xl font-medium tracking-[-.025em] text-white sm:text-2xl">{fact.value}</p>
                          </div>
                          <p className="max-w-xs text-xs leading-6 text-white/50 sm:pt-4">{fact.note}</p>
                        </div>
                      </motion.article>
                    ))}
                  </div>

                  <div className="mt-8 flex flex-col gap-5 border-b border-white/15 pb-8 sm:mt-10 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="text-[9px] font-semibold tracking-[.18em] text-[#D8C49A]">LISTED PRICE</p>
                      <p className="mt-2 text-2xl font-semibold tracking-[-.035em] text-white sm:text-3xl">{activeVehicle.price}</p>
                      <p className="mt-2 max-w-sm text-[11px] leading-5 text-white/45">Confirm pricing and availability with our Concierge team.</p>
                    </div>
                    <Link href={"/shop/" + activeVehicle.slug} className="pc-gold-button w-fit">
                      VIEW VEHICLE DETAILS <ArrowIcon diagonal />
                    </Link>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="grid min-h-[360px] content-center gap-5 py-12">
              <p className="pc-section-index !text-[#D8C49A]">A CLOSER LOOK / SELECTED COLLECTION</p>
              <h2 id="vehicle-story-title" className="pc-editorial-title max-w-3xl text-white">
                Vehicle stories begin with <span className="font-light italic text-[#D8C49A]">the details.</span>
              </h2>
              <p className="max-w-lg text-sm leading-7 text-white/55">
                The collection is loading or currently unavailable. Visit the Collection page to view the vehicles currently listed.
              </p>
              <Link href="/shop" className="pc-gold-button w-fit">EXPLORE COLLECTION <ArrowIcon diagonal /></Link>
            </div>
          )}
        </div>
      </section>

      {/* THE EXPERIENCE */}
      <section id="experience" className="pc-dark-surface relative overflow-hidden px-5 py-16 sm:px-8 sm:py-24 lg:px-20 lg:py-28">
        <div className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full border border-white/[0.07]" />
        <div className="pointer-events-none absolute -right-8 -top-8 h-[290px] w-[290px] rounded-full border border-white/[0.07]" />
        <div className="relative mx-auto max-w-[1400px]">
          <div className="grid gap-8 border-b border-white/15 pb-9 lg:grid-cols-[1fr_.7fr] lg:items-end lg:pb-12">
            <div>
              <p className="pc-section-index !text-[#D8C49A]">THE PRESTIGE EXPERIENCE / 01—03</p>
              <h2 className="pc-editorial-title mt-6 text-white">
                Bukan sekadar menemukan mobil.
                <span className="block font-light italic text-[#D8C49A]">Menemukan yang tepat.</span>
              </h2>
            </div>
            <p className="max-w-md text-sm leading-7 text-white/55 lg:justify-self-end">
              Every journey begins with curiosity. We bring together clear vehicle information, room to explore, and a more personal way to connect.
            </p>
          </div>

          <div className="mt-8 grid gap-px bg-white/15 sm:grid-cols-3">
            {[
              { number: "01", title: "Discover", description: "Explore vehicles, specifications, photography, and available details." },
              { number: "02", title: "Explore", description: "Discover each vehicle through its gallery and selected 3D experiences." },
              { number: "03", title: "Connect", description: "Discuss your questions and plan the next step with our Concierge team." },
            ].map((item) => (
              <article key={item.number} className="pc-home-journey-card group min-h-[210px] bg-[#101416] p-6 transition-colors duration-300 hover:bg-[#171D20] sm:p-8 lg:min-h-[250px] lg:p-10">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] tracking-[.2em] text-[#D8C49A]">{item.number} / JOURNEY</span>
                  <span className="text-white/25 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-[#D8C49A]">↗</span>
                </div>
                <h3 className="mt-12 font-[family-name:var(--font-cormorant)] text-3xl font-medium tracking-[-.03em] text-white sm:text-4xl">{item.title}</h3>
                <p className="mt-3 max-w-xs text-xs leading-6 text-white/50">{item.description}</p>
              </article>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-lg text-[10px] leading-6 tracking-[.04em] text-white/35">
              PERSONAL ATTENTION. CLEAR INFORMATION. A MORE CONSIDERED WAY TO EXPLORE.
            </p>
            <Link href="/services" className="pc-outline-button w-fit !border-white/30 !text-white hover:!border-[#C5A66A] hover:!bg-[#C5A66A] hover:!text-[#101416]">
              DISCOVER THE EXPERIENCE <ArrowIcon diagonal />
            </Link>
          </div>
        </div>
      </section>

      {/* SHORTCUTS TO DEDICATED PAGES */}
      <section className="bg-[#F3F0E8] px-5 py-14 sm:px-8 sm:py-20 lg:px-20">
        <div className="mx-auto max-w-[1400px]">
          <div className="flex flex-col justify-between gap-5 border-b border-[#D9D5CA] pb-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-[9px] font-semibold tracking-[.24em] text-[#8C6D35]">EXPLORE PRESTIGE CROWN</p>
              <h2 className="mt-3 max-w-2xl text-3xl font-light tracking-[-.05em] text-[#202527] sm:text-5xl">A closer look at the world of Prestige Crown.</h2>
            </div>
            <p className="max-w-sm text-sm leading-6 text-[#626B70]">Explore each part of the Prestige Crown experience in its dedicated section.</p>
          </div>
          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {[
              { number: "01", title: "2D Collection", description: "Browse every listed vehicle and its photography.", href: "/shop" },
              { number: "02", title: "3D Showroom", description: "Explore vehicles with available interactive 3D models.", href: "/shop/showroom" },
              { number: "03", title: "Experience", description: "Discover our services and personal assistance.", href: "/services" },
              { number: "04", title: "About Us", description: "Our story, principles, and showroom identity.", href: "/about" },
              { number: "05", title: "Auction", description: "Explore auction information and upcoming sessions.", href: "/auctions" },
            ].map((item) => (
              <Link key={item.number} href={item.href} className="pc-route-card group flex min-h-[170px] flex-col justify-between border border-[#D9D5CA] bg-white p-5 transition-colors duration-300 hover:border-[#C5A66A] sm:p-6">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] tracking-[.2em] text-[#8C6D35]">{item.number} / PRESTIGE CROWN</span>
                  <ArrowIcon diagonal />
                </div>
                <div>
                  <h3 className="pc-route-card__title text-2xl font-light tracking-[-.04em] text-[#202527] transition-colors group-hover:text-[#8C6D35]">{item.title}</h3>
                  <p className="mt-2 text-xs leading-5 text-[#626B70]">{item.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
      {/* FOOTER */}
      <footer className="bg-[#101416] px-5 pb-6 pt-12 text-white sm:px-6 sm:pt-16 md:px-12 lg:px-20">
        <div className="mx-auto max-w-[1400px]">
          <div className="grid gap-8 border-b border-white/10 pb-10 sm:gap-12 sm:pb-14 md:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-2">
              <BrandLogo />
              <p className="mt-7 max-w-sm text-xs leading-7 text-white/40">
                An automotive destination for those who appreciate
                extraordinary design, performance, and individuality.
              </p>
            </div>

            <div>
              <p className="pc-footer-heading">EXPLORE</p>
              <div className="mt-6 flex flex-col gap-4 text-xs text-white/55">
                <a href="#home" className="pc-footer-link">Home</a>
                <Link href="/shop" className="pc-footer-link">2D Collection</Link>
                <Link href="/shop/showroom" className="pc-footer-link">3D Showroom</Link>
                <Link href="/auctions" className="pc-footer-link">Auctions</Link>
                <Link href="/services" className="pc-footer-link">Services</Link>
                <Link href="/about" className="pc-footer-link">Our Story</Link>
                <Link href="/auctions/terms" className="pc-footer-link">Auction Terms</Link>
              </div>
            </div>

            <div>
              <p className="pc-footer-heading">CONTACT</p>
              <div className="mt-6 flex flex-col gap-4 text-xs text-white/55">
                <a href="#contact" className="pc-footer-link">Contact</a>
                <a href="mailto:hello@prestigecrown.com" className="pc-footer-link">
                  Email us
                </a>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 pt-7 text-[9px] tracking-[0.15em] text-white/35 md:flex-row">
            <p>© 2026 PRESTIGE CROWN. ALL RIGHTS RESERVED.</p>
            <p>DRIVE YOUR PRESTIGE.</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
