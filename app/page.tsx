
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
      className={`flex items-center gap-3 ${dark ? "text-[#252D28]" : "text-white"}`}
    >
      <span className="flex h-10 w-10 items-center justify-center border border-[#B49A68] text-[#B49A68]">
        <CrownMark />
      </span>
      <span className="leading-none">
        <span className="block text-[14px] font-semibold tracking-[0.22em]">
          PRESTIGE
        </span>
        <span className="mt-1.5 block text-[9px] tracking-[0.48em] text-[#B49A68]">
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
      className={`flex items-center gap-3 text-[9px] font-semibold tracking-[0.28em] ${
        light ? "text-[#D1BC91]" : "text-[#B49A68]"
      }`}
    >
      <span className="h-px w-8 bg-[#B49A68]" />
      {children}
    </div>
  );
}

function ScrambleText({
  text,
  disabled = false,
}: {
  text: string;
  disabled?: boolean;
}) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (disabled) return;

    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let frame = 0;
    const totalFrames = text.length + 8;

    const interval = window.setInterval(() => {
      frame += 1;
      const progress = frame / totalFrames;
      const resolved = Math.floor(progress * text.length);

      setDisplay(
        text.split("").map((character, index) => {
          if (character === " " || index < resolved) return character;
          return alphabet[Math.floor(Math.random() * alphabet.length)];
        }).join("")
      );

      if (frame >= totalFrames) {
        window.clearInterval(interval);
        setDisplay(text);
      }
    }, 28);

    return () => window.clearInterval(interval);
  }, [text, disabled]);

  return <span aria-label={text}>{disabled ? text : display}</span>;
}

