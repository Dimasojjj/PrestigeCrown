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
  { value: "Carrara White", hex: "#F3F0E8" },
  { value: "Jet Black", hex: "#101416" },
  { value: "Guards Red", hex: "#A62E28" },
  { value: "Racing Blue", hex: "#214E8A" },
  { value: "Crown Gold", hex: "#C5A66A" },
];

const wheelOptions = [
  { value: "Classic", hex: "#A8B0B2" },
  { value: "Sport", hex: "#626B70" },
  { value: "Performance", hex: "#202527" },
];

const interiorOptions = [
  { value: "Black Leather", hex: "#202527" },
  { value: "Tan Leather", hex: "#8C6D35" },
  { value: "Bordeaux", hex: "#652D3A" },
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
    <p className="text-[10px] font-semibold tracking-[.12em] text-[#C5A66A]">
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
    <div className="border-b border-[#D9D5CA] py-5">
      <p className="text-[9px] font-semibold tracking-[.16em] text-[#626B70]">
        {label}
      </p>
      <p className="mt-2 text-sm font-medium text-[#202527]">
        {value || "Information unavailable"}
      </p>
    </div>
  );
}

function VehicleDetailContent() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const reduceMotion = useReducedMotion();

  const [car, setCar] = useState<VehicleDetail | null>(null);
  const [vehicleLoading, setVehicleLoading] = useState(true);

  const [activeImage, setActiveImage] = useState(0);
  const [show3d, setShow3d] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [lightboxZoom, setLightboxZoom] = useState(1);
  const gallerySwipeStart = useRef<{ x: number; y: number } | null>(null);
  const [configuration, setConfiguration] = useState({ paint: "Carrara White", wheel: "Classic", interior: "Black Leather" });
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [compare, setCompare] = useState<string[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [expandedSpec, setExpandedSpec] = useState("exterior");
  const [activeDetailSection, setActiveDetailSection] = useState("vehicle-media");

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
            power: String(vehicle.power || "Not specified"),
            price,
            priceLabel: price > 0
              ? new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(price)
              : "Price on request",
            condition: String(vehicle.condition || "Pre-Owned"),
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

  useEffect(() => {
    if (!car) return;

    const sectionIds = ["vehicle-media", "vehicle-overview", "recorded-specification", "private-enquiry"];
    const sections = sectionIds.map((id) => document.getElementById(id)).filter((section): section is HTMLElement => section !== null);
    if (!("IntersectionObserver" in window) || sections.length === 0) return;

    const observer = new IntersectionObserver((entries) => {
      const visibleSections = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (visibleSections[0]) setActiveDetailSection(visibleSections[0].target.id);
    }, { rootMargin: "-22% 0px -58% 0px", threshold: [0, 0.1, 0.25, 0.5] });

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [car]);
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
      <main className="min-h-screen bg-[#E7E3D9] text-[#101416]">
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
      <main className="min-h-screen bg-[#E7E3D9] text-[#101416]">
        <SiteHeader />

        <section className="flex min-h-[80vh] flex-col items-center justify-center px-6 text-center">
          <SectionLabel>PRESTIGE CROWN</SectionLabel>

          <h1 className="mt-5 text-4xl font-light tracking-tight">
            Kendaraan tidak ditemukan.
          </h1>

          <p className="mt-4 max-w-sm text-sm leading-7 text-[#626B70]">
            Kendaraan yang Anda cari mungkin sudah tidak tersedia dalam koleksi.
          </p>

          <Link
            href="/shop"
            className="mt-8 bg-[#101416] px-8 py-4 text-[9px] font-semibold tracking-[.17em] text-white transition hover:bg-[#C5A66A]"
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

  const selectedConfiguration = car.condition === "New"
    ? configuration
    : {
        paint: car.exterior_color,
        wheel: car.wheel_design,
        interior: car.interior_trim,
      };

  return (
    <main className="min-h-screen overflow-hidden bg-white text-[#101416]">
      <SiteHeader />

      {/* BREADCRUMB */}
      <div className="border-b border-[#D9D5CA] px-5 pb-3 pt-28 sm:pb-4 sm:pt-32 md:px-10 lg:px-14">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <nav aria-label="Breadcrumb" className="min-w-0">
            <ol className="flex flex-wrap items-center gap-3 text-[9px] font-semibold tracking-[.15em] text-[#626B70]">
              <li>
                <Link href="/" className="transition hover:text-[#C5A66A]">
                  HOME
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href="/shop" className="transition hover:text-[#C5A66A]">
                  SHOP
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="max-w-[180px] truncate text-[#101416]">
                {car.name}
              </li>
            </ol>
          </nav>

          <span className="text-[8px] tracking-[.18em] text-[#C5A66A]">
            PRESTIGE CROWN / THE COLLECTOR'S INDEX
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
              <span className="text-[#D9D5CA]">/</span>

              <span className="text-[9px] tracking-[.17em] text-[#626B70]">
                {car.category.toUpperCase()}
              </span>

              <span className="text-[#D9D5CA]">/</span>

              <span
                className={`text-[8px] font-semibold tracking-[.14em] ${
                  car.condition === "New"
                    ? "text-[#718b70]"
                    : "text-[#C5A66A]"
                }`}
              >
                {car.condition.toUpperCase()}
              </span>
            </div>

            <h1 className="mt-4 text-[clamp(2.1rem,5vw,4.8rem)] font-light leading-[.98] tracking-[-.055em]">
              {car.name}
            </h1>

            <p className="mt-4 max-w-xl text-xs leading-6 text-[#626B70] sm:text-[13px] sm:leading-7">
              {car.description}
            </p>
          </div>

          <div className="flex flex-col gap-4 border-t border-[#D9D5CA] pt-5 lg:min-w-[280px] lg:border-0 lg:pt-0">
            <div>
              <p className="text-[9px] tracking-[.18em] text-[#626B70]">
                ASKING PRICE
              </p>

              <p className="mt-2 text-xl font-light tracking-tight sm:text-2xl">
                {car.priceLabel}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={car.condition === "New" ? "#configure" : "#recorded-specification"}
                className="flex min-h-12 flex-1 items-center justify-center bg-[#101416] px-5 text-[9px] font-semibold tracking-[.15em] text-white transition hover:bg-[#C5A66A]"
              >
                LIHAT SPESIFIKASI ↗
              </a>

              <VehicleConcierge
                vehicle={conciergeVehicle}
                configuration={selectedConfiguration}
                mode={car.condition === "New" ? "both" : "enquiry"}
              />
            </div>
          </div>
        </motion.div>

        {/* ACTION BUTTONS */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-y border-[#D9D5CA] py-3">
          <p className="text-[9px] tracking-[.2em] text-[#626B70]">
            COLLECTOR'S RECORD / VEHICLE INDEX
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={toggleWishlist}
              disabled={!storageReady}
              className={`flex min-h-10 items-center gap-2 border px-4 text-[9px] font-semibold tracking-[.13em] transition ${
                isFavorite
                  ? "border-[#C5A66A] bg-[#FCFAF5] text-[#C5A66A]"
                  : "border-[#D9D5CA] text-[#4D575B] hover:border-[#C5A66A] hover:text-[#C5A66A]"
              }`}
            >
              <HeartIcon filled={isFavorite} />
              {isFavorite ? "SAVED" : "SAVE TO WISHLIST"}
            </button>

            <button
              type="button"
              onClick={toggleCompare}
              disabled={!storageReady}
              className={`flex min-h-10 items-center gap-2 border px-4 text-[9px] font-semibold tracking-[.13em] transition ${
                isCompared
                  ? "border-[#C5A66A] bg-[#FCFAF5] text-[#C5A66A]"
                  : "border-[#D9D5CA] text-[#4D575B] hover:border-[#C5A66A] hover:text-[#C5A66A]"
              }`}
            >
              <CompareIcon />
              {isCompared ? "IN COMPARISON" : "COMPARE VEHICLE"}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {notice && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mt-3 flex items-center justify-between gap-3 border border-[#D9D5CA] bg-[#F3F0E8] px-4 py-3"
            >
              <p className="text-[10px] text-[#626B70]">{notice}</p>

              <button
                type="button"
                onClick={() => setNotice("")}
                aria-label="Dismiss notification"
                className="text-lg text-[#626B70] hover:text-[#101416]"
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
          id="vehicle-media"
          className="mt-6 scroll-mt-32"
        >
          {car.model_3d_url && (
              <div className="pc-visual-mode-switch mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="Pilih tampilan kendaraan">
                <span className="pc-visual-mode-switch__label">VIEW MODE</span>
                <button
                  type="button"
                  onClick={() => setShow3d(true)}
                  aria-controls="vehicle-visual-stage"
                  aria-describedby="vehicle-view-mode-help"
                  aria-pressed={show3d}
                  className={`pc-visual-mode-switch__button min-h-11 border px-4 text-[10px] font-semibold tracking-[.08em] transition ${show3d ? "is-active border-[#101416] bg-[#101416] text-white" : "border-[#D9D5CA] text-[#4D575B]"}`}
                >
                  INTERACTIVE 3D
                </button>
                <button
                  type="button"
                  onClick={() => { setShow3d(false); setActiveImage(0); }}
                  aria-controls="vehicle-visual-stage"
                  aria-describedby="vehicle-view-mode-help"
                  aria-pressed={!show3d}
                  className={`pc-visual-mode-switch__button min-h-11 border px-4 text-[10px] font-semibold tracking-[.08em] transition ${!show3d ? "is-active border-[#101416] bg-[#101416] text-white" : "border-[#D9D5CA] text-[#4D575B]"}`}
                >
                  PHOTO GALLERY
                </button>
                <span id="vehicle-view-mode-help" className="sr-only">
                  {show3d
                    ? "Mode model 3D aktif. Gunakan kontrol kamera atau pilih Photo Gallery untuk kembali ke foto."
                    : "Mode galeri foto aktif. Pilih Interactive 3D untuk memuat model kendaraan jika tersedia."}
                </span>
                <span className="sr-only" aria-live="polite" aria-atomic="true">
                  {show3d ? "Mode Interactive 3D dipilih." : "Mode Photo Gallery dipilih."}
                </span>
              </div>
            )}
            <div
              id="vehicle-visual-stage"
              className="group relative touch-pan-y overflow-hidden bg-[#F3F0E8]"
              onPointerDown={handleGalleryPointerDown}
              onPointerUp={handleGalleryPointerUp}
              onPointerCancel={() => { gallerySwipeStart.current = null; }}
            >
              <AnimatePresence initial={false} mode="wait">
                {show3d && car.model_3d_url ? (
                  <motion.div
                    key="vehicle-model-viewer"
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={{ duration: reduceMotion ? 0.12 : 0.32, ease: [0.22, 1, 0.36, 1] }}
                    className="aspect-[4/3] min-h-[380px] max-h-[640px] w-full sm:aspect-[16/10] sm:min-h-[420px]"
                  >
                    <VehicleModelViewer
                      modelUrl={car.model_3d_url}
                      imageUrl={gallery[0] || car.image}
                      alt={`${car.brand} ${car.name} interactive 3D model`}
                      configuration={car.condition === "New" ? configuration : undefined}
                    />
                  </motion.div>
                ) : gallery[activeImage] || car.image ? (
                  <motion.img
                    key={`vehicle-photo-${gallery[activeImage] || car.image}`}
                    src={gallery[activeImage] || car.image}
                    alt={`${car.brand} ${car.name}`}
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 1.015 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.985 }}
                    transition={{ duration: reduceMotion ? 0.12 : 0.42, ease: [0.22, 1, 0.36, 1] }}
                    className="aspect-[4/3] max-h-[640px] w-full object-cover sm:aspect-[16/10]"
                  />
                ) : (
                  <motion.div
                    key="vehicle-photo-unavailable"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex aspect-[4/3] max-h-[640px] w-full items-center justify-center bg-[#171D20] text-[10px] font-semibold tracking-[.16em] text-white/45 sm:aspect-[16/10]"
                  >
                    FOTO KENDARAAN BELUM TERSEDIA
                  </motion.div>
                )}
              </AnimatePresence>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />

            {!show3d && gallery.length > 0 && (
              <button
                type="button"
                onClick={() => { setLightboxZoom(1); setGalleryOpen(true); }}
                aria-label="Buka galeri dalam layar penuh"
                className="absolute right-5 top-5 z-10 inline-flex min-h-11 items-center gap-2 border border-white/60 bg-[#101416]/65 px-4 text-[9px] font-semibold tracking-[.14em] text-white backdrop-blur-md transition hover:border-[#C5A66A] hover:bg-[#C5A66A] hover:text-[#101416] md:right-8 md:top-8"
              >
                <span aria-hidden="true">⤢</span> FULLSCREEN GALLERY
              </button>
            )}

            <div className="absolute bottom-5 left-5 flex items-center gap-3 md:bottom-8 md:left-8">
              <span className="bg-white/90 px-4 py-3 text-[8px] font-semibold tracking-[.18em] backdrop-blur-md">
                {show3d ? "3D" : gallery.length ? String(activeImage + 1).padStart(2, "0") : "—"}{" "}
                {!show3d && gallery.length > 0 && `/ ${String(gallery.length).padStart(2, "0")}`}
              </span>

              <span className="bg-[#101416]/80 px-4 py-3 text-[8px] tracking-[.18em] text-white backdrop-blur-md">
                {show3d ? "MODEL INTERAKTIF" : "VEHICLE GALLERY"}
              </span>
            </div>

            {gallery.length > 1 && (
              <div className="absolute bottom-5 right-5 flex gap-2 md:bottom-8 md:right-8">
                <button
                  type="button"
                  onClick={showPreviousImage}
                  aria-label="Foto sebelumnya"
                  className="flex h-11 w-11 items-center justify-center border border-white/60 bg-black/30 text-white backdrop-blur-md transition hover:bg-white hover:text-[#101416]"
                >
                  <ArrowIcon direction="left" />
                </button>

                <button
                  type="button"
                  onClick={showNextImage}
                  aria-label="Foto berikutnya"
                  className="flex h-11 w-11 items-center justify-center border border-white/60 bg-black/30 text-white backdrop-blur-md transition hover:bg-white hover:text-[#101416]"
                >
                  <ArrowIcon />
                </button>
              </div>
            )}
          </div>

          {!show3d && gallery.length > 1 && (
            <div className="mt-4 flex items-center gap-4" aria-label="Posisi foto galeri">
              <span className="shrink-0 font-mono text-[9px] tracking-[.12em] text-[#8C6D35]">
                {String(activeImage + 1).padStart(2, "0")}
                <span className="px-1 text-[#A7A198]">/</span>
                {String(gallery.length).padStart(2, "0")}
              </span>
              <div className="flex flex-1 items-center gap-1.5">
                {gallery.map((image, index) => (
                  <button
                    key={image + "-progress-" + index}
                    type="button"
                    onClick={() => setActiveImage(index)}
                    aria-label={"Tampilkan foto " + (index + 1) + " dari " + gallery.length}
                    aria-current={activeImage === index ? "true" : undefined}
                    className="pc-gallery-progress-segment"
                  >
                    <span className={activeImage === index ? "is-active" : ""} />
                  </button>
                ))}
              </div>
              <span className="hidden text-[8px] tracking-[.14em] text-[#737B7E] sm:block">PHOTO INDEX</span>
            </div>
          )}

          {/* THUMBNAILS */}
          <div className="mt-4 pc-horizontal-rail pc-horizontal-rail--thumbs">
            {gallery.map((image, index) => (
              <button
                key={`${image}-${index}`}
                type="button"
                onClick={() => { setShow3d(false); setActiveImage(index); }}
                aria-label={`Tampilkan foto ${index + 1} dari ${gallery.length}`}
                aria-current={!show3d && activeImage === index ? "true" : undefined}
                aria-pressed={!show3d && activeImage === index}
                title={`Foto ${index + 1}`}
                className={`relative w-24 shrink-0 overflow-hidden bg-[#F3F0E8] transition md:w-32 ${
                  !show3d && activeImage === index
                    ? "ring-1 ring-[#C5A66A] ring-offset-2"
                    : "opacity-55 hover:opacity-100"
                }`}
              >
                <img
                  src={image}
                  alt={`${car.name} foto ${index + 1}`}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[1.5/1] w-full object-cover"
                />
              </button>
            ))}
          </div>

          <p className="mt-2 text-[8px] tracking-[.12em] text-[#626B70]">
            {gallery.length > 1
              ? "Geser foto di layar sentuh, pilih thumbnail, atau gunakan tombol panah untuk melihat gambar lainnya"
              : gallery.length === 1
                ? "Foto utama kendaraan. Galeri tambahan dikelola melalui panel Admin."
                : "Foto kendaraan belum tersedia. Hubungi Concierge untuk informasi lebih lanjut."}
          </p>

        </motion.div>

        <AnimatePresence>
          {galleryOpen && !show3d && (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={car.name + " photo gallery"}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="pc-gallery-lightbox fixed inset-0 z-[120] flex flex-col bg-[#080B0C]/[.98] text-white"
            >
              <div className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-4 sm:px-8">
                <div className="min-w-0">
                  <p className="text-[8px] tracking-[.2em] text-[#D8C49A]">PRESTIGE CROWN / PHOTO ARCHIVE</p>
                  <p className="mt-1 truncate text-sm font-medium">{car.brand} {car.name}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="hidden text-[9px] tracking-[.15em] text-white/55 sm:block">{String(activeImage + 1).padStart(2, "0")} / {String(gallery.length).padStart(2, "0")}</span>
                  <button type="button" onClick={() => setLightboxZoom((zoom) => zoom === 1 ? 1.5 : zoom === 1.5 ? 2 : 1)} aria-label="Ubah tingkat zoom foto" className="min-h-10 border border-white/20 px-3 text-[9px] font-semibold tracking-[.1em] hover:border-[#C5A66A]">{lightboxZoom === 1 ? "ZOOM +" : lightboxZoom === 1.5 ? "ZOOM 2×" : "RESET ZOOM"}</button>
                  <button type="button" autoFocus onClick={() => setGalleryOpen(false)} aria-label="Tutup galeri layar penuh" className="flex h-10 w-10 items-center justify-center border border-white/25 text-xl transition hover:border-[#C5A66A] hover:bg-[#C5A66A] hover:text-[#101416]">×</button>
                </div>
              </div>

              <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-3 py-4 sm:px-16 sm:py-8">
                {gallery.length > 1 && (
                  <button type="button" onClick={() => { setActiveImage((current) => current === 0 ? gallery.length - 1 : current - 1); setLightboxZoom(1); }} aria-label="Foto sebelumnya" className="absolute left-3 z-10 flex h-11 w-11 items-center justify-center border border-white/25 bg-black/30 text-white backdrop-blur-sm transition hover:border-[#C5A66A] hover:bg-[#C5A66A] hover:text-[#101416] sm:left-6">
                    <ArrowIcon direction="left" />
                  </button>
                )}
                <motion.img
                  key={gallery[activeImage] || car.image}
                  src={gallery[activeImage] || car.image}
                  alt={car.brand + " " + car.name + " photo " + (activeImage + 1)}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, scale: lightboxZoom }}
                  transition={{ duration: reduceMotion ? 0.01 : 0.28 }}
                  className="max-h-full max-w-full select-none object-contain"
                  draggable={false}
                />
                {gallery.length > 1 && (
                  <button type="button" onClick={() => { setActiveImage((current) => (current + 1) % gallery.length); setLightboxZoom(1); }} aria-label="Foto berikutnya" className="absolute right-3 z-10 flex h-11 w-11 items-center justify-center border border-white/25 bg-black/30 text-white backdrop-blur-sm transition hover:border-[#C5A66A] hover:bg-[#C5A66A] hover:text-[#101416] sm:right-6">
                    <ArrowIcon />
                  </button>
                )}
              </div>

              <div className="border-t border-white/10 px-4 py-3 sm:px-8">
                <div className="pc-gallery-lightbox__thumbs flex gap-2 overflow-x-auto pb-1">
                  {gallery.map((image, index) => (
                    <button key={image + "-lightbox-" + index} type="button" onClick={() => { setActiveImage(index); setLightboxZoom(1); }} aria-label={"Pilih foto " + (index + 1)} aria-pressed={activeImage === index} className={"w-20 shrink-0 overflow-hidden border transition sm:w-28 " + (activeImage === index ? "border-[#C5A66A] opacity-100" : "border-white/10 opacity-45 hover:opacity-100")}>
                      <img src={image} alt="" className="aspect-[1.5/1] w-full object-cover" loading="lazy" />
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[8px] tracking-[.12em] text-white/35">GUNAKAN TOMBOL PANAH PADA KEYBOARD UNTUK BERPINDAH FOTO · ESC UNTUK MENUTUP</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {car.condition === "New" && (
        <section id="configure" className="border-y border-[#D9D5CA] bg-[#F3F0E8] px-5 py-12 sm:px-8 sm:py-16 lg:px-14">
          <div className="mx-auto grid max-w-[1500px] gap-10 lg:grid-cols-[.8fr_1.2fr] lg:gap-16">
            <div>
              <SectionLabel>CONFIGURATION STUDIO / NEW VEHICLES</SectionLabel>
              <h2 className="mt-4 max-w-lg text-3xl font-light tracking-[-.05em] sm:text-4xl">Make the specification your own.</h2>
              <p className="mt-4 max-w-lg text-xs leading-6 text-[#626B70] sm:text-sm sm:leading-7">
                Explore available colour and trim preferences. Your selections are sent to Concierge as a request, not as a confirmed factory order.
              </p>
              <div className="mt-8 border-l-2 border-[#C5A66A] bg-white px-4 py-4 text-[10px] leading-6 text-[#626B70]">
                Live colour previews require the uploaded GLB to contain clearly named materials: Body/Paint/Exterior, Wheel/Rim, and Interior/Seat/Dashboard/Trim. Wheel selection changes the finish preview, not the wheel geometry.
              </div>
            </div>

            <div className="space-y-8">
              <div>
                <div className="mb-4 flex items-center justify-between gap-4">
                  <h3 className="text-[10px] font-semibold tracking-[.17em]">01 / EXTERIOR PAINT</h3>
                  <span className="text-[10px] text-[#626B70]">{configuration.paint}</span>
                </div>
                <div className="flex flex-wrap gap-3">
                  {paintOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setConfiguration((current) => ({ ...current, paint: option.value }))}
                      aria-label={option.value}
                      aria-pressed={configuration.paint === option.value}
                      className={`flex min-h-16 min-w-16 flex-col items-center justify-center gap-2 border bg-white p-2 transition ${configuration.paint === option.value ? "border-[#C5A66A] ring-1 ring-[#C5A66A]" : "border-[#D9D5CA] hover:border-[#C5A66A]"}`}
                    >
                      <span className="h-6 w-6 rounded-full border border-black/10" style={{ backgroundColor: option.hex }} />
                      <span className="text-[7px] font-semibold tracking-[.08em]">{option.value}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-4 flex items-center justify-between gap-4">
                  <h3 className="text-[10px] font-semibold tracking-[.17em]">02 / WHEEL FINISH</h3>
                  <span className="text-[10px] text-[#626B70]">{configuration.wheel}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {wheelOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setConfiguration((current) => ({ ...current, wheel: option.value }))}
                      aria-pressed={configuration.wheel === option.value}
                      className={`flex min-h-11 items-center gap-3 border px-4 text-[9px] font-semibold tracking-[.12em] transition ${configuration.wheel === option.value ? "border-[#C5A66A] bg-[#101416] text-white" : "border-[#D9D5CA] bg-white text-[#4D575B] hover:border-[#C5A66A]"}`}
                    >
                      <span className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: option.hex }} />
                      {option.value}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-4 flex items-center justify-between gap-4">
                  <h3 className="text-[10px] font-semibold tracking-[.17em]">03 / INTERIOR TRIM</h3>
                  <span className="text-[10px] text-[#626B70]">{configuration.interior}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {interiorOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setConfiguration((current) => ({ ...current, interior: option.value }))}
                      aria-pressed={configuration.interior === option.value}
                      className={`flex min-h-11 items-center gap-3 border px-4 text-[9px] font-semibold tracking-[.12em] transition ${configuration.interior === option.value ? "border-[#C5A66A] bg-[#101416] text-white" : "border-[#D9D5CA] bg-white text-[#4D575B] hover:border-[#C5A66A]"}`}
                    >
                      <span className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: option.hex }} />
                      {option.value}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* VEHICLE SECTION INDEX */}
      <nav aria-label="Navigasi informasi kendaraan" className="pc-vehicle-chapter-nav sticky top-[var(--pc-header-height,72px)] z-30 border-y border-[#D9D5CA] bg-[#FCFAF5]/95 px-5 py-3 backdrop-blur-md sm:px-8 lg:px-14">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-3 overflow-x-auto">
          <span className="hidden shrink-0 text-[8px] font-semibold tracking-[.18em] text-[#8C6D35] sm:block">VEHICLE INDEX</span>
          <div className="flex min-w-max items-center gap-2 sm:gap-5">
            <a href="#vehicle-media" aria-current={activeDetailSection === "vehicle-media" ? "location" : undefined} className={"pc-detail-index-link " + (activeDetailSection === "vehicle-media" ? "is-active" : "")}>01 <span>MEDIA</span></a>
            <a href="#vehicle-overview" aria-current={activeDetailSection === "vehicle-overview" ? "location" : undefined} className={"pc-detail-index-link " + (activeDetailSection === "vehicle-overview" ? "is-active" : "")}>02 <span>DOSSIER</span></a>
            <a href="#recorded-specification" aria-current={activeDetailSection === "recorded-specification" ? "location" : undefined} className={"pc-detail-index-link " + (activeDetailSection === "recorded-specification" ? "is-active" : "")}>03 <span>DETAILS</span></a>
            <a href="#private-enquiry" aria-current={activeDetailSection === "private-enquiry" ? "location" : undefined} className={"pc-detail-index-link " + (activeDetailSection === "private-enquiry" ? "is-active" : "")}>04 <span>ENQUIRY</span></a>
          </div>
          <span className="hidden shrink-0 font-mono text-[9px] tabular-nums text-[#8C6D35] md:block" aria-live="polite">
            {String(["vehicle-media", "vehicle-overview", "recorded-specification", "private-enquiry"].indexOf(activeDetailSection) + 1).padStart(2, "0")} / 04
          </span>
        </div>
        <div className="pc-vehicle-chapter-progress mx-auto mt-2 max-w-[1500px]" role="progressbar" aria-label="Progres eksplorasi kendaraan" aria-valuemin={1} aria-valuemax={4} aria-valuenow={Math.max(1, ["vehicle-media", "vehicle-overview", "recorded-specification", "private-enquiry"].indexOf(activeDetailSection) + 1)}>
          <motion.span
            initial={false}
            animate={{ width: `${Math.max(1, (["vehicle-media", "vehicle-overview", "recorded-specification", "private-enquiry"].indexOf(activeDetailSection) + 1)) * 25}%` }}
            transition={{ duration: reduceMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
      </nav>

      {/* COLLECTOR DOSSIER */}
      <section id="vehicle-overview" className="scroll-mt-28 border-y border-[#D9D5CA] bg-[#F3F0E8] px-5 py-10 sm:px-8 sm:py-14 lg:px-14 lg:py-16">
        <div className="mx-auto grid max-w-[1500px] gap-12 lg:grid-cols-[.8fr_1.2fr] lg:gap-20">
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65 }}
          >
            <SectionLabel>02 / THE COLLECTOR DOSSIER</SectionLabel>

            <h2 className="mt-4 max-w-md text-2xl font-light leading-tight tracking-[-.04em] sm:text-3xl lg:text-4xl">
              Setiap unit memiliki karakter dan catatan tersendiri.
            </h2>

            <p className="mt-4 max-w-md text-xs leading-6 text-[#626B70] sm:text-[13px] sm:leading-7">
              {car.description || "Jelajahi identitas, spesifikasi, dan informasi unit yang tersedia dalam arsip koleksi Prestige Crown."}
            </p>

            <div className="mt-8 grid grid-cols-2 gap-3 border-y border-[#D9D5CA] py-5">
              <div>
                <p className="text-[8px] font-semibold tracking-[.16em] text-[#8C6D35]">COLLECTION STATUS</p>
                <p className="mt-2 text-xs font-medium text-[#202527]">{car.status === "published" ? "Available" : car.status === "coming_soon" ? "Coming Soon" : car.status === "reserved" ? "Reserved" : car.status === "sold" ? "Sold" : "Contact for details"}</p>
              </div>
              <div>
                <p className="text-[8px] font-semibold tracking-[.16em] text-[#8C6D35]">VEHICLE CONDITION</p>
                <p className="mt-2 text-xs font-medium text-[#202527]">{car.condition}</p>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-3">
              <span className="h-px w-10 bg-[#C5A66A]" />
              <span className="text-[9px] font-semibold tracking-[.18em] text-[#8C6D35]">
                A CLOSER LOOK AT THE DETAILS
              </span>
            </div>
          </motion.div>

          <div className="grid grid-cols-2 gap-x-8 sm:grid-cols-3">
            <SpecItem label="YEAR" value={String(car.year)} />
            <SpecItem label="MAKE" value={car.brand} />
            <SpecItem label="CATEGORY" value={car.category} />
            <SpecItem label="POWER" value={car.power} />
            <SpecItem label="MILEAGE" value={car.mileage} />
            <SpecItem label="TRANSMISSION" value={car.transmission} />
            <SpecItem label="CONDITION" value={car.condition} />
            <SpecItem label="HARGA" value={car.priceLabel} />
            <SpecItem label="AVAILABILITY" value={car.status === "published" ? "Available" : car.status === "coming_soon" ? "Coming Soon" : car.status === "reserved" ? "Reserved" : car.status === "sold" ? "Sold" : "Hubungi tim kami"} />
          </div>
        </div>
      </section>

      {/* RECORDED VEHICLE SPECIFICATIONS */}
      <section
        id="recorded-specification"
        className="scroll-mt-20 bg-[#E7E3D9] px-5 py-12 sm:px-8 sm:py-16 lg:px-14 lg:py-20"
      >
        <div className="mx-auto grid max-w-[1500px] gap-10 lg:grid-cols-[1fr_.8fr] lg:gap-16">
          <div>
            <SectionLabel>03 / RECORDED SPECIFICATION</SectionLabel>
            <h2 className="mt-4 max-w-2xl text-2xl font-light tracking-[-.045em] sm:text-3xl lg:text-4xl">
              Kondisi unit sebagaimana tercatat.
            </h2>
            <p className="mt-4 max-w-2xl text-xs leading-6 text-[#626B70] sm:text-[13px] sm:leading-7">
              Rincian berikut merangkum informasi kendaraan sebagaimana tercatat dalam inventaris PRESTIGE CROWN. Gunakan foto dan keterangan yang tersedia untuk memahami karakter unit sebelum menghubungi tim kami.
            </p>

            <div className="mt-10 space-y-2">
              {[
                { id: "exterior", number: "01", label: "EXTERIOR", detail: "Warna bodi yang tercatat pada inventaris.", value: car.exterior_color },
                { id: "wheels", number: "02", label: "WHEEL DESIGN", detail: "Desain roda yang tercatat pada inventaris.", value: car.wheel_design },
                { id: "interior", number: "03", label: "INTERIOR", detail: "Trim kabin yang tercatat pada inventaris.", value: car.interior_trim },
                { id: "usage", number: "04", label: "USAGE", detail: "Catatan jarak tempuh kendaraan.", value: car.mileage },
              ].map((item) => {
                const isOpen = expandedSpec === item.id;
                const panelId = "vehicle-spec-" + item.id;
                return (
                  <div key={item.id} className={"pc-spec-accordion " + (isOpen ? "is-open" : "")}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setExpandedSpec(isOpen ? "" : item.id)}
                      className="flex min-h-[76px] w-full items-center gap-4 px-4 py-4 text-left sm:px-5"
                    >
                      <span className="text-[9px] font-semibold tracking-[.16em] text-[#A17D43]">{item.number}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[10px] font-semibold tracking-[.15em] text-[#202527]">{item.label}</span>
                        <span className="mt-1 block text-[11px] text-[#737B7E]">{item.detail}</span>
                      </span>
                      <span className={"pc-spec-accordion-icon " + (isOpen ? "is-open" : "")} aria-hidden="true">+</span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={panelId}
                          initial={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: reduceMotion ? 0.12 : 0.28, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <p className="border-t border-[#E6E2D9] px-4 py-5 text-sm font-medium text-[#202527] sm:px-5">{item.value || "Information unavailable"}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>

          <aside className="h-fit border border-[#D9D5CA] bg-white p-5 sm:p-6 lg:sticky lg:top-24">
            <SectionLabel>PRESTIGE CROWN / CATATAN UNIT</SectionLabel>
            <h3 className="mt-4 text-2xl font-light">{car.name}</h3>
            <p className="mt-2 text-[9px] tracking-[.16em] text-[#626B70]">{car.brand} / {car.year}</p>
            <div className="mt-7 space-y-5 border-t border-[#D9D5CA] pt-6">
              <SpecItem label="WARNA EKSTERIOR" value={car.exterior_color} />
              <SpecItem label="DESAIN RODA" value={car.wheel_design} />
              <SpecItem label="INTERIOR" value={car.interior_trim} />
            </div>
            <p className="mt-6 text-[10px] leading-6 text-[#626B70]">
              Hubungi tim kami untuk menanyakan spesifikasi, ketersediaan, atau informasi pemeriksaan unit ini.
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
      <section id="private-enquiry" className="relative scroll-mt-24 overflow-hidden bg-[#101416] px-5 py-12 text-white sm:px-8 sm:py-16 lg:px-14 lg:py-20">
        <div className="pointer-events-none absolute -right-32 -top-32 h-[500px] w-[500px] rounded-full border border-white/[.06]" />
        <div className="pointer-events-none absolute -right-16 -top-16 h-[360px] w-[360px] rounded-full border border-white/[.06]" />

        <div className="relative mx-auto flex max-w-[1500px] flex-col justify-between gap-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <SectionLabel>04 / PRIVATE ENQUIRY</SectionLabel>

            <h2 className="mt-4 text-2xl font-light leading-tight tracking-[-.04em] sm:text-3xl lg:text-4xl">
              Tanyakan detail kendaraan ini.
            </h2>

            <p className="mt-5 max-w-lg text-sm leading-7 text-white/50">
              Hubungi tim PRESTIGE CROWN untuk membahas kendaraan ini, meninjau informasi yang tersedia, dan menanyakan jadwal kunjungan.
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
      <footer className="bg-[#101416] px-6 py-9 text-center">
        <p className="text-[10px] font-semibold tracking-[.25em] text-white">
          PRESTIGE CROWN
        </p>

        <p className="mt-3 text-[8px] tracking-[.2em] text-white/40">
          PILIHAN KENDARAAN PRESTIGE.
        </p>

        <div className="mx-auto mt-7 h-px max-w-32 bg-[#C5A66A]/50" />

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
        <main className="flex min-h-screen items-center justify-center bg-[#E7E3D9] text-[#101416]">
          <p className="text-xs tracking-[0.2em] text-[#C5A66A]">
            <span className="pc-skeleton inline-block h-3 w-36" />
          </p>
        </main>
      }
    >
      <VehicleDetailContent />
    </Suspense>
  );
}