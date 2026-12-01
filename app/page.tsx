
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

type HomeAuctionPreview = {
  id: string;
  status: "live" | "scheduled";
  start_at: string;
  end_at: string;
  starting_bid: number;
  current_bid: number;
  vehicle: {
    name: string;
    brand: string;
    year: number;
    image: string | null;
  };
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
      className={`flex items-center gap-3 ${dark ? "text-[#202723]" : "text-white"}`}
    >
      <span className="flex h-10 w-10 items-center justify-center border border-[#A64F3D] text-[#A64F3D]">
        <CrownMark />
      </span>
      <span className="leading-none">
        <span className="block text-[14px] font-semibold tracking-[0.22em]">
          PRESTIGE
        </span>
        <span className="mt-1.5 block text-[9px] tracking-[0.48em] text-[#A64F3D]">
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
        light ? "text-[#D18A75]" : "text-[#A64F3D]"
      }`}
    >
      <span className="h-px w-8 bg-[#A64F3D]" />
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
  const [auctionPreview, setAuctionPreview] = useState<HomeAuctionPreview | null>(null);
  const [auctionNow, setAuctionNow] = useState(0);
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

  useEffect(() => {
    let active = true;

    async function loadAuctionPreview() {
      try {
        const response = await fetch("/api/auctions", { cache: "no-store" });
        const result = await response.json();
        if (!active || !response.ok || !result.success || !Array.isArray(result.auctions)) return;

        const available = result.auctions.filter(
          (auction: HomeAuctionPreview) =>
            auction.status === "live" || auction.status === "scheduled"
        );
        const selected = available.find(
          (auction: HomeAuctionPreview) => auction.status === "live"
        ) ?? available[0] ?? null;

        setAuctionPreview(selected);
      } catch {
        if (active) setAuctionPreview(null);
      }
    }

    void loadAuctionPreview();
    const refresh = window.setInterval(() => void loadAuctionPreview(), 30000);
    return () => {
      active = false;
      window.clearInterval(refresh);
    };
  }, []);

  useEffect(() => {
    if (!auctionPreview) return;
    const clock = window.setInterval(() => setAuctionNow(Date.now()), 1000);
    return () => window.clearInterval(clock);
  }, [auctionPreview]);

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
    <main className="overflow-hidden bg-[#F4F2EC] text-[#151719]">
      <SiteHeader />

      {/* HERO */}
      <section
        id="home"
        ref={heroRef}
        aria-label="Showroom kendaraan Prestige Crown"
        className="relative h-[75svh] min-h-[520px] max-h-[950px] overflow-hidden bg-[#101315] sm:h-[85svh] md:h-screen"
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

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#0D0E11]/55 via-[#0D0E11]/15 to-transparent"
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10">
          <div className="mx-auto flex min-h-[320px] max-w-[1600px] flex-col justify-end px-5 pb-10 pt-24 sm:min-h-[390px] sm:px-8 sm:pb-14 md:px-12 lg:px-20">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 18, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: reduceMotion ? 0.01 : 0.72, delay: reduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-3xl"
            >
              <p className="mb-4 text-[9px] font-semibold tracking-[0.28em] text-[#E4D1A5] sm:text-[10px]">
                PILIHAN OTOMOTIF PRESTIGE CROWN
              </p>
              <h1 className="pc-display max-w-3xl text-5xl leading-[0.94] tracking-[-0.035em] text-[#FCFAF5] sm:text-6xl md:text-7xl lg:text-[88px]">
                Temukan mobil <span className="italic text-[#E4D1A5]">pilihan Anda.</span>
              </h1>
              <p className="mt-5 max-w-lg text-xs leading-6 text-white/85 sm:mt-6 sm:text-sm sm:leading-7">
                Koleksi mobil pilihan dengan informasi kendaraan yang jelas dan pendampingan langsung dari tim Prestige Crown.
              </p>
              <div className="pointer-events-auto mt-7 flex flex-wrap items-center gap-3 sm:mt-9 sm:gap-4">
                <Link href="/shop" className="pc-gold-button">
                  JELAJAHI KOLEKSI <ArrowIcon diagonal />
                </Link>
                <Link href="/auctions" className="pc-outline-button">
                  LIHAT LELANG <ArrowIcon />
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
      {/* BRAND MARQUEE */}
      <section className="overflow-hidden border-y border-white/10 bg-[#171C19] py-5 text-[#A64F3D]" aria-label="PRESTIGE CROWN brand statement">
        <div className="pc-marquee-track">
          <div className="pc-marquee gap-8 whitespace-nowrap text-[9px] font-medium tracking-[.28em] sm:gap-12 sm:text-[10px]">
            {Array.from({ length: 2 }).map((_, index) => (
              <span key={index} className="flex items-center gap-8 sm:gap-12" aria-hidden={index === 1}>
                <span>PRESTIGE CROWN</span><span aria-hidden="true">✦</span>
                <span>CURATED AUTOMOTIVE COLLECTION</span><span aria-hidden="true">✦</span>
                <span>THE COLLECTOR'S WORLD</span><span aria-hidden="true">✦</span>
                <span>SELECTED AUTOMOBILES</span><span aria-hidden="true">✦</span>
              </span>
            ))}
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
                <span className="font-light italic text-[#A64F3D]">karakter.</span>
              </h2>
            </div>

            <p className="max-w-xs text-xs leading-6 text-[#68716B] sm:text-sm sm:leading-7">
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
              className="pc-card-interactive relative min-h-[300px] overflow-hidden bg-[#E2DED3] sm:min-h-[400px] md:min-h-[560px]"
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
                  <p className="text-[9px] tracking-[0.25em] text-[#A64F3D]">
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
              className="pc-card-interactive flex flex-col justify-between border border-[#C9C5BA] p-5 sm:p-8 md:p-9"
            >
              <div>
                <SectionLabel>RINGKASAN KENDARAAN</SectionLabel>

                <p className="mt-6 text-[9px] tracking-[0.2em] text-[#68716B] sm:mt-10 sm:text-[10px]">
                  {activeVehicle.brand}
                </p>

                <h3 className="mt-2 text-2xl font-medium tracking-[-0.05em] sm:text-3xl md:text-4xl">
                  {activeVehicle.name}
                </h3>

                <p className="mt-2 text-[9px] tracking-[0.18em] text-[#68716B] sm:text-[10px]">
                  {activeVehicle.type}
                </p>

                <div className="mt-6 grid grid-cols-2 gap-4 border-y border-[#C9C5BA] py-5 sm:mt-10 sm:grid-cols-3 sm:gap-6 sm:py-7">
                  <div>
                    <p className="text-[9px] tracking-[0.18em] text-[#68716B]">
                      TAHUN
                    </p>
                    <p className="mt-2 text-base sm:text-lg">
                      {activeVehicle.year}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] tracking-[0.18em] text-[#68716B]">
                      KILOMETER
                    </p>
                    <p className="mt-2 text-base sm:text-lg">
                      {activeVehicle.mileage} km
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-[9px] tracking-[0.18em] text-[#68716B] sm:text-[10px]">TRANSMISI</p>
                    <p className="mt-2 text-base sm:text-lg">{activeVehicle.transmission}</p>
                  </div>
                </div>

                <p className="mt-6 text-[9px] tracking-[0.2em] text-[#68716B] sm:mt-8">
                  HARGA
                </p>

                <p className="mt-2 text-xl font-semibold tabular-nums sm:text-2xl">
                  {activeVehicle.price}
                </p>
              </div>

              <div className="mt-8 sm:mt-12">
                <div className="flex items-center justify-between border-t border-[#C9C5BA] pt-5 sm:pt-6">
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

                  <span className="text-[10px] tracking-[0.18em] text-[#68716B]">
                    {String(activeCar + 1).padStart(2, "0")}
                    <span className="mx-2 text-[#A64F3D]">/</span>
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
              <div className="space-y-5 border border-[#C9C5BA] p-5 sm:p-8">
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
            <div className="border border-[#C9C5BA] px-6 py-16 text-center">
              <p className="text-[9px] tracking-[.2em] text-[#A64F3D]">KOLEKSI PRESTIGE CROWN</p>
              <h3 className="mt-4 text-2xl font-light">Koleksi pilihan sedang disiapkan.</h3>
              <p className="mt-3 text-sm text-[#68716B]">Visit the shop to explore the current inventory.</p>
              <Link href="/shop" className="pc-button-motion pc-dark-button mt-7">JELAJAHI KOLEKSI <ArrowIcon diagonal /></Link>
            </div>
          )}

          <div className="mt-7 flex flex-col justify-between gap-3 border-t border-[#C9C5BA] pt-5 sm:mt-9 sm:flex-row sm:items-center">
            <p className="max-w-xl text-[9px] leading-5 text-[#68716B] sm:text-[10px]">
              Vehicle details, specifications, pricing, and availability are subject to confirmation with our concierge.
            </p>

            <Link href="/shop" className="pc-text-link">
              LIHAT SEMUA KOLEKSI <ArrowIcon diagonal />
            </Link>
          </div>
        </div>
      </section>

      {/* COLLECTOR'S DOSSIER / ABOUT */}
      <section
        id="about"
        className="relative overflow-hidden bg-[#E8E3D7] px-5 py-16 text-[#202723] sm:px-8 sm:py-24 md:px-12 md:py-32 lg:px-20"
      >
        <div className="pointer-events-none absolute right-[-5rem] top-[-7rem] select-none font-serif text-[18rem] leading-none text-[#263B32]/[0.045] sm:text-[26rem]">C</div>
        <div className="relative mx-auto grid max-w-[1400px] gap-10 md:grid-cols-[0.62fr_1.38fr] md:gap-16">
          <div className="flex flex-col justify-between gap-8">
            <div>
              <SectionLabel>THE COLLECTOR'S DOSSIER</SectionLabel>
              <p className="mt-6 max-w-[220px] text-[10px] font-semibold leading-5 tracking-[0.2em] text-[#68716B]">
                PRESTIGE CROWN / EST. FOR THE DISCERNING
              </p>
            </div>
            <div className="hidden border-t border-[#202723]/20 pt-4 md:block">
              <p className="text-[9px] tracking-[0.2em] text-[#68716B]">OUR POINT OF VIEW</p>
              <p className="mt-2 font-serif text-2xl italic text-[#263B32]">Considered. Collected. Driven.</p>
            </div>
          </div>
          <div>
            <p className="mb-5 text-[10px] font-semibold tracking-[0.22em] text-[#A64F3D]">A MORE CONSIDERED AUTOMOTIVE WORLD</p>
            <h2 className="max-w-5xl text-[2.5rem] font-medium leading-[0.98] tracking-[-0.065em] sm:text-5xl md:text-7xl lg:text-[5.6rem]">
              Bukan sekadar
              <br />
              <span className="font-light italic text-[#A64F3D]">memilih kendaraan.</span>
            </h2>
            <div className="mt-8 grid gap-7 border-t border-[#202723]/20 pt-6 sm:mt-10 sm:grid-cols-[1fr_auto] sm:items-end">
              <p className="max-w-xl text-sm leading-7 text-[#58615B] sm:text-base sm:leading-8">
                Prestige Crown menghadirkan ruang kurasi otomotif untuk menemukan kendaraan dengan karakter, informasi yang transparan, dan pengalaman pendampingan yang lebih terarah. Setiap pilihan layak dikenal lebih dekat sebelum menjadi bagian dari perjalanan Anda.
              </p>
              <Link href="/about" className="pc-text-link whitespace-nowrap">
                KENALI PRESTIGE CROWN <ArrowIcon diagonal />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* LIVE AUCTION PREVIEW */}
      <section className="bg-[#171C19] px-5 py-16 text-[#F5F2E9] sm:px-8 sm:py-20 md:px-12 lg:px-20">
        <div className="mx-auto max-w-[1400px]">
          <div className="flex flex-col justify-between gap-5 border-b border-white/10 pb-7 sm:flex-row sm:items-end">
            <div>
              <h2 className="pc-display max-w-2xl text-4xl leading-[1.02] tracking-[-0.03em] sm:text-5xl md:text-6xl">
                Agenda lelang
                <span className="text-[#A64F3D]"> Prestige Crown.</span>
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-6 text-white/60">
                Periksa kendaraan, waktu penawaran, dan riwayat lelang sebelum mengikuti sesi.
              </p>
            </div>
            <Link href="/auctions" className="pc-text-link text-[#D18A75]">
              LIHAT SEMUA LELANG <ArrowIcon diagonal />
            </Link>
          </div>

          {auctionPreview ? (
            <div className="mt-8 grid overflow-hidden border border-white/10 md:grid-cols-[1.1fr_0.9fr]">
              <Link href={"/auctions/" + auctionPreview.id} className="group relative block min-h-[250px] overflow-hidden bg-[#263B32] sm:min-h-[360px]">
                {auctionPreview.vehicle.image ? (
                  <img
                    src={auctionPreview.vehicle.image}
                    alt={auctionPreview.vehicle.name}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.025]"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-sm tracking-[0.2em] text-white/45">
                    PRESTIGE CROWN
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/10" />
                <div className="absolute bottom-6 left-6 right-6 sm:bottom-8 sm:left-8">
                  <span className="inline-flex border border-white/30 bg-black/30 px-3 py-2 text-[9px] font-semibold tracking-[0.15em] text-white backdrop-blur-sm">
                    {auctionPreview.status === "live" ? "LELANG BERLANGSUNG" : "LELANG MENDATANG"}
                  </span>
                  <h3 className="mt-4 text-3xl font-medium text-white sm:text-4xl">
                    {auctionPreview.vehicle.name}
                  </h3>
                  <p className="mt-2 text-xs tracking-[0.14em] text-white/70">
                    {auctionPreview.vehicle.brand} / {auctionPreview.vehicle.year}
                  </p>
                </div>
              </Link>

              <div className="flex flex-col justify-between bg-[#263B32] p-6 sm:p-9">
                <div>
                  <p className="text-[9px] font-semibold tracking-[0.2em] text-[#A64F3D]">
                    {auctionPreview.status === "live" ? "WAKTU TERSISA" : "DIMULAI DALAM"}
                  </p>
                  <div className="mt-4 grid grid-cols-4 gap-2" aria-live="off">
                    {(() => {
                      const target = new Date(
                        auctionPreview.status === "live" ? auctionPreview.end_at : auctionPreview.start_at
                      ).getTime();
                      const remaining = auctionNow > 0 ? Math.max(0, target - auctionNow) : 0;
                      const units = [
                        { label: "HARI", value: Math.floor(remaining / 86400000) },
                        { label: "JAM", value: Math.floor((remaining % 86400000) / 3600000) },
                        { label: "MENIT", value: Math.floor((remaining % 3600000) / 60000) },
                        { label: "DETIK", value: Math.floor((remaining % 60000) / 1000) },
                      ];
                      return units.map((unit) => (
                        <div key={unit.label} className="border border-white/10 px-2 py-3 text-center">
                          <p className="text-xl font-medium tabular-nums text-white sm:text-2xl">
                            {auctionNow > 0 ? String(unit.value).padStart(2, "0") : "—"}
                          </p>
                          <p className="mt-1 text-[8px] tracking-[0.12em] text-white/45">{unit.label}</p>
                        </div>
                      ));
                    })()}
                  </div>

                  <div className="mt-8 border-t border-white/10 pt-6">
                    <p className="text-[9px] tracking-[0.16em] text-white/45">
                      {auctionPreview.current_bid > auctionPreview.starting_bid ? "PENAWARAN TERTINGGI" : "HARGA PEMBUKA"}
                    </p>
                    <p className="mt-2 text-2xl font-semibold tabular-nums text-[#D18A75] sm:text-3xl">
                      {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(
                        auctionPreview.current_bid || auctionPreview.starting_bid
                      )}
                    </p>
                  </div>
                </div>

                <Link href={"/auctions/" + auctionPreview.id} className="pc-gold-button mt-8 w-full">
                  LIHAT LOT LELANG <ArrowIcon diagonal />
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-8 flex flex-col justify-between gap-6 border border-white/10 p-7 sm:flex-row sm:items-center sm:p-9">
              <div>
                <h3 className="text-2xl font-medium">Belum ada sesi lelang aktif.</h3>
                <p className="mt-2 max-w-lg text-sm leading-6 text-white/55">
                  Jadwal berikutnya akan ditampilkan di halaman lelang setelah diterbitkan.
                </p>
              </div>
              <Link href="/auctions" className="pc-outline-button w-fit">
                BUKA HALAMAN LELANG <ArrowIcon diagonal />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* LAYANAN SHOWROOM */}
      <section
        id="experience"
        className="overflow-hidden bg-[#263B32] px-5 py-16 text-white sm:px-6 sm:py-24 md:px-12 md:py-32 lg:px-20"
      >
        <div className="mx-auto max-w-[1400px]">
          <div className="grid items-center gap-9 md:grid-cols-[0.85fr_1.15fr] md:gap-16 lg:gap-24">
            <motion.div
              initial={{ opacity: 0, y: 35 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.8 }}
            >
              <SectionLabel light>LAYANAN SHOWROOM</SectionLabel>

              <p className="mt-7 text-[9px] tracking-[0.28em] text-[#A64F3D] sm:mt-10">
                LEBIH DARI PEMBELIAN
              </p>

              <h2 className="mt-4 text-3xl font-medium leading-[1.08] tracking-[-0.06em] sm:text-4xl md:text-6xl">
                Pendampingan
                <br />
                sejak awal
                <br />
                <span className="font-light italic text-[#A64F3D]">
                  hingga serah terima.
                </span>
              </h2>

              <p className="mt-6 max-w-md text-xs leading-6 text-white/55 sm:mt-8 sm:text-sm sm:leading-7">
                Tim kami membantu menjawab pertanyaan, mengatur kunjungan, dan memberikan informasi yang diperlukan sebelum Anda menentukan pilihan.
              </p>

              <a
                href="#contact"
                className="pc-gold-button mt-7 w-fit !px-4 !py-3 !text-[9px] sm:mt-10 sm:!px-6 sm:!py-4 sm:!text-[10px]"
              >
                LIHAT LAYANAN <ArrowIcon diagonal />
              </a>
            </motion.div>

            <div className="grid grid-cols-2 gap-3 sm:gap-5">
              <motion.div
                initial={{ opacity: 0, y: 35 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8 }}
                className="group relative col-span-2 aspect-[16/8] overflow-hidden bg-[#22252C]"
              >
                <div
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-1000 group-hover:scale-105"
                  style={{
                    backgroundImage:
                      "url('https://images.unsplash.com/photo-1493238792000-8113da705763?auto=format&fit=crop&w=1400&q=85')",
                  }}
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 35 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, delay: 0.12 }}
                className="group relative aspect-square overflow-hidden bg-[#22252C]"
              >
                <div
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-1000 group-hover:scale-110"
                  style={{
                    backgroundImage:
                      "url('https://images.unsplash.com/photo-1507136566006-cfc505b114fc?auto=format&fit=crop&w=900&q=85')",
                  }}
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 35 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, delay: 0.24 }}
                className="flex aspect-square flex-col justify-between border border-[#A64F3D]/40 p-4 transition-colors duration-500 hover:bg-[#A64F3D]/10 sm:p-7"
              >
                <CrownMark />

                <div>
                  <p className="text-base font-medium sm:text-xl">
                    Perhatian pada detail.
                  </p>
                  <p className="mt-2 text-[9px] leading-5 text-white/45 sm:mt-3 sm:text-[10px]">
                    Thoughtful service. Exceptional automobiles. A distinctive
                    experience.
                  </p>
                </div>
              </motion.div>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 border-t border-white/15 pt-7 sm:mt-20 sm:grid-cols-3 sm:pt-9">
            {[
              {
                number: "01",
                title: "PERSONAL APPROACH",
                description: "A more considered way to discover your next vehicle.",
              },
              {
                number: "02",
                title: "CURATED SELECTION",
                description: "Automobiles selected with attention to detail.",
              },
              {
                number: "03",
                title: "DEDICATED SUPPORT",
                description: "Guidance throughout your purchasing journey.",
              },
            ].map((item) => (
              <motion.div
                key={item.number}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                whileHover={reduceMotion ? undefined : { x: 5 }}
                transition={{ duration: 0.35 }}
                className="flex gap-4 border-b border-white/10 py-5 sm:border-b-0 sm:border-r sm:px-5 sm:first:pl-0 sm:last:border-r-0"
              >
                <span className="text-xl font-light text-[#A64F3D]">
                  {item.number}
                </span>
                <div>
                  <p className="text-[9px] font-semibold tracking-[0.18em]">
                    {item.title}
                  </p>
                  <p className="mt-2 max-w-[230px] text-[10px] leading-5 text-white/40">
                    {item.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* PENGALAMAN BERKENDARA */}
      <section
        id="driving-experience"
        className="bg-[#E8E3D7] px-5 py-16 sm:px-6 sm:py-24 md:px-12 md:py-32 lg:px-20"
      >
        <div className="mx-auto max-w-[1400px]">
          <div className="grid items-center gap-10 md:grid-cols-[1.15fr_0.85fr] md:gap-16 lg:gap-24">
            <motion.div
              initial={{ opacity: 0, x: -35 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.9 }}
              className="relative md:sticky md:top-28 md:self-start"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-[#C9C5BA] sm:aspect-[5/4]">
                <motion.div
                  initial={{ scale: 1.12 }}
                  whileInView={{ scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 bg-cover bg-center"
                  style={{
                    backgroundImage:
                      "url('https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=2200&q=90')",
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent" />
                <div className="absolute bottom-5 left-5 text-[9px] tracking-[0.2em] text-white sm:bottom-8 sm:left-8">
                  SENI BERKENDARA
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-[8px] tracking-[0.2em] text-[#68716B] sm:mt-5 sm:text-[9px]">
                <span>MELAMPAUI BATAS PERJALANAN</span>
                <span>PRESTIGE CROWN / 002</span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 35 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.9 }}
            >
              <SectionLabel>PENGALAMAN BERKENDARA</SectionLabel>

              <p className="mt-7 text-[9px] tracking-[0.28em] text-[#A64F3D] sm:mt-10 sm:text-[10px]">
                PERFORMA / DESAIN / KARAKTER
              </p>

              <h2 className="mt-4 text-4xl font-semibold leading-[0.95] tracking-[-0.07em] sm:text-5xl md:text-6xl lg:text-7xl">
                Beyond
                <br />
                <span className="font-light italic text-[#A64F3D]">
                  expectation.
                </span>
              </h2>

              <p className="mt-6 max-w-md text-xs leading-6 text-[#68716B] sm:mt-8 sm:text-sm sm:leading-7">
                For those who see beyond the ordinary. Discover automobiles
                that bring together exceptional performance, distinctive
                design, and a character of their own. Every journey should
                feel like something worth remembering.
              </p>

              <a
                href="#collection"
                className="pc-button-motion pc-dark-button mt-7 w-fit !px-4 !py-3 !text-[9px] sm:mt-10 sm:!px-6 sm:!py-4 sm:!text-[10px]"
              >
                EXPLORE OUR COLLECTION <ArrowIcon diagonal />
              </a>

             <p className="mt-9 border-t border-[#C9C5BA] pt-5 text-[9px] leading-5 tracking-[0.15em] text-[#68716B] sm:mt-14 sm:pt-7">
  PANDANGAN YANG BERBEDA TENTANG OTOMOTIF
</p>
            </motion.div>
          </div>

          <div className="pc-bento-grid mt-14 sm:mt-20">
            {[
              {
                number: "01",
                title: "PERFORMA",
                description: "Rekayasa yang terasa dalam pengalaman berkendara.",
              },
              {
                number: "02",
                title: "KETELITIAN",
                description: "Perhatian pada detail desain dan penyelesaian.",
              },
              {
                number: "03",
                title: "KARAKTER",
                description: "Karakter kendaraan yang memberi pengalaman berbeda.",
              },
            ].map((item) => (
              <motion.div
                key={item.number}
                initial={{ opacity: 0, y: 25 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                whileHover={reduceMotion ? undefined : { y: -5 }}
                transition={{ duration: 0.35 }}
                className="pc-bento-card pc-card-interactive col-span-12 p-6 sm:col-span-4 sm:p-7"
              >
                <span className="text-2xl font-light text-[#A64F3D]">
                  {item.number}
                </span>

                <h3 className="mt-5 text-[10px] font-semibold tracking-[0.18em]">
                  {item.title}
                </h3>

                <p className="mt-3 max-w-[250px] text-xs leading-6 text-[#68716B]">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* BRAND IDENTITY */}
      <section className="relative overflow-hidden bg-[#F5F2E9] px-5 py-16 text-[#202723] sm:px-8 sm:py-24 md:px-12 md:py-28 lg:px-20">
        <div className="mx-auto max-w-[1400px]">
          <div className="grid gap-8 border-b border-[#202723]/20 pb-8 md:grid-cols-[0.8fr_1.2fr] md:items-end">
            <div>
              <SectionLabel>OUR IDENTITY</SectionLabel>
              <p className="mt-5 text-[10px] font-semibold tracking-[0.2em] text-[#68716B]">THE MEANING BEHIND THE CROWN</p>
            </div>
            <h2 className="pc-display max-w-4xl text-4xl leading-[0.98] tracking-[-0.04em] sm:text-5xl md:text-7xl">
              Dibangun dari apresiasi terhadap <span className="italic text-[#A64F3D]">karakter.</span>
            </h2>
          </div>
          <div className="grid gap-8 pt-8 sm:grid-cols-3 sm:gap-10 sm:pt-10">
            {[
              { number: "01", title: "THE CROWN", description: "Simbol standar, tanggung jawab, dan perhatian pada setiap detail pilihan." },
              { number: "02", title: "THE CURATION", description: "Koleksi yang disajikan dengan informasi kendaraan dan kondisi yang jelas." },
              { number: "03", title: "THE EXPERIENCE", description: "Pendekatan personal yang membantu pelanggan mengenal kendaraan sebelum mengambil keputusan." },
            ].map((item) => (
              <div key={item.number} className="border-t border-[#202723]/20 pt-4">
                <p className="text-[10px] font-semibold tracking-[0.18em] text-[#A64F3D]">{item.number} / {item.title}</p>
                <p className="mt-4 max-w-sm text-sm leading-7 text-[#68716B]">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section
        id="contact"
        className="relative overflow-hidden bg-[#263B32] px-5 py-16 sm:px-6 sm:py-20 md:px-12 md:py-32 lg:px-20"
      >
        <motion.div
          initial={{ opacity: 0, y: 35 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.9 }}
          className="mx-auto flex max-w-[1400px] flex-col justify-between gap-12 md:flex-row md:items-end"
        >
          <div>
            <p className="text-[9px] font-semibold tracking-[0.3em] text-white/55">
              HUBUNGI PRESTIGE CROWN
            </p>
            <h2 className="mt-5 text-3xl font-semibold leading-[1.05] tracking-[-0.06em] text-[#F5F2E9] sm:mt-7 sm:text-4xl md:text-7xl">
              Make your next
              <br />
              move remarkable.
            </h2>
          </div>

          <Link
            href="/contact"
            className="group inline-flex items-center justify-between gap-6 border-b border-white/45 pb-3 text-[9px] font-bold tracking-[0.16em] text-[#F5F2E9] transition-all hover:gap-8 sm:gap-10 sm:pb-4 sm:text-[10px] sm:tracking-[0.2em] sm:hover:gap-16"
          >
            HUBUNGI KAMI
            <span className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1">
              <ArrowIcon diagonal />
            </span>
          </Link>
        </motion.div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#171C19] px-5 pb-6 pt-12 text-white sm:px-6 sm:pt-16 md:px-12 lg:px-20">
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
