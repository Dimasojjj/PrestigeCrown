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
    <main className="min-h-screen overflow-x-clip bg-[#F4F3EE] text-[#111519]">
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
      <section className="border-b border-[#111519]/15 bg-[#FFFFFF] px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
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
      <section id="collection" className="py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[#111519]/15 pb-6 md:flex-row md:items-end">
            <h2 className="pc-display text-3xl font-bold text-[#111519] sm:text-5xl">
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
                            ? "bg-[#1C3D6E] text-[#F7F7F4]"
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
                      <span className="text-xs font-semibold text-[#1C3D6E]">
                        {activeVehicle.brand}
                      </span>
                      <span className="rounded-[2px] bg-[#E6E4DD] px-2.5 py-1 text-xs font-medium text-[#111519]">
                        {activeVehicle.type}
                      </span>
                    </div>

                    <h3 className="pc-display mt-3 text-2xl font-bold text-[#111519] sm:text-3xl">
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
                          className="flex h-11 w-11 items-center justify-center rounded-[2px] border border-[#111519]/20 text-[#111519] transition-colors hover:border-[#1C3D6E] hover:bg-[#1C3D6E] hover:text-[#F7F7F4] disabled:opacity-40"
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
                          className="flex h-11 w-11 items-center justify-center rounded-[2px] border border-[#111519]/20 text-[#111519] transition-colors hover:border-[#1C3D6E] hover:bg-[#1C3D6E] hover:text-[#F7F7F4] disabled:opacity-40"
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
                        <p className="text-xs font-medium text-[#82AEEB]">{item.label}</p>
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
                            ? "border-[#1C3D6E] bg-[#FFFFFF]"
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

      {/* 4. MIDNIGHT SLATE DOSSIER SPREAD */}
      <section
        ref={storyRef}
        className="pc-dark-surface px-4 py-14 sm:px-6 sm:py-20 lg:px-10 lg:py-24"
        aria-labelledby="vehicle-story-title"
      >
        <div className="mx-auto max-w-[1440px]">
          {activeVehicle ? (
            <div className="grid items-start gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
              <div className="lg:sticky lg:top-24">
                <div className="relative aspect-[16/10] overflow-hidden rounded-[4px] border border-white/15 bg-[#1A2129]">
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
                </div>
              </div>

              <div>
                <h2 id="vehicle-story-title" className="pc-display text-3xl font-bold text-[#F7F7F4] sm:text-5xl">
                  Evidence before every decision
                </h2>
                <p className="mt-4 text-base leading-7 text-[#B5BEC7]">
                  Review recorded mileage, engine output, and gearbox specifications before
                  arranging a private showroom inspection.
                </p>

                <dl className="mt-8 divide-y divide-white/15 border-y border-white/15">
                  {[
                    { label: "Model Year", value: activeVehicle.year },
                    { label: "Power Output", value: activeVehicle.power },
                    { label: "Transmission", value: activeVehicle.transmission },
                    {
                      label: "Odometer",
                      value:
                        activeVehicle.mileage && activeVehicle.mileage !== "—"
                          ? `${activeVehicle.mileage} km`
                          : "—",
                    },
                  ]
                    .filter((f) => f.value && f.value !== "—")
                    .map((fact) => (
                      <div key={fact.label} className="flex items-baseline justify-between py-4">
                        <dt className="text-sm font-medium text-[#82AEEB]">{fact.label}</dt>
                        <dd className="pc-numeric text-lg font-semibold text-[#F7F7F4]">
                          {fact.value}
                        </dd>
                      </div>
                    ))}
                </dl>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#B5BEC7]">Listed price</p>
                    <p className="pc-numeric text-2xl font-bold text-[#F7F7F4]">
                      {activeVehicle.price}
                    </p>
                  </div>
                  <Link href={`/shop/${activeVehicle.slug}`} className="pc-btn pc-btn-signal">
                    Open full dossier
                    <ArrowIcon diagonal />
                  </Link>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* 5. ASYMMETRIC SHOWROOM PATHWAYS — 1 featured + 2 stacked rows (no 3 identical cards) */}
      <section className="border-t border-[#111519]/12 bg-[#E6E4DD] px-4 py-14 sm:px-6 sm:py-20 lg:px-10">
        <div className="mx-auto grid max-w-[1440px] gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <article className="flex flex-col justify-between rounded-[4px] bg-[#11161C] p-8 text-[#F7F7F4] sm:p-10">
            <div>
              <span className="inline-block rounded-[2px] bg-[#B92B27] px-2.5 py-1 text-xs font-semibold text-[#F7F7F4]">
                Demonstration Prototype
              </span>
              <h2 className="pc-display mt-5 text-3xl font-bold sm:text-4xl">
                Transparent Auction Room
              </h2>
              <p className="mt-3 max-w-lg text-base leading-7 text-[#B5BEC7]">
                Inspect live and upcoming lots, bid increments, server-recorded timing, and
                published auction terms—strictly demonstration-only without real payments.
              </p>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/auctions" className="pc-btn pc-btn-signal">
                Open Auctions
                <ArrowIcon diagonal />
              </Link>
              <Link href="/auctions/terms" className="pc-btn pc-btn-outline-dark">
                Read Terms
              </Link>
            </div>
          </article>

          <div className="grid gap-6">
            <article className="flex flex-col justify-between rounded-[4px] border border-[#111519]/15 bg-[#FFFFFF] p-7">
              <div>
                <h3 className="pc-display text-2xl font-bold text-[#111519]">
                  Single Verified Catalogue
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#4E565E]">
                  Filter the live showroom collection by brand, year, category, and price, and
                  compare up to three vehicles side by side.
                </p>
              </div>
              <Link href="/shop" className="pc-text-link mt-5 w-fit">
                Browse Collection
                <ArrowIcon diagonal />
              </Link>
            </article>

            <article className="flex flex-col justify-between rounded-[4px] border border-[#111519]/15 bg-[#FFFFFF] p-7">
              <div>
                <h3 className="pc-display text-2xl font-bold text-[#111519]">
                  Concierge &amp; Viewing Assistance
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#4E565E]">
                  Arrange private viewings, request inspection notes, or discuss sourcing a
                  specific specification directly with our team.
                </p>
              </div>
              <Link href="/services" className="pc-text-link mt-5 w-fit">
                Explore Services
                <ArrowIcon diagonal />
              </Link>
            </article>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
