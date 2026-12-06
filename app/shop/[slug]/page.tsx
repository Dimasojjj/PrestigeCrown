"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import SiteHeader from "../../components/SiteHeader";
import SiteFooter from "../../components/SiteFooter";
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
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function saveVehicleLists(wishlist: string[], compare: string[]) {
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
  localStorage.setItem(COMPARE_KEY, JSON.stringify(compare));
  window.dispatchEvent(new Event(UPDATE_EVENT));
}

function ArrowIcon({ direction = "right" }: { direction?: "right" | "left" | "diagonal" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
      {direction === "left" ? (
        <path
          d="M20 12H4m7-7-7 7 7 7"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : direction === "diagonal" ? (
        <path
          d="M7 17 17 7M7 7h10v10"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M4 12h16m-7-7 7 7-7 7"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

function HeartIcon({ filled = false }: { filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} className="h-4 w-4" aria-hidden="true">
      <path
        d="M20.8 8.8c0 4.2-8.8 10-8.8 10s-8.8-5.8-8.8-10A4.7 4.7 0 0 1 12 6.2a4.7 4.7 0 0 1 8.8 2.6Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CompareIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
      <path
        d="M8 4 4 8l4 4M4 8h12a4 4 0 0 1 4 4v1M16 20l4-4-4-4m4 4H8a4 4 0 0 1-4-4v-1"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function VehicleDetailContent() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const reduceMotion = useReducedMotion();

  const [car, setCar] = useState<VehicleDetail | null>(null);
  const [vehicleLoading, setVehicleLoading] = useState(true);

  const [activeImage, setActiveImage] = useState(0);
  // Photo-first by default; 3D is optional exploration.
  const [show3d, setShow3d] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [lightboxZoom, setLightboxZoom] = useState(1);
  const gallerySwipeStart = useRef<{ x: number; y: number } | null>(null);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [compare, setCompare] = useState<string[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [expandedSpec, setExpandedSpec] = useState("exterior");

  useEffect(() => {
    let active = true;

    async function loadVehicle() {
      setVehicleLoading(true);
      setCar(null);
      setActiveImage(0);
      setShow3d(false);

      try {
        const response = await fetch("/api/vehicles", { method: "GET", cache: "no-store" });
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
            power: String(vehicle.power || "Not recorded"),
            price,
            priceLabel:
              price > 0
                ? new Intl.NumberFormat("id-ID", {
                    style: "currency",
                    currency: "IDR",
                    maximumFractionDigits: 0,
                  }).format(price)
                : "Price on enquiry",
            condition: String(vehicle.condition || "Pre-Owned"),
            image,
            gallery,
            mileage: String(vehicle.mileage || "Not recorded"),
            transmission: String(vehicle.transmission || "Not recorded"),
            description: String(vehicle.description || ""),
            exterior_color: String(vehicle.exterior_color || "Not recorded"),
            wheel_design: String(vehicle.wheel_design || "Not recorded"),
            interior_trim: String(vehicle.interior_trim || "Not recorded"),
            model_3d_url: String(vehicle.model_3d_url || ""),
            status: String(vehicle.status || "unavailable"),
          });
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
    if (!galleryOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleGalleryKeys = (event: KeyboardEvent) => {
      if (event.key === "Escape") setGalleryOpen(false);
      if (event.key === "ArrowLeft" && gallery.length > 1) {
        event.preventDefault();
        setActiveImage((current) => (current === 0 ? gallery.length - 1 : current - 1));
        setLightboxZoom(1);
      }
      if (event.key === "ArrowRight" && gallery.length > 1) {
        event.preventDefault();
        setActiveImage((current) => (current + 1) % gallery.length);
        setLightboxZoom(1);
      }
    };

    window.addEventListener("keydown", handleGalleryKeys);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleGalleryKeys);
    };
  }, [galleryOpen, gallery.length]);

  const isFavorite = Boolean(car && wishlist.includes(car.slug));
  const isCompared = Boolean(car && compare.includes(car.slug));

  const toggleWishlist = useCallback(() => {
    if (!car) return;
    const updated = isFavorite
      ? wishlist.filter((item) => item !== car.slug)
      : [...wishlist, car.slug];
    setWishlist(updated);
    saveVehicleLists(updated, compare);
    setNotice(isFavorite ? "Removed from wishlist." : "Added to wishlist.");
  }, [car, isFavorite, wishlist, compare]);

  const toggleCompare = useCallback(() => {
    if (!car) return;
    if (isCompared) {
      const updated = compare.filter((item) => item !== car.slug);
      setCompare(updated);
      saveVehicleLists(wishlist, updated);
      setNotice("Removed from comparison.");
      return;
    }
    if (compare.length >= 3) {
      setNotice("You can compare up to 3 vehicles at a time.");
      return;
    }
    const updated = [...compare, car.slug];
    setCompare(updated);
    saveVehicleLists(wishlist, updated);
    setNotice("Added to comparison.");
  }, [car, compare, isCompared, wishlist]);

  const showPreviousImage = () => {
    setShow3d(false);
    setActiveImage((current) => (current === 0 ? gallery.length - 1 : current - 1));
  };

  const showNextImage = () => {
    setShow3d(false);
    setActiveImage((current) => (current === gallery.length - 1 ? 0 : current + 1));
  };

  const handleGalleryPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "touch" || (event.target as HTMLElement).closest("button")) return;
    gallerySwipeStart.current = { x: event.clientX, y: event.clientY };
  };

  const handleGalleryPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = gallerySwipeStart.current;
    gallerySwipeStart.current = null;
    if (!start || event.pointerType !== "touch" || show3d || gallery.length < 2) return;
    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.abs(deltaX) < 48 || Math.abs(deltaX) < Math.abs(deltaY) * 1.25) return;
    if (deltaX < 0) showNextImage();
    else showPreviousImage();
  };

  if (vehicleLoading) {
    return (
      <main className="min-h-screen bg-[#F4F3EE] text-[#111519]">
        <SiteHeader />
        <section className="mx-auto max-w-[1440px] space-y-6 px-4 pb-20 pt-28 sm:px-6 lg:px-10">
          <div className="pc-skeleton pc-skeleton--light h-4 w-40" />
          <div className="pc-skeleton pc-skeleton--light h-10 w-2/3 max-w-xl" />
          <div className="pc-skeleton pc-skeleton--light aspect-[16/8] w-full" />
        </section>
      </main>
    );
  }

  if (!car) {
    return (
      <main className="min-h-screen bg-[#F4F3EE] text-[#111519]">
        <SiteHeader />
        <section className="flex min-h-[75vh] flex-col items-center justify-center px-4 text-center">
          <h1 className="pc-display text-3xl font-bold text-[#111519] sm:text-4xl">
            Vehicle not found
          </h1>
          <p className="mt-3 max-w-md text-sm text-[#4E565E]">
            The vehicle you requested may have been sold or removed from the public Collection.
          </p>
          <Link href="/shop" className="pc-btn pc-btn-cobalt mt-6">
            Back to Collection
          </Link>
        </section>
        <SiteFooter />
      </main>
    );
  }

  const conciergeVehicle = { slug: car.slug, name: car.name };
  const isNew = car.condition.toLowerCase() === "new";

  return (
    <main className="min-h-screen bg-[#F4F3EE] text-[#111519]">
      <SiteHeader />

      {/* TOP BREADCRUMB & HEADER */}
      <section className="border-b border-[#111519]/12 bg-[#FFFFFF] px-4 pb-8 pt-24 sm:px-6 sm:pt-28 lg:px-10">
        <div className="mx-auto max-w-[1440px]">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#4E565E]">
            <Link href="/" className="hover:text-[#8B6E3F]">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/shop" className="hover:text-[#8B6E3F]">
              Collection
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-[#111519]">{car.name}</span>
          </nav>

          <div className="mt-5 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-sm font-semibold text-[#8B6E3F]">{car.brand}</span>
                <span className="rounded-[2px] bg-[#E6E4DD] px-2.5 py-0.5 text-xs font-semibold text-[#111519]">
                  {isNew ? "New" : "Pre-Owned"}
                </span>
                <span className="pc-numeric rounded-[2px] bg-[#E6E4DD] px-2.5 py-0.5 text-xs font-semibold text-[#111519]">
                  {car.year || "—"}
                </span>
              </div>
              <h1 className="pc-display mt-2 text-3xl font-bold text-[#111519] sm:text-4xl">
                {car.name}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div>
                <p className="text-xs font-medium text-[#4E565E]">Asking price</p>
                <p className="pc-numeric text-2xl font-bold text-[#111519] sm:text-3xl">
                  {car.priceLabel}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FULL-BLEED WIDESCREEN GALLERY STAGE */}
      <section id="vehicle-media" className="bg-[#11161C] px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <div className="mx-auto max-w-[1440px]">
          <div
            onPointerDown={handleGalleryPointerDown}
            onPointerUp={handleGalleryPointerUp}
            className="relative aspect-[16/9] min-h-[300px] max-h-[680px] w-full overflow-hidden rounded-[4px] border border-white/15 bg-[#1A2129]"
          >
              {show3d && car.model_3d_url ? (
                <VehicleModelViewer
                  modelUrl={car.model_3d_url}
                  imageUrl={car.image}
                  alt={`${car.brand} ${car.name} 3D model`}
                />
              ) : (
                <>
                  <img
                    src={gallery[activeImage] || car.image}
                    alt={`${car.brand} ${car.name} — view ${activeImage + 1}`}
                    className="h-full w-full object-cover"
                  />
                  {gallery.length > 1 && (
                    <div className="absolute inset-x-4 top-1/2 flex -translate-y-1/2 justify-between pointer-events-none">
                      <button
                        type="button"
                        onClick={showPreviousImage}
                        aria-label="Previous photo"
                        className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-[2px] border border-white/25 bg-[#11161C]/85 text-[#F7F7F4] hover:bg-[#8B6E3F]"
                      >
                        <ArrowIcon direction="left" />
                      </button>
                      <button
                        type="button"
                        onClick={showNextImage}
                        aria-label="Next photo"
                        className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-[2px] border border-white/25 bg-[#11161C]/85 text-[#F7F7F4] hover:bg-[#8B6E3F]"
                      >
                        <ArrowIcon direction="right" />
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setLightboxZoom(1);
                      setGalleryOpen(true);
                    }}
                    className="absolute bottom-4 right-4 min-h-10 rounded-[2px] border border-white/25 bg-[#11161C]/85 px-3.5 text-xs font-semibold text-[#F7F7F4] hover:bg-[#8B6E3F]"
                  >
                    Expand photo
                  </button>
                </>
              )}

              <div className="absolute left-4 top-4 flex gap-1 rounded-[2px] border border-white/20 bg-[#11161C]/90 p-1">
                <button
                  type="button"
                  onClick={() => setShow3d(false)}
                  aria-pressed={!show3d}
                  className={`min-h-9 rounded-[2px] px-3 text-xs font-semibold ${
                    !show3d ? "bg-[#F7F7F4] text-[#111519]" : "text-[#F7F7F4]"
                  }`}
                >
                  Photos ({gallery.length})
                </button>
                {car.model_3d_url && (
                  <button
                    type="button"
                    onClick={() => setShow3d(true)}
                    aria-pressed={show3d}
                    className={`min-h-9 rounded-[2px] px-3 text-xs font-semibold ${
                      show3d ? "bg-[#8B6E3F] text-[#F7F7F4]" : "text-[#F7F7F4]"
                    }`}
                  >
                    3D Reference
                  </button>
                )}
              </div>
            </div>

            {gallery.length > 1 && (
              <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
                {gallery.map((img, index) => (
                  <button
                    key={`${img}-${index}`}
                    type="button"
                    onClick={() => {
                      setShow3d(false);
                      setActiveImage(index);
                    }}
                    aria-label={`Select photo ${index + 1}`}
                    className={`h-16 w-24 shrink-0 overflow-hidden rounded-[2px] border-2 transition ${
                      !show3d && activeImage === index
                        ? "border-[#E0CCA0]"
                        : "border-transparent opacity-65 hover:opacity-100"
                    }`}
                  >
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
        </div>
      </section>

      {/* VEHICLE OWNERSHIP DOSSIER */}
      <section className="bg-[#F3F0E8] px-4 py-14 text-[#202527] sm:px-6 sm:py-20 lg:px-10">
        <div className="mx-auto grid max-w-[1440px] gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#8B6E3F]">
              Prestige Crown / Vehicle Archive
            </p>

            <h2 className="pc-display mt-4 text-3xl font-medium leading-[1.08] text-[#202527] sm:text-4xl">
              Vehicle
              <br />
              dossier<span className="text-[#C5A66A]">.</span>
            </h2>

            <p className="mt-6 max-w-lg text-sm leading-7 text-[#62696A]">
              {car.description ||
                "Explore the recorded vehicle details and contact our concierge team for further information."}
            </p>

            <div className="mt-8 border-y border-[#202527]/15">
              <div className="flex items-center justify-between gap-4 py-4">
                <span className="text-xs text-[#747B7B]">Model year</span>
                <span className="pc-numeric text-sm font-semibold">{car.year || "—"}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-[#202527]/10 py-4">
                <span className="text-xs text-[#747B7B]">Condition</span>
                <span className="text-sm font-semibold">{car.condition || "Pre-Owned"}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-[#202527]/10 py-4">
                <span className="text-xs text-[#747B7B]">Category</span>
                <span className="text-sm font-semibold">{car.category || "—"}</span>
              </div>
            </div>

            {storageReady && (
              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={toggleWishlist}
                  aria-pressed={isFavorite}
                  className={`flex min-h-12 items-center justify-center gap-2 border px-3 text-xs font-semibold transition-colors ${
                    isFavorite
                      ? "border-[#8B6E3F] bg-[#C5A66A]/15 text-[#765A30]"
                      : "border-[#202527]/20 text-[#202527] hover:border-[#8B6E3F]"
                  }`}
                >
                  <HeartIcon filled={isFavorite} />
                  <span>{isFavorite ? "Saved" : "Add to wishlist"}</span>
                </button>

                <button
                  type="button"
                  onClick={toggleCompare}
                  aria-pressed={isCompared}
                  className={`flex min-h-12 items-center justify-center gap-2 border px-3 text-xs font-semibold transition-colors ${
                    isCompared
                      ? "border-[#8B6E3F] bg-[#C5A66A]/15 text-[#765A30]"
                      : "border-[#202527]/20 text-[#202527] hover:border-[#8B6E3F]"
                  }`}
                >
                  <CompareIcon />
                  <span>{isCompared ? "In compare" : "Compare vehicle"}</span>
                </button>
              </div>
            )}

            {notice && (
              <p role="status" aria-live="polite" className="mt-3 text-xs font-medium text-[#765A30]">
                {notice}
              </p>
            )}

            <div className="mt-8 border-t border-[#202527]/15 pt-7">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8B6E3F]">
                Personal assistance
              </p>
              <h3 className="pc-display mt-2 text-2xl font-medium">
                Know the car better.
              </h3>
              <p className="mt-2 mb-5 text-sm leading-6 text-[#62696A]">
                Ask about availability, request additional details, or arrange a private viewing.
              </p>
              <VehicleConcierge vehicle={conciergeVehicle} mode="enquiry" />
            </div>
          </aside>

          <div className="min-w-0">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#202527]/20 pb-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#8B6E3F]">
                  Recorded vehicle information
                </p>
                <h3 className="pc-display mt-2 text-2xl font-medium sm:text-3xl">
                  Specifications &amp; details
                </h3>
              </div>
              <span className="text-[10px] uppercase tracking-[0.16em] text-[#747B7B]">
                {car.brand} / {car.year || "Year not recorded"}
              </span>
            </div>

            <div className="mt-2 divide-y divide-[#202527]/15">
              {[
                {
                  id: "performance",
                  number: "01",
                  title: "Performance",
                  rows: [
                    ["Power output", car.power],
                    ["Transmission", car.transmission],
                    ["Category", car.category],
                  ],
                  detail: "Vehicle performance and drivetrain information recorded in the showroom inventory.",
                },
                {
                  id: "exterior",
                  number: "02",
                  title: "Exterior & paintwork",
                  rows: [
                    ["Exterior finish", car.exterior_color],
                    ["Wheel design", car.wheel_design],
                  ],
                  detail: "Recorded exterior finish and wheel specification of the vehicle currently listed.",
                },
                {
                  id: "interior",
                  number: "03",
                  title: "Interior",
                  rows: [
                    ["Interior trim", car.interior_trim],
                  ],
                  detail: "Recorded cabin upholstery and interior trim information.",
                },
                {
                  id: "ownership",
                  number: "04",
                  title: "Usage & ownership",
                  rows: [
                    ["Odometer", car.mileage !== "Not recorded" ? `${car.mileage} km` : "Not recorded"],
                    ["Vehicle condition", car.condition],
                    ["Model year", String(car.year || "Not recorded")],
                  ],
                  detail: "Usage and listing information supplied in the vehicle inventory. Contact Concierge if you need further clarification.",
                },
              ].map((item) => {
                const open = expandedSpec === item.id;
                return (
                  <div key={item.id} className="py-5 sm:py-6">
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setExpandedSpec(open ? "" : item.id)}
                      className="flex min-h-12 w-full items-center gap-4 text-left"
                    >
                      <span className="pc-numeric w-7 shrink-0 text-xs text-[#9A8359]">
                        {item.number}
                      </span>
                      <span className="pc-display min-w-0 flex-1 text-xl font-medium sm:text-2xl">
                        {item.title}
                      </span>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#202527]/20 text-lg text-[#8B6E3F]">
                        {open ? "−" : "+"}
                      </span>
                    </button>

                    {open && (
                      <div className="ml-11 mt-4">
                        <dl className="divide-y divide-[#202527]/10 border-y border-[#202527]/10">
                          {item.rows.map(([label, value]) => (
                            <div key={label} className="flex flex-wrap justify-between gap-3 py-3">
                              <dt className="text-xs text-[#747B7B]">{label}</dt>
                              <dd className="text-right text-sm font-semibold text-[#202527]">
                                {value || "Not recorded"}
                              </dd>
                            </div>
                          ))}
                        </dl>
                        <p className="mt-4 max-w-xl text-xs leading-6 text-[#747B7B]">
                          {item.detail}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-10 border border-[#202527]/15 bg-[#E9E5DB] p-5 sm:p-7">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8B6E3F]">
                A considered purchase
              </p>
              <h3 className="pc-display mt-3 text-2xl font-medium sm:text-3xl">
                Every detail deserves a closer look.
              </h3>
              <p className="mt-3 max-w-xl text-sm leading-6 text-[#62696A]">
                Vehicle records provide a starting point. Our Concierge team can help clarify
                specifications and arrange a closer look before you make a decision.
              </p>
              <Link
                href="/contact"
                className="mt-6 inline-flex min-h-11 items-center border-b border-[#8B6E3F] pb-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#765A30] transition-colors hover:text-[#202527]"
              >
                Contact the showroom
                <span className="ml-3" aria-hidden="true">↗</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* LIGHTBOX */}
      <AnimatePresence>
        {galleryOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0.08 : 0.18 }}
            role="dialog"
            aria-modal="true"
            aria-label="Vehicle photo lightbox"
            className="fixed inset-0 z-[110] flex flex-col items-center justify-center bg-[#11161C]/95 p-4 text-[#F7F7F4]"
          >
            <div className="mb-4 flex w-full max-w-5xl items-center justify-between">
              <span className="pc-mono text-xs text-[#B5BEC7]">
                Photo {activeImage + 1} / {gallery.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLightboxZoom((z) => (z > 1 ? 1 : 1.75))}
                  className="min-h-11 rounded-[2px] border border-white/25 px-3 text-xs font-semibold"
                >
                  {lightboxZoom > 1 ? "Reset zoom" : "Zoom"}
                </button>
                <button
                  type="button"
                  onClick={() => setGalleryOpen(false)}
                  aria-label="Close lightbox"
                  className="flex h-11 w-11 items-center justify-center rounded-[2px] border border-white/25 text-lg"
                >
                  ×
                </button>
              </div>
            </div>
            <div className="max-h-[82vh] max-w-5xl overflow-auto">
              <img
                src={gallery[activeImage] || car.image}
                alt={`${car.brand} ${car.name}`}
                style={{ transform: `scale(${lightboxZoom})`, transformOrigin: "center" }}
                className="max-h-[80vh] w-auto object-contain transition-transform"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <SiteFooter />
    </main>
  );
}

export default function VehicleDetailPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#F4F3EE] p-10 text-[#111519]">Loading vehicle...</main>
      }
    >
      <VehicleDetailContent />
    </Suspense>
  );
}
