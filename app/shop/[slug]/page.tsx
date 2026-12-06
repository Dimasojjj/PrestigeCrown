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

const paintOptions = [
  { value: "Carrara White", hex: "#F4F3EE" },
  { value: "Jet Black", hex: "#11161C" },
  { value: "Guards Red", hex: "#B92B27" },
  { value: "Racing Blue", hex: "#1C3D6E" },
  { value: "Crown Gold", hex: "#9E7130" },
];

const wheelOptions = [
  { value: "Classic", hex: "#B5BEC7" },
  { value: "Sport", hex: "#4E565E" },
  { value: "Performance", hex: "#11161C" },
];

const interiorOptions = [
  { value: "Black Leather", hex: "#11161C" },
  { value: "Tan Leather", hex: "#8A530D" },
  { value: "Bordeaux", hex: "#6E232B" },
];

function matchChoice(value: string, choices: { value: string }[], fallback: string) {
  const normalized = value.toLowerCase();
  return choices.find((choice) => normalized.includes(choice.value.toLowerCase()))?.value || fallback;
}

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
  const [configuration, setConfiguration] = useState({
    paint: "Carrara White",
    wheel: "Classic",
    interior: "Black Leather",
  });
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
          setConfiguration({
            paint: matchChoice(String(vehicle.exterior_color || ""), paintOptions, "Carrara White"),
            wheel: matchChoice(String(vehicle.wheel_design || ""), wheelOptions, "Classic"),
            interior: matchChoice(String(vehicle.interior_trim || ""), interiorOptions, "Black Leather"),
          });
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
            <Link href="/" className="hover:text-[#1C3D6E]">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/shop" className="hover:text-[#1C3D6E]">
              Collection
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-[#111519]">{car.name}</span>
          </nav>

          <div className="mt-5 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-sm font-semibold text-[#1C3D6E]">{car.brand}</span>
                <span className="rounded-[2px] bg-[#E6E4DD] px-2.5 py-0.5 text-xs font-semibold text-[#111519]">
                  {isNew ? "New" : "Pre-Owned"}
                </span>
                <span className="pc-numeric rounded-[2px] bg-[#E6E4DD] px-2.5 py-0.5 text-xs font-semibold text-[#111519]">
                  {car.year || "—"}
                </span>
              </div>
              <h1 className="pc-display mt-2 text-3xl font-bold text-[#111519] sm:text-5xl">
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
                  configuration={configuration}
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
                        className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-[2px] border border-white/25 bg-[#11161C]/85 text-[#F7F7F4] hover:bg-[#1C3D6E]"
                      >
                        <ArrowIcon direction="left" />
                      </button>
                      <button
                        type="button"
                        onClick={showNextImage}
                        aria-label="Next photo"
                        className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-[2px] border border-white/25 bg-[#11161C]/85 text-[#F7F7F4] hover:bg-[#1C3D6E]"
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
                    className="absolute bottom-4 right-4 min-h-10 rounded-[2px] border border-white/25 bg-[#11161C]/85 px-3.5 text-xs font-semibold text-[#F7F7F4] hover:bg-[#1C3D6E]"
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
                      show3d ? "bg-[#1C3D6E] text-[#F7F7F4]" : "text-[#F7F7F4]"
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
                        ? "border-[#82AEEB]"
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

      {/* TWO-COLUMN ARCHITECTURAL DOSSIER */}
      <section className="px-4 py-10 sm:px-6 sm:py-14 lg:px-10">
        <div className="mx-auto grid max-w-[1440px] items-start gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          {/* LEFT STICKY CONCIERGE & SUMMARY */}
          <aside className="rounded-[4px] border border-[#111519]/15 bg-[#FFFFFF] p-6 sm:p-8 lg:sticky lg:top-24">
            <div>
              <h2 className="pc-display text-xl font-bold text-[#111519]">Vehicle dossier</h2>
              <p className="mt-2 text-sm leading-6 text-[#4E565E]">
                {car.description ||
                  "Recorded showroom specification and condition notes are listed below."}
              </p>

              <dl className="mt-6 divide-y divide-[#111519]/12 border-y border-[#111519]/12 text-sm">
                <div className="flex justify-between py-3">
                  <dt className="text-[#4E565E]">Category</dt>
                  <dd className="font-semibold text-[#111519]">{car.category || "—"}</dd>
                </div>
                <div className="flex justify-between py-3">
                  <dt className="text-[#4E565E]">Power output</dt>
                  <dd className="font-semibold text-[#111519]">{car.power}</dd>
                </div>
                <div className="flex justify-between py-3">
                  <dt className="text-[#4E565E]">Transmission</dt>
                  <dd className="font-semibold text-[#111519]">{car.transmission}</dd>
                </div>
                <div className="flex justify-between py-3">
                  <dt className="text-[#4E565E]">Odometer</dt>
                  <dd className="pc-numeric font-semibold text-[#111519]">
                    {car.mileage !== "Not recorded" ? `${car.mileage} km` : "Not recorded"}
                  </dd>
                </div>
              </dl>

              {storageReady && (
                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={toggleWishlist}
                    aria-pressed={isFavorite}
                    className={`flex min-h-11 items-center justify-center gap-2 rounded-[2px] border px-3 text-xs font-semibold ${
                      isFavorite
                        ? "border-[#B92B27] bg-[#B92B27]/10 text-[#B92B27]"
                        : "border-[#111519]/20 text-[#111519] hover:border-[#1C3D6E]"
                    }`}
                  >
                    <HeartIcon filled={isFavorite} />
                    <span>{isFavorite ? "Saved" : "Save"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={toggleCompare}
                    aria-pressed={isCompared}
                    className={`flex min-h-11 items-center justify-center gap-2 rounded-[2px] border px-3 text-xs font-semibold ${
                      isCompared
                        ? "border-[#1C3D6E] bg-[#1C3D6E]/10 text-[#1C3D6E]"
                        : "border-[#111519]/20 text-[#111519] hover:border-[#1C3D6E]"
                    }`}
                  >
                    <CompareIcon />
                    <span>{isCompared ? "In compare" : "Compare"}</span>
                  </button>
                </div>
              )}

              {notice && (
                <p role="status" aria-live="polite" className="mt-3 text-xs font-medium text-[#1C3D6E]">
                  {notice}
                </p>
              )}
            </div>

            <div className="mt-6 border-t border-[#111519]/12 pt-5">
              <VehicleConcierge vehicle={conciergeVehicle} configuration={configuration} />
            </div>
          </aside>

          {/* RIGHT TECHNICAL SPECIFICATION & TRIM DOSSIER */}
          <div className="space-y-8 rounded-[4px] border border-[#111519]/15 bg-[#FFFFFF] p-6 sm:p-8">
            <div>
              <h2 className="pc-display text-2xl font-bold text-[#111519]">
                Recorded specifications &amp; trim notes
              </h2>
              <p className="mt-2 text-sm text-[#4E565E]">
                Verified intake records for exterior finish, wheel hardware, and cabin upholstery.
              </p>

              <div className="mt-5 divide-y divide-[#111519]/14 border-y border-[#111519]/14">
                {[
                  {
                    id: "exterior",
                    title: "Exterior & Paintwork",
                    value: car.exterior_color,
                    detail:
                      "Recorded exterior finish from showroom intake. Request close-up photography via Concierge if needed.",
                  },
                  {
                    id: "wheels",
                    title: "Wheel Design",
                    value: car.wheel_design,
                    detail: "Recorded wheel specification currently fitted to the vehicle.",
                  },
                  {
                    id: "interior",
                    title: "Interior Trim",
                    value: car.interior_trim,
                    detail: "Recorded cabin upholstery and trim finish.",
                  },
                ].map((item) => {
                  const open = expandedSpec === item.id;
                  return (
                    <div key={item.id} className="py-4">
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => setExpandedSpec(open ? "" : item.id)}
                        className="flex min-h-11 w-full items-center justify-between gap-4 text-left"
                      >
                        <span className="text-base font-semibold text-[#111519]">{item.title}</span>
                        <span className="text-sm font-medium text-[#1C3D6E]">{item.value}</span>
                      </button>
                      {open && (
                        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#4E565E]">
                          {item.detail}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-[4px] border border-[#111519]/12 bg-[#F4F3EE] p-5">
              <h3 className="text-sm font-semibold text-[#111519]">
                Concierge specification note
              </h3>
              <p className="mt-1 text-xs leading-5 text-[#4E565E]">
                Choose reference finishes below to attach to your Concierge note (or preview on the
                3D model when supported).
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <p className="mb-2 text-xs font-semibold text-[#4E565E]">Paint</p>
                  <div className="flex flex-wrap gap-2">
                    {paintOptions.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setConfiguration((c) => ({ ...c, paint: opt.value }))}
                        aria-label={opt.value}
                        aria-pressed={configuration.paint === opt.value}
                        title={opt.value}
                        className={`h-8 w-8 rounded-full border-2 ${
                          configuration.paint === opt.value
                            ? "border-[#1C3D6E] ring-2 ring-[#1C3D6E]/30"
                            : "border-[#111519]/25"
                        }`}
                        style={{ backgroundColor: opt.hex }}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-xs font-semibold text-[#4E565E]">Wheel</p>
                  <div className="flex flex-wrap gap-1.5">
                    {wheelOptions.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setConfiguration((c) => ({ ...c, wheel: opt.value }))}
                        aria-pressed={configuration.wheel === opt.value}
                        className={`min-h-9 rounded-[2px] border px-2.5 text-xs font-semibold ${
                          configuration.wheel === opt.value
                            ? "border-[#1C3D6E] bg-[#1C3D6E] text-[#F7F7F4]"
                            : "border-[#111519]/20 bg-white text-[#111519]"
                        }`}
                      >
                        {opt.value}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-xs font-semibold text-[#4E565E]">Interior</p>
                  <div className="flex flex-wrap gap-1.5">
                    {interiorOptions.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setConfiguration((c) => ({ ...c, interior: opt.value }))}
                        aria-pressed={configuration.interior === opt.value}
                        className={`min-h-9 rounded-[2px] border px-2.5 text-xs font-semibold ${
                          configuration.interior === opt.value
                            ? "border-[#1C3D6E] bg-[#1C3D6E] text-[#F7F7F4]"
                            : "border-[#111519]/20 bg-white text-[#111519]"
                        }`}
                      >
                        {opt.value}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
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
