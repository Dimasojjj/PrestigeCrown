
"use client";

import {
  useMemo,
  useState,
  useEffect,
  useCallback,
  type FormEvent,
  type ReactNode,
} from "react";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";
import SiteHeader from "../components/SiteHeader";

type VehicleStatus = "published" | "coming_soon" | "reserved" | "sold";

type Car = {
  slug: string;
  name: string;
  brand: string;
  category: string;
  year: string;
  condition: "NEW" | "PRE-OWNED";
  price: string;
  power: string;
  engine: string;
  transmission: string;
  drivetrain: string;
  mileage: string;
  image: string;
  gallery: string[];
  status: VehicleStatus;
};

type RequestType = "configuration" | "enquiry";

const paintOptions = [
  { name: "Carrara White", value: "#e8e6df" },
  { name: "Jet Black", value: "#17191b" },
  { name: "Guards Red", value: "#9f1d25" },
  { name: "Racing Blue", value: "#244a72" },
  { name: "Crown Gold", value: "#b69a5c" },
];

const wheelOptions = ["Classic", "Sport", "Performance"];
const interiorOptions = ["Black Leather", "Tan Leather", "Bordeaux"];

const featuredSlugs = [
  "911-carrera-gts",
  "mercedes-amg-g63",
  "ferrari-roma",
  "lamborghini-huracan-evo",
];

const WISHLIST_KEY = "prestige-crown-wishlist";
const COMPARE_KEY = "prestige-crown-compare";
const VEHICLES_UPDATED_EVENT = "prestige-crown-vehicles-updated";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1400&q=85";

function formatVehiclePrice(price: number | string) {
  const value = Number(price);

  if (!Number.isFinite(value) || value <= 0) {
    return "Price on request";
  }

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function getStatusLabel(status: VehicleStatus) {
  switch (status) {
    case "published":
      return "AVAILABLE";
    case "coming_soon":
      return "COMING SOON";
    case "reserved":
      return "RESERVED";
    case "sold":
      return "SOLD";
    default:
      return "UNAVAILABLE";
  }
}

function readStoredList(key: string): string[] {
  try {
    const stored = localStorage.getItem(key);
    const parsed = stored ? JSON.parse(stored) : [];

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is string => typeof item === "string"
    );
  } catch {
    return [];
  }
}

function saveVehicleLists(favorites: string[], compareCars: string[]) {
  try {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(favorites));
    localStorage.setItem(COMPARE_KEY, JSON.stringify(compareCars));

    window.dispatchEvent(new Event(VEHICLES_UPDATED_EVENT));
  } catch (error) {
    console.error("Unable to save vehicle lists:", error);
  }
}

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      aria-hidden="true"
    >
      {diagonal ? (
        <path
          d="M7 17 17 7M7 7h10v10"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      ) : (
        <path
          d="M4 12h15m-6-6 6 6-6 6"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      )}
    </svg>
  );
}

