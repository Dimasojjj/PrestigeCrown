"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import SiteHeader from "../../components/SiteHeader";
import VehicleConcierge from "../../components/VehicleConcierge";
import { vehicles } from "../vehicles";

const WISHLIST_KEY = "prestige-crown-wishlist";
const COMPARE_KEY = "prestige-crown-compare";
const UPDATE_EVENT = "prestige-crown-vehicles-updated";

const paints = [
  {
    name: "Carrara White",
    hex: "#e9e8e3",
    description: "Elegant solid finish",
  },
  {
    name: "Jet Black",
    hex: "#17191b",
    description: "Deep metallic finish",
  },
  {
    name: "Guards Red",
    hex: "#9e2829",
    description: "Sport-inspired finish",
  },
  {
    name: "GT Silver",
    hex: "#aeb1b1",
    description: "Refined metallic finish",
  },
  {
    name: "Crown Gold",
    hex: "#b49a62",
    description: "Exclusive premium finish",
  },
];

const wheels = [
  {
    name: "Sport Design",
    detail: "Dynamic multi-spoke appearance",
  },
  {
    name: "Classic Multi-Spoke",
    detail: "Timeless luxury styling",
  },
  {
    name: "Performance Black",
    detail: "Dark performance-inspired finish",
  },
];

const interiors = [
  {
    name: "Black Leather",
    detail: "Classic and understated",
  },
  {
    name: "Cognac Brown",
    detail: "Warm premium character",
  },
  {
    name: "Ivory",
    detail: "Light and sophisticated atmosphere",
  },
];

type Paint = (typeof paints)[number];
type Wheel = (typeof wheels)[number];
type Interior = (typeof interiors)[number];

function readStoredList(key: string): string[] {
  try {
    const value = localStorage.getItem(key);
    const parsed = value ? JSON.parse(value) : [];

    return Array.isArray(parsed)
      ? parsed.filter(
          (item): item is string => typeof item === "string"
        )
      : [];
  } catch {
    return [];
  }
}

function saveVehicleLists(
  wishlist: string[],
  compare: string[]
) {
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
  localStorage.setItem(COMPARE_KEY, JSON.stringify(compare));

  window.dispatchEvent(new Event(UPDATE_EVENT));
}

function SectionLabel({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <p className="text-[9px] font-semibold uppercase tracking-[.25em] text-[#a18a5c]">
      {children}
    </p>
  );
}

