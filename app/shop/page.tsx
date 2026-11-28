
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
  condition: "PRE-OWNED";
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

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=2400&q=90";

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

  return Number.isFinite(value)
    ? value
    : Number.POSITIVE_INFINITY;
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

function getStatusStyle(status: VehicleStatus) {
  switch (status) {
    case "published":
      return "bg-[#d8bd80] text-[#171816]";
    case "coming_soon":
      return "bg-[#e9e5dc] text-[#343630]";
    case "reserved":
      return "bg-[#777a78] text-white";
    case "sold":
      return "bg-[#242724] text-white";
    default:
      return "bg-[#242724] text-white";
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

function saveVehicleLists(
  favorites: string[],
  compareCars: string[]
) {
  try {
    localStorage.setItem(
      WISHLIST_KEY,
      JSON.stringify(favorites)
    );
    localStorage.setItem(
      COMPARE_KEY,
      JSON.stringify(compareCars)
    );

    window.dispatchEvent(
      new Event(VEHICLES_UPDATED_EVENT)
    );
  } catch (error) {
    console.error("Unable to save vehicle lists:", error);
  }
}

function mapApiVehicle(
  vehicle: Record<string, unknown>
): Car | null {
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
    typeof vehicle.image === "string" &&
    vehicle.image.trim()
      ? vehicle.image.trim()
      : FALLBACK_IMAGE;

  const additionalImages = [
    vehicle.image_2,
    vehicle.image_3,
    vehicle.image_4,
  ].filter(
    (image): image is string =>
      typeof image === "string" &&
      image.trim().length > 0
  );

  const gallery = Array.from(
    new Set([mainImage, ...additionalImages])
  );

  const price =
    typeof vehicle.price === "number" ||
    typeof vehicle.price === "string"
      ? vehicle.price
      : 0;

  return {
    slug: vehicle.slug,
    name: vehicle.name.toUpperCase(),
    brand: String(
      vehicle.brand || "PRESTIGE CROWN"
    ).toUpperCase(),
    category: String(
      vehicle.category || "OTHER"
    ).toUpperCase(),
    year: String(vehicle.year || ""),
    condition: "PRE-OWNED",
    price: formatVehiclePrice(price),
    power: String(vehicle.power || "Not specified"),
    engine: "Not specified",
    transmission: String(
      vehicle.transmission || "Not specified"
    ),
    drivetrain: "Not specified",
    mileage: String(vehicle.mileage || "Not specified"),
    image: mainImage,
    gallery,
    status: vehicle.status as VehicleStatus,
  };
}

function Arrow({
  diagonal = false,
}: {
  diagonal?: boolean;
}) {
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

function SectionEyebrow({
  children,
  light = false,
}: {
  children: ReactNode;
  light?: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-3 text-[9px] font-semibold tracking-[0.28em] ${
        light ? "text-[#d7bd84]" : "text-[#9b804c]"
      }`}
    >
      <span
        className={`h-px w-8 ${
          light ? "bg-[#d7bd84]" : "bg-[#b69a5c]"
        }`}
      />
      {children}
    </div>
  );
}

function VehicleSkeleton({ index }: { index: number }) {
  return (
    <div
      className={`animate-pulse ${
        index === 0 ? "lg:col-span-2" : ""
      }`}
    >
      <div
        className={`relative overflow-hidden bg-[#e5e1d8] ${
          index === 0
            ? "aspect-[16/8]"
            : "aspect-[16/10]"
        }`}
      >
        <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.8s_infinite] bg-gradient-to-r from-transparent via-white/60 to-transparent" />
      </div>
      <div className="mt-5 h-2 w-24 bg-[#e1ddd4]" />
      <div className="mt-4 h-6 w-3/4 bg-[#e1ddd4]" />
      <div className="mt-3 h-3 w-1/3 bg-[#e1ddd4]" />
      <div className="mt-6 border-t border-[#dedbd4] pt-4">
        <div className="h-3 w-1/2 bg-[#e1ddd4]" />
      </div>
    </div>
  );
}

export default function ShopPage() {
  const [cars, setCars] = useState<Car[]>([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);
  const [vehiclesError, setVehiclesError] = useState("");

  const [activeCategory, setActiveCategory] =
    useState("ALL VEHICLES");
  const [activeBrand, setActiveBrand] = useState("ALL");
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState("FEATURED");

  const [selectedCar, setSelectedCar] =
    useState<Car | null>(null);
  const [activeImage, setActiveImage] = useState(0);
  const [paint, setPaint] = useState(paintOptions[0]);
  const [wheel, setWheel] = useState(wheelOptions[0]);
  const [interior, setInterior] = useState(
    interiorOptions[0]
  );
  const [configureOpen, setConfigureOpen] = useState(false);
  const [zoomImage, setZoomImage] = useState(false);

  const [favorites, setFavorites] = useState<string[]>([]);
  const [compareCars, setCompareCars] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);

  const [requestOpen, setRequestOpen] = useState(false);
  const [requestType, setRequestType] =
    useState<RequestType>("enquiry");
  const [requestName, setRequestName] = useState("");
  const [requestEmail, setRequestEmail] = useState("");
  const [requestPhone, setRequestPhone] = useState("");
  const [requestNote, setRequestNote] = useState("");
  const [enquiryType, setEnquiryType] =
    useState("availability");
  const [submitting, setSubmitting] = useState(false);
  const [requestFeedback, setRequestFeedback] = useState("");
  const [requestSuccess, setRequestSuccess] = useState(false);

  const reduceMotion = useReducedMotion();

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
          result.message ||
            "Unable to load vehicle collection."
        );
      }

      if (!Array.isArray(result.data)) {
        throw new Error(
          "Invalid vehicle data received from server."
        );
      }

     const mappedVehicles: Car[] = result.data
  .map(
    (vehicle: Record<string, unknown>): Car | null =>
      mapApiVehicle(vehicle)
  )
  .filter(
    (vehicle: Car | null): vehicle is Car =>
      vehicle !== null
  );

      const availableSlugs = new Set(
        mappedVehicles.map((vehicle) => vehicle.slug)
      );

      const updatedFavorites = readStoredList(
        WISHLIST_KEY
      ).filter((slug) => availableSlugs.has(slug));

      const updatedCompare = readStoredList(
        COMPARE_KEY
      ).filter((slug) => availableSlugs.has(slug));

      setFavorites(updatedFavorites);
      setCompareCars(updatedCompare);

      saveVehicleLists(
        updatedFavorites,
        updatedCompare
      );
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

  const categories = useMemo(
    () => [
      "ALL VEHICLES",
      ...Array.from(
        new Set(cars.map((car) => car.category))
      ).sort(),
    ],
    [cars]
  );

  const brands = useMemo(
    () =>
      Array.from(
        new Set(cars.map((car) => car.brand))
      ).sort(),
    [cars]
  );

  useEffect(() => {
    const syncVehicleLists = () => {
      setFavorites(readStoredList(WISHLIST_KEY));
      setCompareCars(readStoredList(COMPARE_KEY));
    };

    syncVehicleLists();

    window.addEventListener("storage", syncVehicleLists);
    window.addEventListener(
      VEHICLES_UPDATED_EVENT,
      syncVehicleLists
    );

    return () => {
      window.removeEventListener(
        "storage",
        syncVehicleLists
      );
      window.removeEventListener(
        VEHICLES_UPDATED_EVENT,
        syncVehicleLists
      );
    };
  }, []);

  useEffect(() => {
    const modalOpen =
      Boolean(selectedCar) ||
      requestOpen ||
      compareOpen ||
      wishlistOpen;

    document.body.style.overflow = modalOpen
      ? "hidden"
      : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [
    selectedCar,
    requestOpen,
    compareOpen,
    wishlistOpen,
  ]);

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;

      if (zoomImage) {
        setZoomImage(false);
      } else if (requestOpen && !submitting) {
        setRequestOpen(false);
      } else if (wishlistOpen) {
        setWishlistOpen(false);
      } else if (compareOpen) {
        setCompareOpen(false);
      } else if (selectedCar) {
        setSelectedCar(null);
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () =>
      window.removeEventListener(
        "keydown",
        handleEscape
      );
  }, [
    zoomImage,
    requestOpen,
    submitting,
    wishlistOpen,
    compareOpen,
    selectedCar,
  ]);

  const filteredCars = useMemo(() => {
    const query = search.toLowerCase().trim();

    const result = cars.filter((car) => {
      const matchesCategory =
        activeCategory === "ALL VEHICLES" ||
        car.category === activeCategory;

      const matchesBrand =
        activeBrand === "ALL" ||
        car.brand === activeBrand;

      const matchesSearch =
        !query ||
        car.name.toLowerCase().includes(query) ||
        car.brand.toLowerCase().includes(query) ||
        car.category.toLowerCase().includes(query) ||
        car.year.includes(query);

      return (
        matchesCategory &&
        matchesBrand &&
        matchesSearch
      );
    });

    switch (sortOrder) {
      case "NEWEST":
        result.sort(
          (a, b) => Number(b.year) - Number(a.year)
        );
        break;

      case "PRICE_LOW":
        result.sort(
          (a, b) =>
            priceValue(a.price) - priceValue(b.price)
        );
        break;

      case "PRICE_HIGH":
        result.sort(
          (a, b) =>
            priceValue(b.price) - priceValue(a.price)
        );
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
    activeBrand,
    search,
    sortOrder,
  ]);

  const wishlistVehicles = useMemo(
    () =>
      cars.filter((car) =>
        favorites.includes(car.slug)
      ),
    [cars, favorites]
  );

  const similarCars = useMemo(() => {
    if (!selectedCar) return [];

    return cars
      .filter(
        (car) =>
          car.slug !== selectedCar.slug &&
          (car.category === selectedCar.category ||
            car.brand === selectedCar.brand)
      )
      .slice(0, 3);
  }, [cars, selectedCar]);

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
      updatedCompare = compareCars.filter(
        (item) => item !== slug
      );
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

  async function submitRequest(
    event: FormEvent<HTMLFormElement>
  ) {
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
        headers: {
          "Content-Type": "application/json",
        },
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
    <main className="min-h-screen overflow-x-hidden bg-[#f1efe9] text-[#191b19]">
      <SiteHeader />

      {/* EDITORIAL HERO */}
      <section className="relative flex min-h-[650px] items-end overflow-hidden bg-[#111412] pt-28 text-white md:min-h-[790px]">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url('${HERO_IMAGE}')`,
          }}
        />

        <div className="absolute inset-0 bg-gradient-to-r from-[#101310]/90 via-[#101310]/45 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#101310]/85 via-transparent to-[#101310]/15" />

        <div className="absolute right-[-4%] top-[22%] hidden select-none text-[180px] font-light leading-none tracking-[-.12em] text-white/[.035] xl:block">
          PC
        </div>

        <div className="relative mx-auto w-full max-w-[1600px] px-6 pb-16 md:px-12 md:pb-24 lg:px-20">
          <motion.div
            initial={
              reduceMotion
                ? false
                : { opacity: 0, y: 25 }
            }
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9 }}
          >
            <SectionEyebrow light>
              THE PRE-OWNED COLLECTION
            </SectionEyebrow>

            <h1 className="mt-8 max-w-5xl text-[clamp(3.5rem,9vw,9rem)] font-medium leading-[.83] tracking-[-.085em]">
              BEYOND
              <br />
              THE <span className="font-light italic text-[#d7bd84]">ORDINARY.</span>
            </h1>

            <div className="mt-9 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
              <p className="max-w-sm text-xs leading-7 text-white/65 md:text-sm">
                A curated selection of distinctive automobiles.
                Discover exceptional character, timeless design,
                and a more personal way to drive.
              </p>

              <a
                href="#vehicle-collection"
                className="group inline-flex w-fit items-center gap-5 border-b border-[#d7bd84] pb-3 text-[9px] font-semibold tracking-[.2em] transition-all hover:gap-9"
              >
                DISCOVER THE COLLECTION
                <Arrow />
              </a>
            </div>
          </motion.div>
        </div>

        <div className="absolute bottom-8 right-8 hidden text-right text-[8px] leading-5 tracking-[.24em] text-white/45 md:block">
          PRESTIGE CROWN
          <br />
          DRIVE YOUR PRESTIGE
        </div>

        <div className="absolute bottom-8 left-6 hidden text-[8px] tracking-[.2em] text-white/45 md:left-12 lg:left-20 md:block">
          01 — THE AUTOMOTIVE EDIT
        </div>
      </section>

      {/* COLLECTION */}
      <section
        id="vehicle-collection"
        className="mx-auto max-w-[1600px] px-6 pb-24 pt-20 md:px-12 md:pt-28 lg:px-20"
      >
        <div className="grid gap-8 border-b border-[#d8d5cc] pb-10 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <SectionEyebrow>
              A CURATED SELECTION
            </SectionEyebrow>

            <h2 className="mt-6 text-5xl font-medium leading-[.95] tracking-[-.075em] md:text-7xl">
              The art of
              <br />
              <span className="font-light italic text-[#9b804c]">
                choosing.
              </span>
            </h2>
          </div>

          <div className="max-w-sm lg:pb-2">
            <p className="text-xs leading-7 text-[#777a75] md:text-sm">
              Each automobile has its own story. Explore our
              selection and find the one that feels unmistakably
              yours.
            </p>

            <div className="mt-6 flex items-center gap-5">
              <span className="text-3xl font-light tracking-[-.06em]">
                {vehiclesLoading
                  ? "—"
                  : String(filteredCars.length).padStart(2, "0")}
              </span>
              <span className="max-w-[100px] text-[8px] leading-4 tracking-[.17em] text-[#8a8d86]">
                VEHICLES IN THE COLLECTION
              </span>
            </div>
          </div>
        </div>

        {/* CATEGORY NAVIGATION */}
        <div className="mt-8 flex gap-7 overflow-x-auto border-b border-[#d8d5cc] pb-4">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              className={`relative shrink-0 pb-1 text-[9px] font-semibold tracking-[.16em] transition ${
                activeCategory === category
                  ? "text-[#9b804c]"
                  : "text-[#858780] hover:text-[#191b19]"
              }`}
            >
              {category}

              {activeCategory === category && (
                <motion.span
                  layoutId="active-category"
                  className="absolute -bottom-[17px] left-0 h-px w-full bg-[#b69a5c]"
                />
              )}
            </button>
          ))}
        </div>

        {/* FILTER BAR */}
        <div className="mt-7 grid gap-5 border-b border-[#d8d5cc] py-5 md:grid-cols-[1.6fr_1fr_1fr_auto] md:items-center">
          <div className="flex min-h-11 items-center border-b border-[#c9c6be] md:border-b-0">
            <svg
              viewBox="0 0 24 24"
              className="mr-3 h-4 w-4 shrink-0 text-[#9b804c]"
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
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search make or model..."
              className="w-full bg-transparent py-3 text-xs outline-none placeholder:text-[#999a93]"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="ml-2 text-lg text-[#9b804c]"
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          <select
            value={activeBrand}
            onChange={(event) =>
              setActiveBrand(event.target.value)
            }
            className="h-11 w-full border-b border-[#c9c6be] bg-transparent px-1 text-[9px] tracking-[.13em] outline-none"
          >
            <option value="ALL">ALL MAKES</option>
            {brands.map((brand) => (
              <option key={brand} value={brand}>
                {brand}
              </option>
            ))}
          </select>

          <select
            value={sortOrder}
            onChange={(event) =>
              setSortOrder(event.target.value)
            }
            className="h-11 w-full border-b border-[#c9c6be] bg-transparent px-1 text-[9px] tracking-[.13em] outline-none"
          >
            <option value="FEATURED">CURATED ORDER</option>
            <option value="NEWEST">MODEL YEAR: NEWEST</option>
            <option value="PRICE_LOW">PRICE: LOW TO HIGH</option>
            <option value="PRICE_HIGH">PRICE: HIGH TO LOW</option>
          </select>

          <button
            type="button"
            onClick={() => setWishlistOpen(true)}
            className="flex h-11 items-center justify-center gap-3 border border-[#c9c6be] px-5 text-[9px] font-semibold tracking-[.13em] transition hover:border-[#9b804c] hover:bg-[#191b19] hover:text-white"
          >
            <span className="text-base">♡</span>
            SAVED
            <span className="text-[#9b804c]">
              {favorites.length}
            </span>
          </button>
        </div>

        {/* ACTIVE FILTERS */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[8px] tracking-[.16em] text-[#858780]">
              SHOWING {filteredCars.length} VEHICLES
            </span>

            {activeBrand !== "ALL" && (
              <span className="border border-[#d8d5cc] px-2 py-1 text-[8px] tracking-wider">
                {activeBrand}
              </span>
            )}

            {search.trim() && (
              <span className="max-w-[180px] truncate border border-[#d8d5cc] px-2 py-1 text-[8px] tracking-wider">
                SEARCH: {search}
              </span>
            )}
          </div>

          {(activeBrand !== "ALL" ||
            search ||
            sortOrder !== "FEATURED" ||
            activeCategory !== "ALL VEHICLES") && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-[8px] font-semibold tracking-[.15em] text-[#9b804c] transition hover:text-[#191b19]"
            >
              RESET SELECTION ×
            </button>
          )}
        </div>

        {/* VEHICLE COLLECTION */}
        {vehiclesLoading ? (
          <div className="mt-8 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 lg:gap-y-20">
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <VehicleSkeleton
                key={index}
                index={index}
              />
            ))}
          </div>
        ) : vehiclesError ? (
          <div className="border-y border-[#d8d5cc] py-24 text-center">
            <p className="text-[9px] font-semibold tracking-[.2em] text-red-700">
              COLLECTION UNAVAILABLE
            </p>
            <p className="mt-4 text-xs text-[#777a75]">
              {vehiclesError}
            </p>
            <button
              type="button"
              onClick={loadVehicles}
              className="mt-7 border border-[#191b19] px-7 py-4 text-[9px] font-semibold tracking-[.15em] transition hover:bg-[#191b19] hover:text-white"
            >
              TRY AGAIN
            </button>
          </div>
        ) : filteredCars.length === 0 ? (
          <div className="border-y border-[#d8d5cc] py-28 text-center">
            <p className="text-[9px] tracking-[.2em] text-[#9b804c]">
              NO MATCHING VEHICLES
            </p>
            <h3 className="mt-4 text-3xl font-medium tracking-[-.05em]">
              Nothing found.
            </h3>
            <p className="mt-3 text-xs text-[#777a75]">
              Try adjusting your search or selected filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-7 border-b border-[#9b804c] pb-2 text-[9px] font-semibold tracking-[.16em]"
            >
              CLEAR SELECTION
            </button>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-10 lg:gap-y-24">
            {filteredCars.map((car, index) => {
              const featured =
                featuredSlugs.includes(car.slug);

              const editorialFeature =
                index === 0 && activeCategory === "ALL VEHICLES";

              return (
                <motion.article
                  key={car.slug}
                  initial={
                    reduceMotion
                      ? false
                      : { opacity: 0, y: 28 }
                  }
                  whileInView={{
                    opacity: 1,
                    y: 0,
                  }}
                  viewport={{
                    once: true,
                    amount: 0.12,
                  }}
                  transition={{
                    duration: reduceMotion ? 0.01 : 0.7,
                    delay: (index % 3) * 0.07,
                  }}
                  className={`group min-w-0 ${
                    editorialFeature
                      ? "sm:col-span-2 lg:col-span-2"
                      : ""
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => openCar(car)}
                    className="relative block w-full overflow-hidden bg-[#e4e1d9] text-left"
                    aria-label={`View ${car.name}`}
                  >
                    <div
                      className={`overflow-hidden ${
                        editorialFeature
                          ? "aspect-[16/8]"
                          : "aspect-[16/10]"
                      }`}
                    >
                      <img
                        src={car.image}
                        alt={`${car.brand} ${car.name}`}
                        loading={index > 2 ? "lazy" : "eager"}
                        className="h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.045]"
                      />
                    </div>

                    <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/10 opacity-70 transition-opacity duration-500 group-hover:opacity-100" />

                    <div className="absolute left-4 top-4 flex flex-wrap gap-2 md:left-5 md:top-5">
                      <span className="bg-[#f1efe9]/95 px-3 py-2 text-[8px] font-semibold tracking-[.15em] text-[#191b19]">
                        PRE-OWNED
                      </span>

                      <span
                        className={`px-3 py-2 text-[8px] font-semibold tracking-[.15em] ${getStatusStyle(
                          car.status
                        )}`}
                      >
                        {getStatusLabel(car.status)}
                      </span>
                    </div>

                    {featured && (
                      <span className="absolute right-4 top-4 bg-[#d7bd84] px-3 py-2 text-[8px] font-semibold tracking-[.15em] text-[#191b19] md:right-5 md:top-5">
                        EDITOR&apos;S PICK
                      </span>
                    )}

                    <span className="absolute bottom-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#f1efe9] text-[#191b19] transition-all duration-300 group-hover:bg-[#d7bd84] md:bottom-5 md:right-5">
                      <Arrow diagonal />
                    </span>

                    {editorialFeature && (
                      <span className="absolute bottom-6 left-5 hidden text-[9px] font-semibold tracking-[.2em] text-white md:block">
                        THE FEATURED AUTOMOBILE
                      </span>
                    )}
                  </button>

                  <div className="flex items-center justify-between border-b border-[#d8d5cc] py-3">
                    <button
                      type="button"
                      onClick={() => toggleFavorite(car.slug)}
                      aria-pressed={favorites.includes(car.slug)}
                      className={`text-[8px] font-semibold tracking-[.14em] transition ${
                        favorites.includes(car.slug)
                          ? "text-[#9b804c]"
                          : "text-[#777a75] hover:text-[#191b19]"
                      }`}
                    >
                      {favorites.includes(car.slug)
                        ? "♥ SAVED TO WISHLIST"
                        : "♡ SAVE VEHICLE"}
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleCompare(car.slug)}
                      aria-pressed={compareCars.includes(car.slug)}
                      className={`text-[8px] font-semibold tracking-[.14em] transition ${
                        compareCars.includes(car.slug)
                          ? "text-[#9b804c]"
                          : "text-[#777a75] hover:text-[#191b19]"
                      }`}
                    >
                      {compareCars.includes(car.slug)
                        ? "✓ SELECTED"
                        : "+ COMPARE"}
                    </button>
                  </div>

                  <div className="flex items-start justify-between gap-4 pt-5">
                    <div className="min-w-0">
                      <p className="text-[9px] font-semibold tracking-[.2em] text-[#9b804c]">
                        {car.brand}
                      </p>

                      <h3
                        className={`mt-3 font-medium leading-[1.08] tracking-[-.055em] ${
                          editorialFeature
                            ? "text-3xl md:text-4xl"
                            : "text-xl md:text-2xl"
                        }`}
                      >
                        {car.name}
                      </h3>

                      <p className="mt-3 text-[8px] tracking-[.14em] text-[#858780]">
                        {car.category}
                        <span className="mx-2">/</span>
                        {car.year}
                      </p>
                    </div>

                    <p className="shrink-0 pt-1 text-right text-[11px] font-semibold tracking-[-.02em] md:text-xs">
                      {car.price}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#d8d5cc] pt-4">
                    <span className="text-[8px] tracking-[.12em] text-[#777a75]">
                      {car.power}
                      <span className="mx-2">·</span>
                      {car.transmission}
                    </span>

                    <button
                      type="button"
                      onClick={() => openCar(car)}
                      className="inline-flex items-center gap-2 text-[8px] font-semibold tracking-[.16em] text-[#9b804c] transition-all hover:gap-4 hover:text-[#191b19]"
                    >
                      DISCOVER
                      <Arrow diagonal />
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}

        {/* COMPARE BAR */}
        <AnimatePresence>
          {compareCars.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 30 }}
              className="sticky bottom-4 z-30 mt-12 border border-[#b69a5c]/50 bg-[#191b19] p-5 text-white shadow-2xl"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[9px] font-semibold tracking-[.18em] text-[#d7bd84]">
                    VEHICLE COMPARISON
                  </p>
                  <p className="mt-2 text-xs text-white/65">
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
                        type="button"
                        key={slug}
                        onClick={() => toggleCompare(slug)}
                        className="border border-white/20 px-3 py-2 text-[8px] tracking-wider transition hover:border-[#d7bd84]"
                      >
                        {car.name} ×
                      </button>
                    ) : null;
                  })}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={clearCompare}
                    className="border border-white/25 px-4 py-3 text-[9px] tracking-[.12em] transition hover:border-[#d7bd84]"
                  >
                    CLEAR
                  </button>

                  <button
                    type="button"
                    onClick={() => setCompareOpen(true)}
                    disabled={compareCars.length < 2}
                    className="bg-[#d7bd84] px-5 py-3 text-[9px] font-bold tracking-[.15em] text-[#191b19] transition hover:bg-[#c5a66c] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    COMPARE VEHICLES
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* EDITORIAL BRAND STRIP */}
      <section className="relative overflow-hidden bg-[#191b19] px-6 py-20 text-white md:px-12 md:py-28 lg:px-20">
        <div className="absolute -right-10 top-1/2 -translate-y-1/2 select-none text-[220px] font-light leading-none tracking-[-.13em] text-white/[.035] md:text-[360px]">
          PC
        </div>

        <div className="relative mx-auto grid max-w-[1600px] gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <SectionEyebrow light>
              THE PRESTIGE STANDARD
            </SectionEyebrow>

            <h2 className="mt-7 max-w-4xl text-4xl font-medium leading-[.95] tracking-[-.07em] md:text-6xl lg:text-7xl">
              Not simply a car.
              <br />
              <span className="font-light italic text-[#d7bd84]">
                A way of moving.
              </span>
            </h2>

            <p className="mt-7 max-w-md text-xs leading-7 text-white/55">
              Discover a more considered approach to finding
              your next automobile. Personal attention,
              distinctive choices, and a journey shaped around
              you.
            </p>
          </div>

          <a
            href="/contact"
            className="inline-flex w-fit items-center gap-5 border-b border-[#d7bd84] pb-3 text-[9px] font-semibold tracking-[.17em] transition-all hover:gap-8"
          >
            SPEAK WITH OUR TEAM
            <Arrow />
          </a>
        </div>
      </section>

      {/* WISHLIST MODAL */}
      <AnimatePresence>
        {wishlistOpen && (
          <motion.div
            className="fixed inset-0 z-[140] flex items-center justify-center bg-[#101310]/80 p-4 backdrop-blur-md"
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
              className="max-h-[90vh] w-full max-w-4xl overflow-y-auto bg-[#f1efe9] p-6 text-[#191b19] shadow-2xl sm:p-9"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#d8d5cc] pb-6">
                <div>
                  <p className="text-[9px] font-semibold tracking-[.22em] text-[#9b804c]">
                    PRESTIGE CROWN
                  </p>
                  <h2 className="mt-3 text-3xl font-medium tracking-[-.06em]">
                    Your collection.
                  </h2>
                  <p className="mt-2 text-xs text-[#777a75]">
                    Your personally selected vehicles.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setWishlistOpen(false)}
                  aria-label="Close wishlist"
                  className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#191b19] text-xl text-white transition hover:bg-[#9b804c]"
                >
                  ×
                </button>
              </div>

              {wishlistVehicles.length === 0 ? (
                <div className="py-20 text-center">
                  <p className="text-4xl text-[#b69a5c]">
                    ♡
                  </p>
                  <h3 className="mt-5 text-xl font-medium">
                    Your wishlist is empty.
                  </h3>
                  <p className="mt-3 text-xs text-[#777a75]">
                    Save your favourite vehicles to see them here.
                  </p>
                  <button
                    type="button"
                    onClick={() => setWishlistOpen(false)}
                    className="mt-7 bg-[#191b19] px-7 py-4 text-[9px] font-semibold tracking-[.15em] text-white transition hover:bg-[#9b804c]"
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
                    <span className="text-[9px] tracking-wider text-[#9b804c]">
                      {wishlistVehicles.length} VEHICLES
                    </span>
                  </div>

                  {wishlistVehicles.map((car) => (
                    <div
                      key={car.slug}
                      className="grid grid-cols-1 gap-4 border-b border-[#d8d5cc] pb-5 sm:grid-cols-[180px_1fr_auto] sm:items-center"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setWishlistOpen(false);
                          openCar(car);
                        }}
                        className="overflow-hidden bg-[#e5e1d9]"
                      >
                        <img
                          src={car.image}
                          alt={car.name}
                          className="aspect-[16/10] w-full object-cover transition duration-700 hover:scale-105"
                        />
                      </button>

                      <div className="min-w-0">
                        <p className="text-[9px] font-semibold tracking-[.18em] text-[#9b804c]">
                          {car.brand}
                        </p>
                        <h3 className="mt-2 text-xl font-medium tracking-tight">
                          {car.name}
                        </h3>
                        <p className="mt-2 text-[9px] tracking-wider text-[#777a75]">
                          {car.category} · {car.year} · PRE-OWNED
                        </p>
                        <p className="mt-3 text-sm font-semibold">
                          {car.price}
                        </p>
                        <p className="mt-2 text-[8px] font-semibold tracking-[.14em] text-[#9b804c]">
                          {getStatusLabel(car.status)}
                        </p>
                      </div>

                      <div className="flex gap-2 sm:flex-col">
                        <button
                          type="button"
                          onClick={() => {
                            setWishlistOpen(false);
                            openCar(car);
                          }}
                          className="flex-1 border border-[#191b19] px-4 py-3 text-[8px] font-semibold tracking-[.13em] transition hover:bg-[#191b19] hover:text-white"
                        >
                          VIEW
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            toggleFavorite(car.slug)
                          }
                          className="flex-1 border border-[#d0ccc2] px-4 py-3 text-[8px] font-semibold tracking-[.13em] text-[#9b804c] transition hover:border-red-400 hover:text-red-600"
                        >
                          REMOVE ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-7 flex justify-between border-t border-[#d8d5cc] pt-5">
                <span className="text-[9px] tracking-wider text-[#777a75]">
                  DRIVE YOUR PRESTIGE.
                </span>
                <button
                  type="button"
                  onClick={() => setWishlistOpen(false)}
                  className="text-[9px] font-semibold tracking-[.15em] text-[#9b804c]"
                >
                  CLOSE
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* VEHICLE DETAIL */}
      <AnimatePresence>
        {selectedCar && (
          <motion.div
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#101310]/75 p-0 backdrop-blur-xl sm:p-5 md:p-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: reduceMotion ? 0.01 : 0.3,
            }}
            onClick={closeCar}
          >
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-label={`${selectedCar.name} vehicle details`}
              initial={
                reduceMotion
                  ? false
                  : { opacity: 0, scale: 0.96, y: 25 }
              }
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
              }}
              exit={{
                opacity: 0,
                scale: 0.97,
                y: 20,
              }}
              transition={{
                duration: reduceMotion ? 0.01 : 0.4,
              }}
              onClick={(event) => event.stopPropagation()}
              className="relative my-auto w-full max-w-[1320px] overflow-hidden bg-[#f1efe9] text-[#191b19] shadow-2xl"
            >
              <button
                type="button"
                onClick={closeCar}
                aria-label="Close vehicle details"
                className="absolute right-4 top-4 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-[#191b19] text-white transition hover:bg-[#9b804c] sm:right-6 sm:top-6"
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
                {/* GALLERY */}
                <div className="bg-[#e5e1d9]">
                  <div className="relative aspect-[16/10] overflow-hidden bg-[#dedbd4] sm:aspect-[16/9] lg:aspect-[1.1/1]">
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={selectedCar.gallery[activeImage]}
                        src={selectedCar.gallery[activeImage]}
                        alt={`${selectedCar.name} gallery ${activeImage + 1}`}
                        initial={{ opacity: 0, scale: 1.02 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        onClick={() => setZoomImage(true)}
                        className="h-full w-full cursor-zoom-in object-cover"
                      />
                    </AnimatePresence>

                    <span className="absolute bottom-4 left-4 bg-[#191b19]/85 px-3 py-2 text-[8px] tracking-[.16em] text-white">
                      {String(activeImage + 1).padStart(2, "0")} /{" "}
                      {String(selectedCar.gallery.length).padStart(2, "0")}
                    </span>

                    <span className="absolute bottom-4 right-4 bg-[#191b19]/75 px-3 py-2 text-[8px] tracking-[.12em] text-white">
                      CLICK TO ZOOM
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 p-3 sm:p-5">
                    {selectedCar.gallery.map(
                      (image, index) => (
                        <button
                          type="button"
                          key={`${selectedCar.slug}-gallery-${index}`}
                          onClick={() =>
                            setActiveImage(index)
                          }
                          className={`aspect-[4/3] overflow-hidden border-2 transition ${
                            activeImage === index
                              ? "border-[#b69a5c]"
                              : "border-transparent opacity-65 hover:opacity-100"
                          }`}
                        >
                          <img
                            src={image}
                            alt={`Vehicle view ${index + 1}`}
                            className="h-full w-full object-cover"
                          />
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* VEHICLE INFORMATION */}
                <div className="px-6 py-10 sm:px-10 sm:py-12 lg:px-12 lg:py-16">
                  <p className="text-[9px] font-semibold tracking-[.22em] text-[#9b804c]">
                    {selectedCar.brand}
                    <span className="mx-2">/</span>
                    PRE-OWNED
                  </p>

                  <h2 className="mt-4 text-3xl font-medium leading-[1.05] tracking-[-.06em] sm:text-5xl">
                    {selectedCar.name}
                  </h2>

                  <p className="mt-3 text-[9px] tracking-[.16em] text-[#858780]">
                    {selectedCar.category}
                    <span className="mx-2">/</span>
                    MODEL {selectedCar.year}
                  </p>

                  <div className="mt-5 inline-flex items-center gap-2 border border-[#d8d5cc] px-3 py-2">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        selectedCar.status === "published"
                          ? "bg-[#9b804c]"
                          : selectedCar.status === "coming_soon"
                            ? "bg-[#292d31]"
                            : selectedCar.status === "reserved"
                              ? "bg-[#8a8d90]"
                              : "bg-[#191b19]"
                      }`}
                    />
                    <span className="text-[8px] font-semibold tracking-[.15em]">
                      {getStatusLabel(selectedCar.status)}
                    </span>
                  </div>

                  <div className="mt-8 border-y border-[#d8d5cc] py-6">
                    <p className="text-[8px] tracking-[.2em] text-[#858780]">
                      INDICATIVE PRICE
                    </p>
                    <p className="mt-2 text-2xl font-medium tracking-[-.04em]">
                      {selectedCar.price}
                    </p>
                  </div>

                  <div className="mt-7">
                    <p className="text-[9px] font-semibold tracking-[.18em]">
                      VEHICLE SPECIFICATIONS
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
                          <p className="text-[8px] tracking-[.14em] text-[#858780]">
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
                        type="button"
                        onClick={() =>
                          setConfigureOpen(!configureOpen)
                        }
                        className="flex flex-1 items-center justify-center gap-3 bg-[#191b19] px-5 py-4 text-[9px] font-semibold tracking-[.16em] text-white transition hover:bg-[#3b3e39]"
                      >
                        {configureOpen
                          ? "CLOSE PREFERENCES"
                          : "DISCUSS VEHICLE OPTIONS"}
                        <Arrow />
                      </button>
                    ) : (
                      <div className="flex flex-1 items-center justify-center border border-[#b9b5aa] px-5 py-4 text-center text-[9px] font-semibold tracking-[.13em] text-[#777a75]">
                        {selectedCar.status === "coming_soon"
                          ? "COMING SOON"
                          : selectedCar.status === "reserved"
                            ? "CURRENTLY RESERVED"
                            : "VEHICLE SOLD"}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => openRequest("enquiry")}
                      className="flex items-center justify-center border border-[#b9b5aa] px-5 py-4 text-[9px] font-semibold tracking-[.16em] transition hover:border-[#b69a5c]"
                    >
                      ENQUIRE
                    </button>
                  </div>

                  {/* VEHICLE PREFERENCES */}
                  <AnimatePresence>
                    {configureOpen &&
                      selectedCar.status === "published" && (
                        <motion.div
                          initial={{
                            height: 0,
                            opacity: 0,
                          }}
                          animate={{
                            height: "auto",
                            opacity: 1,
                          }}
                          exit={{
                            height: 0,
                            opacity: 0,
                          }}
                          className="mt-7 overflow-hidden border-t border-[#d8d5cc] pt-6"
                        >
                          <p className="text-[9px] font-semibold tracking-[.18em]">
                            YOUR VEHICLE PREFERENCES
                          </p>

                          <p className="mt-2 text-[10px] leading-5 text-[#777a75]">
                            Share your preferred styling details
                            with our concierge team. These are
                            discussion preferences and are not
                            guaranteed vehicle modifications.
                          </p>

                          <div className="mt-5">
                            <p className="text-[8px] tracking-[.15em] text-[#858780]">
                              EXTERIOR COLOUR PREFERENCE
                            </p>

                            <div className="mt-3 flex flex-wrap gap-3">
                              {paintOptions.map((option) => (
                                <button
                                  type="button"
                                  key={option.name}
                                  onClick={() =>
                                    setPaint(option)
                                  }
                                  title={option.name}
                                  aria-label={option.name}
                                  aria-pressed={
                                    paint.name === option.name
                                  }
                                  className={`h-8 w-8 rounded-full border-2 transition ${
                                    paint.name === option.name
                                      ? "border-[#9b804c] ring-2 ring-[#9b804c]/20"
                                      : "border-white"
                                  }`}
                                  style={{
                                    backgroundColor: option.value,
                                  }}
                                />
                              ))}
                            </div>

                            <p className="mt-2 text-[10px] text-[#777a75]">
                              {paint.name}
                            </p>
                          </div>

                          <div className="mt-5">
                            <p className="text-[8px] tracking-[.15em] text-[#858780]">
                              WHEEL STYLE PREFERENCE
                            </p>
                            <div className="mt-3 flex flex-wrap gap-2">
                              {wheelOptions.map((option) => (
                                <button
                                  type="button"
                                  key={option}
                                  onClick={() =>
                                    setWheel(option)
                                  }
                                  className={`border px-3 py-2 text-[8px] tracking-[.1em] ${
                                    wheel === option
                                      ? "border-[#191b19] bg-[#191b19] text-white"
                                      : "border-[#d4d0c7]"
                                  }`}
                                >
                                  {option}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="mt-5">
                            <p className="text-[8px] tracking-[.15em] text-[#858780]">
                              INTERIOR PREFERENCE
                            </p>
                            <div className="mt-3 flex flex-wrap gap-2">
                              {interiorOptions.map((option) => (
                                <button
                                  type="button"
                                  key={option}
                                  onClick={() =>
                                    setInterior(option)
                                  }
                                  className={`border px-3 py-2 text-[8px] tracking-[.1em] ${
                                    interior === option
                                      ? "border-[#191b19] bg-[#191b19] text-white"
                                      : "border-[#d4d0c7]"
                                  }`}
                                >
                                  {option}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="mt-6 bg-white/70 p-4">
                            <p className="text-[8px] font-semibold tracking-[.17em] text-[#9b804c]">
                              YOUR PREFERENCES
                            </p>
                            <p className="mt-2 text-[10px] leading-6 text-[#55595a]">
                              {selectedCar.name} · {paint.name} ·{" "}
                              {wheel} Wheels · {interior}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              openRequest("configuration")
                            }
                            className="mt-4 flex w-full items-center justify-center gap-3 bg-[#d7bd84] px-5 py-4 text-[9px] font-bold tracking-[.16em] text-[#191b19] transition hover:bg-[#c5a66c]"
                          >
                            SEND MY PREFERENCES
                            <Arrow />
                          </button>
                        </motion.div>
                      )}
                  </AnimatePresence>

                  {/* SIMILAR VEHICLES */}
                  {similarCars.length > 0 && (
                    <div className="mt-9 border-t border-[#d8d5cc] pt-6">
                      <p className="text-[9px] font-semibold tracking-[.18em]">
                        YOU MAY ALSO LIKE
                      </p>

                      <div className="mt-4 space-y-3">
                        {similarCars.map((car) => (
                          <button
                            type="button"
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
                              <span className="block text-[8px] tracking-[.15em] text-[#9b804c]">
                                {car.brand}
                              </span>
                              <span className="mt-1 block truncate text-xs font-semibold">
                                {car.name}
                              </span>
                              <span className="mt-1 block text-[9px] text-[#777a75]">
                                {car.price}
                              </span>
                            </span>
                            <span className="text-[#9b804c] transition group-hover:translate-x-1">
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
                    type="button"
                    onClick={() => setZoomImage(false)}
                    className="absolute right-6 top-6 z-10 text-3xl text-white"
                    aria-label="Close image zoom"
                  >
                    ×
                  </button>
                  <motion.img
                    src={selectedCar.gallery[activeImage]}
                    alt={`${selectedCar.name} enlarged`}
                    initial={{
                      scale: 0.9,
                      opacity: 0,
                    }}
                    animate={{
                      scale: 1,
                      opacity: 1,
                    }}
                    exit={{
                      scale: 0.9,
                      opacity: 0,
                    }}
                    className="max-h-[90vh] max-w-full object-contain"
                    onClick={(event) =>
                      event.stopPropagation()
                    }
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
            className="fixed inset-0 z-[120] flex items-center justify-center bg-[#101310]/80 p-4 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCompareOpen(false)}
          >
            <motion.div
              initial={{
                opacity: 0,
                y: 25,
                scale: 0.96,
              }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
              }}
              exit={{
                opacity: 0,
                y: 20,
              }}
              onClick={(event) =>
                event.stopPropagation()
              }
              className="max-h-[90vh] w-full max-w-5xl overflow-auto bg-[#f1efe9] p-5 sm:p-8"
            >
              <div className="flex items-center justify-between gap-4 border-b border-[#d8d5cc] pb-5">
                <div>
                  <p className="text-[9px] tracking-[.2em] text-[#9b804c]">
                    PRESTIGE CROWN
                  </p>
                  <h2 className="mt-2 text-2xl font-medium tracking-[-.05em] sm:text-4xl">
                    Compare vehicles.
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCompareOpen(false)}
                  className="flex h-10 w-10 items-center justify-center bg-[#191b19] text-xl text-white"
                  aria-label="Close comparison"
                >
                  ×
                </button>
              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {cars
                  .filter((car) =>
                    compareCars.includes(car.slug)
                  )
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
                        <p className="text-[8px] tracking-[.17em] text-[#9b804c]">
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
                            ["CONDITION", "PRE-OWNED"],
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
                              <span className="text-[#858780]">
                                {label}
                              </span>
                              <span className="text-right font-medium">
                                {value}
                              </span>
                            </div>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setCompareOpen(false);
                            openCar(car);
                          }}
                          className="mt-5 w-full border border-[#191b19] py-3 text-[8px] font-semibold tracking-[.15em] transition hover:bg-[#191b19] hover:text-white"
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

      {/* CONCIERGE REQUEST */}
      <AnimatePresence>
        {requestOpen && selectedCar && (
          <motion.div
            className="fixed inset-0 z-[160] flex items-center justify-center overflow-y-auto bg-[#101310]/80 p-4 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() =>
              !submitting && setRequestOpen(false)
            }
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={
                requestType === "configuration"
                  ? "Send preferences"
                  : "Vehicle enquiry"
              }
              initial={{
                opacity: 0,
                y: 25,
                scale: 0.97,
              }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
              }}
              exit={{
                opacity: 0,
                y: 20,
                scale: 0.98,
              }}
              transition={{ duration: 0.25 }}
              onClick={(event) =>
                event.stopPropagation()
              }
              className="relative my-auto w-full max-w-xl bg-[#f1efe9] p-6 text-[#191b19] shadow-2xl sm:p-9"
            >
              <button
                type="button"
                onClick={() =>
                  !submitting && setRequestOpen(false)
                }
                disabled={submitting}
                aria-label="Close request form"
                className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center bg-[#191b19] text-xl text-white transition hover:bg-[#9b804c] disabled:opacity-50"
              >
                ×
              </button>

              <p className="text-[9px] font-semibold tracking-[.22em] text-[#9b804c]">
                PRESTIGE CROWN CONCIERGE
              </p>

              <h2 className="mt-4 pr-10 text-3xl font-medium tracking-[-.055em] sm:text-4xl">
                {requestType === "configuration"
                  ? "Your preferences."
                  : "Make an enquiry."}
              </h2>

              <p className="mt-3 text-xs leading-6 text-[#777a75]">
                {requestType === "configuration"
                  ? "Share your preferred vehicle details with our concierge team."
                  : "Tell us how we can assist you with this vehicle."}
              </p>

              <div className="mt-6 border-y border-[#d8d5cc] py-4">
                <p className="text-[8px] tracking-[.18em] text-[#9b804c]">
                  SELECTED VEHICLE
                </p>
                <p className="mt-2 text-sm font-semibold">
                  {selectedCar.brand} {selectedCar.name}
                </p>
                <p className="mt-1 text-[10px] text-[#777a75]">
                  {selectedCar.year} · PRE-OWNED ·{" "}
                  {selectedCar.price}
                </p>

                {requestType === "configuration" && (
                  <div className="mt-3 text-[10px] leading-6 text-[#55595a]">
                    <p>Exterior preference: {paint.name}</p>
                    <p>Wheel preference: {wheel}</p>
                    <p>Interior preference: {interior}</p>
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
                    type="button"
                    onClick={() => {
                      setRequestOpen(false);
                      setRequestSuccess(false);
                    }}
                    className="mt-5 bg-[#191b19] px-6 py-3 text-[9px] font-semibold tracking-[.15em] text-white"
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
                    <label className="mb-2 block text-[8px] font-semibold tracking-[.15em] text-[#777a75]">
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
                      className="h-12 w-full border border-[#d5d1c8] bg-white/70 px-4 text-xs outline-none transition focus:border-[#b69a5c]"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-[8px] font-semibold tracking-[.15em] text-[#777a75]">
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
                        className="h-12 w-full border border-[#d5d1c8] bg-white/70 px-4 text-xs outline-none transition focus:border-[#b69a5c]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-[8px] font-semibold tracking-[.15em] text-[#777a75]">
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
                        className="h-12 w-full border border-[#d5d1c8] bg-white/70 px-4 text-xs outline-none transition focus:border-[#b69a5c]"
                      />
                    </div>
                  </div>

                  {requestType === "enquiry" && (
                    <div>
                      <label className="mb-2 block text-[8px] font-semibold tracking-[.15em] text-[#777a75]">
                        ENQUIRY CATEGORY *
                      </label>
                      <select
                        value={enquiryType}
                        onChange={(event) =>
                          setEnquiryType(event.target.value)
                        }
                        className="h-12 w-full border border-[#d5d1c8] bg-white/70 px-4 text-xs outline-none focus:border-[#b69a5c]"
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
                        <option value="test_drive">
                          Test drive
                        </option>
                        <option value="financing">
                          Financing options
                        </option>
                        <option value="other">
                          Other enquiry
                        </option>
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="mb-2 block text-[8px] font-semibold tracking-[.15em] text-[#777a75]">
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
                      className="w-full resize-y border border-[#d5d1c8] bg-white/70 px-4 py-3 text-xs outline-none transition focus:border-[#b69a5c]"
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
                    className="flex w-full items-center justify-center gap-3 bg-[#191b19] px-5 py-4 text-[9px] font-bold tracking-[.17em] text-white transition hover:bg-[#3b3e39] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting
                      ? "SUBMITTING REQUEST..."
                      : "SUBMIT TO CONCIERGE"}
                    {!submitting && <Arrow />}
                  </button>

                  <p className="text-center text-[9px] leading-5 text-[#858780]">
                    Your information will be sent securely to the
                    PRESTIGE CROWN concierge team.
                  </p>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="bg-[#101310] px-6 py-8 text-[9px] tracking-[.15em] text-white/45 md:px-12 lg:px-20">
        <div className="mx-auto flex max-w-[1600px] flex-col justify-between gap-3 md:flex-row">
          <span>
            © 2026 PRESTIGE CROWN. ALL RIGHTS RESERVED.
          </span>
          <span>DRIVE YOUR PRESTIGE.</span>
        </div>
      </footer>

      <style jsx global>{`
        @keyframes shimmer {
          100% {
            transform: translateX(100%);
          }
        }
      `}</style>
    </main>
  );
}