function SectionEyebrow({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 text-[9px] font-semibold tracking-[0.28em] text-[#9B804C]">
      <span className="h-px w-8 bg-[#D7B76A]" />
      {children}
    </div>
  );
}

function priceValue(price: string) {
  if (price.toLowerCase().includes("request")) {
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

function getVehicleStatusStyle(status: VehicleStatus) {
  switch (status) {
    case "published":
      return "bg-[#D7B76A] text-[#151719]";
    case "coming_soon":
      return "bg-[#292D31] text-white";
    case "reserved":
      return "bg-[#8A8D90] text-white";
    case "sold":
      return "bg-[#151719] text-white";
    default:
      return "bg-[#151719] text-white";
  }
}
function mapApiVehicle(vehicle: Record<string, unknown>): Car | null {
  const validStatuses: VehicleStatus[] = [
    "published",
    "coming_soon",
    "reserved",
    "sold",
  ];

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

  const additionalImages = [
    vehicle.image_2,
    vehicle.image_3,
    vehicle.image_4,
  ].filter(
    (image): image is string =>
      typeof image === "string" && image.trim().length > 0
  );

  const gallery = Array.from(new Set([mainImage, ...additionalImages]));

  const price =
    typeof vehicle.price === "number" || typeof vehicle.price === "string"
      ? vehicle.price
      : 0;

  return {
    slug: vehicle.slug,
    name: vehicle.name.toUpperCase(),
    brand: String(vehicle.brand || "PRESTIGE CROWN").toUpperCase(),
    category: String(vehicle.category || "OTHER").toUpperCase(),
    year: String(vehicle.year || ""),
    condition:
      String(vehicle.condition).toLowerCase() === "new"
        ? "NEW"
        : "PRE-OWNED",
    price: formatVehiclePrice(price),
    power: String(vehicle.power || "Not specified"),
    engine: "Not specified",
    transmission: String(vehicle.transmission || "Not specified"),
    drivetrain: "Not specified",
    mileage: String(vehicle.mileage || "Not specified"),
    image: mainImage,
    gallery,
    status: vehicle.status as VehicleStatus,
  };
}
export default function ShopPage() {
  const [cars, setCars] = useState<Car[]>([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);
  const [vehiclesError, setVehiclesError] = useState("");

  const [activeCategory, setActiveCategory] = useState("ALL VEHICLES");
  const [activeCondition, setActiveCondition] = useState("ALL");
  const [activeBrand, setActiveBrand] = useState("ALL");
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState("FEATURED");

  const [selectedCar, setSelectedCar] = useState<Car | null>(null);
  const [activeImage, setActiveImage] = useState(0);
  const [paint, setPaint] = useState(paintOptions[0]);
  const [wheel, setWheel] = useState(wheelOptions[0]);
  const [interior, setInterior] = useState(interiorOptions[0]);
  const [configureOpen, setConfigureOpen] = useState(false);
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
  const [submitting, setSubmitting] = useState(false);
  const [requestFeedback, setRequestFeedback] = useState("");
  const [requestSuccess, setRequestSuccess] = useState(false);

  const reduceMotion = useReducedMotion();

 
  // LOAD VEHICLES FROM SUPABASE INVENTORY
  const loadVehicles = useCallback(async () => {
    setVehiclesLoading(true);
    setVehiclesError("");

    try {
      const response = await fetch("/api/vehicles", {
        method: "GET",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load vehicle collection."
        );
      }

      if (!Array.isArray(result.data)) {
        throw new Error("Invalid vehicle data received from server.");
      }

     const mappedVehicles = result.data
  .map((vehicle: Record<string, unknown>) => mapApiVehicle(vehicle))
  .filter(
    (vehicle: Car | null): vehicle is Car => vehicle !== null
  );

      setCars(mappedVehicles);

      const availableSlugs = new Set(
        mappedVehicles.map((vehicle: Record<string, unknown>) => vehicle.slug)
      );

      const storedFavorites = readStoredList(WISHLIST_KEY);
      const storedCompare = readStoredList(COMPARE_KEY);

      const updatedFavorites = storedFavorites.filter((slug) =>
        availableSlugs.has(slug)
      );

      const updatedCompare = storedCompare.filter((slug) =>
        availableSlugs.has(slug)
      );

      setFavorites(updatedFavorites);
      setCompareCars(updatedCompare);

      saveVehicleLists(updatedFavorites, updatedCompare);
    } catch (error) {
      console.error("Vehicle collection error:", error);

      setVehiclesError(
        error instanceof Error
          ? error.message
          : "Something went wrong while loading vehicles."
      );
    } finally {
      setVehiclesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadVehicles();
  }, [loadVehicles]);

  // DYNAMIC CATEGORY AND BRAND FILTERS
  const categories = useMemo(
    () => [
      "ALL VEHICLES",
      ...Array.from(new Set(cars.map((car) => car.category))).sort(),
    ],
    [cars]
  );

  const brands = useMemo(
    () => Array.from(new Set(cars.map((car) => car.brand))).sort(),
    [cars]
  );

  // WISHLIST AND COMPARISON STORAGE
  useEffect(() => {
    const syncVehicleLists = () => {
      setFavorites(readStoredList(WISHLIST_KEY));
      setCompareCars(readStoredList(COMPARE_KEY));
    };

    syncVehicleLists();

    window.addEventListener("storage", syncVehicleLists);
    window.addEventListener(VEHICLES_UPDATED_EVENT, syncVehicleLists);

    return () => {
      window.removeEventListener("storage", syncVehicleLists);
      window.removeEventListener(VEHICLES_UPDATED_EVENT, syncVehicleLists);
    };
  }, []);

  // PREVENT BACKGROUND SCROLL WHEN MODALS ARE OPEN
  useEffect(() => {
    if (!selectedCar && !requestOpen && !compareOpen) {
      document.body.style.overflow = "";
      return;
    }

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = "";
    };
  }, [selectedCar, requestOpen, compareOpen]);

  // ESCAPE TO CLOSE REQUEST FORM
  useEffect(() => {
    if (!requestOpen) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !submitting) {
        setRequestOpen(false);
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => window.removeEventListener("keydown", handleEscape);
  }, [requestOpen, submitting]);

  // FILTER AND SORT VEHICLES
  const filteredCars = useMemo(() => {
    const result = cars.filter((car) => {
      const matchesCategory =
        activeCategory === "ALL VEHICLES" ||
        car.category === activeCategory;

      const matchesCondition =
        activeCondition === "ALL" ||
        car.condition === activeCondition;

      const matchesBrand =
        activeBrand === "ALL" || car.brand === activeBrand;

      const query = search.toLowerCase().trim();

      const matchesSearch =
        !query ||
        car.name.toLowerCase().includes(query) ||
        car.brand.toLowerCase().includes(query) ||
        car.category.toLowerCase().includes(query) ||
        car.year.includes(query);

      return (
        matchesCategory &&
        matchesCondition &&
        matchesBrand &&
        matchesSearch
      );
    });

    switch (sortOrder) {
      case "NEWEST":
        result.sort((a, b) => Number(b.year) - Number(a.year));
        break;

      case "PRICE_LOW":
        result.sort(
          (a, b) => priceValue(a.price) - priceValue(b.price)
        );
        break;


case "PRICE_HIGH":
  result.sort((a, b) => {
    const priceA = priceValue(a.price);
    const priceB = priceValue(b.price);

    if (!Number.isFinite(priceA)) return 1;
    if (!Number.isFinite(priceB)) return -1;

    return priceB - priceA;
  });
  break;


      default:
        result.sort((a, b) => {
          const aIndex = featuredSlugs.indexOf(a.slug);
          const bIndex = featuredSlugs.indexOf(b.slug);

          return (
            (aIndex === -1 ? 999 : aIndex) -
            (bIndex === -1 ? 999 : bIndex)
          );
        });
    }

    return result;
  }, [
    cars,
    activeCategory,
    activeCondition,
    activeBrand,
    search,
    sortOrder,
  ]);

 const wishlistVehicles = useMemo(() => {
  return cars.filter((car) => favorites.includes(car.slug));
}, [cars, favorites]);

  const similarCars = selectedCar
    ? cars
        .filter(
          (car) =>
            car.slug !== selectedCar.slug &&
            (car.category === selectedCar.category ||
              car.brand === selectedCar.brand)
        )
        .slice(0, 3)
    : [];

  function openCar(car: Car) {
    setSelectedCar(car);
    setActiveImage(0);
    setPaint(paintOptions[0]);
    setWheel(wheelOptions[0]);
    setInterior(interiorOptions[0]);
    setConfigureOpen(false);
    setZoomImage(false);
  }

  function closeCar() {
    setSelectedCar(null);
    setZoomImage(false);
    setConfigureOpen(false);
  }

  function resetFilters() {
    setActiveCategory("ALL VEHICLES");
    setActiveCondition("ALL");
    setActiveBrand("ALL");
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
      if (compareCars.length >= 3) return;

      updatedCompare = [...compareCars, slug];
    }

    setCompareCars(updatedCompare);
    saveVehicleLists(favorites, updatedCompare);
  }

  function clearCompare() {
    setCompareCars([]);
    saveVehicleLists(favorites, []);
    setCompareOpen(false);
  }

  function openRequest(type: RequestType) {
    if (
      type === "configuration" &&
      selectedCar?.status !== "published"
    ) {
      return;
    }

    setRequestType(type);
    setRequestNote("");
    setRequestFeedback("");
    setRequestSuccess(false);
    setEnquiryType("availability");
    setRequestOpen(true);
  }

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedCar || submitting) return;

    if (
      requestType === "configuration" &&
      selectedCar.status !== "published"
    ) {
      setRequestFeedback(
        "Configuration is only available for published vehicles."
      );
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
            paint: paint.name,
            wheel,
            interior,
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
          result.message ||
            "Your request could not be submitted. Please try again."
        );
      }

      setRequestSuccess(true);

      setRequestFeedback(
        "Your request has been submitted successfully. Our concierge team will contact you."
      );
    } catch (error) {
      setRequestSuccess(false);

      setRequestFeedback(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F4F2EC] text-[#151719]">
      <SiteHeader />

      {/* SHOP COVER */}
      <section className="relative flex min-h-[570px] items-end overflow-hidden bg-[#111416] pt-24 text-white md:min-h-[690px]">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "linear-gradient(90deg,rgba(10,12,14,.78),rgba(10,12,14,.12)),url('https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=2200&q=90')",
          }}
        />

        <div className="absolute inset-0 bg-gradient-to-t from-[#111416]/75 via-transparent to-[#111416]/15" />

        <div className="relative mx-auto w-full max-w-[1500px] px-6 pb-16 md:px-12 md:pb-24 lg:px-20">
          <SectionEyebrow>THE PRESTIGE COLLECTION</SectionEyebrow>

          <h1 className="mt-7 max-w-4xl text-5xl font-medium leading-[.95] tracking-[-.065em] md:text-7xl lg:text-[88px]">
            FIND YOUR
            <br />
            NEXT <span className="text-[#D7B76A]">DRIVE.</span>
          </h1>

          <p className="mt-7 max-w-md text-xs leading-6 text-white/65 md:text-sm">
            A considered collection of exceptional automobiles. Discover the
            vehicle that reflects your own sense of prestige.
          </p>

          <a
            href="#vehicle-collection"
            className="mt-9 inline-flex items-center gap-5 border-b border-[#D7B76A] pb-3 text-[9px] font-semibold tracking-[.2em] text-white transition-all hover:gap-8"
          >
            EXPLORE COLLECTION <Arrow />
          </a>
        </div>

        <div className="absolute bottom-8 right-8 hidden text-right text-[8px] tracking-[.24em] text-white/45 md:block">
          PRESTIGE CROWN
          <br />
          DRIVE YOUR PRESTIGE
        </div>
      </section>

      {/* COLLECTION */}
      <section
        id="vehicle-collection"
        className="mx-auto max-w-[1500px] px-6 pb-10 pt-20 md:px-12 md:pt-28 lg:px-20"
      >
        <div className="flex flex-col justify-between gap-8 border-b border-[#d9d6ce] pb-9 md:flex-row md:items-end">
          <div>
            <SectionEyebrow>EXPLORE OUR VEHICLES</SectionEyebrow>

            <h2 className="mt-5 text-4xl font-medium tracking-[-.06em] md:text-6xl">
              The collection.
            </h2>

            <p className="mt-4 max-w-lg text-xs leading-6 text-[#777A7B]">
              Every vehicle is selected with attention to design, character,
              performance, and condition.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5">
 <div className="flex flex-wrap items-center gap-5">
  <div className="text-[9px] tracking-[.18em] text-[#777A7B]">
    {vehiclesLoading
      ? "LOADING COLLECTION"
      : `${filteredCars.length.toString().padStart(2, "0")} VEHICLES IN COLLECTION`}
  </div>

  <button
    type="button"
    onClick={() => setWishlistOpen(!wishlistOpen)}
    className="flex items-center gap-2 border-b border-[#D7B76A] pb-2 text-[9px] font-semibold tracking-[.15em] text-[#9B804C] hover:text-[#151719]"
  >
    ♡ MY WISHLIST
    <span className="text-[#151719]">
      ({favorites.length})
    </span>
  </button>
</div>

  <button
    onClick={() => setWishlistOpen(true)}
    className="flex items-center gap-2 border-b border-[#D7B76A] pb-2 text-[9px] font-semibold tracking-[.15em] text-[#9B804C] transition hover:text-[#151719]"
  >
    <span className="text-base">♡</span>
    MY WISHLIST
    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#151719] px-1 text-[9px] text-white">
      {favorites.length}
    </span>
  </button>
</div>
        </div>

        {/* CATEGORY NAVIGATION */}
        <div className="mt-8 flex gap-6 overflow-x-auto border-b border-[#dedbd4] pb-4">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`shrink-0 text-[9px] font-semibold tracking-[.15em] transition ${
                activeCategory === category
                  ? "text-[#9B804C]"
                  : "text-[#8A8D90] hover:text-[#151719]"
              }`}
            >
              {category}

              {activeCategory === category && (
                <span className="mt-3 block h-px w-full bg-[#D7B76A]" />
              )}
            </button>
          ))}
        </div>

       {/* COLLECTION CONTROLS */}