function ArrowIcon({
  direction = "right",
}: {
  direction?: "right" | "left" | "diagonal";
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-5 w-5"
      aria-hidden="true"
    >
      {direction === "left" ? (
        <path
          d="M20 12H4m7-7-7 7 7 7"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : direction === "diagonal" ? (
        <path
          d="M7 17 17 7M7 7h10v10"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M4 12h16m-7-7 7 7-7 7"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

function HeartIcon({ filled = false }: { filled?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      className="h-[19px] w-[19px]"
      aria-hidden="true"
    >
      <path
        d="M20.8 8.8c0 4.2-8.8 10-8.8 10s-8.8-5.8-8.8-10A4.7 4.7 0 0 1 12 6.2a4.7 4.7 0 0 1 8.8 2.6Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CompareIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-[19px] w-[19px]"
      aria-hidden="true"
    >
      <path
        d="M8 4 4 8l4 4M4 8h12a4 4 0 0 1 4 4v1M16 20l4-4-4-4m4 4H8a4 4 0 0 1-4-4v-1"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SpecItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="border-b border-[#e6e5df] py-5">
      <p className="text-[9px] font-semibold tracking-[.16em] text-[#92928c]">
        {label}
      </p>
      <p className="mt-2 text-sm font-medium text-[#222426]">
        {value || "Information unavailable"}
      </p>
    </div>
  );
}

function OptionHeading({
  step,
  title,
  subtitle,
}: {
  step: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#e2e1dc] pb-4">
      <div>
        <p className="text-[9px] tracking-[.17em] text-[#a18a5c]">
          {step}
        </p>
        <h3 className="mt-2 text-xl font-light">{title}</h3>
      </div>
      <span className="text-[8px] tracking-[.15em] text-[#92928c]">
        {subtitle}
      </span>
    </div>
  );
}

function VehicleDetailContent() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const car = useMemo(
    () => vehicles.find((item) => item.slug === slug),
    [slug]
  );

  const [paint, setPaint] = useState<Paint>(paints[0]);
  const [wheel, setWheel] = useState<Wheel>(wheels[0]);
  const [interior, setInterior] = useState<Interior>(interiors[0]);

  const [activeImage, setActiveImage] = useState(0);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [compare, setCompare] = useState<string[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [notice, setNotice] = useState("");

  const gallery = useMemo(() => {
    if (!car) return [];

    const additionalImages = (
      car as typeof car & { gallery?: string[] }
    ).gallery;

    return Array.from(
      new Set(
        [car.image, ...(additionalImages || [])].filter(
          (image): image is string => Boolean(image)
        )
      )
    );
  }, [car]);

  useEffect(() => {
    const updateStorage = () => {
      setWishlist(readStoredList(WISHLIST_KEY));
      setCompare(readStoredList(COMPARE_KEY));
      setStorageReady(true);
    };

    updateStorage();

    window.addEventListener("storage", updateStorage);
    window.addEventListener(UPDATE_EVENT, updateStorage);

    return () => {
      window.removeEventListener("storage", updateStorage);
      window.removeEventListener(UPDATE_EVENT, updateStorage);
    };
  }, []);

  useEffect(() => {
    setActiveImage(0);
  }, [slug]);

  const isFavorite = Boolean(car && wishlist.includes(car.slug));
  const isCompared = Boolean(car && compare.includes(car.slug));

  const toggleWishlist = useCallback(() => {
    if (!car) return;

    const updated = isFavorite
      ? wishlist.filter((item) => item !== car.slug)
      : [...wishlist, car.slug];

    setWishlist(updated);
    saveVehicleLists(updated, compare);

    setNotice(
      isFavorite
        ? "Removed from your wishlist."
        : "Added to your wishlist."
    );
  }, [car, isFavorite, wishlist, compare]);

  const toggleCompare = useCallback(() => {
    if (!car) return;

    if (isCompared) {
      const updated = compare.filter((item) => item !== car.slug);

      setCompare(updated);
      saveVehicleLists(wishlist, updated);
      setNotice("Vehicle removed from comparison.");
      return;
    }

    if (compare.length >= 3) {
      setNotice("You can compare up to 3 vehicles at a time.");
      return;
    }

    const updated = [...compare, car.slug];

    setCompare(updated);
    saveVehicleLists(wishlist, updated);
    setNotice("Vehicle added to comparison.");
  }, [car, compare, isCompared, wishlist]);

  const showPreviousImage = () => {
    setActiveImage((current) =>
      current === 0 ? gallery.length - 1 : current - 1
    );
  };

  const showNextImage = () => {
    setActiveImage((current) =>
      current === gallery.length - 1 ? 0 : current + 1
    );
  };

  if (!car) {
    return (
      <main className="min-h-screen bg-[#f8f8f6] text-[#17191b]">
        <SiteHeader />

        <section className="flex min-h-[80vh] flex-col items-center justify-center px-6 text-center">
          <SectionLabel>PRESTIGE CROWN</SectionLabel>

          <h1 className="mt-5 text-4xl font-light tracking-tight">
            Vehicle not found.
          </h1>

          <p className="mt-4 max-w-sm text-sm leading-7 text-[#777873]">
            The vehicle you are looking for may no longer be available
            in our collection.
          </p>

          <Link
            href="/shop"
            className="mt-8 bg-[#17191b] px-8 py-4 text-[9px] font-semibold tracking-[.17em] text-white transition hover:bg-[#a18a5c]"
          >
            BACK TO COLLECTION
          </Link>
        </section>
      </main>
    );
  }

  const conciergeVehicle = {
    slug: car.slug,
    name: car.name,
  };

  const selectedConfiguration = {
    paint: paint.name,
    wheel: wheel.name,
    interior: interior.name,
  };

  return (
    <main className="min-h-screen overflow-hidden bg-white text-[#17191b]">
      <SiteHeader />

      {/* BREADCRUMB */}
      <div className="border-b border-[#e9e8e2] px-5 pb-4 pt-32 md:px-12 md:pt-36 lg:px-[7.5vw]">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-[9px] font-semibold tracking-[.15em] text-[#858680]">
            <Link href="/" className="transition hover:text-[#a18a5c]">
              HOME
            </Link>
            <span>/</span>
            <Link href="/shop" className="transition hover:text-[#a18a5c]">
              COLLECTION
            </Link>
            <span>/</span>
            <span className="max-w-[180px] truncate text-[#17191b]">
              {car.name}
            </span>
          </div>

          <span className="text-[8px] tracking-[.18em] text-[#a18a5c]">
            PRESTIGE CROWN / DRIVE YOUR PRESTIGE
          </span>
        </div>
      </div>

      {/* VEHICLE HERO */}
      <section className="mx-auto max-w-[1700px] px-5 pb-14 pt-10 md:px-12 md:pt-14 lg:px-[7.5vw]">
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="flex flex-col justify-between gap-7 lg:flex-row lg:items-end"
        >
          <div className="max-w-4xl">
            <div className="flex flex-wrap items-center gap-3">
              <SectionLabel>{car.brand}</SectionLabel>
              <span className="text-[#c9c7bd]">/</span>

              <span className="text-[9px] tracking-[.17em] text-[#858680]">
                {car.category.toUpperCase()}
              </span>

              <span className="text-[#c9c7bd]">/</span>

              <span
                className={`text-[8px] font-semibold tracking-[.14em] ${
                  car.condition === "New"
                    ? "text-[#718b70]"
                    : "text-[#a18a5c]"
                }`}
              >
                {car.condition.toUpperCase()}
              </span>
            </div>

            <h1 className="mt-5 text-[clamp(2.8rem,7vw,6.8rem)] font-light leading-[.92] tracking-[-.065em]">
              {car.name}
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-[#858680]">
              {car.description}
            </p>
          </div>

          <div className="flex flex-col gap-4 border-t border-[#e6e5df] pt-5 lg:min-w-[280px] lg:border-0 lg:pt-0">
            <div>
              <p className="text-[9px] tracking-[.18em] text-[#858680]">
                EXCLUSIVE OFFERING
              </p>

              <p className="mt-2 text-2xl font-light tracking-tight">
                {car.priceLabel}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href="#configure"
                className="flex min-h-12 flex-1 items-center justify-center bg-[#17191b] px-5 text-[9px] font-semibold tracking-[.15em] text-white transition hover:bg-[#a18a5c]"
              >
                CONFIGURE YOURS ↗
              </a>

              <VehicleConcierge
                vehicle={conciergeVehicle}
                configuration={selectedConfiguration}
                mode="enquiry"
              />
            </div>
          </div>
        </motion.div>

        {/* ACTION BUTTONS */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-y border-[#e9e8e2] py-4">
          <p className="text-[9px] tracking-[.2em] text-[#92928c]">
            YOUR VEHICLE / PERSONAL COLLECTION
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={toggleWishlist}
              disabled={!storageReady}
              className={`flex min-h-10 items-center gap-2 border px-4 text-[9px] font-semibold tracking-[.13em] transition ${
                isFavorite
                  ? "border-[#a18a5c] bg-[#f8f6f0] text-[#a18a5c]"
                  : "border-[#e2e1dc] text-[#555650] hover:border-[#a18a5c] hover:text-[#a18a5c]"
              }`}
            >
              <HeartIcon filled={isFavorite} />
              {isFavorite ? "SAVED TO WISHLIST" : "ADD TO WISHLIST"}
            </button>

            <button
              type="button"
              onClick={toggleCompare}
              disabled={!storageReady}
              className={`flex min-h-10 items-center gap-2 border px-4 text-[9px] font-semibold tracking-[.13em] transition ${
                isCompared
                  ? "border-[#a18a5c] bg-[#f8f6f0] text-[#a18a5c]"
                  : "border-[#e2e1dc] text-[#555650] hover:border-[#a18a5c] hover:text-[#a18a5c]"
              }`}
            >
              <CompareIcon />
              {isCompared ? "ADDED TO COMPARE" : "ADD TO COMPARE"}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {notice && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mt-3 flex items-center justify-between gap-3 border border-[#e5e0d3] bg-[#faf9f5] px-4 py-3"
            >
              <p className="text-[10px] text-[#777873]">{notice}</p>

              <button
                type="button"
                onClick={() => setNotice("")}
                aria-label="Dismiss notification"
                className="text-lg text-[#777873] hover:text-[#17191b]"
              >
                ×
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MAIN GALLERY */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.12 }}
          className="mt-8"
        >
          <div className="group relative overflow-hidden bg-[#f0f0ed]">
            <AnimatePresence mode="wait">
              <motion.img
                key={gallery[activeImage] || car.image}
                src={gallery[activeImage] || car.image}
                alt={`${car.brand} ${car.name}`}
                initial={{ opacity: 0, scale: 1.025 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.015 }}
                transition={{ duration: 0.45 }}
                className="aspect-[1.65/1] max-h-[760px] w-full object-cover"
              />
            </AnimatePresence>

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />

            <div className="absolute bottom-5 left-5 flex items-center gap-3 md:bottom-8 md:left-8">
              <span className="bg-white/90 px-4 py-3 text-[8px] font-semibold tracking-[.18em] backdrop-blur-md">
                {String(activeImage + 1).padStart(2, "0")} /{" "}
                {String(gallery.length).padStart(2, "0")}
              </span>

              <span className="bg-[#17191b]/80 px-4 py-3 text-[8px] tracking-[.18em] text-white backdrop-blur-md">
                VEHICLE GALLERY
              </span>
            </div>

            {gallery.length > 1 && (
              <div className="absolute bottom-5 right-5 flex gap-2 md:bottom-8 md:right-8">
                <button
                  type="button"
                  onClick={showPreviousImage}
                  aria-label="Previous image"
                  className="flex h-11 w-11 items-center justify-center border border-white/60 bg-black/30 text-white backdrop-blur-md transition hover:bg-white hover:text-[#17191b]"
                >
                  <ArrowIcon direction="left" />
                </button>

                <button
                  type="button"
                  onClick={showNextImage}
                  aria-label="Next image"
                  className="flex h-11 w-11 items-center justify-center border border-white/60 bg-black/30 text-white backdrop-blur-md transition hover:bg-white hover:text-[#17191b]"
                >
                  <ArrowIcon />
                </button>
              </div>
            )}
          </div>

          {/* THUMBNAILS */}
          <div className="mt-4 flex gap-3 overflow-x-auto pb-3">
            {gallery.map((image, index) => (
              <button
                key={`${image}-${index}`}
                type="button"
                onClick={() => setActiveImage(index)}
                aria-label={`View image ${index + 1}`}
                aria-pressed={activeImage === index}
                className={`relative w-24 shrink-0 overflow-hidden bg-[#f0f0ed] transition md:w-32 ${
                  activeImage === index
                    ? "ring-1 ring-[#a18a5c] ring-offset-2"
                    : "opacity-55 hover:opacity-100"
                }`}
              >
                <img
                  src={image}
                  alt={`${car.name} gallery ${index + 1}`}
                  className="aspect-[1.5/1] w-full object-cover"
                />
              </button>
            ))}
          </div>

          <p className="mt-2 text-[8px] tracking-[.12em] text-[#999991]">
            {gallery.length > 1
              ? "SELECT AN IMAGE OR USE THE ARROW BUTTONS TO EXPLORE"
              : "MAIN VEHICLE IMAGE — ADDITIONAL GALLERY PHOTOS CAN BE MANAGED LATER"}
          </p>
        </motion.div>
      </section>

      {/* VEHICLE OVERVIEW */}
      <section className="border-y border-[#e7e6e1] bg-[#f8f8f6] px-5 py-14 md:px-12 md:py-20 lg:px-[7.5vw]">
        <div className="mx-auto grid max-w-[1500px] gap-12 lg:grid-cols-[.8fr_1.2fr] lg:gap-20">
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65 }}
          >
            <SectionLabel>01 / VEHICLE OVERVIEW</SectionLabel>

            <h2 className="mt-5 max-w-md text-4xl font-light leading-tight tracking-[-.045em] md:text-5xl">
              Designed to make every journey exceptional.
            </h2>

            <p className="mt-6 max-w-md text-sm leading-8 text-[#777873]">
              {car.description}
            </p>

            <div className="mt-8 flex items-center gap-3">
              <span className="h-px w-10 bg-[#a18a5c]" />
              <span className="text-[9px] font-semibold tracking-[.18em] text-[#a18a5c]">
                DRIVE YOUR PRESTIGE
              </span>
            </div>
          </motion.div>

          <div className="grid grid-cols-2 gap-x-8 sm:grid-cols-3">
            <SpecItem label="MODEL YEAR" value={String(car.year)} />
            <SpecItem label="BRAND" value={car.brand} />
            <SpecItem label="CATEGORY" value={car.category} />
            <SpecItem label="POWER" value={car.power} />
            <SpecItem label="MILEAGE" value={car.mileage} />
            <SpecItem label="TRANSMISSION" value={car.transmission} />
            <SpecItem label="CONDITION" value={car.condition} />
            <SpecItem label="PRICE" value={car.priceLabel} />
            <SpecItem label="AVAILABILITY" value="Contact our team" />
          </div>
        </div>
      </section>

      {/* CONFIGURATOR */}
      <section
        id="configure"
        className="scroll-mt-24 px-5 py-16 md:px-12 md:py-24 lg:px-[7.5vw]"
      >
        <div className="mx-auto max-w-[1500px]">
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.65 }}
            className="max-w-2xl"
          >
            <SectionLabel>02 / PERSONAL CONFIGURATION</SectionLabel>

            <h2 className="mt-5 text-4xl font-light tracking-[-.05em] md:text-6xl">
              Make it uniquely yours.
            </h2>

            <p className="mt-5 text-sm leading-8 text-[#777873]">
              Explore a selection of exterior finishes, wheel designs,
              and interior materials. Create your preferred combination
              and send your configuration directly to our team.
            </p>
          </motion.div>

          <div className="mt-14 grid gap-12 lg:grid-cols-[1.15fr_.85fr] lg:gap-20">
            {/* CONFIGURATION OPTIONS */}
            <div className="space-y-12">
              {/* PAINT */}
              <div>
                <OptionHeading
                  step="STEP 01"
                  title="Exterior colour"
                  subtitle="SELECT YOUR FINISH"
                />

                <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {paints.map((option) => (
                    <button
                      key={option.name}
                      type="button"
                      onClick={() => setPaint(option)}
                      aria-pressed={paint.name === option.name}
                      className={`group flex items-center gap-3 border p-3 text-left transition ${
                        paint.name === option.name
                          ? "border-[#a18a5c] bg-[#faf9f5]"
                          : "border-[#e5e4df] hover:border-[#aaa89f]"
                      }`}
                    >
                      <span
                        className="h-10 w-10 shrink-0 rounded-full border border-black/10 shadow-sm"
                        style={{ backgroundColor: option.hex }}
                      />

                      <span className="min-w-0 flex-1">
                        <span className="block text-[10px] font-medium">
                          {option.name}
                        </span>
                        <span className="mt-1 block text-[8px] text-[#92928c]">
                          {option.description}
                        </span>
                      </span>

                      {paint.name === option.name && (
                        <span className="ml-auto text-xs text-[#a18a5c]">
                          ✓
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* WHEELS */}
              <div>
                <OptionHeading
                  step="STEP 02"
                  title="Wheel design"
                  subtitle="SELECT YOUR DESIGN"
                />

                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                  {wheels.map((option) => (
                    <button
                      key={option.name}
                      type="button"
                      onClick={() => setWheel(option)}
                      aria-pressed={wheel.name === option.name}
                      className={`min-h-28 border p-4 text-left transition ${
                        wheel.name === option.name
                          ? "border-[#17191b] bg-[#f7f6f2]"
                          : "border-[#e5e4df] hover:border-[#aaa89f]"
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-medium">
                          {option.name}
                        </span>

                        {wheel.name === option.name && (
                          <span className="text-[#a18a5c]">✓</span>
                        )}
                      </span>

                      <span className="mt-3 block text-[9px] leading-5 text-[#92928c]">
                        {option.detail}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* INTERIOR */}
              <div>
                <OptionHeading
                  step="STEP 03"
                  title="Interior selection"
                  subtitle="SELECT YOUR MATERIAL"
                />

                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                  {interiors.map((option) => (
                    <button
                      key={option.name}
                      type="button"
                      onClick={() => setInterior(option)}
                      aria-pressed={interior.name === option.name}
                      className={`min-h-28 border p-4 text-left transition ${
                        interior.name === option.name
                          ? "border-[#17191b] bg-[#f7f6f2]"
                          : "border-[#e5e4df] hover:border-[#aaa89f]"
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-medium">
                          {option.name}
                        </span>

                        {interior.name === option.name && (
                          <span className="text-[#a18a5c]">✓</span>
                        )}
                      </span>

                      <span className="mt-3 block text-[9px] leading-5 text-[#92928c]">
                        {option.detail}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* LIVE SUMMARY */}
            <aside className="h-fit border border-[#e4e3dd] bg-[#f8f8f6] lg:sticky lg:top-28">
              <div className="relative overflow-hidden bg-[#17191b] px-6 py-7 text-white md:px-8">
                <div className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full border border-white/10" />
                <div className="pointer-events-none absolute -right-5 -top-9 h-32 w-32 rounded-full border border-white/10" />

                <div className="relative">
                  <SectionLabel>YOUR CONFIGURATION</SectionLabel>

                  <h3 className="mt-4 text-2xl font-light tracking-tight">
                    {car.name}
                  </h3>

                  <p className="mt-2 text-[9px] tracking-[.16em] text-white/50">
                    {car.brand} / {car.year}
                  </p>
                </div>
              </div>

              <div className="p-6 md:p-8">
                <div className="flex items-center justify-between border-b border-[#e2e1dc] pb-5">
                  <span className="text-[9px] tracking-[.16em] text-[#858680]">
                    VEHICLE PRICE
                  </span>

                  <span className="text-sm font-medium">
                    {car.priceLabel}
                  </span>
                </div>

                <div className="space-y-6 py-7">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[8px] tracking-[.16em] text-[#92928c]">
                        EXTERIOR FINISH
                      </p>

                      <p className="mt-2 text-xs font-medium">
                        {paint.name}
                      </p>
                    </div>

                    <span
                      className="h-9 w-9 rounded-full border border-black/10 shadow-sm"
                      style={{ backgroundColor: paint.hex }}
                    />
                  </div>

                  <div>
                    <p className="text-[8px] tracking-[.16em] text-[#92928c]">
                      WHEEL DESIGN
                    </p>

                    <p className="mt-2 text-xs font-medium">
                      {wheel.name}
                    </p>
                  </div>

                  <div>
                    <p className="text-[8px] tracking-[.16em] text-[#92928c]">
                      INTERIOR MATERIAL
                    </p>

                    <p className="mt-2 text-xs font-medium">
                      {interior.name}
                    </p>
                  </div>
                </div>

                <div className="border-t border-[#e2e1dc] pt-6">
                  <p className="text-[9px] leading-6 text-[#858680]">
                    Your selections will be included in your configuration
                    request. Final specifications and availability will
                    be confirmed by our team.
                  </p>

                  <div className="mt-6">
                    <VehicleConcierge
                      vehicle={conciergeVehicle}
                      configuration={selectedConfiguration}
                      mode="both"
                    />
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* ENQUIRY BANNER */}
      <section className="relative overflow-hidden bg-[#17191b] px-5 py-16 text-white md:px-12 md:py-24 lg:px-[7.5vw]">
        <div className="pointer-events-none absolute -right-32 -top-32 h-[500px] w-[500px] rounded-full border border-white/[.06]" />
        <div className="pointer-events-none absolute -right-16 -top-16 h-[360px] w-[360px] rounded-full border border-white/[.06]" />

        <div className="relative mx-auto flex max-w-[1500px] flex-col justify-between gap-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <SectionLabel>04 / YOUR NEXT JOURNEY</SectionLabel>

            <h2 className="mt-5 text-4xl font-light leading-tight tracking-[-.045em] md:text-6xl">
              Your next drive begins here.
            </h2>

            <p className="mt-5 max-w-lg text-sm leading-7 text-white/50">
              Connect with the PRESTIGE CROWN team to discuss this
              vehicle, explore your configuration, and receive
              further information.
            </p>
          </div>

          <VehicleConcierge
            vehicle={conciergeVehicle}
            configuration={selectedConfiguration}
            mode="enquiry"
          />
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#111315] px-6 py-9 text-center">
        <p className="text-[10px] font-semibold tracking-[.25em] text-white">
          PRESTIGE CROWN
        </p>

        <p className="mt-3 text-[8px] tracking-[.2em] text-white/40">
          DRIVE YOUR PRESTIGE.
        </p>

        <div className="mx-auto mt-7 h-px max-w-32 bg-[#b49a62]/50" />

        <p className="mt-5 text-[8px] tracking-[.12em] text-white/30">
          © {new Date().getFullYear()} PRESTIGE CROWN. ALL RIGHTS RESERVED.
        </p>
      </footer>
    </main>
  );
}
export default function VehicleDetailPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#f8f8f6] text-[#17191b]">
          <p className="text-xs tracking-[0.2em] text-[#a18a5c]">
            LOADING VEHICLE...
          </p>
        </main>
      }
    >
      <VehicleDetailContent />
    </Suspense>
  );
}