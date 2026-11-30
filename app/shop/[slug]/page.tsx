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
import VehicleModelViewer from "../../components/VehicleModelViewer";
type VehicleDetail = {
  slug: string;
  name: string;
  brand: string;
  category: string;
  year: number;
  power: string;
  price: number;
  priceLabel: string;
  condition: string;
  image: string;
  gallery: string[];
  mileage: string;
  transmission: string;
  description: string;
  exterior_color: string;
  wheel_design: string;
  interior_trim: string;
  model_3d_url: string;
  status: string;
};

const WISHLIST_KEY = "prestige-crown-wishlist";
const COMPARE_KEY = "prestige-crown-compare";
const UPDATE_EVENT = "prestige-crown-vehicles-updated";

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

function VehicleDetailContent() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [car, setCar] = useState<VehicleDetail | null>(null);
  const [vehicleLoading, setVehicleLoading] = useState(true);

  const [activeImage, setActiveImage] = useState(0);
  const [show3d, setShow3d] = useState(false);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [compare, setCompare] = useState<string[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function loadVehicle() {
      setVehicleLoading(true);
      setCar(null);
      setActiveImage(0);
      setShow3d(false);

      try {
        const response = await fetch("/api/vehicles", {
          method: "GET",
          cache: "no-store",
        });
        const result = await response.json();

        if (!response.ok || !result.success || !Array.isArray(result.data)) {
          throw new Error("Unable to load vehicle details.");
        }

        const vehicle = result.data.find(
          (item: Record<string, unknown>) => item.slug === slug
        );

        if (!vehicle) {
          if (active) setCar(null);
          return;
        }

        const image = typeof vehicle.image === "string" ? vehicle.image : "";
        const gallery = [
          image,
          vehicle.image_2,
          vehicle.image_3,
          vehicle.image_4,
        ].filter((value): value is string => typeof value === "string" && value.length > 0);

        const price = Number(vehicle.price || 0);

        if (active) {
          setCar({
            slug: String(vehicle.slug),
            name: String(vehicle.name || ""),
            brand: String(vehicle.brand || ""),
            category: String(vehicle.category || ""),
            year: Number(vehicle.year || 0),
            power: String(vehicle.power || "Not specified"),
            price,
            priceLabel: price > 0
              ? new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(price)
              : "Price on request",
            condition: "Pre-Owned",
            image,
            gallery,
            mileage: String(vehicle.mileage || "Not specified"),
            transmission: String(vehicle.transmission || "Not specified"),
            description: String(vehicle.description || ""),
            exterior_color: String(vehicle.exterior_color || "Not recorded"),
            wheel_design: String(vehicle.wheel_design || "Not recorded"),
            interior_trim: String(vehicle.interior_trim || "Not recorded"),
            model_3d_url: String(vehicle.model_3d_url || ""),
            status: String(vehicle.status || "unavailable"),
          });
          setShow3d(Boolean(vehicle.model_3d_url));
        }
      } catch {
        if (active) setCar(null);
      } finally {
        if (active) setVehicleLoading(false);
      }
    }

    if (slug) void loadVehicle();

    return () => {
      active = false;
    };
  }, [slug]);

  const gallery = useMemo(() => car?.gallery ?? [], [car]);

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
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset the gallery index when navigating to a different vehicle.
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
    setShow3d(false);
    setActiveImage((current) =>
      current === 0 ? gallery.length - 1 : current - 1
    );
  };

  const showNextImage = () => {
    setShow3d(false);
    setActiveImage((current) =>
      current === gallery.length - 1 ? 0 : current + 1
    );
  };

  if (vehicleLoading) {
    return (
      <main className="min-h-screen bg-[#f8f8f6] text-[#17191b]">
        <SiteHeader />
        <section className="mx-auto max-w-[1500px] space-y-5 px-5 pb-20 pt-36 md:px-12 lg:px-[7.5vw]">
          <div className="pc-skeleton h-3 w-28" />
          <div className="pc-skeleton h-10 w-2/3 max-w-xl" />
          <div className="pc-skeleton aspect-[16/8] w-full" />
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="pc-skeleton h-24" />
            <div className="pc-skeleton h-24" />
            <div className="pc-skeleton h-24" />
          </div>
        </section>
      </main>
    );
  }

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
    paint: car.exterior_color,
    wheel: car.wheel_design,
    interior: car.interior_trim,
  };

  return (
    <main className="min-h-screen overflow-hidden bg-white text-[#17191b]">
      <SiteHeader />

      {/* BREADCRUMB */}
      <div className="border-b border-[#e9e8e2] px-5 pb-3 pt-28 sm:pb-4 sm:pt-32 md:px-10 lg:px-14">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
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
      <section className="mx-auto max-w-[1440px] px-5 pb-10 pt-7 sm:px-8 sm:pb-12 lg:px-14">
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

            <h1 className="mt-4 text-[clamp(2.1rem,5vw,4.8rem)] font-light leading-[.98] tracking-[-.055em]">
              {car.name}
            </h1>

            <p className="mt-4 max-w-xl text-xs leading-6 text-[#858680] sm:text-[13px] sm:leading-7">
              {car.description}
            </p>
          </div>

          <div className="flex flex-col gap-4 border-t border-[#e6e5df] pt-5 lg:min-w-[280px] lg:border-0 lg:pt-0">
            <div>
              <p className="text-[9px] tracking-[.18em] text-[#858680]">
                EXCLUSIVE OFFERING
              </p>

              <p className="mt-2 text-xl font-light tracking-tight sm:text-2xl">
                {car.priceLabel}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href="#configure"
                className="flex min-h-12 flex-1 items-center justify-center bg-[#17191b] px-5 text-[9px] font-semibold tracking-[.15em] text-white transition hover:bg-[#a18a5c]"
              >
                VIEW RECORDED SPECS ↗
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
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-y border-[#e9e8e2] py-3">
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
          className="mt-6"
        >
          {car.model_3d_url && (
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShow3d(true)}
                  aria-pressed={show3d}
                  className={`min-h-10 border px-4 text-[8px] font-semibold tracking-[.15em] transition ${show3d ? "border-[#17191b] bg-[#17191b] text-white" : "border-[#dedbd4] text-[#555]"}`}
                >
                  INTERACTIVE 3D
                </button>
                <button
                  type="button"
                  onClick={() => { setShow3d(false); setActiveImage(0); }}
                  aria-pressed={!show3d}
                  className={`min-h-10 border px-4 text-[8px] font-semibold tracking-[.15em] transition ${!show3d ? "border-[#17191b] bg-[#17191b] text-white" : "border-[#dedbd4] text-[#555]"}`}
                >
                  PHOTOS
                </button>
              </div>
            )}
            <div className="group relative overflow-hidden bg-[#f0f0ed]">
              {show3d && car.model_3d_url ? (
                <div className="aspect-[4/3] max-h-[640px] w-full sm:aspect-[16/10]">
                  <VehicleModelViewer
                    modelUrl={car.model_3d_url}
                    imageUrl={gallery[0] || car.image}
                    alt={`${car.brand} ${car.name} interactive 3D model`}
                  />
                </div>
              ) : (
                <AnimatePresence mode="wait">
                  <motion.img
                    key={gallery[activeImage] || car.image}
                    src={gallery[activeImage] || car.image}
                    alt={`${car.brand} ${car.name}`}
                    initial={{ opacity: 0, scale: 1.025 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.015 }}
                    transition={{ duration: 0.45 }}
                    className="aspect-[4/3] max-h-[640px] w-full object-cover sm:aspect-[16/10]"
                  />
                </AnimatePresence>
              )}

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />

            <div className="absolute bottom-5 left-5 flex items-center gap-3 md:bottom-8 md:left-8">
              <span className="bg-white/90 px-4 py-3 text-[8px] font-semibold tracking-[.18em] backdrop-blur-md">
                {show3d ? "3D" : String(activeImage + 1).padStart(2, "0")}{" "}
                {!show3d && `/ ${String(gallery.length).padStart(2, "0")}`}
              </span>

              <span className="bg-[#17191b]/80 px-4 py-3 text-[8px] tracking-[.18em] text-white backdrop-blur-md">
                {show3d ? "INTERACTIVE MODEL" : "VEHICLE GALLERY"}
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
          <div className="mt-4 pc-horizontal-rail pc-horizontal-rail--thumbs">
            {gallery.map((image, index) => (
              <button
                key={`${image}-${index}`}
                type="button"
                onClick={() => { setShow3d(false); setActiveImage(index); }}
                aria-label={`View image ${index + 1}`}
                aria-pressed={!show3d && activeImage === index}
                className={`relative w-24 shrink-0 overflow-hidden bg-[#f0f0ed] transition md:w-32 ${
                  !show3d && activeImage === index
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
      <section className="border-y border-[#e7e6e1] bg-[#f8f8f6] px-5 py-10 sm:px-8 sm:py-14 lg:px-14 lg:py-16">
        <div className="mx-auto grid max-w-[1500px] gap-12 lg:grid-cols-[.8fr_1.2fr] lg:gap-20">
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65 }}
          >
            <SectionLabel>01 / VEHICLE OVERVIEW</SectionLabel>

            <h2 className="mt-4 max-w-md text-2xl font-light leading-tight tracking-[-.04em] sm:text-3xl lg:text-4xl">
              Designed to make every journey exceptional.
            </h2>

            <p className="mt-4 max-w-md text-xs leading-6 text-[#777873] sm:text-[13px] sm:leading-7">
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

      {/* RECORDED VEHICLE SPECIFICATIONS */}
      <section
        id="configure"
        className="scroll-mt-20 bg-[#f8f8f6] px-5 py-12 sm:px-8 sm:py-16 lg:px-14 lg:py-20"
      >
        <div className="mx-auto grid max-w-[1500px] gap-10 lg:grid-cols-[1fr_.8fr] lg:gap-16">
          <div>
            <SectionLabel>02 / RECORDED VEHICLE DETAILS</SectionLabel>
            <h2 className="mt-4 max-w-2xl text-2xl font-light tracking-[-.045em] sm:text-3xl lg:text-4xl">
              The vehicle as it is.
            </h2>
            <p className="mt-4 max-w-2xl text-xs leading-6 text-[#777873] sm:text-[13px] sm:leading-7">
              These specifications describe this individual pre-owned vehicle and are maintained by the PRESTIGE CROWN inventory team. They are not customisation options. Refer to the actual photographs and inspection information when assessing its condition.
            </p>

            <div className="mt-10 grid gap-3 sm:grid-cols-2">
              <div className="border-l-2 border-[#b49a62] bg-white px-4 py-4">
                <p className="text-[9px] tracking-[.16em] text-[#92928c]">EXTERIOR COLOUR</p>
                <p className="mt-3 text-base font-medium">{car.exterior_color}</p>
              </div>
              <div className="border-l-2 border-[#b49a62] bg-white px-4 py-4">
                <p className="text-[9px] tracking-[.16em] text-[#92928c]">WHEEL DESIGN</p>
                <p className="mt-3 text-base font-medium">{car.wheel_design}</p>
              </div>
              <div className="border-l-2 border-[#b49a62] bg-white px-4 py-4">
                <p className="text-[9px] tracking-[.16em] text-[#92928c]">INTERIOR TRIM</p>
                <p className="mt-3 text-base font-medium">{car.interior_trim}</p>
              </div>
              <div className="border-l-2 border-[#b49a62] bg-white px-4 py-4">
                <p className="text-[9px] tracking-[.16em] text-[#92928c]">MILEAGE</p>
                <p className="mt-3 text-base font-medium">{car.mileage}</p>
              </div>
            </div>
          </div>

          <aside className="h-fit border border-[#e4e3dd] bg-white p-5 sm:p-6 lg:sticky lg:top-24">
            <SectionLabel>PRESTIGE CROWN / VEHICLE RECORD</SectionLabel>
            <h3 className="mt-4 text-2xl font-light">{car.name}</h3>
            <p className="mt-2 text-[9px] tracking-[.16em] text-[#858680]">{car.brand} / {car.year}</p>
            <div className="mt-7 space-y-5 border-t border-[#e2e1dc] pt-6">
              <SpecItem label="EXTERIOR COLOUR" value={car.exterior_color} />
              <SpecItem label="WHEEL DESIGN" value={car.wheel_design} />
              <SpecItem label="INTERIOR TRIM" value={car.interior_trim} />
            </div>
            <p className="mt-6 text-[10px] leading-6 text-[#858680]">
              Ask our Concierge team about this vehicle&apos;s recorded specifications, availability, or inspection information.
            </p>
            <div className="mt-6">
              <VehicleConcierge
                vehicle={conciergeVehicle}
                configuration={selectedConfiguration}
                mode="enquiry"
              />
            </div>
          </aside>
        </div>
      </section>

      {/* ENQUIRY BANNER */}
      <section className="relative overflow-hidden bg-[#17191b] px-5 py-12 text-white sm:px-8 sm:py-16 lg:px-14 lg:py-20">
        <div className="pointer-events-none absolute -right-32 -top-32 h-[500px] w-[500px] rounded-full border border-white/[.06]" />
        <div className="pointer-events-none absolute -right-16 -top-16 h-[360px] w-[360px] rounded-full border border-white/[.06]" />

        <div className="relative mx-auto flex max-w-[1500px] flex-col justify-between gap-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <SectionLabel>03 / YOUR NEXT JOURNEY</SectionLabel>

            <h2 className="mt-4 text-2xl font-light leading-tight tracking-[-.04em] sm:text-3xl lg:text-4xl">
              Your next drive begins here.
            </h2>

            <p className="mt-5 max-w-lg text-sm leading-7 text-white/50">
              Connect with the PRESTIGE CROWN team to discuss this
              vehicle, review its recorded details, and ask about
              availability or inspection information.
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
            <span className="pc-skeleton inline-block h-3 w-36" />
          </p>
        </main>
      }
    >
      <VehicleDetailContent />
    </Suspense>
  );
}