<div className="mt-8 border-y border-[#dedbd4] py-5">
  <div className="grid grid-cols-1 gap-5 md:grid-cols-[1.5fr_1fr_1fr_1fr] md:items-center">

    {/* SEARCH */}
    <div className="flex min-h-11 items-center border-b border-[#c9c6be]">
      <svg
        viewBox="0 0 24 24"
        className="mr-3 h-4 w-4 shrink-0 text-[#9B804C]"
        fill="none"
      >
        <circle
          cx="10.8"
          cy="10.8"
          r="6.8"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="m16 16 5 5"
          stroke="currentColor"
          strokeWidth="1.4"
        />
      </svg>

      <input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search make or model..."
        className="w-full bg-transparent py-3 text-xs outline-none placeholder:text-[#9a9a96]"
      />

      {search && (
        <button
          onClick={() => setSearch("")}
          className="ml-2 text-xs text-[#9B804C] hover:text-[#151719]"
          aria-label="Clear search"
        >
          ×
        </button>
      )}
    </div>

    {/* BRAND */}
    <select
      value={activeBrand}
      onChange={(event) => setActiveBrand(event.target.value)}
      className="h-11 w-full border-b border-[#c9c6be] bg-transparent px-1 text-[9px] tracking-[.12em] outline-none"
    >
      <option value="ALL">ALL MAKES</option>

      {brands.map((brand) => (
        <option key={brand} value={brand}>
          {brand}
        </option>
      ))}
    </select>

    {/* CONDITION */}
    <select
      value={activeCondition}
      onChange={(event) => setActiveCondition(event.target.value)}
      className="h-11 w-full border-b border-[#c9c6be] bg-transparent px-1 text-[9px] tracking-[.12em] outline-none"
    >
      <option value="ALL">ALL CONDITIONS</option>
      <option value="NEW">NEW</option>
      <option value="PRE-OWNED">PRE-OWNED</option>
    </select>

    {/* SORT */}
    <select
      value={sortOrder}
      onChange={(event) => setSortOrder(event.target.value)}
      className="h-11 w-full border-b border-[#c9c6be] bg-transparent px-1 text-[9px] tracking-[.12em] outline-none"
    >
      <option value="FEATURED">FEATURED</option>
      <option value="NEWEST">NEWEST</option>
      <option value="PRICE_LOW">PRICE: LOW TO HIGH</option>
      <option value="PRICE_HIGH">PRICE: HIGH TO LOW</option>
    </select>

  </div>

  {/* ACTIVE FILTERS */}
  <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[8px] tracking-[.16em] text-[#8A8D90]">
        SHOWING {filteredCars.length} VEHICLES
      </span>

      {activeBrand !== "ALL" && (
        <span className="border border-[#dedbd4] px-2 py-1 text-[8px] tracking-wider">
          {activeBrand}
        </span>
      )}

      {activeCondition !== "ALL" && (
        <span className="border border-[#dedbd4] px-2 py-1 text-[8px] tracking-wider">
          {activeCondition}
        </span>
      )}

      {search.trim() && (
        <span className="border border-[#dedbd4] px-2 py-1 text-[8px] tracking-wider">
          SEARCH: {search}
        </span>
      )}
    </div>

    {(activeBrand !== "ALL" ||
      activeCondition !== "ALL" ||
      search ||
      sortOrder !== "FEATURED" ||
      activeCategory !== "ALL VEHICLES") && (
      <button
        onClick={resetFilters}
        className="text-[8px] font-semibold tracking-[.15em] text-[#9B804C] transition hover:text-[#151719]"
      >
        CLEAR ALL FILTERS ×
      </button>
    )}
  </div>
</div>

<AnimatePresence>
  {wishlistOpen && (
    <motion.section
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      className="overflow-hidden border-b border-[#dedbd4]"
    >
      <div className="py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-[9px] tracking-[.2em] text-[#9B804C]">
              YOUR PERSONAL COLLECTION
            </p>
            <h3 className="mt-2 text-2xl font-medium tracking-tight">
              My Wishlist
            </h3>
          </div>

          <button
            type="button"
            onClick={() => setWishlistOpen(false)}
            className="text-[9px] tracking-widest text-[#777A7B]"
          >
            CLOSE ×
          </button>
        </div>

        {wishlistVehicles.length === 0 ? (
          <p className="border border-[#dedbd4] py-12 text-center text-xs text-[#777A7B]">
            Your wishlist is currently empty.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {wishlistVehicles.map((car) => (
              <div
                key={car.slug}
                className="border border-[#dedbd4] bg-white/40"
              >
                <img
                  src={car.image}
                  alt={car.name}
                  className="aspect-[16/9] w-full object-cover"
                />

                <div className="p-4">
                  <p className="text-[9px] tracking-widest text-[#9B804C]">
                    {car.brand}
                  </p>

                  <h4 className="mt-2 text-lg font-medium">
                    {car.name}
                  </h4>

                  <p className="mt-2 text-xs">
                    {car.price}
                  </p>

                  <div className="mt-5 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => openCar(car)}
                      className="text-[9px] font-semibold tracking-widest text-[#9B804C]"
                    >
                      VIEW VEHICLE →
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleFavorite(car.slug)}
                      className="text-[9px] tracking-widest text-[#777A7B] hover:text-red-700"
                    >
                      REMOVE ×
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.section>
  )}
</AnimatePresence>

        {/* VEHICLE GRID */}
        {vehiclesLoading ? (
          <div className="py-28 text-center">
            <p className="text-[9px] font-semibold tracking-[.25em] text-[#9B804C]">
              PRESTIGE CROWN
            </p>
            <p className="mt-4 text-xs tracking-[.12em] text-[#777A7B]">
              LOADING OUR COLLECTION...
            </p>
          </div>
        ) : vehiclesError ? (
          <div className="py-28 text-center">
            <p className="text-[9px] font-semibold tracking-[.2em] text-red-700">
              COLLECTION UNAVAILABLE
            </p>
            <p className="mt-4 text-xs text-[#777A7B]">
              {vehiclesError}
            </p>
            <button
              onClick={loadVehicles}
              className="mt-6 border border-[#151719] px-6 py-3 text-[9px] font-semibold tracking-[.15em] transition hover:bg-[#151719] hover:text-white"
            >
              TRY AGAIN
            </button>
          </div>
        ) : (
          <>
            <div className="mt-10 grid grid-cols-1 gap-x-7 gap-y-14 sm:grid-cols-2 lg:gap-x-10 lg:gap-y-20">
              {filteredCars.map((car, index) => (
                <motion.article
                  key={car.slug}
                  initial={
                    reduceMotion ? false : { opacity: 0, y: 24 }
                  }
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{
                    duration: 0.65,
                    delay: (index % 2) * 0.08,
                  }}
                  className="group"
                >
                  <button
                    onClick={() => openCar(car)}
                    className="relative block w-full overflow-hidden bg-[#e8e6e0] text-left"
                    aria-label={`View ${car.name}`}
                  >
                    <div className="aspect-[16/9] overflow-hidden">
                      <img
                        src={car.image}
                        alt={`${car.brand} ${car.name}`}
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.045]"
                      />
                    </div>

                    <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                      <span className="bg-[#F4F2EC]/90 px-3 py-2 text-[8px] font-semibold tracking-[.16em] text-[#151719]">
                        {car.condition}
                      </span>

                      <span
                        className={`px-3 py-2 text-[8px] font-semibold tracking-[.16em] ${getVehicleStatusStyle(
                          car.status
                        )}`}
                      >
                        {getStatusLabel(car.status)}
                      </span>
                    </div>

                    {featuredSlugs.includes(car.slug) && (
                      <span className="absolute right-4 top-4 bg-[#D7B76A] px-3 py-2 text-[8px] font-semibold tracking-[.16em] text-[#151719]">
                        FEATURED
                      </span>
                    )}

                    <span className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#151719] transition-all duration-300 group-hover:bg-[#D7B76A]">
                      <Arrow diagonal />
                    </span>
                  </button>

                  <div className="flex items-center justify-between border-b border-[#dedbd4] py-3">
                    <button
                      onClick={() => toggleFavorite(car.slug)}
                      aria-pressed={favorites.includes(car.slug)}
                      className={`text-[9px] font-semibold tracking-[.13em] transition ${
                        favorites.includes(car.slug)
                          ? "text-[#9B804C]"
                          : "text-[#777A7B] hover:text-[#151719]"
                      }`}
                    >
                      {favorites.includes(car.slug)
                        ? "♥ SAVED"
                        : "♡ SAVE VEHICLE"}
                    </button>

                    <button
                      onClick={() => toggleCompare(car.slug)}
                      aria-pressed={compareCars.includes(car.slug)}
                      className={`text-[9px] font-semibold tracking-[.13em] transition ${
                        compareCars.includes(car.slug)
                          ? "text-[#9B804C]"
                          : "text-[#777A7B] hover:text-[#151719]"
                      }`}
                    >
                      {compareCars.includes(car.slug)
                        ? "✓ SELECTED"
                        : "+ COMPARE"}
                    </button>
                  </div>

                  <div className="flex items-start justify-between gap-4 pt-5">
                    <div>
                      <p className="text-[9px] font-semibold tracking-[.2em] text-[#9B804C]">
                        {car.brand}
                      </p>

                      <h3 className="mt-2 text-xl font-medium tracking-[-.04em] md:text-2xl">
                        {car.name}
                      </h3>

                      <p className="mt-2 text-[9px] tracking-[.12em] text-[#8A8D90]">
                        {car.category}
                        <span className="mx-2">/</span>
                        {car.year}
                      </p>
                    </div>

                    <p className="shrink-0 pt-1 text-right text-xs font-semibold tracking-[-.02em]">
                      {car.price}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#dedbd4] pt-4">
                    <span className="text-[9px] tracking-[.12em] text-[#777A7B]">
                      {car.power}
                      <span className="mx-2">·</span>
                      {car.transmission}
                    </span>

                    <button
                      onClick={() => openCar(car)}
                      className="text-[8px] font-semibold tracking-[.16em] text-[#9B804C] hover:text-[#151719]"
                    >
                      DISCOVER <span className="ml-2">↗</span>
                    </button>
                  </div>
                </motion.article>
              ))}
            </div>

            {filteredCars.length === 0 && (
              <div className="py-24 text-center">
                <p className="text-sm text-[#777A7B]">
                  No vehicles match your search.
                </p>

                <button
                  onClick={resetFilters}
                  className="mt-5 text-[9px] font-semibold tracking-[.15em] text-[#9B804C] underline underline-offset-4"
                >
                  CLEAR SEARCH
                </button>
              </div>
            )}
          </>
        )}

        {/* COMPARE BAR */}
        <AnimatePresence>
          {compareCars.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 30 }}
              className="sticky bottom-4 z-30 mt-10 border border-[#D7B76A]/50 bg-[#151719] p-5 text-white shadow-2xl"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[9px] font-semibold tracking-[.18em] text-[#D7B76A]">
                    VEHICLE COMPARISON
                  </p>

                  <p className="mt-2 text-xs text-white/70">
                    {compareCars.length} of 3 vehicles selected
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {compareCars.map((slug) => {
                    const car = cars.find(
                      (item) => item.slug === slug
                    );

                    return car ? (
                      <button
                        key={slug}
                        onClick={() => toggleCompare(slug)}
                        className="border border-white/20 px-3 py-2 text-[8px] tracking-wider hover:border-[#D7B76A]"
                      >
                        {car.name} ×
                      </button>
                    ) : null;
                  })}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={clearCompare}
                    className="border border-white/25 px-4 py-3 text-[9px] tracking-[.12em] hover:border-[#D7B76A]"
                  >
                    CLEAR
                  </button>

                  <button
                    onClick={() => setCompareOpen(true)}
                    disabled={compareCars.length < 2}
                    className="bg-[#D7B76A] px-5 py-3 text-[9px] font-bold tracking-[.15em] text-[#151719] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    COMPARE VEHICLES
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* SHOP FOOTER STRIP */}
      <section className="mt-16 bg-[#151719] px-6 py-14 text-white md:px-12 lg:px-20">
        <div className="mx-auto flex max-w-[1500px] flex-col justify-between gap-8 md:flex-row md:items-end">
          <div>
            <SectionEyebrow>THE PRESTIGE STANDARD</SectionEyebrow>

            <h2 className="mt-5 max-w-2xl text-3xl font-medium tracking-[-.05em] md:text-5xl">
              Exceptional vehicles.
              <br />
              A more personal experience.
            </h2>
          </div>

          <a
            href="/contact"
            className="inline-flex items-center gap-4 border-b border-[#D7B76A] pb-3 text-[9px] font-semibold tracking-[.17em] text-white hover:gap-7"
          >
            CONTACT OUR TEAM <Arrow />
          </a>
        </div>
      </section>

      {/* WISHLIST MODAL */}
<AnimatePresence>
  {wishlistOpen && (
    <motion.div
      className="fixed inset-0 z-[140] flex items-center justify-center bg-[#101315]/75 p-4 backdrop-blur-md"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => setWishlistOpen(false)}
    >
      <motion.div
        initial={{ opacity: 0, y: 25, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20 }}
        onClick={(event) => event.stopPropagation()}
        className="max-h-[90vh] w-full max-w-4xl overflow-y-auto bg-[#F4F2EC] p-6 text-[#151719] shadow-2xl sm:p-9"
      >
        {/* HEADER */}
        <div className="flex items-start justify-between gap-4 border-b border-[#d8d5cd] pb-6">
          <div>
            <p className="text-[9px] font-semibold tracking-[.22em] text-[#9B804C]">
              PRESTIGE CROWN
            </p>

            <h2 className="mt-3 text-3xl font-medium tracking-[-.055em]">
              Your wishlist.
            </h2>

            <p className="mt-2 text-xs text-[#777A7B]">
              Your personally selected vehicle collection.
            </p>
          </div>

          <button
            onClick={() => setWishlistOpen(false)}
            aria-label="Close wishlist"
            className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#151719] text-xl text-white transition hover:bg-[#9B804C]"
          >
            ×
          </button>
        </div>

        {/* WISHLIST CONTENT */}
        {wishlistVehicles.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-4xl text-[#B69A5C]">♡</p>

            <h3 className="mt-5 text-xl font-medium">
              Your wishlist is empty.
            </h3>

            <p className="mt-3 text-xs text-[#777A7B]">
              Save your favourite vehicles to see them here.
            </p>

            <button
              onClick={() => setWishlistOpen(false)}
              className="mt-7 bg-[#151719] px-7 py-4 text-[9px] font-semibold tracking-[.15em] text-white transition hover:bg-[#9B804C]"
            >
              EXPLORE COLLECTION
            </button>
          </div>
        ) : (
          <div className="mt-7 space-y-5">
            <div className="flex items-center justify-between">
              <p className="text-[9px] font-semibold tracking-[.16em]">
                SAVED VEHICLES
              </p>

              <span className="text-[9px] tracking-wider text-[#9B804C]">
                {wishlistVehicles.length} VEHICLES
              </span>
            </div>

            {wishlistVehicles.map((car) => (
              <div
                key={car.slug}
                className="grid grid-cols-1 gap-4 border-b border-[#d8d5cd] pb-5 sm:grid-cols-[180px_1fr_auto] sm:items-center"
              >
                <button
                  onClick={() => {
                    setWishlistOpen(false);
                    openCar(car);
                  }}
                  className="overflow-hidden bg-[#e8e6e0]"
                >
                  <img
                    src={car.image}
                    alt={car.name}
                    className="aspect-[16/10] w-full object-cover transition duration-500 hover:scale-105"
                  />
                </button>

                <div className="min-w-0">
                  <p className="text-[9px] font-semibold tracking-[.18em] text-[#9B804C]">
                    {car.brand}
                  </p>

                  <h3 className="mt-2 text-xl font-medium tracking-tight">
                    {car.name}
                  </h3>

                  <p className="mt-2 text-[9px] tracking-wider text-[#777A7B]">
                    {car.category} · {car.year} · {car.condition}
                  </p>

                  <p className="mt-3 text-sm font-semibold">
                    {car.price}
                  </p>

                  <p className="mt-2 text-[8px] font-semibold tracking-[.14em] text-[#9B804C]">
                    {getStatusLabel(car.status)}
                  </p>
                </div>

                <div className="flex gap-2 sm:flex-col">
                  <button
                    onClick={() => {
                      setWishlistOpen(false);
                      openCar(car);
                    }}
                    className="flex-1 border border-[#151719] px-4 py-3 text-[8px] font-semibold tracking-[.13em] transition hover:bg-[#151719] hover:text-white"
                  >
                    VIEW
                  </button>

                  <button
                    onClick={() => toggleFavorite(car.slug)}
                    className="flex-1 border border-[#d0ccc2] px-4 py-3 text-[8px] font-semibold tracking-[.13em] text-[#9B804C] transition hover:border-red-400 hover:text-red-600"
                  >
                    REMOVE ×
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* FOOTER */}
        <div className="mt-7 flex justify-between border-t border-[#d8d5cd] pt-5">
          <span className="text-[9px] tracking-wider text-[#777A7B]">
            DRIVE YOUR PRESTIGE.
          </span>

          <button
            onClick={() => setWishlistOpen(false)}
            className="text-[9px] font-semibold tracking-[.15em] text-[#9B804C]"
          >
            CLOSE
          </button>
        </div>
      </motion.div>
    </motion.div>
  )}
</AnimatePresence>

      {/* VEHICLE DETAIL OVERLAY */}
      <AnimatePresence>
        {selectedCar && (
          <motion.div
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#101315]/55 p-0 backdrop-blur-xl sm:p-5 md:p-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.3 }}
            onClick={closeCar}
          >
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-label={`${selectedCar.name} vehicle details`}
              initial={
                reduceMotion ? false : { opacity: 0, scale: 0.88, y: 35 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 20 }}
              transition={{
                duration: reduceMotion ? 0.01 : 0.48,
                ease: [0.22, 1, 0.36, 1],
              }}
              onClick={(event) => event.stopPropagation()}
              className="relative my-auto w-full max-w-[1320px] overflow-hidden bg-[#F4F2EC] text-[#151719] shadow-2xl"
            >
              <button
                onClick={closeCar}
                aria-label="Close vehicle details"
                className="absolute right-4 top-4 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-[#151719] text-white transition hover:bg-[#9B804C] sm:right-6 sm:top-6"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                >
                  <path
                    d="m6 6 12 12M18 6 6 18"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                </svg>
              </button>

              <div className="grid max-h-[92vh] grid-cols-1 overflow-y-auto lg:grid-cols-[1.2fr_.8fr]">
                {/* DETAIL GALLERY */}
                <div className="bg-[#e9e7e1]">
                  <div className="relative aspect-[16/10] overflow-hidden bg-[#dedbd4] sm:aspect-[16/9] lg:aspect-[1.1/1]">
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={selectedCar.gallery[activeImage]}
                        src={selectedCar.gallery[activeImage]}
                        alt={`${selectedCar.name} gallery ${activeImage + 1}`}
                        initial={{ opacity: 0, scale: 1.025 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        onClick={() => setZoomImage(true)}
                        className="h-full w-full cursor-zoom-in object-cover"
                      />
                    </AnimatePresence>

                    <span className="absolute bottom-4 left-4 bg-[#151719]/80 px-3 py-2 text-[8px] tracking-[.16em] text-white">
                      {String(activeImage + 1).padStart(2, "0")} /{" "}
                      {String(selectedCar.gallery.length).padStart(2, "0")}
                    </span>

                    <span className="absolute bottom-4 right-4 bg-[#151719]/75 px-3 py-2 text-[8px] tracking-[.12em] text-white">
                      CLICK TO ZOOM
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 p-3 sm:p-5">
                    {selectedCar.gallery.map((image, index) => (
                      <button
                        key={`${selectedCar.slug}-gallery-${index}`}
                        onClick={() => setActiveImage(index)}
                        className={`aspect-[4/3] overflow-hidden border-2 transition ${
                          activeImage === index
                            ? "border-[#B69A5C]"
                            : "border-transparent opacity-65 hover:opacity-100"
                        }`}
                      >
                        <img
                          src={image}
                          alt={`Vehicle view ${index + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {/* DETAIL INFORMATION */}
                <div className="px-6 py-10 sm:px-10 sm:py-12 lg:px-12 lg:py-16">
                  <p className="text-[9px] font-semibold tracking-[.22em] text-[#9B804C]">
                    {selectedCar.brand}
                    <span className="mx-2">/</span>
                    {selectedCar.condition}
                  </p>

                  <h2 className="mt-4 text-3xl font-medium leading-[1.05] tracking-[-.055em] sm:text-5xl">
                    {selectedCar.name}
                  </h2>

                  <p className="mt-3 text-[9px] tracking-[.16em] text-[#8A8D90]">
                    {selectedCar.category}
                    <span className="mx-2">/</span>
                    MODEL {selectedCar.year}
                  </p>

                  <div className="mt-5 inline-flex items-center gap-2 border border-[#d8d5cd] px-3 py-2">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        selectedCar.status === "published"
                          ? "bg-[#9B804C]"
                          : selectedCar.status === "coming_soon"
                            ? "bg-[#292D31]"
                            : selectedCar.status === "reserved"
                              ? "bg-[#8A8D90]"
                              : "bg-[#151719]"
                      }`}
                    />
                    <span className="text-[8px] font-semibold tracking-[.15em]">
                      {getStatusLabel(selectedCar.status)}
                    </span>
                  </div>

                  <div className="mt-8 border-y border-[#d8d5cd] py-6">
                    <p className="text-[8px] tracking-[.2em] text-[#8A8D90]">
                      INDICATIVE PRICE
                    </p>

                    <p className="mt-2 text-2xl font-medium tracking-[-.04em]">
                      {selectedCar.price}
                    </p>
                  </div>

                  <div className="mt-7">
                    <p className="text-[9px] font-semibold tracking-[.18em]">
                      TECHNICAL SPECIFICATIONS
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-x-5">
                      {[
                        ["ENGINE", selectedCar.engine],
                        ["POWER", selectedCar.power],
                        ["TRANSMISSION", selectedCar.transmission],
                        ["DRIVETRAIN", selectedCar.drivetrain],
                        ["YEAR", selectedCar.year],
                        ["MILEAGE", selectedCar.mileage],
                      ].map(([label, value]) => (
                        <div
                          key={label}
                          className="border-b border-[#dedbd4] py-3"
                        >
                          <p className="text-[8px] tracking-[.14em] text-[#8A8D90]">
                            {label}
                          </p>

                          <p className="mt-1 text-xs font-medium">
                            {value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                    {selectedCar.status === "published" ? (
                      <button
                        onClick={() => setConfigureOpen(!configureOpen)}
                        className="flex flex-1 items-center justify-center gap-3 bg-[#151719] px-5 py-4 text-[9px] font-semibold tracking-[.16em] text-white transition hover:bg-[#34383a]"
                      >
                        {configureOpen
                          ? "CLOSE CONFIGURATOR"
                          : "CONFIGURE THIS VEHICLE"}
                        <Arrow />
                      </button>
                    ) : (
                      <div className="flex flex-1 items-center justify-center border border-[#b9b5aa] px-5 py-4 text-center text-[9px] font-semibold tracking-[.13em] text-[#777A7B]">
                        {selectedCar.status === "coming_soon"
                          ? "CONFIGURATION COMING SOON"
                          : selectedCar.status === "reserved"
                            ? "CURRENTLY RESERVED"
                            : "VEHICLE SOLD"}
                      </div>
                    )}

                    <button
                      onClick={() => openRequest("enquiry")}
                      className="flex items-center justify-center border border-[#b9b5aa] px-5 py-4 text-[9px] font-semibold tracking-[.16em] transition hover:border-[#B69A5C]"
                    >
                      ENQUIRE
                    </button>
                  </div>

                  {/* CONFIGURATOR */}
                  <AnimatePresence>
                    {configureOpen &&
                      selectedCar.status === "published" && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="mt-7 overflow-hidden border-t border-[#d8d5cd] pt-6"
                        >
                          <p className="text-[9px] font-semibold tracking-[.18em]">
                            PERSONALISE YOUR VEHICLE
                          </p>

                          <div className="mt-5">
                            <p className="text-[8px] tracking-[.15em] text-[#8A8D90]">
                              EXTERIOR COLOUR
                            </p>

                            <div className="mt-3 flex flex-wrap gap-3">
                              {paintOptions.map((option) => (
                                <button
                                  key={option.name}
                                  onClick={() => setPaint(option)}
                                  title={option.name}
                                  aria-label={option.name}
                                  className={`h-8 w-8 rounded-full border-2 transition ${
                                    paint.name === option.name
                                      ? "border-[#9B804C] ring-2 ring-[#9B804C]/20"
                                      : "border-white"
                                  }`}
                                  style={{
                                    backgroundColor: option.value,
                                  }}
                                />
                              ))}
                            </div>

                            <p className="mt-2 text-[10px] text-[#777A7B]">
                              {paint.name}
                            </p>
                          </div>

                          <div className="mt-5">
                            <p className="text-[8px] tracking-[.15em] text-[#8A8D90]">
                              WHEEL DESIGN
                            </p>

                            <div className="mt-3 flex flex-wrap gap-2">
                              {wheelOptions.map((option) => (
                                <button
                                  key={option}
                                  onClick={() => setWheel(option)}
                                  className={`border px-3 py-2 text-[8px] tracking-[.1em] ${
                                    wheel === option
                                      ? "border-[#151719] bg-[#151719] text-white"
                                      : "border-[#d4d0c7]"
                                  }`}
                                >
                                  {option}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="mt-5">
                            <p className="text-[8px] tracking-[.15em] text-[#8A8D90]">
                              INTERIOR
                            </p>

                            <div className="mt-3 flex flex-wrap gap-2">
                              {interiorOptions.map((option) => (
                                <button
                                  key={option}
                                  onClick={() => setInterior(option)}
                                  className={`border px-3 py-2 text-[8px] tracking-[.1em] ${
                                    interior === option
                                      ? "border-[#151719] bg-[#151719] text-white"
                                      : "border-[#d4d0c7]"
                                  }`}
                                >
                                  {option}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="mt-6 bg-white/70 p-4">
                            <p className="text-[8px] font-semibold tracking-[.17em] text-[#9B804C]">
                              YOUR CONFIGURATION
                            </p>

                            <p className="mt-2 text-[10px] leading-6 text-[#55595a]">
                              {selectedCar.name} · {paint.name} · {wheel}{" "}
                              Wheels · {interior}
                            </p>
                          </div>

                          <button
                            onClick={() =>
                              openRequest("configuration")
                            }
                            className="mt-4 flex w-full items-center justify-center gap-3 bg-[#D7B76A] px-5 py-4 text-[9px] font-bold tracking-[.16em] text-[#151719] transition hover:bg-[#c5a65e]"
                          >
                            SEND MY CONFIGURATION
                            <Arrow />
                          </button>
                        </motion.div>
                      )}
                  </AnimatePresence>

                  {/* SIMILAR VEHICLES */}
                  {similarCars.length > 0 && (
                    <div className="mt-9 border-t border-[#d8d5cd] pt-6">
                      <p className="text-[9px] font-semibold tracking-[.18em]">
                        YOU MAY ALSO LIKE
                      </p>

                      <div className="mt-4 space-y-3">
                        {similarCars.map((car) => (
                          <button
                            key={car.slug}
                            onClick={() => openCar(car)}
                            className="group flex w-full items-center gap-3 text-left"
                          >
                            <img
                              src={car.image}
                              alt={car.name}
                              className="h-14 w-20 object-cover"
                            />

                            <span className="min-w-0 flex-1">
                              <span className="block text-[8px] tracking-[.15em] text-[#9B804C]">
                                {car.brand}
                              </span>

                              <span className="mt-1 block truncate text-xs font-semibold">
                                {car.name}
                              </span>

                              <span className="mt-1 block text-[9px] text-[#777A7B]">
                                {car.price}
                              </span>
                            </span>

                            <span className="text-[#9B804C] transition group-hover:translate-x-1">
                              <Arrow />
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.section>

            {/* IMAGE ZOOM */}
            <AnimatePresence>
              {zoomImage && (
                <motion.div
                  className="fixed inset-0 z-[130] flex items-center justify-center bg-black/95 p-4"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setZoomImage(false)}
                >
                  <button
                    onClick={() => setZoomImage(false)}
                    className="absolute right-6 top-6 z-10 text-3xl text-white"
                    aria-label="Close image zoom"
                  >
                    ×
                  </button>

                  <motion.img
                    src={selectedCar.gallery[activeImage]}
                    alt={`${selectedCar.name} enlarged`}
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="max-h-[90vh] max-w-full object-contain"
                    onClick={(event) => event.stopPropagation()}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* COMPARE MODAL */}
      <AnimatePresence>
        {compareOpen && (
          <motion.div
            className="fixed inset-0 z-[120] flex items-center justify-center bg-[#101315]/70 p-4 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCompareOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 25, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20 }}
              onClick={(event) => event.stopPropagation()}
              className="max-h-[90vh] w-full max-w-5xl overflow-auto bg-[#F4F2EC] p-5 sm:p-8"
            >
              <div className="flex items-center justify-between gap-4 border-b border-[#d8d5cd] pb-5">
                <div>
                  <p className="text-[9px] tracking-[.2em] text-[#9B804C]">
                    PRESTIGE CROWN
                  </p>

                  <h2 className="mt-2 text-2xl font-medium tracking-[-.05em] sm:text-4xl">
                    Compare vehicles.
                  </h2>
                </div>

                <button
                  onClick={() => setCompareOpen(false)}
                  className="flex h-10 w-10 items-center justify-center bg-[#151719] text-xl text-white"
                  aria-label="Close comparison"
                >
                  ×
                </button>
              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {cars
                  .filter((car) => compareCars.includes(car.slug))
                  .map((car) => (
                    <div
                      key={car.slug}
                      className="min-w-0 border border-[#dedbd4] bg-white/50"
                    >
                      <img
                        src={car.image}
                        alt={car.name}
                        className="aspect-[16/9] w-full object-cover"
                      />

                      <div className="p-4">
                        <p className="text-[8px] tracking-[.17em] text-[#9B804C]">
                          {car.brand}
                        </p>

                        <h3 className="mt-2 text-lg font-medium">
                          {car.name}
                        </h3>

                        <p className="mt-2 text-sm font-semibold">
                          {car.price}
                        </p>

                        <div className="mt-4 space-y-3 border-t border-[#dedbd4] pt-4">
                          {[
                            ["YEAR", car.year],
                            ["CONDITION", car.condition],
                            ["STATUS", getStatusLabel(car.status)],
                            ["ENGINE", car.engine],
                            ["POWER", car.power],
                            ["TRANSMISSION", car.transmission],
                            ["DRIVETRAIN", car.drivetrain],
                            ["MILEAGE", car.mileage],
                          ].map(([label, value]) => (
                            <div
                              key={label}
                              className="flex justify-between gap-3 text-[9px]"
                            >
                              <span className="text-[#8A8D90]">
                                {label}
                              </span>

                              <span className="text-right font-medium">
                                {value}
                              </span>
                            </div>
                          ))}
                        </div>

                        <button
                          onClick={() => {
                            setCompareOpen(false);
                            openCar(car);
                          }}
                          className="mt-5 w-full border border-[#151719] py-3 text-[8px] font-semibold tracking-[.15em] transition hover:bg-[#151719] hover:text-white"
                        >
                          VIEW VEHICLE
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CROWN CONCIERGE REQUEST FORM */}
      <AnimatePresence>
        {requestOpen && selectedCar && (
          <motion.div
            className="fixed inset-0 z-[160] flex items-center justify-center overflow-y-auto bg-[#101315]/75 p-4 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !submitting && setRequestOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={
                requestType === "configuration"
                  ? "Send configuration"
                  : "Vehicle enquiry"
              }
              initial={{ opacity: 0, y: 25, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.98 }}
              transition={{ duration: 0.25 }}
              onClick={(event) => event.stopPropagation()}
              className="relative my-auto w-full max-w-xl bg-[#F4F2EC] p-6 text-[#151719] shadow-2xl sm:p-9"
            >
              <button
                onClick={() => !submitting && setRequestOpen(false)}
                disabled={submitting}
                aria-label="Close request form"
                className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center bg-[#151719] text-xl text-white transition hover:bg-[#9B804C] disabled:opacity-50"
              >
                ×
              </button>

              <p className="text-[9px] font-semibold tracking-[.22em] text-[#9B804C]">
                PRESTIGE CROWN CONCIERGE
              </p>

              <h2 className="mt-4 pr-10 text-3xl font-medium tracking-[-.055em] sm:text-4xl">
                {requestType === "configuration"
                  ? "Your configuration."
                  : "Make an enquiry."}
              </h2>

              <p className="mt-3 text-xs leading-6 text-[#777A7B]">
                {requestType === "configuration"
                  ? "Submit your preferred vehicle specification to our concierge team."
                  : "Tell us how we can assist you with this vehicle."}
              </p>

              <div className="mt-6 border-y border-[#d8d5cd] py-4">
                <p className="text-[8px] tracking-[.18em] text-[#9B804C]">
                  SELECTED VEHICLE
                </p>

                <p className="mt-2 text-sm font-semibold">
                  {selectedCar.brand} {selectedCar.name}
                </p>

                <p className="mt-1 text-[10px] text-[#777A7B]">
                  {selectedCar.year} · {selectedCar.condition} ·{" "}
                  {selectedCar.price}
                </p>

                {requestType === "configuration" && (
                  <div className="mt-3 text-[10px] leading-6 text-[#55595a]">
                    <p>Exterior: {paint.name}</p>
                    <p>Wheels: {wheel}</p>
                    <p>Interior: {interior}</p>
                  </div>
                )}
              </div>

              {requestSuccess ? (
                <div className="mt-7 border border-[#b8c7b7] bg-[#edf3eb] p-5">
                  <p className="text-sm font-semibold text-[#315d38]">
                    Request submitted
                  </p>

                  <p className="mt-2 text-xs leading-6 text-[#49664d]">
                    {requestFeedback}
                  </p>

                  <button
                    onClick={() => {
                      setRequestOpen(false);
                      setRequestSuccess(false);
                    }}
                    className="mt-5 bg-[#151719] px-6 py-3 text-[9px] font-semibold tracking-[.15em] text-white"
                  >
                    CLOSE
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={submitRequest}
                  className="mt-6 space-y-4"
                >
                  <div>
                    <label className="mb-2 block text-[8px] font-semibold tracking-[.15em] text-[#777A7B]">
                      FULL NAME *
                    </label>

                    <input
                      required
                      minLength={2}
                      value={requestName}
                      onChange={(event) =>
                        setRequestName(event.target.value)
                      }
                      placeholder="Your full name"
                      autoComplete="name"
                      className="h-12 w-full border border-[#d5d1c8] bg-white/70 px-4 text-xs outline-none transition focus:border-[#B69A5C]"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-[8px] font-semibold tracking-[.15em] text-[#777A7B]">
                        EMAIL ADDRESS *
                      </label>

                      <input
                        required
                        type="email"
                        value={requestEmail}
                        onChange={(event) =>
                          setRequestEmail(event.target.value)
                        }
                        placeholder="name@email.com"
                        autoComplete="email"
                        className="h-12 w-full border border-[#d5d1c8] bg-white/70 px-4 text-xs outline-none transition focus:border-[#B69A5C]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-[8px] font-semibold tracking-[.15em] text-[#777A7B]">
                        PHONE NUMBER *
                      </label>

                      <input
                        required
                        type="tel"
                        value={requestPhone}
                        onChange={(event) =>
                          setRequestPhone(event.target.value)
                        }
                        placeholder="+62..."
                        autoComplete="tel"
                        className="h-12 w-full border border-[#d5d1c8] bg-white/70 px-4 text-xs outline-none transition focus:border-[#B69A5C]"
                      />
                    </div>
                  </div>

                  {requestType === "enquiry" && (
                    <div>
                      <label className="mb-2 block text-[8px] font-semibold tracking-[.15em] text-[#777A7B]">
                        ENQUIRY CATEGORY *
                      </label>

                      <select
                        value={enquiryType}
                        onChange={(event) =>
                          setEnquiryType(event.target.value)
                        }
                        className="h-12 w-full border border-[#d5d1c8] bg-white/70 px-4 text-xs outline-none focus:border-[#B69A5C]"
                      >
                        <option value="availability">
                          Vehicle availability
                        </option>
                        <option value="pricing">
                          Pricing information
                        </option>
                        <option value="specifications">
                          Vehicle specifications
                        </option>
                        <option value="test_drive">Test drive</option>
                        <option value="financing">
                          Financing options
                        </option>
                        <option value="other">Other enquiry</option>
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="mb-2 block text-[8px] font-semibold tracking-[.15em] text-[#777A7B]">
                      {requestType === "configuration"
                        ? "ADDITIONAL NOTES"
                        : "YOUR MESSAGE"}
                    </label>

                    <textarea
                      value={requestNote}
                      onChange={(event) =>
                        setRequestNote(event.target.value)
                      }
                      rows={3}
                      placeholder={
                        requestType === "configuration"
                          ? "Any additional preferences..."
                          : "Write your enquiry here..."
                      }
                      className="w-full resize-y border border-[#d5d1c8] bg-white/70 px-4 py-3 text-xs outline-none transition focus:border-[#B69A5C]"
                    />
                  </div>

                  {requestFeedback && (
                    <p className="border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-700">
                      {requestFeedback}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-3 bg-[#151719] px-5 py-4 text-[9px] font-bold tracking-[.17em] text-white transition hover:bg-[#34383a] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting
                      ? "SUBMITTING REQUEST..."
                      : "SUBMIT TO CONCIERGE"}

                    {!submitting && <Arrow />}
                  </button>

                  <p className="text-center text-[9px] leading-5 text-[#8A8D90]">
                    Your information will be sent securely to the PRESTIGE
                    CROWN concierge team.
                  </p>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="bg-[#101315] px-6 py-8 text-[9px] tracking-[.15em] text-white/45 md:px-12 lg:px-20">
        <div className="mx-auto flex max-w-[1500px] flex-col justify-between gap-3 md:flex-row">
          <span>© 2026 PRESTIGE CROWN. ALL RIGHTS RESERVED.</span>
          <span>DRIVE YOUR PRESTIGE.</span>
        </div>
      </footer>
    </main>
  );
}
