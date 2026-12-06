"use client";

import {
  useMemo,
  useState,
  useEffect,
  useCallback,
  type FormEvent,
} from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import VehicleModelViewer from "../components/VehicleModelViewer";
import {
  COMPARE_STORAGE_KEY,
  MAX_COMPARE_VEHICLES,
  VEHICLES_UPDATED_EVENT,
  normalizeCompareSlugs,
} from "@/lib/vehicle-compare";

type VehicleStatus = "published" | "coming_soon" | "reserved" | "sold";

type Car = {
  slug: string;
  name: string;
  brand: string;
  category: string;
  year: string;
  condition: "New" | "Pre-Owned";
  price: string;
  power: string;
  transmission: string;
  mileage: string;
  exteriorColor: string;
  wheelDesign: string;
  interiorTrim: string;
  model3dUrl: string;
  image: string;
  gallery: string[];
  status: VehicleStatus;
  isSelected: boolean;
};

type RequestType = "configuration" | "enquiry";

const WISHLIST_KEY = "prestige-crown-wishlist";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1400&q=85";

function formatVehiclePrice(price: number | string) {
  const value = Number(price);
  if (!Number.isFinite(value) || value <= 0) {
    return "Price on enquiry";
  }
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function priceValue(price: string) {
  const lower = price.toLowerCase();
  if (lower.includes("request") || lower.includes("enquiry") || lower.includes("contact")) {
    return Number.POSITIVE_INFINITY;
  }
  const normalized = price
    .replace(/rp/gi, "")
    .replace(/\s/g, "")
    .replace(/\./g, "")
    .replace(",", ".");
  const value = Number.parseFloat(normalized);
  return Number.isFinite(value) ? value : Number.POSITIVE_INFINITY;
}

function getStatusLabel(status: VehicleStatus) {
  switch (status) {
    case "published":
      return "Available";
    case "coming_soon":
      return "Coming soon";
    case "reserved":
      return "Reserved";
    case "sold":
      return "Sold";
    default:
      return "Unavailable";
  }
}

function getStatusStyle(status: VehicleStatus) {
  switch (status) {
    case "published":
      return "bg-[#1E6B4B] text-[#F7F7F4]";
    case "coming_soon":
      return "bg-[#8B6E3F] text-[#F7F7F4]";
    case "reserved":
      return "bg-[#8A530D] text-[#F7F7F4]";
    case "sold":
      return "bg-[#4E565E] text-[#F7F7F4]";
    default:
      return "bg-[#4E565E] text-[#F7F7F4]";
  }
}

function readStoredList(key: string): string[] {
  try {
    const stored = localStorage.getItem(key);
    const parsed = stored ? JSON.parse(stored) : [];
    if (!Array.isArray(parsed)) return [];
    if (key === COMPARE_STORAGE_KEY) return normalizeCompareSlugs(parsed);
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

function saveVehicleLists(favorites: string[], compareCars: string[]) {
  try {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(favorites));
    localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(normalizeCompareSlugs(compareCars)));
    window.dispatchEvent(new Event(VEHICLES_UPDATED_EVENT));
  } catch (error) {
    console.error("Unable to save vehicle lists:", error);
  }
}

function mapApiVehicle(vehicle: Record<string, unknown>): Car | null {
  const validStatuses: VehicleStatus[] = ["published", "coming_soon", "reserved", "sold"];
  if (
    typeof vehicle.slug !== "string" ||
    typeof vehicle.name !== "string" ||
    !validStatuses.includes(vehicle.status as VehicleStatus)
  ) {
    return null;
  }

  const mainImage =
    typeof vehicle.image === "string" && vehicle.image.trim()
      ? vehicle.image.trim()
      : FALLBACK_IMAGE;

  const additionalImages = [vehicle.image_2, vehicle.image_3, vehicle.image_4].filter(
    (image): image is string => typeof image === "string" && image.trim().length > 0
  );
  const gallery = Array.from(new Set([mainImage, ...additionalImages]));
  const price =
    typeof vehicle.price === "number" || typeof vehicle.price === "string" ? vehicle.price : 0;

  return {
    slug: vehicle.slug,
    name: vehicle.name,
    brand: String(vehicle.brand || "Prestige Crown"),
    category: String(vehicle.category || "Other"),
    year: String(vehicle.year || ""),
    condition: String(vehicle.condition || "").toLowerCase() === "new" ? "New" : "Pre-Owned",
    price: formatVehiclePrice(price),
    power: String(vehicle.power || "Not recorded"),
    transmission: String(vehicle.transmission || "Not recorded"),
    mileage: String(vehicle.mileage || "Not recorded"),
    exteriorColor: String(vehicle.exterior_color || "Not recorded"),
    wheelDesign: String(vehicle.wheel_design || "Not recorded"),
    interiorTrim: String(vehicle.interior_trim || "Not recorded"),
    model3dUrl: String(vehicle.model_3d_url || ""),
    image: mainImage,
    gallery,
    status: vehicle.status as VehicleStatus,
    isSelected: vehicle.is_selected === true,
  };
}

function ArrowIcon({ diagonal = false }: { diagonal?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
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

function HeartIcon({ filled = false }: { filled?: boolean }) {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} aria-hidden="true">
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
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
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

function VehicleSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-[4px] border border-[#111519]/12 bg-[#FFFFFF]"
    >
      <div className="pc-skeleton pc-skeleton--light aspect-[16/10]" />
      <div className="space-y-3 p-5">
        <div className="pc-skeleton pc-skeleton--light h-3 w-20" />
        <div className="pc-skeleton pc-skeleton--light h-6 w-3/4" />
        <div className="pc-skeleton pc-skeleton--light h-4 w-1/2" />
        <div className="pt-3">
          <div className="pc-skeleton pc-skeleton--light h-10 w-full" />
        </div>
      </div>
    </div>
  );
}

export default function CollectionPage() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();

  const [cars, setCars] = useState<Car[]>([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);
  const [vehiclesError, setVehiclesError] = useState("");

  const [activeCategory, setActiveCategory] = useState("ALL");
  const [activeBrand, setActiveBrand] = useState("ALL");
  const [activeYear, setActiveYear] = useState("ALL");
  const [saleType, setSaleType] = useState("ALL");
  const [minimumPrice, setMinimumPrice] = useState("");
  const [maximumPrice, setMaximumPrice] = useState("");
  const [auctionSlugs, setAuctionSlugs] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState("FEATURED");

  const [selectedCar, setSelectedCar] = useState<Car | null>(null);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedViewMode, setSelectedViewMode] = useState<"photo" | "3d">("photo");
  const [zoomImage, setZoomImage] = useState(false);

  const [favorites, setFavorites] = useState<string[]>([]);
  const [compareCars, setCompareCars] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);

  const [requestOpen, setRequestOpen] = useState(false);
  const [requestType, setRequestType] = useState<RequestType>("enquiry");
  const [requestName, setRequestName] = useState("");
  const [requestEmail, setRequestEmail] = useState("");
  const [requestPhone, setRequestPhone] = useState("");
  const [requestNote, setRequestNote] = useState("");
  const [enquiryType, setEnquiryType] = useState("availability");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [requestFeedback, setRequestFeedback] = useState("");
  const [requestSuccess, setRequestSuccess] = useState(false);

  const loadVehicles = useCallback(async () => {
    setVehiclesError("");
    try {
      const response = await fetch("/api/vehicles", { method: "GET", cache: "no-store" });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load vehicle collection.");
      }
      if (!Array.isArray(result.data)) {
        throw new Error("Invalid vehicle data received from server.");
      }

      const mappedVehicles: Car[] = result.data
        .map((vehicle: Record<string, unknown>): Car | null => mapApiVehicle(vehicle))
        .filter((vehicle: Car | null): vehicle is Car => vehicle !== null);

      setCars(mappedVehicles);

      const availableSlugs = new Set(mappedVehicles.map((vehicle) => vehicle.slug));
      const updatedFavorites = readStoredList(WISHLIST_KEY).filter((slug) =>
        availableSlugs.has(slug)
      );
      const updatedCompare = readStoredList(COMPARE_STORAGE_KEY).filter((slug) =>
        availableSlugs.has(slug)
      );

      setFavorites(updatedFavorites);
      setCompareCars(updatedCompare);
      saveVehicleLists(updatedFavorites, updatedCompare);
    } catch (error) {
      console.error("Vehicle collection error:", error);
      setVehiclesError(
        error instanceof Error ? error.message : "Something went wrong while loading vehicles."
      );
    } finally {
      setVehiclesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadVehicles();
  }, [loadVehicles]);

  useEffect(() => {
    let active = true;
    async function loadAuctionVehicles() {
      try {
        const response = await fetch("/api/auctions", { cache: "no-store" });
        const result = await response.json();
        if (!active || !response.ok || !result.success || !Array.isArray(result.auctions)) return;

        const slugs = result.auctions
          .filter(
            (auction: { status: string }) =>
              auction.status === "live" || auction.status === "scheduled"
          )
          .map((auction: { vehicle?: { slug?: string } }) => auction.vehicle?.slug)
          .filter((slug: unknown): slug is string => typeof slug === "string" && slug.length > 0);

        setAuctionSlugs(Array.from(new Set<string>(slugs)));
      } catch {
        if (active) setAuctionSlugs([]);
      }
    }
    void loadAuctionVehicles();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const syncVehicleLists = () => {
      setFavorites(readStoredList(WISHLIST_KEY));
      setCompareCars(readStoredList(COMPARE_STORAGE_KEY));
    };
    syncVehicleLists();
    window.addEventListener("storage", syncVehicleLists);
    window.addEventListener(VEHICLES_UPDATED_EVENT, syncVehicleLists);
    return () => {
      window.removeEventListener("storage", syncVehicleLists);
      window.removeEventListener(VEHICLES_UPDATED_EVENT, syncVehicleLists);
    };
  }, []);

  useEffect(() => {
    const modalOpen = Boolean(selectedCar) || requestOpen || compareOpen || wishlistOpen;
    document.body.style.overflow = modalOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [selectedCar, requestOpen, compareOpen, wishlistOpen]);

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (zoomImage) setZoomImage(false);
      else if (requestOpen && !submitting) setRequestOpen(false);
      else if (wishlistOpen) setWishlistOpen(false);
      else if (compareOpen) setCompareOpen(false);
      else if (selectedCar) setSelectedCar(null);
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [zoomImage, requestOpen, submitting, wishlistOpen, compareOpen, selectedCar]);

  const categories = useMemo(
    () => ["ALL", ...Array.from(new Set(cars.map((car) => car.category))).sort()],
    [cars]
  );

  const brands = useMemo(
    () => Array.from(new Set(cars.map((car) => car.brand))).sort(),
    [cars]
  );

  const years = useMemo(
    () =>
      Array.from(new Set(cars.map((car) => car.year)))
        .filter(Boolean)
        .sort((a, b) => Number(b) - Number(a)),
    [cars]
  );

  const filteredCars = useMemo(() => {
    const query = search.toLowerCase().trim();
    const result = cars.filter((car) => {
      const matchesCategory = activeCategory === "ALL" || car.category === activeCategory;
      const matchesBrand = activeBrand === "ALL" || car.brand === activeBrand;
      const matchesYear = activeYear === "ALL" || car.year === activeYear;
      const matchesSaleType =
        saleType === "ALL" ||
        (saleType === "AUCTION" && auctionSlugs.includes(car.slug)) ||
        (saleType === "DIRECT" && !auctionSlugs.includes(car.slug));

      const parsedPrice = priceValue(car.price);
      const matchesMin = !minimumPrice || parsedPrice >= Number(minimumPrice);
      const matchesMax = !maximumPrice || parsedPrice <= Number(maximumPrice);

      const matchesSearch =
        !query ||
        car.name.toLowerCase().includes(query) ||
        car.brand.toLowerCase().includes(query) ||
        car.category.toLowerCase().includes(query) ||
        car.year.includes(query);

      return (
        matchesCategory &&
        matchesBrand &&
        matchesYear &&
        matchesSaleType &&
        matchesMin &&
        matchesMax &&
        matchesSearch
      );
    });

    switch (sortOrder) {
      case "NEWEST":
        result.sort((a, b) => Number(b.year) - Number(a.year));
        break;
      case "PRICE_LOW":
        result.sort((a, b) => priceValue(a.price) - priceValue(b.price));
        break;
      case "PRICE_HIGH":
        result.sort((a, b) => priceValue(b.price) - priceValue(a.price));
        break;
      default:
        result.sort((a, b) => Number(b.isSelected) - Number(a.isSelected));
    }

    return result;
  }, [
    cars,
    activeCategory,
    activeBrand,
    activeYear,
    saleType,
    auctionSlugs,
    minimumPrice,
    maximumPrice,
    search,
    sortOrder,
  ]);

  const wishlistVehicles = useMemo(
    () => cars.filter((car) => favorites.includes(car.slug)),
    [cars, favorites]
  );

  const similarCars = useMemo(() => {
    if (!selectedCar) return [];
    return cars
      .filter(
        (car) =>
          car.slug !== selectedCar.slug &&
          (car.category === selectedCar.category || car.brand === selectedCar.brand)
      )
      .slice(0, 3);
  }, [cars, selectedCar]);

  const hasActiveFilters =
    activeCategory !== "ALL" ||
    activeBrand !== "ALL" ||
    activeYear !== "ALL" ||
    saleType !== "ALL" ||
    Boolean(minimumPrice) ||
    Boolean(maximumPrice) ||
    Boolean(search.trim());

  function openCar(car: Car) {
    setSelectedCar(car);
    setActiveImage(0);
    setSelectedViewMode("photo");
    setZoomImage(false);
  }

  function closeCar() {
    setSelectedCar(null);
    setZoomImage(false);
  }

  function resetFilters() {
    setActiveCategory("ALL");
    setActiveBrand("ALL");
    setActiveYear("ALL");
    setSaleType("ALL");
    setMinimumPrice("");
    setMaximumPrice("");
    setSearch("");
    setSortOrder("FEATURED");
  }

  function toggleFavorite(slug: string) {
    const updatedFavorites = favorites.includes(slug)
      ? favorites.filter((item) => item !== slug)
      : [...favorites, slug];
    setFavorites(updatedFavorites);
    saveVehicleLists(updatedFavorites, compareCars);
  }

  function toggleCompare(slug: string) {
    let updatedCompare: string[];
    if (compareCars.includes(slug)) {
      updatedCompare = compareCars.filter((item) => item !== slug);
    } else {
      if (compareCars.length >= MAX_COMPARE_VEHICLES) return;
      updatedCompare = [...compareCars, slug];
    }
    setCompareCars(updatedCompare);
    saveVehicleLists(favorites, updatedCompare);
  }

  function openRequest(type: RequestType) {
    if (type === "configuration" && selectedCar?.status !== "published") return;
    setRequestType(type);
    setRequestNote("");
    setPreferredDate("");
    setPreferredTime("");
    setRequestFeedback("");
    setRequestSuccess(false);
    setEnquiryType("availability");
    setRequestOpen(true);
  }

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedCar || submitting) return;

    if (requestType === "configuration" && selectedCar.status !== "published") {
      setRequestFeedback("Configuration requests are only available for published vehicles.");
      return;
    }

    if (
      requestType === "enquiry" &&
      enquiryType === "test_drive" &&
      (!preferredDate || !preferredTime)
    ) {
      setRequestFeedback("Please choose your preferred viewing date and time.");
      return;
    }

    setSubmitting(true);
    setRequestFeedback("");

    const payload =
      requestType === "configuration"
        ? {
            type: "configuration",
            full_name: requestName.trim(),
            email: requestEmail.trim(),
            phone: requestPhone.trim(),
            vehicle_name: `${selectedCar.brand} ${selectedCar.name}`,
            vehicle_slug: selectedCar.slug,
            paint: selectedCar.exteriorColor,
            wheel: selectedCar.wheelDesign,
            interior: selectedCar.interiorTrim,
            note: requestNote.trim(),
          }
        : {
            type: "enquiry",
            full_name: requestName.trim(),
            email: requestEmail.trim(),
            phone: requestPhone.trim(),
            vehicle_name: `${selectedCar.brand} ${selectedCar.name}`,
            vehicle_slug: selectedCar.slug,
            enquiry_type: enquiryType,
            ...(enquiryType === "test_drive"
              ? { preferred_date: preferredDate, preferred_time: preferredTime }
              : {}),
            note: requestNote.trim(),
          };

    try {
      const response = await fetch("/api/concierge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Your request could not be submitted. Please try again."
        );
      }
      setRequestSuccess(true);
      setRequestFeedback(
        "Your request has been submitted. Our concierge team will follow up shortly."
      );
    } catch (error) {
      setRequestSuccess(false);
      setRequestFeedback(
        error instanceof Error ? error.message : "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="pc-shop-page min-h-screen overflow-x-clip bg-[#F3F0E8] text-[#202527]">
      <SiteHeader />

      {/* COLLECTION HEADER */}
      <section className="pc-dark-surface px-4 pb-12 pt-28 sm:px-6 sm:pb-16 sm:pt-32 lg:px-10">
        <div className="mx-auto grid max-w-[1440px] gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
          <div>
            <h1 className="pc-display max-w-4xl text-4xl font-bold text-[#F7F7F4] sm:text-5xl lg:text-[3.25rem]">
              The Prestige Crown Collection
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-[#B5BEC7]">
              Every published vehicle in our showroom, indexed with verified photography, recorded
              mileage, drivetrain specs, and live auction status.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 lg:justify-end">
            <button
              type="button"
              onClick={() => setWishlistOpen(true)}
              className="pc-btn pc-btn-outline-dark"
            >
              <HeartIcon filled={favorites.length > 0} />
              <span>Wishlist ({favorites.length})</span>
            </button>
            <button
              type="button"
              onClick={() => router.push("/compare")}
              className="pc-btn pc-btn-cobalt"
            >
              <CompareIcon />
              <span>
                Compare ({compareCars.length}/{MAX_COMPARE_VEHICLES})
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* FILTER BAR */}
      <section className="border-b border-[#111519]/12 bg-[#FFFFFF] px-4 py-6 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-[1440px] space-y-5">
          {/* Category pills */}
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
            {categories.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  aria-pressed={active}
                  className={`min-h-11 rounded-[2px] border px-4 text-xs font-semibold transition-colors ${
                    active
                      ? "border-[#8B6E3F] bg-[#8B6E3F] text-[#F7F7F4]"
                      : "border-[#111519]/15 bg-[#F4F3EE] text-[#111519] hover:border-[#8B6E3F]"
                  }`}
                >
                  {category === "ALL" ? "All categories" : category}
                </button>
              );
            })}
          </div>

          {/* Search & structured filters */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <label className="block lg:col-span-2">
              <span className="mb-1 block text-xs font-semibold text-[#4E565E]">Search</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Model, brand, or year..."
                className="min-h-11 w-full rounded-[2px] border border-[#111519]/20 bg-[#FAF9F6] px-3.5 text-sm text-[#111519] focus:border-[#8B6E3F]"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#4E565E]">Brand</span>
              <select
                value={activeBrand}
                onChange={(event) => setActiveBrand(event.target.value)}
                className="min-h-11 w-full rounded-[2px] border border-[#111519]/20 bg-[#FAF9F6] px-3 text-sm text-[#111519] focus:border-[#8B6E3F]"
              >
                <option value="ALL">All brands</option>
                {brands.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#4E565E]">Year</span>
              <select
                value={activeYear}
                onChange={(event) => setActiveYear(event.target.value)}
                className="min-h-11 w-full rounded-[2px] border border-[#111519]/20 bg-[#FAF9F6] px-3 text-sm text-[#111519] focus:border-[#8B6E3F]"
              >
                <option value="ALL">All years</option>
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#4E565E]">Channel</span>
              <select
                value={saleType}
                onChange={(event) => setSaleType(event.target.value)}
                className="min-h-11 w-full rounded-[2px] border border-[#111519]/20 bg-[#FAF9F6] px-3 text-sm text-[#111519] focus:border-[#8B6E3F]"
              >
                <option value="ALL">All channels</option>
                <option value="DIRECT">Direct showroom</option>
                <option value="AUCTION">In auction</option>
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#4E565E]">Sort by</span>
              <select
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
                className="min-h-11 w-full rounded-[2px] border border-[#111519]/20 bg-[#FAF9F6] px-3 text-sm text-[#111519] focus:border-[#8B6E3F]"
              >
                <option value="FEATURED">Selected first</option>
                <option value="NEWEST">Newest year</option>
                <option value="PRICE_LOW">Price: low to high</option>
                <option value="PRICE_HIGH">Price: high to low</option>
              </select>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#4E565E]">
                Minimum price (IDR)
              </span>
              <input
                type="number"
                min={0}
                value={minimumPrice}
                onChange={(event) => setMinimumPrice(event.target.value)}
                placeholder="No minimum"
                className="pc-numeric min-h-11 w-full rounded-[2px] border border-[#111519]/20 bg-[#FAF9F6] px-3.5 text-sm text-[#111519] focus:border-[#8B6E3F]"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#4E565E]">
                Maximum price (IDR)
              </span>
              <input
                type="number"
                min={0}
                value={maximumPrice}
                onChange={(event) => setMaximumPrice(event.target.value)}
                placeholder="No maximum"
                className="pc-numeric min-h-11 w-full rounded-[2px] border border-[#111519]/20 bg-[#FAF9F6] px-3.5 text-sm text-[#111519] focus:border-[#8B6E3F]"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="pc-numeric text-sm font-medium text-[#4E565E]" aria-live="polite">
                Showing <strong className="text-[#111519]">{filteredCars.length}</strong> of{" "}
                {cars.length} vehicles
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="pc-btn pc-btn-outline-light"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* INVENTORY GRID */}
      <section className="px-4 py-10 sm:px-6 sm:py-14 lg:px-10">
        <div className="mx-auto max-w-[1440px]">
          {vehiclesLoading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
              {[1, 2, 3, 4, 5, 6].map((item) => (
                <VehicleSkeleton key={item} />
              ))}
            </div>
          ) : vehiclesError ? (
            <div className="rounded-[4px] border border-[#B42824]/30 bg-white px-6 py-14 text-center">
              <h2 className="pc-display text-2xl font-bold text-[#111519]">
                Unable to load collection
              </h2>
              <p className="mt-2 text-sm text-[#4E565E]">{vehiclesError}</p>
              <button
                type="button"
                onClick={() => {
                  setVehiclesLoading(true);
                  void loadVehicles();
                }}
                className="pc-btn pc-btn-cobalt mt-6"
              >
                Try again
              </button>
            </div>
          ) : filteredCars.length === 0 ? (
            <div className="rounded-[4px] border border-[#111519]/15 bg-white px-6 py-16 text-center">
              <h2 className="pc-display text-2xl font-bold text-[#111519]">
                No matching vehicles found
              </h2>
              <p className="mt-2 text-sm text-[#4E565E]">
                Adjust or clear your active search and filter criteria to view the full catalogue.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="pc-btn pc-btn-cobalt mt-6"
                >
                  Reset all filters
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-10">
              {/* LEAD SHOWROOM FEATURE — breaks the uniform grid */}
              {filteredCars[0] && (() => {
                const lead = filteredCars[0];
                const leadFav = favorites.includes(lead.slug);
                const leadComp = compareCars.includes(lead.slug);
                const leadAuction = auctionSlugs.includes(lead.slug);
                return (
                  <article className="pc-shop-featured group grid overflow-hidden rounded-[4px] border border-[#111519]/15 bg-[#FFFFFF] lg:grid-cols-[1.35fr_0.65fr]">
                    <Link
                      href={`/shop/${lead.slug}`}
                      className="pc-image-frame relative block min-h-[260px] sm:min-h-[380px] lg:min-h-[440px]"
                    >
                      <img
                        src={lead.image}
                        alt={`${lead.brand} ${lead.name}`}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                        <span className={`rounded-[2px] px-2.5 py-1 text-xs font-semibold ${getStatusStyle(lead.status)}`}>
                          {getStatusLabel(lead.status)}
                        </span>
                        {leadAuction && (
                          <span className="rounded-[2px] bg-[#B92B27] px-2.5 py-1 text-xs font-semibold text-[#F7F7F4]">
                            Auction lot
                          </span>
                        )}
                      </div>
                    </Link>

                    <div className="flex flex-col justify-between border-t border-[#111519]/12 p-6 sm:p-8 lg:border-l lg:border-t-0">
                      <div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#8B6E3F]">{lead.brand}</span>
                          <span className="pc-numeric text-[#4E565E]">{lead.year} · {lead.condition}</span>
                        </div>
                        <h2 className="pc-display mt-2 text-2xl font-bold text-[#111519] sm:text-3xl">
                          <Link href={`/shop/${lead.slug}`} className="hover:text-[#8B6E3F]">
                            {lead.name}
                          </Link>
                        </h2>
                        <dl className="mt-5 divide-y divide-[#111519]/12 border-y border-[#111519]/12 text-sm">
                          <div className="flex justify-between py-2.5">
                            <dt className="text-[#4E565E]">Power</dt>
                            <dd className="font-semibold">{lead.power}</dd>
                          </div>
                          <div className="flex justify-between py-2.5">
                            <dt className="text-[#4E565E]">Mileage</dt>
                            <dd className="pc-numeric font-semibold">
                              {lead.mileage !== "Not recorded" ? `${lead.mileage} km` : "—"}
                            </dd>
                          </div>
                          <div className="flex justify-between py-2.5">
                            <dt className="text-[#4E565E]">Transmission</dt>
                            <dd className="font-semibold">{lead.transmission}</dd>
                          </div>
                        </dl>
                        <p className="pc-numeric mt-5 text-2xl font-bold text-[#111519]">{lead.price}</p>
                      </div>

                      <div className="mt-6 space-y-2.5">
                        <div className="flex gap-2">
                          <Link href={`/shop/${lead.slug}`} className="pc-btn pc-btn-signal flex-1">
                            View dossier
                            <ArrowIcon diagonal />
                          </Link>
                          <button type="button" onClick={() => openCar(lead)} className="pc-btn pc-btn-outline-light">
                            Quick view
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => toggleFavorite(lead.slug)}
                            aria-pressed={leadFav}
                            className={`flex min-h-11 items-center justify-center gap-2 rounded-[2px] border px-3 text-xs font-semibold ${
                              leadFav ? "border-[#8B6E3F] bg-[#C5A66A]/15 text-[#765A30]" : "border-[#111519]/15 text-[#4E565E]"
                            }`}
                          >
                            <HeartIcon filled={leadFav} />
                            <span>{leadFav ? "Saved" : "Save"}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCompare(lead.slug)}
                            aria-pressed={leadComp}
                            disabled={!leadComp && compareCars.length >= MAX_COMPARE_VEHICLES}
                            className={`flex min-h-11 items-center justify-center gap-2 rounded-[2px] border px-3 text-xs font-semibold disabled:opacity-45 ${
                              leadComp ? "border-[#8B6E3F] bg-[#8B6E3F]/10 text-[#8B6E3F]" : "border-[#111519]/15 text-[#4E565E]"
                            }`}
                          >
                            <CompareIcon />
                            <span>{leadComp ? "Compared" : "Compare"}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })()}

              {filteredCars.length > 1 && (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredCars.slice(1).map((car) => {
                const isFav = favorites.includes(car.slug);
                const isComp = compareCars.includes(car.slug);
                const isAuction = auctionSlugs.includes(car.slug);

                return (
                  <article
                    key={car.slug}
                    className="pc-card pc-shop-card group flex flex-col overflow-hidden"
                  >
                    <Link
                      href={`/shop/${car.slug}`}
                      className="pc-image-frame relative block aspect-[16/10]"
                    >
                      <img
                        src={car.image}
                        alt={`${car.brand} ${car.name}`}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                        <span
                          className={`rounded-[2px] px-2.5 py-1 text-xs font-semibold ${getStatusStyle(
                            car.status
                          )}`}
                        >
                          {getStatusLabel(car.status)}
                        </span>
                        {isAuction && (
                          <span className="rounded-[2px] bg-[#B92B27] px-2.5 py-1 text-xs font-semibold text-[#F7F7F4]">
                            Auction lot
                          </span>
                        )}
                      </div>
                    </Link>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#8B6E3F]">{car.brand}</span>
                          <span className="pc-numeric text-xs font-medium text-[#4E565E]">
                            {car.year || "—"} · {car.condition}
                          </span>
                        </div>

                        <h2 className="pc-display mt-1.5 text-xl font-bold text-[#111519]">
                          <Link href={`/shop/${car.slug}`} className="hover:text-[#8B6E3F]">
                            {car.name}
                          </Link>
                        </h2>

                        <dl className="mt-4 grid grid-cols-2 gap-3 border-y border-[#111519]/12 py-3 text-xs">
                          <div>
                            <dt className="text-[#4E565E]">Mileage</dt>
                            <dd className="pc-numeric mt-0.5 font-semibold text-[#111519]">
                              {car.mileage !== "Not recorded" ? `${car.mileage} km` : "—"}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#4E565E]">Transmission</dt>
                            <dd className="mt-0.5 truncate font-semibold text-[#111519]">
                              {car.transmission}
                            </dd>
                          </div>
                        </dl>

                        <p className="pc-numeric mt-4 text-lg font-bold text-[#111519]">
                          {car.price}
                        </p>
                      </div>

                      <div className="mt-5 space-y-2.5">
                        <div className="flex gap-2">
                          <Link
                            href={`/shop/${car.slug}`}
                            className="pc-btn pc-btn-cobalt flex-1"
                          >
                            View dossier
                            <ArrowIcon diagonal />
                          </Link>
                          <button
                            type="button"
                            onClick={() => openCar(car)}
                            className="pc-btn pc-btn-outline-light"
                          >
                            Quick view
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => toggleFavorite(car.slug)}
                            aria-pressed={isFav}
                            className={`flex min-h-11 items-center justify-center gap-2 rounded-[2px] border px-3 text-xs font-semibold transition-colors ${
                              isFav
                                ? "border-[#8B6E3F] bg-[#C5A66A]/15 text-[#765A30]"
                                : "border-[#111519]/15 text-[#4E565E] hover:border-[#111519]/40 hover:text-[#111519]"
                            }`}
                          >
                            <HeartIcon filled={isFav} />
                            <span>{isFav ? "Saved" : "Save"}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleCompare(car.slug)}
                            aria-pressed={isComp}
                            disabled={!isComp && compareCars.length >= MAX_COMPARE_VEHICLES}
                            className={`flex min-h-11 items-center justify-center gap-2 rounded-[2px] border px-3 text-xs font-semibold transition-colors disabled:opacity-45 ${
                              isComp
                                ? "border-[#8B6E3F] bg-[#8B6E3F]/10 text-[#8B6E3F]"
                                : "border-[#111519]/15 text-[#4E565E] hover:border-[#111519]/40 hover:text-[#111519]"
                            }`}
                          >
                            <CompareIcon />
                            <span>{isComp ? "Compared" : "Compare"}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* QUICK VIEW MODAL */}
      <AnimatePresence>
        {selectedCar && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-[#11161C]/75 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeCar();
            }}
          >
            <motion.div
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role="dialog"
              aria-modal="true"
              aria-label={`${selectedCar.brand} ${selectedCar.name} quick preview`}
              className="my-auto w-full max-w-4xl overflow-hidden rounded-[6px] border border-[#111519]/20 bg-[#FFFFFF] text-[#111519] shadow-[0_24px_56px_rgb(17_22_28/35%)]"
            >
              <div className="flex items-center justify-between border-b border-[#111519]/12 bg-[#11161C] px-6 py-4 text-[#F7F7F4]">
                <div>
                  <p className="text-xs font-semibold text-[#E0CCA0]">{selectedCar.brand}</p>
                  <h2 className="pc-display text-xl font-bold">{selectedCar.name}</h2>
                </div>
                <button
                  type="button"
                  onClick={closeCar}
                  aria-label="Close preview"
                  className="flex h-11 w-11 items-center justify-center rounded-[2px] border border-white/25 text-lg text-[#F7F7F4] hover:bg-white/10"
                >
                  ×
                </button>
              </div>

              <div className="grid lg:grid-cols-[1.2fr_0.8fr]">
                <div className="bg-[#11161C] p-4 sm:p-6">
                  <div className="relative aspect-[16/10] overflow-hidden rounded-[4px] bg-[#1A2129]">
                    {selectedViewMode === "3d" && selectedCar.model3dUrl ? (
                      <VehicleModelViewer
                        modelUrl={selectedCar.model3dUrl}
                        imageUrl={selectedCar.image}
                        alt={`${selectedCar.brand} ${selectedCar.name} 3D model`}
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => setZoomImage(true)}
                        className="group relative block h-full w-full"
                        aria-label="Enlarge photograph"
                      >
                        <img
                          src={selectedCar.gallery[activeImage] || selectedCar.image}
                          alt={`${selectedCar.brand} ${selectedCar.name}`}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute bottom-3 right-3 rounded-[2px] bg-[#11161C]/85 px-3 py-1.5 text-xs font-medium text-[#F7F7F4]">
                          Click to enlarge
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                      {selectedCar.gallery.map((img, idx) => (
                        <button
                          key={`${img}-${idx}`}
                          type="button"
                          onClick={() => {
                            setSelectedViewMode("photo");
                            setActiveImage(idx);
                          }}
                          aria-label={`View photo ${idx + 1}`}
                          className={`h-12 w-16 overflow-hidden rounded-[2px] border-2 ${
                            selectedViewMode === "photo" && activeImage === idx
                              ? "border-[#E0CCA0]"
                              : "border-white/20 opacity-70 hover:opacity-100"
                          }`}
                        >
                          <img src={img} alt="" className="h-full w-full object-cover" />
                        </button>
                      ))}
                    </div>

                    {selectedCar.model3dUrl && (
                      <div className="flex gap-1 rounded-[2px] border border-white/20 p-1">
                        <button
                          type="button"
                          onClick={() => setSelectedViewMode("photo")}
                          className={`min-h-9 rounded-[2px] px-3 text-xs font-semibold ${
                            selectedViewMode === "photo"
                              ? "bg-[#F7F7F4] text-[#111519]"
                              : "text-[#F7F7F4]"
                          }`}
                        >
                          Photo
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedViewMode("3d")}
                          className={`min-h-9 rounded-[2px] px-3 text-xs font-semibold ${
                            selectedViewMode === "3d"
                              ? "bg-[#8B6E3F] text-[#F7F7F4]"
                              : "text-[#F7F7F4]"
                          }`}
                        >
                          3D View
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-[2px] px-2.5 py-1 text-xs font-semibold ${getStatusStyle(
                          selectedCar.status
                        )}`}
                      >
                        {getStatusLabel(selectedCar.status)}
                      </span>
                      <span className="pc-numeric text-sm font-medium text-[#4E565E]">
                        {selectedCar.year} · {selectedCar.condition}
                      </span>
                    </div>

                    <p className="pc-numeric mt-4 text-2xl font-bold text-[#111519]">
                      {selectedCar.price}
                    </p>

                    <dl className="mt-5 divide-y divide-[#111519]/12 border-y border-[#111519]/12 text-sm">
                      <div className="flex justify-between py-2.5">
                        <dt className="text-[#4E565E]">Power</dt>
                        <dd className="font-semibold">{selectedCar.power}</dd>
                      </div>
                      <div className="flex justify-between py-2.5">
                        <dt className="text-[#4E565E]">Transmission</dt>
                        <dd className="font-semibold">{selectedCar.transmission}</dd>
                      </div>
                      <div className="flex justify-between py-2.5">
                        <dt className="text-[#4E565E]">Mileage</dt>
                        <dd className="pc-numeric font-semibold">{selectedCar.mileage} km</dd>
                      </div>
                      <div className="flex justify-between py-2.5">
                        <dt className="text-[#4E565E]">Exterior colour</dt>
                        <dd className="font-semibold">{selectedCar.exteriorColor}</dd>
                      </div>
                      <div className="flex justify-between py-2.5">
                        <dt className="text-[#4E565E]">Wheel design</dt>
                        <dd className="font-semibold">{selectedCar.wheelDesign}</dd>
                      </div>
                      <div className="flex justify-between py-2.5">
                        <dt className="text-[#4E565E]">Interior trim</dt>
                        <dd className="font-semibold">{selectedCar.interiorTrim}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-6 space-y-2.5">
                    <Link
                      href={`/shop/${selectedCar.slug}`}
                      className="pc-btn pc-btn-cobalt w-full"
                    >
                      Open full vehicle dossier
                      <ArrowIcon diagonal />
                    </Link>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => openRequest("enquiry")}
                        className="pc-btn pc-btn-signal"
                      >
                        Enquire
                      </button>
                      <button
                        type="button"
                        disabled={selectedCar.status !== "published"}
                        onClick={() => openRequest("configuration")}
                        className="pc-btn pc-btn-outline-light disabled:opacity-40"
                      >
                        Send spec
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {similarCars.length > 0 && (
                <div className="border-t border-[#111519]/12 bg-[#F4F3EE] px-6 py-5">
                  <p className="text-xs font-semibold text-[#4E565E]">Similar vehicles</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    {similarCars.map((sim) => (
                      <button
                        key={sim.slug}
                        type="button"
                        onClick={() => openCar(sim)}
                        className="flex items-center gap-3 rounded-[4px] border border-[#111519]/15 bg-white p-2.5 text-left hover:border-[#8B6E3F]"
                      >
                        <img
                          src={sim.image}
                          alt=""
                          className="h-12 w-16 shrink-0 rounded-[2px] object-cover"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-semibold text-[#8B6E3F]">
                            {sim.brand}
                          </span>
                          <span className="block truncate text-sm font-semibold text-[#111519]">
                            {sim.name}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ZOOM LIGHTBOX */}
      {zoomImage && selectedCar && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Enlarged vehicle photograph"
          className="fixed inset-0 z-[110] flex items-center justify-center bg-[#11161C]/95 p-4"
          onClick={() => setZoomImage(false)}
        >
          <button
            type="button"
            onClick={() => setZoomImage(false)}
            aria-label="Close enlarged view"
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-[2px] border border-white/25 bg-[#11161C] text-xl text-[#F7F7F4]"
          >
            ×
          </button>
          <img
            src={selectedCar.gallery[activeImage] || selectedCar.image}
            alt={`${selectedCar.brand} ${selectedCar.name}`}
            className="max-h-[88vh] max-w-[92vw] object-contain"
          />
        </div>
      )}

      {/* WISHLIST DRAWER */}
      <AnimatePresence>
        {wishlistOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[95] flex justify-end bg-[#11161C]/70 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setWishlistOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Saved wishlist"
              className="flex h-full w-full max-w-md flex-col bg-[#FFFFFF] text-[#111519] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#111519]/12 bg-[#11161C] px-6 py-4 text-[#F7F7F4]">
                <h2 className="pc-display text-xl font-bold">
                  Saved Wishlist ({wishlistVehicles.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setWishlistOpen(false)}
                  aria-label="Close wishlist"
                  className="flex h-11 w-11 items-center justify-center rounded-[2px] border border-white/25 text-lg"
                >
                  ×
                </button>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto p-5">
                {wishlistVehicles.length === 0 ? (
                  <p className="py-12 text-center text-sm text-[#4E565E]">
                    No vehicles saved yet. Click Save on any vehicle card to build your shortlist.
                  </p>
                ) : (
                  wishlistVehicles.map((car) => (
                    <div
                      key={car.slug}
                      className="flex items-center gap-3 rounded-[4px] border border-[#111519]/15 p-3"
                    >
                      <img
                        src={car.image}
                        alt=""
                        className="h-16 w-24 shrink-0 rounded-[2px] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#8B6E3F]">{car.brand}</p>
                        <Link
                          href={`/shop/${car.slug}`}
                          onClick={() => setWishlistOpen(false)}
                          className="block truncate text-sm font-bold text-[#111519] hover:underline"
                        >
                          {car.name}
                        </Link>
                        <p className="pc-numeric text-xs font-medium text-[#4E565E]">{car.price}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(car.slug)}
                        aria-label={`Remove ${car.name} from wishlist`}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[2px] border border-[#111519]/15 text-[#8B6E3F] hover:bg-[#C5A66A]/15"
                      >
                        ×
                      </button>
                    </div>
                  ))
                )}
              </div>
              <div className="border-t border-[#111519]/12 p-5">
                <Link
                  href="/wishlist"
                  onClick={() => setWishlistOpen(false)}
                  className="pc-btn pc-btn-cobalt w-full"
                >
                  Open full Wishlist page
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* REQUEST MODAL */}
      <AnimatePresence>
        {requestOpen && selectedCar && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[105] flex items-center justify-center overflow-y-auto bg-[#11161C]/75 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !submitting) setRequestOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Submit concierge request"
              className="my-auto w-full max-w-xl overflow-hidden rounded-[6px] border border-[#111519]/20 bg-[#FFFFFF] text-[#111519] shadow-2xl"
            >
              <div className="flex items-center justify-between bg-[#11161C] px-6 py-4 text-[#F7F7F4]">
                <div>
                  <p className="text-xs font-semibold text-[#E0CCA0]">
                    {selectedCar.brand} {selectedCar.name}
                  </p>
                  <h2 className="pc-display text-xl font-bold">
                    {requestType === "configuration"
                      ? "Submit specification note"
                      : "Send showroom enquiry"}
                  </h2>
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setRequestOpen(false)}
                  aria-label="Close request form"
                  className="flex h-11 w-11 items-center justify-center rounded-[2px] border border-white/25 text-lg"
                >
                  ×
                </button>
              </div>

              <div className="p-6">
                {requestSuccess ? (
                  <div className="space-y-4">
                    <p className="rounded-[2px] bg-[#1E6B4B]/12 px-4 py-3 text-sm font-medium text-[#1E6B4B]">
                      {requestFeedback}
                    </p>
                    <button
                      type="button"
                      onClick={() => setRequestOpen(false)}
                      className="pc-btn pc-btn-dark"
                    >
                      Done
                    </button>
                  </div>
                ) : (
                  <form onSubmit={submitRequest} className="space-y-4">
                    <label className="block">
                      <span className="text-xs font-semibold text-[#111519]">Full name *</span>
                      <input
                        required
                        value={requestName}
                        onChange={(event) => setRequestName(event.target.value)}
                        className="mt-1 min-h-11 w-full rounded-[2px] border border-[#111519]/25 px-3 text-sm"
                      />
                    </label>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block">
                        <span className="text-xs font-semibold text-[#111519]">Email *</span>
                        <input
                          required
                          type="email"
                          value={requestEmail}
                          onChange={(event) => setRequestEmail(event.target.value)}
                          className="mt-1 min-h-11 w-full rounded-[2px] border border-[#111519]/25 px-3 text-sm"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs font-semibold text-[#111519]">Phone *</span>
                        <input
                          required
                          type="tel"
                          value={requestPhone}
                          onChange={(event) => setRequestPhone(event.target.value)}
                          className="mt-1 min-h-11 w-full rounded-[2px] border border-[#111519]/25 px-3 text-sm"
                        />
                      </label>
                    </div>
                    {requestType === "enquiry" && (
                      <>
                        <label className="block">
                          <span className="text-xs font-semibold text-[#111519]">Topic *</span>
                          <select
                            value={enquiryType}
                            onChange={(event) => setEnquiryType(event.target.value)}
                            className="mt-1 min-h-11 w-full rounded-[2px] border border-[#111519]/25 px-3 text-sm"
                          >
                            <option value="availability">Availability</option>
                            <option value="pricing">Pricing information</option>
                            <option value="specifications">Specifications</option>
                            <option value="test_drive">Schedule test drive / viewing</option>
                            <option value="other">Other</option>
                          </select>
                        </label>
                        {enquiryType === "test_drive" && (
                          <div className="grid gap-4 sm:grid-cols-2">
                            <label className="block">
                              <span className="text-xs font-semibold text-[#111519]">
                                Preferred date *
                              </span>
                              <input
                                type="date"
                                required
                                value={preferredDate}
                                onChange={(event) => setPreferredDate(event.target.value)}
                                className="mt-1 min-h-11 w-full rounded-[2px] border border-[#111519]/25 px-3 text-sm"
                              />
                            </label>
                            <label className="block">
                              <span className="text-xs font-semibold text-[#111519]">
                                Preferred time *
                              </span>
                              <input
                                type="time"
                                required
                                value={preferredTime}
                                onChange={(event) => setPreferredTime(event.target.value)}
                                className="mt-1 min-h-11 w-full rounded-[2px] border border-[#111519]/25 px-3 text-sm"
                              />
                            </label>
                          </div>
                        )}
                      </>
                    )}
                    <label className="block">
                      <span className="text-xs font-semibold text-[#111519]">Notes</span>
                      <textarea
                        rows={3}
                        value={requestNote}
                        onChange={(event) => setRequestNote(event.target.value)}
                        className="mt-1 w-full rounded-[2px] border border-[#111519]/25 px-3 py-2 text-sm"
                      />
                    </label>
                    {requestFeedback && (
                      <p role="alert" className="text-sm font-medium text-[#B42824]">
                        {requestFeedback}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={submitting}
                      className="pc-btn pc-btn-signal w-full disabled:opacity-60"
                    >
                      {submitting ? "Submitting..." : "Submit request"}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <SiteFooter />
    </main>
  );
}