export default function Home() {
  const [cars, setCars] = useState<HomeVehicle[]>([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);
  const [activeCar, setActiveCar] = useState(0);
  const heroRef = useRef<HTMLElement | null>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let active = true;

    async function loadFeaturedVehicles() {
      try {
        const response = await fetch("/api/vehicles", { cache: "no-store" });
        const result = await response.json();

        if (!response.ok || !result.success || !Array.isArray(result.data)) {
          throw new Error("Unable to load featured vehicles.");
        }

        const featured: HomeVehicle[] = result.data
          .filter((vehicle: Record<string, unknown>) => vehicle.status === "published" && vehicle.is_selected === true)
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
                : "Hubungi kami",
              image: String(vehicle.image || ""),
              model3dUrl: String(vehicle.model_3d_url || ""),
            };
          })
          .filter((vehicle: HomeVehicle) => Boolean(vehicle.slug && vehicle.image))
          .slice(0, 8);

        if (active) {
          setCars(featured);
          setActiveCar(0);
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

  const nextCar = () => {
    if (cars.length < 2) return;
    setActiveCar((current) => (current + 1) % cars.length);
  };

  const previousCar = () => {
    if (cars.length < 2) return;
    setActiveCar((current) => (current - 1 + cars.length) % cars.length);
  };

  const activeVehicle = cars[activeCar];

  return (
    <main className="overflow-hidden bg-[#F0EEE7] text-[#252D28]">
      <SiteHeader />

      {/* HERO */}
      <section
        id="home"
        ref={heroRef}
        aria-label="Showroom kendaraan Prestige Crown"
        className="relative h-[75svh] min-h-[520px] max-h-[950px] overflow-hidden bg-[#18211D] sm:h-[85svh] md:h-screen"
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
      <section className="border-b border-[#D2D0C6] bg-[#F0EEE7] px-5 py-10 text-[#252D28] sm:px-8 sm:py-14 lg:px-20">
        <div className="mx-auto grid max-w-[1400px] gap-6 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <p className="text-[9px] font-semibold tracking-[.24em] text-[#A98D5C]">PRESTIGE CROWN / AUTOMOTIVE COLLECTION</p>
            <h1 className="pc-display mt-3 max-w-3xl text-3xl leading-[1.02] tracking-[-.045em] sm:text-4xl md:text-5xl">
              Temukan kendaraan <span className="italic text-[#A98D5C]">pilihan Anda.</span>
            </h1>
            <p className="mt-3 max-w-xl text-xs leading-6 text-[#747A73] sm:text-sm">
              Jelajahi koleksi terkurasi, lihat detail kendaraan, dan temukan informasi yang Anda perlukan.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 md:justify-end">
            <Link href="/shop" className="pc-dark-button">JELAJAHI KOLEKSI <ArrowIcon diagonal /></Link>
            <Link href="/about" className="inline-flex min-h-12 items-center gap-3 border border-[#C7C5BB] px-5 py-3 text-[10px] font-semibold tracking-[.12em] transition hover:border-[#A98D5C] hover:text-[#A98D5C]">TENTANG KAMI <ArrowIcon diagonal /></Link>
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
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: reduceMotion ? 0.01 : 0.62, ease: [0.22, 1, 0.36, 1] }}
            className="mb-8 flex flex-col justify-between gap-4 sm:mb-14 md:flex-row md:items-end"
          >
            <div>
              <SectionLabel><ScrambleText text="SELECTED COLLECTION / 3D EXPERIENCE" disabled={Boolean(reduceMotion)} /></SectionLabel>
              <h2 className="mt-4 text-3xl font-medium leading-[1.05] tracking-[-0.06em] sm:mt-6 sm:text-5xl md:text-6xl">
                <span>Kendaraan dengan</span>
                <span className="font-light italic text-[#B49A68]">karakter.</span>
              </h2>
            </div>

            <p className="max-w-xs text-xs leading-6 text-[#747A73] sm:text-sm sm:leading-7">
              Pilihan unit dengan perhatian pada desain, kondisi, dan spesifikasi kendaraan.
            </p>
          </motion.div>

          {activeVehicle ? (
          <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr] lg:gap-8">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              whileHover={reduceMotion ? undefined : { y: -3 }}
              transition={{ duration: reduceMotion ? 0.01 : 0.62, ease: [0.22, 1, 0.36, 1] }}
              className="pc-card-interactive relative min-h-[300px] overflow-hidden bg-[#E4E1D8] sm:min-h-[400px] md:min-h-[560px]"
            >
              <AnimatePresence mode="wait" initial={false}>
                {activeVehicle.model3dUrl ? (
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

              <div className="absolute left-5 top-5 flex flex-wrap items-center gap-2 sm:left-8 sm:top-8">
                <span className="text-[8px] tracking-[0.16em] text-white sm:text-[9px]">
                  SELECTED COLLECTION / {String(activeCar + 1).padStart(2, "0")}
                </span>
                <span className="border border-white/35 bg-black/35 px-2.5 py-1.5 text-[8px] font-semibold tracking-[0.12em] text-white backdrop-blur-sm">
                  {activeVehicle.model3dUrl ? "TAMPILAN 3D" : "GALERI FOTO 2D"}
                </span>
              </div>

              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between sm:bottom-8 sm:left-8 sm:right-8">
                <div>
                  <p className="text-[9px] tracking-[0.25em] text-[#B49A68]">
                    {activeVehicle.brand}
                  </p>
                  <h3 className="mt-2 text-2xl font-medium tracking-[-0.04em] text-white sm:text-4xl md:text-5xl">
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
              className="pc-card-interactive flex flex-col justify-between border border-[#D2D0C6] p-5 sm:p-8 md:p-9"
            >
              <div>
                <SectionLabel>RINGKASAN KENDARAAN</SectionLabel>

                <p className="mt-6 text-[9px] tracking-[0.2em] text-[#747A73] sm:mt-10 sm:text-[10px]">
                  {activeVehicle.brand}
                </p>

                <h3 className="mt-2 text-2xl font-medium tracking-[-0.05em] sm:text-3xl md:text-4xl">
                  {activeVehicle.name}
                </h3>

                <p className="mt-2 text-[9px] tracking-[0.18em] text-[#747A73] sm:text-[10px]">
                  {activeVehicle.type}
                </p>

                <div className="mt-6 grid grid-cols-2 gap-4 border-y border-[#D2D0C6] py-5 sm:mt-10 sm:grid-cols-3 sm:gap-6 sm:py-7">
                  <div>
                    <p className="text-[9px] tracking-[0.18em] text-[#747A73]">
                      TAHUN
                    </p>
                    <p className="mt-2 text-base sm:text-lg">
                      {activeVehicle.year}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] tracking-[0.18em] text-[#747A73]">
                      KILOMETER
                    </p>
                    <p className="mt-2 text-base sm:text-lg">
                      {activeVehicle.mileage} km
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-[9px] tracking-[0.18em] text-[#747A73] sm:text-[10px]">TRANSMISI</p>
                    <p className="mt-2 text-base sm:text-lg">{activeVehicle.transmission}</p>
                  </div>
                </div>

                <p className="mt-6 text-[9px] tracking-[0.2em] text-[#747A73] sm:mt-8">
                  HARGA
                </p>

                <p className="mt-2 text-xl font-semibold tabular-nums sm:text-2xl">
                  {activeVehicle.price}
                </p>
              </div>

              <div className="mt-8 sm:mt-12">
                <div className="flex items-center justify-between border-t border-[#D2D0C6] pt-5 sm:pt-6">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={previousCar}
                      aria-label="Previous car"
                      className="pc-carousel-button"
                    >
                      <span className="rotate-180">
                        <ArrowIcon />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={nextCar}
                      aria-label="Next car"
                      className="pc-carousel-button"
                    >
                      <ArrowIcon />
                    </button>
                  </div>

                  <span className="text-[10px] tracking-[0.18em] text-[#747A73]">
                    {String(activeCar + 1).padStart(2, "0")}
                    <span className="mx-2 text-[#B49A68]">/</span>
                    {String(cars.length).padStart(2, "0")}
                  </span>
                </div>

                <a
                  href={`/shop/${activeVehicle.slug}`}
                  className="pc-button-motion pc-dark-button mt-5 w-full !px-4 !py-3 !text-[9px] sm:mt-7 sm:!px-6 sm:!py-4 sm:!text-[10px]"
                >
                  DISCOVER THIS VEHICLE <ArrowIcon diagonal />
                </a>
              </div>
            </motion.div>
          </div>
          ) : vehiclesLoading ? (
            <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr] lg:gap-8" aria-label="Loading featured vehicles" aria-busy="true">
              <div className="pc-skeleton pc-skeleton--light min-h-[300px] sm:min-h-[400px] md:min-h-[560px]" />
              <div className="space-y-5 border border-[#D2D0C6] p-5 sm:p-8">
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
            <div className="border border-[#D2D0C6] px-6 py-16 text-center">
              <p className="text-[9px] tracking-[.2em] text-[#B49A68]">KOLEKSI PRESTIGE CROWN</p>
              <h3 className="mt-4 text-2xl font-light">Koleksi pilihan sedang disiapkan.</h3>
              <p className="mt-3 text-sm text-[#747A73]">Visit the shop to explore the current inventory.</p>
              <Link href="/shop" className="pc-button-motion pc-dark-button mt-7">JELAJAHI KOLEKSI <ArrowIcon diagonal /></Link>
            </div>
          )}

          <div className="mt-7 flex flex-col justify-between gap-3 border-t border-[#D2D0C6] pt-5 sm:mt-9 sm:flex-row sm:items-center">
            <p className="max-w-xl text-[9px] leading-5 text-[#747A73] sm:text-[10px]">
              Vehicle details, specifications, pricing, and availability are subject to confirmation with our concierge.
            </p>

            <Link href="/shop" className="pc-text-link">
              LIHAT SEMUA KOLEKSI <ArrowIcon diagonal />
            </Link>
          </div>
        </div>
      </section>


      {/* THE EXPERIENCE */}
      <section id="experience" className="pc-dark-surface relative overflow-hidden px-5 py-16 sm:px-8 sm:py-24 lg:px-20 lg:py-28">
        <div className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full border border-white/[0.07]" />
        <div className="pointer-events-none absolute -right-8 -top-8 h-[290px] w-[290px] rounded-full border border-white/[0.07]" />
        <div className="relative mx-auto max-w-[1400px]">
          <div className="grid gap-8 border-b border-white/15 pb-9 lg:grid-cols-[1fr_.7fr] lg:items-end lg:pb-12">
            <div>
              <p className="pc-section-index !text-[#D1BC91]">THE PRESTIGE EXPERIENCE / 01—03</p>
              <h2 className="pc-editorial-title mt-6 text-white">
                Bukan sekadar menemukan mobil.
                <span className="block font-light italic text-[#D1BC91]">Menemukan yang tepat.</span>
              </h2>
            </div>
            <p className="max-w-md text-sm leading-7 text-white/55 lg:justify-self-end">
              Setiap perjalanan dimulai dari rasa ingin tahu. Kami menghadirkan informasi kendaraan yang jelas, ruang untuk mengeksplorasi, dan jalur komunikasi yang lebih personal.
            </p>
          </div>

          <div className="mt-8 grid gap-px bg-white/15 sm:grid-cols-3">
            {[
              { number: "01", title: "Discover", description: "Jelajahi kendaraan, spesifikasi, foto, dan detail yang tersedia." },
              { number: "02", title: "Explore", description: "Kenali karakter kendaraan melalui galeri dan pengalaman 3D pilihan." },
              { number: "03", title: "Connect", description: "Diskusikan pertanyaan dan jadwalkan langkah berikutnya bersama Concierge." },
            ].map((item) => (
              <article key={item.number} className="group min-h-[210px] bg-[#18211D] p-6 transition-colors duration-300 hover:bg-[#26372F] sm:p-8 lg:min-h-[250px] lg:p-10">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] tracking-[.2em] text-[#D1BC91]">{item.number} / JOURNEY</span>
                  <span className="text-white/25 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-[#D1BC91]">↗</span>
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
            <Link href="/services" className="pc-outline-button w-fit !border-white/30 !text-white hover:!border-[#B49A68] hover:!bg-[#B49A68] hover:!text-[#18211D]">
              KENALI EXPERIENCE KAMI <ArrowIcon diagonal />
            </Link>
          </div>
        </div>
      </section>

      {/* SHORTCUTS TO DEDICATED PAGES */}
      <section className="bg-[#F0EEE7] px-5 py-14 sm:px-8 sm:py-20 lg:px-20">
        <div className="mx-auto max-w-[1400px]">
          <div className="flex flex-col justify-between gap-5 border-b border-[#D2D0C6] pb-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-[9px] font-semibold tracking-[.24em] text-[#A98D5C]">EXPLORE PRESTIGE CROWN</p>
              <h2 className="mt-3 max-w-2xl text-3xl font-light tracking-[-.05em] text-[#252D28] sm:text-5xl">Lebih dekat dengan dunia Prestige Crown.</h2>
            </div>
            <p className="max-w-sm text-sm leading-6 text-[#747A73]">Informasi lengkap kami susun dalam halaman tersendiri agar lebih mudah dijelajahi.</p>
          </div>
          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { number: "01", title: "Collection", description: "Jelajahi seluruh kendaraan pilihan.", href: "/shop" },
              { number: "02", title: "Experience", description: "Kenali layanan dan pendampingan kami.", href: "/services" },
              { number: "03", title: "About Us", description: "Cerita, prinsip, dan identitas showroom.", href: "/about" },
              { number: "04", title: "Auction", description: "Lihat agenda dan informasi lelang.", href: "/auctions" },
            ].map((item) => (
              <Link key={item.number} href={item.href} className="group flex min-h-[170px] flex-col justify-between border border-[#D2D0C6] bg-white p-5 transition-colors duration-300 hover:border-[#A98D5C] sm:p-6">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] tracking-[.2em] text-[#A98D5C]">{item.number} / PRESTIGE CROWN</span>
                  <ArrowIcon diagonal />
                </div>
                <div>
                  <h3 className="text-2xl font-light tracking-[-.04em] text-[#252D28] transition-colors group-hover:text-[#9B7B3D]">{item.title}</h3>
                  <p className="mt-2 text-xs leading-5 text-[#747A73]">{item.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
      {/* FOOTER */}
      <footer className="bg-[#18211D] px-5 pb-6 pt-12 text-white sm:px-6 sm:pt-16 md:px-12 lg:px-20">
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
              <p className="pc-footer-heading">JELAJAHI</p>
              <div className="mt-6 flex flex-col gap-4 text-xs text-white/55">
                <a href="#home" className="pc-footer-link">Home</a>
                <Link href="/shop" className="pc-footer-link">Collection</Link>
                <Link href="/auctions" className="pc-footer-link">Auctions</Link>
                <Link href="/services" className="pc-footer-link">Services</Link>
                <Link href="/about" className="pc-footer-link">Our Story</Link>
                <Link href="/auctions/terms" className="pc-footer-link">Auction Terms</Link>
              </div>
            </div>

            <div>
              <p className="pc-footer-heading">KONTAK</p>
              <div className="mt-6 flex flex-col gap-4 text-xs text-white/55">
                <a href="#contact" className="pc-footer-link">Contact</a>
                <a href="mailto:hello@prestigecrown.com" className="pc-footer-link">
                  Email us
                </a>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 pt-7 text-[9px] tracking-[0.15em] text-white/35 md:flex-row">
            <p>© 2026 PRESTIGE CROWN. HAK CIPTA DILINDUNGI.</p>
            <p>PILIHAN KENDARAAN PRESTIGE CROWN.</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
