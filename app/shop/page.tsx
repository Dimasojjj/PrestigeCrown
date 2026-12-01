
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
} from "framer-motion";
import { useRouter } from "next/navigation";
import SiteHeader from "../components/SiteHeader";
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
  condition: "NEW" | "PRE-OWNED";
  price: string;
  power: string;
  engine: string;
  transmission: string;
  drivetrain: string;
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

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=2400&q=90";

function formatVehiclePrice(price: number | string) {
  const value = Number(price);

  if (!Number.isFinite(value) || value <= 0) {
    return "Hubungi kami";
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
      return "TERSEDIA";
    case "coming_soon":
      return "SEGERA HADIR";
    case "reserved":
      return "DIPESAN";
    case "sold":
      return "TERJUAL";
    default:
      return "TIDAK TERSEDIA";
  }
}

function getStatusStyle(status: VehicleStatus) {
  switch (status) {
    case "published":
      return "bg-[#47735B] text-[#F3F0E8]";
    case "coming_soon":
      return "bg-[#E7E3D9] text-[#202527]";
    case "reserved":
      return "bg-[#946D2E] text-white";
    case "sold":
      return "bg-[#4D575B] text-white";
    default:
      return "bg-[#4D575B] text-white";
  }
}

function readStoredList(key: string): string[] {
  try {
    const stored = localStorage.getItem(key);
    const parsed = stored ? JSON.parse(stored) : [];

    if (!Array.isArray(parsed)) return [];

    if (key === COMPARE_STORAGE_KEY) return normalizeCompareSlugs(parsed);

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
      COMPARE_STORAGE_KEY,
      JSON.stringify(normalizeCompareSlugs(compareCars))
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
    condition: String(vehicle.condition || "").toLowerCase() === "new" ? "NEW" : "PRE-OWNED",
    price: formatVehiclePrice(price),
    power: String(vehicle.power || "Belum tersedia"),
    engine: "Belum tersedia",
    transmission: String(
      vehicle.transmission || "Belum tersedia"
    ),
    drivetrain: "Belum tersedia",
    mileage: String(vehicle.mileage || "Belum tersedia"),
    exteriorColor: String(vehicle.exterior_color || "Belum dicatat"),
    wheelDesign: String(vehicle.wheel_design || "Belum dicatat"),
    interiorTrim: String(vehicle.interior_trim || "Belum dicatat"),
    model3dUrl: String(vehicle.model_3d_url || ""),
    image: mainImage,
    gallery,
    status: vehicle.status as VehicleStatus,
    isSelected: vehicle.is_selected === true,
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
        light ? "text-[#C5A66A]" : "text-[#C5A66A]"
      }`}
    >
      <span
        className={`h-px w-8 ${
          light ? "bg-[#C5A66A]" : "bg-[#C5A66A]"
        }`}
      />
      {children}
    </div>
  );
}

function VehicleSkeleton({ index }: { index: number }) {
  return (
    <div className={index === 0 ? "lg:col-span-2" : ""} aria-hidden="true">
      <div className={`pc-skeleton pc-skeleton--light overflow-hidden ${
        index === 0 ? "aspect-[16/8]" : "aspect-[16/10]"
      }`} />
      <div className="pc-skeleton pc-skeleton--light mt-5 h-2 w-24" />
      <div className="pc-skeleton pc-skeleton--light mt-4 h-6 w-3/4" />
      <div className="pc-skeleton pc-skeleton--light mt-3 h-3 w-1/3" />
      <div className="mt-6 border-t border-[#D9D5CA] pt-4">
        <div className="pc-skeleton pc-skeleton--light h-3 w-1/2" />
      </div>
    </div>
  );
}

export default function ShopPage() {
  const router = useRouter();
  const [cars, setCars] = useState<Car[]>([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);
  const [vehiclesError, setVehiclesError] = useState("");

  const [activeCategory, setActiveCategory] =
    useState("SEMUA KENDARAAN");
  const [activeBrand, setActiveBrand] = useState("ALL");
  const [activeYear, setActiveYear] = useState("ALL");
  const [saleType, setSaleType] = useState("ALL");
  const [minimumPrice, setMinimumPrice] = useState("");
  const [maximumPrice, setMaximumPrice] = useState("");
  const [auctionSlugs, setAuctionSlugs] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState("FEATURED");

  const [selectedCar, setSelectedCar] =
    useState<Car | null>(null);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedViewMode, setSelectedViewMode] = useState<"photo" | "3d">("photo");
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
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [requestFeedback, setRequestFeedback] = useState("");
  const [requestSuccess, setRequestSuccess] = useState(false);

  const reduceMotion = useReducedMotion();

  const loadVehicles = useCallback(async () => {
    // Initial skeleton state is provided by useState; errors are cleared after a successful response.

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

      setCars(mappedVehicles);

      const availableSlugs = new Set(
        mappedVehicles.map((vehicle) => vehicle.slug)
      );

      const updatedFavorites = readStoredList(
        WISHLIST_KEY
      ).filter((slug) => availableSlugs.has(slug));

      const updatedCompare = readStoredList(
        COMPARE_STORAGE_KEY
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
    // eslint-disable-next-line react-hooks/set-state-in-effect -- collection state is updated after the asynchronous inventory request.
    void loadVehicles();
  }, [loadVehicles]);

  const categories = useMemo(
    () => [
      "SEMUA KENDARAAN",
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

  const years = useMemo(
    () =>
      Array.from(new Set(cars.map((car) => car.year))).sort(
        (a, b) => Number(b) - Number(a)
      ),
    [cars]
  );

  useEffect(() => {
    let active = true;

    async function loadAuctionVehicles() {
      try {
        const response = await fetch("/api/auctions", { cache: "no-store" });
        const result = await response.json();
        if (!active || !response.ok || !result.success || !Array.isArray(result.auctions)) return;

        const slugs = result.auctions
          .filter((auction: { status: string }) => auction.status === "live" || auction.status === "scheduled")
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
        activeCategory === "SEMUA KENDARAAN" ||
        car.category === activeCategory;

      const matchesBrand =
        activeBrand === "ALL" ||
        car.brand === activeBrand;

      const matchesYear =
        activeYear === "ALL" || car.year === activeYear;

      const matchesSaleType =
        saleType === "ALL" ||
        (saleType === "AUCTION" && auctionSlugs.includes(car.slug)) ||
        (saleType === "DIRECT" && !auctionSlugs.includes(car.slug));

      const parsedPrice = priceValue(car.price);
      const matchesMinimumPrice =
        !minimumPrice || parsedPrice >= Number(minimumPrice);
      const matchesMaximumPrice =
        !maximumPrice || parsedPrice <= Number(maximumPrice);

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
        matchesMinimumPrice &&
        matchesMaximumPrice &&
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
          return Number(b.isSelected) - Number(a.isSelected);
        });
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
    setSelectedViewMode("photo");
    setConfigureOpen(false);
    setZoomImage(false);
  }

  function closeCar() {
    setSelectedCar(null);
    setZoomImage(false);
    setConfigureOpen(false);
  }

  function resetFilters() {
    setActiveCategory("SEMUA KENDARAAN");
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
      updatedCompare = compareCars.filter(
        (item) => item !== slug
      );
    } else {
      if (compareCars.length >= MAX_COMPARE_VEHICLES) return;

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
    setPreferredDate("");
    setPreferredTime("");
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

    if (requestType === "enquiry" && enquiryType === "test_drive" && (!preferredDate || !preferredTime)) {
      setRequestFeedback("Pilih tanggal dan waktu yang diinginkan untuk test drive.");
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
            ...(enquiryType === "test_drive" ? { preferred_date: preferredDate, preferred_time: preferredTime } : {}),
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
    <main className="min-h-screen overflow-x-hidden bg-[#E7E3D9] text-[#202527]">
      <SiteHeader />

      {/* EDITORIAL HERO */}
      <section className="relative flex min-h-[450px] items-end overflow-hidden bg-[#101416] pt-24 text-white sm:min-h-[520px] lg:min-h-[610px]">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url('${HERO_IMAGE}')`,
          }}
        />

        <div className="absolute inset-0 bg-gradient-to-t from-[#101416]/75 via-[#101416]/10 to-transparent" />

        <div className="absolute right-[-4%] top-[22%] hidden select-none text-[180px] font-light leading-none tracking-[-.12em] text-white/[.035] xl:block">
          PC
        </div>

        <div className="relative mx-auto w-full max-w-[1440px] px-5 pb-12 sm:px-8 sm:pb-16 lg:px-14">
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
              THE COLLECTOR'S INDEX
            </SectionEyebrow>

            <h1 className="mt-6 max-w-4xl text-[clamp(2.7rem,6.5vw,6rem)] font-medium leading-[.9] tracking-[-.07em] sm:mt-7">
              KOLEKSI YANG
              <br />
              <span className="font-light italic text-[#C5A66A]">DIPILIH DENGAN CERMAT.</span>
            </h1>

            <div className="mt-6 flex flex-col gap-5 sm:mt-7 md:flex-row md:items-end md:justify-between">
              <p className="max-w-sm text-xs leading-6 text-white/65 sm:text-[13px] sm:leading-7">
                Jelajahi seluruh koleksi kendaraan. Periksa spesifikasi yang tercatat, foto unit, dan informasi kondisi sebelum menghubungi tim kami.
              </p>

              <a
                href="#vehicle-collection"
                className="group inline-flex w-fit items-center gap-5 border-b border-[#C5A66A] pb-3 text-[9px] font-semibold tracking-[.2em] transition-all hover:gap-9"
              >
                JELAJAHI KOLEKSI
                <Arrow />
              </a>
            </div>
          </motion.div>
        </div>

        <div className="absolute bottom-8 right-8 hidden text-right text-[8px] leading-5 tracking-[.24em] text-white/45 md:block">
          PRESTIGE CROWN
          <br />
          PILIHAN KENDARAAN PRESTIGE CROWN
        </div>

        <div className="absolute bottom-8 left-6 hidden text-[8px] tracking-[.2em] text-white/45 md:left-12 lg:left-20 md:block">
          01 — THE AUTOMOTIVE EDIT
        </div>
      </section>

      {/* COLLECTION */}
      <section
        id="vehicle-collection"
        className="mx-auto max-w-[1440px] px-5 pb-16 pt-12 sm:px-8 sm:pb-20 sm:pt-14 lg:px-14 lg:pt-16"
      >
        <div className="grid gap-8 border-b border-[#D9D5CA] pb-10 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <SectionEyebrow>
              KOLEKSI KENDARAAN
            </SectionEyebrow>

            <h2 className="mt-4 text-3xl font-medium leading-[1] tracking-[-.055em] sm:text-4xl lg:text-5xl">
              Pilihan yang
              <br />
              <span className="font-light italic text-[#C5A66A]">
                tepat.
              </span>
            </h2>
          </div>

          <div className="max-w-sm lg:pb-2">
            <p className="text-xs leading-7 text-[#626B70] md:text-sm">
              Setiap kendaraan memiliki karakter dan spesifikasi tersendiri. Bandingkan detailnya untuk menentukan pilihan yang sesuai.
            </p>

            <div className="mt-6 flex items-center gap-5">
              <span className="text-3xl font-light tracking-[-.06em]">
                {vehiclesLoading
                  ? "—"
                  : String(filteredCars.length).padStart(2, "0")}
              </span>
              <span className="max-w-[100px] text-[8px] leading-4 tracking-[.17em] text-[#626B70]">
                UNIT DALAM KOLEKSI
              </span>
            </div>
          </div>
        </div>

        {/* CATEGORY NAVIGATION */}
        <div className="mt-8 flex gap-7 overflow-x-auto border-b border-[#D9D5CA] pb-4">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              aria-pressed={activeCategory === category}
              className={`relative shrink-0 pb-1 text-[9px] font-semibold tracking-[.16em] transition ${
                activeCategory === category
                  ? "text-[#C5A66A]"
                  : "text-[#626B70] hover:text-[#202527]"
              }`}
            >
              {category}

              {activeCategory === category && (
                <motion.span
                  layoutId="active-category"
                  className="absolute -bottom-[17px] left-0 h-px w-full bg-[#C5A66A]"
                />
              )}
            </button>
          ))}
        </div>

        {/* FILTER BAR */}
        <div className="mt-7 grid gap-5 border-b border-[#D9D5CA] py-5 md:grid-cols-[1.6fr_1fr_1fr_auto] md:items-center">
          <div className="flex min-h-11 items-center border-b border-[#D9D5CA] md:border-b-0">
            <svg
              viewBox="0 0 24 24"
              className="mr-3 h-4 w-4 shrink-0 text-[#C5A66A]"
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
              type="search"
              aria-label="Cari kendaraan berdasarkan merek atau model"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Cari merek atau model..."
              className="w-full bg-transparent py-3 text-xs outline-none placeholder:text-[#626B70]"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="ml-2 text-lg text-[#C5A66A]"
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          <select
            aria-label="Filter berdasarkan merek"
            value={activeBrand}
            onChange={(event) =>
              setActiveBrand(event.target.value)
            }
            className="h-11 w-full border-b border-[#D9D5CA] bg-transparent px-1 text-[9px] tracking-[.13em] outline-none"
          >
            <option value="ALL">SEMUA MEREK</option>
            {brands.map((brand) => (
              <option key={brand} value={brand}>
                {brand}
              </option>
            ))}
          </select>

          <select
            aria-label="Urutkan koleksi kendaraan"
            value={sortOrder}
            onChange={(event) =>
              setSortOrder(event.target.value)
            }
            className="h-11 w-full border-b border-[#D9D5CA] bg-transparent px-1 text-[9px] tracking-[.13em] outline-none"
          >
            <option value="FEATURED">URUTAN PILIHAN</option>
            <option value="NEWEST">TAHUN: TERBARU</option>
            <option value="PRICE_LOW">HARGA: TERENDAH</option>
            <option value="PRICE_HIGH">HARGA: TERTINGGI</option>
          </select>

          <button
            type="button"
            onClick={() => setWishlistOpen(true)}
            className="flex h-11 items-center justify-center gap-3 border border-[#D9D5CA] px-5 text-[9px] font-semibold tracking-[.13em] transition hover:border-[#C5A66A] hover:bg-[#202527] hover:text-white"
          >
            <span className="text-base">♡</span>
            TERSIMPAN
            <span className="text-[#C5A66A]">
              {favorites.length}
            </span>
          </button>
        </div>

        <div className="grid gap-4 border-b border-[#D9D5CA] py-5 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block">
            <span className="mb-2 block text-[8px] font-semibold tracking-[.15em] text-[#626B70]">TAHUN</span>
            <select
              aria-label="Filter berdasarkan tahun"
              value={activeYear}
              onChange={(event) => setActiveYear(event.target.value)}
              className="h-11 w-full border-b border-[#D9D5CA] bg-transparent px-1 text-[9px] tracking-[.13em] outline-none"
            >
              <option value="ALL">SEMUA TAHUN</option>
              {years.map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-2 block text-[8px] font-semibold tracking-[.15em] text-[#626B70]">KATEGORI PENJUALAN</span>
            <select
              aria-label="Filter kategori penjualan"
              value={saleType}
              onChange={(event) => setSaleType(event.target.value)}
              className="h-11 w-full border-b border-[#D9D5CA] bg-transparent px-1 text-[9px] tracking-[.13em] outline-none"
            >
              <option value="ALL">SEMUA KATEGORI</option>
              <option value="DIRECT">BELI LANGSUNG</option>
              <option value="AUCTION">LELANG</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-2 block text-[8px] font-semibold tracking-[.15em] text-[#626B70]">HARGA MINIMUM (RP)</span>
            <input
              type="number"
              min="0"
              step="1000000"
              inputMode="numeric"
              value={minimumPrice}
              onChange={(event) => setMinimumPrice(event.target.value)}
              placeholder="Tanpa batas minimum"
              className="h-11 w-full border-b border-[#D9D5CA] bg-transparent px-1 text-xs outline-none placeholder:text-[#626B70]"
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-[8px] font-semibold tracking-[.15em] text-[#626B70]">HARGA MAKSIMUM (RP)</span>
            <input
              type="number"
              min="0"
              step="1000000"
              inputMode="numeric"
              value={maximumPrice}
              onChange={(event) => setMaximumPrice(event.target.value)}
              placeholder="Tanpa batas maksimum"
              className="h-11 w-full border-b border-[#D9D5CA] bg-transparent px-1 text-xs outline-none placeholder:text-[#626B70]"
            />
          </label>
        </div>

        {/* ACTIVE FILTERS */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-5">
          <div className="flex flex-wrap items-center gap-2">
            <span role="status" aria-live="polite" aria-atomic="true" className="text-[8px] tracking-[.16em] text-[#626B70]">
              MENAMPILKAN {filteredCars.length} UNIT
            </span>

            {activeYear !== "ALL" && <span className="border border-[#D9D5CA] px-2 py-1 text-[8px] tracking-wider">TAHUN: {activeYear}</span>}
            {saleType !== "ALL" && <span className="border border-[#D9D5CA] px-2 py-1 text-[8px] tracking-wider">{saleType === "AUCTION" ? "LELANG" : "BELI LANGSUNG"}</span>}
            {minimumPrice && <span className="border border-[#D9D5CA] px-2 py-1 text-[8px] tracking-wider">MIN: {formatVehiclePrice(Number(minimumPrice))}</span>}
            {maximumPrice && <span className="border border-[#D9D5CA] px-2 py-1 text-[8px] tracking-wider">MAX: {formatVehiclePrice(Number(maximumPrice))}</span>}
            {activeBrand !== "ALL" && (
              <span className="border border-[#D9D5CA] px-2 py-1 text-[8px] tracking-wider">
                {activeBrand}
              </span>
            )}

            {search.trim() && (
              <span className="max-w-[180px] truncate border border-[#D9D5CA] px-2 py-1 text-[8px] tracking-wider">
                PENCARIAN: {search}
              </span>
            )}
          </div>

          {(activeBrand !== "ALL" ||
            activeYear !== "ALL" ||
            saleType !== "ALL" ||
            minimumPrice ||
            maximumPrice ||
            search ||
            sortOrder !== "FEATURED" ||
            activeCategory !== "SEMUA KENDARAAN") && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-[8px] font-semibold tracking-[.15em] text-[#C5A66A] transition hover:text-[#202527]"
            >
              HAPUS FILTER ×
            </button>
          )}
        </div>

        {/* VEHICLE COLLECTION */}
        {vehiclesLoading ? (
          <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-14">
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <VehicleSkeleton
                key={index}
                index={index}
              />
            ))}
          </div>
        ) : vehiclesError ? (
          <div className="border-y border-[#D9D5CA] py-24 text-center">
            <p className="text-[9px] font-semibold tracking-[.2em] text-red-700">
              KOLEKSI TIDAK TERSEDIA
            </p>
            <p className="mt-4 text-xs text-[#626B70]">
              {vehiclesError}
            </p>
            <button
              type="button"
              onClick={loadVehicles}
              className="mt-7 border border-[#202527] px-7 py-4 text-[9px] font-semibold tracking-[.15em] transition hover:bg-[#202527] hover:text-white"
            >
              COBA LAGI
            </button>
          </div>
        ) : filteredCars.length === 0 ? (
          <div className="border-y border-[#D9D5CA] py-28 text-center">
            <p className="text-[9px] tracking-[.2em] text-[#C5A66A]">
              KENDARAAN TIDAK DITEMUKAN
            </p>
            <h3 className="mt-4 text-3xl font-medium tracking-[-.05em]">
              Tidak ada hasil.
            </h3>
            <p className="mt-3 text-xs text-[#626B70]">
              Ubah kata pencarian atau filter untuk melihat pilihan lain.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-7 border-b border-[#C5A66A] pb-2 text-[9px] font-semibold tracking-[.16em]"
            >
              HAPUS PILIHAN
            </button>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-14">
            {filteredCars.map((car, index) => {
              const featured = car.isSelected;

              const layoutVariant = index % 4;
              const editorialFeature =
                layoutVariant === 0 && activeCategory === "SEMUA KENDARAAN";
              const layoutClass =
                layoutVariant === 0
                  ? "lg:col-span-7"
                  : layoutVariant === 1
                    ? "lg:col-span-5 lg:pt-12"
                    : layoutVariant === 2
                      ? "lg:col-span-5"
                      : "lg:col-span-7 lg:pt-10";

              return (
                <motion.article
                  key={car.slug}
                  layout="position"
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
                  whileHover={reduceMotion ? undefined : { y: -3 }}
                  transition={{
                    duration: reduceMotion ? 0.01 : 0.58,
                    delay: reduceMotion ? 0 : (index % 3) * 0.06,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`pc-vehicle-card group min-w-0 ${featured ? "pc-vehicle-card--selected" : ""} ${layoutClass}`}
                >
                  <button
                    type="button"
                    onClick={() => openCar(car)}
                    className="pc-vehicle-card__media pc-button-motion relative block w-full overflow-hidden bg-[#E7E3D9] text-left"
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
                        className="pc-vehicle-card__image h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.045]"
                      />
                    </div>

                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/20 to-transparent" />

                    <div className="absolute left-4 top-4 flex flex-wrap gap-2 md:left-5 md:top-5">
                      <span
                        className={`px-3 py-2 text-[8px] font-semibold tracking-[.15em] ${getStatusStyle(
                          car.status
                        )}`}
                      >
                        {getStatusLabel(car.status)}
                      </span>
                    </div>

                    <div className="absolute right-4 top-4 flex flex-col items-end gap-2 md:right-5 md:top-5">
                      <span className="border border-white/45 bg-black/35 px-3 py-2 text-[8px] font-semibold tracking-[.13em] text-white backdrop-blur-sm">
                        {car.model3dUrl ? "TAMPILAN 3D" : "GALERI FOTO 2D"}
                      </span>
                      {featured && (
                        <span className="bg-[#C5A66A] px-3 py-2 text-[8px] font-semibold tracking-[.13em] text-[#101416]">
                          SELECTED COLLECTION
                        </span>
                      )}
                    </div>

                    <span className="pc-vehicle-card__open absolute bottom-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#E7E3D9] text-[#202527] transition-all duration-300 group-hover:bg-[#C5A66A] md:bottom-5 md:right-5">
                      <Arrow diagonal />
                    </span>

                    {editorialFeature && (
                      <span className="absolute bottom-6 left-5 hidden text-[9px] font-semibold tracking-[.2em] text-white md:block">
                        UNIT PILIHAN
                      </span>
                    )}
                  </button>

                  <div className="flex items-center justify-between border-b border-[#D9D5CA] py-3">
                    <button
                      type="button"
                      onClick={() => toggleFavorite(car.slug)}
                      aria-pressed={favorites.includes(car.slug)}
                      className={`pc-vehicle-card__action min-h-11 px-2 text-[8px] font-semibold tracking-[.14em] transition ${
                        favorites.includes(car.slug)}
                          ? "text-[#C5A66A]"
                          : "text-[#626B70] hover:text-[#202527]"
                      }`}
                      aria-label={favorites.includes(car.slug) ? `Hapus ${car.name} dari wishlist` : `Simpan ${car.name} ke wishlist`}
                      title={favorites.includes(car.slug) ? "Hapus dari wishlist" : "Simpan ke wishlist"}
                    >
                      {favorites.includes(car.slug)
                        ? "♥ TERSIMPAN"
                        : "♡ SIMPAN UNIT"}
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleCompare(car.slug)}
                      aria-pressed={compareCars.includes(car.slug)}
                      className={`pc-vehicle-card__action min-h-11 px-2 text-[8px] font-semibold tracking-[.14em] transition ${
                        compareCars.includes(car.slug)}
                          ? "text-[#C5A66A]"
                          : "text-[#626B70] hover:text-[#202527]"
                      } disabled:cursor-not-allowed disabled:opacity-40`}
                      disabled={!compareCars.includes(car.slug) && compareCars.length >= MAX_COMPARE_VEHICLES}
                      aria-label={compareCars.includes(car.slug) ? `Remove ${car.name} from comparison` : `Add ${car.name} to comparison`}
                      title={compareCars.includes(car.slug) ? "Remove from comparison" : compareCars.length >= MAX_COMPARE_VEHICLES ? "Maximum of three vehicles" : "Add to comparison"}
                    >
                      {compareCars.includes(car.slug)
                        ? "✓ SELECTED"
                        : "+ COMPARE"}
                    </button>
                  </div>

                  <div className="flex items-start justify-between gap-4 pt-5">
                    <div className="min-w-0">
                      <p className="text-[9px] font-semibold tracking-[.2em] text-[#C5A66A]">
                        {car.brand}
                      </p>
                      {featured && (
                        <p className="mt-2 inline-flex items-center gap-2 text-[8px] font-semibold tracking-[.16em] text-[#8C6D35]">
                          <span aria-hidden="true" className="h-px w-5 bg-[#C5A66A]" />
                          PILIHAN KURATOR
                        </p>
                      )}

                      <h3
                        className={`mt-2 font-medium leading-[1.08] tracking-[-.045em] ${
                          editorialFeature
                            ? "text-2xl sm:text-3xl"
                            : "text-lg sm:text-xl"
                        }`}
                      >
                        {car.name}
                      </h3>

                      <p className="mt-3 text-[8px] tracking-[.14em] text-[#626B70]">
                        {car.category}
                        <span className="mx-2">/</span>
                        {car.year}
                      </p>
                    </div>

                    <p className="shrink-0 pt-1 text-right text-[11px] font-semibold tracking-[-.02em] md:text-xs">
                      {car.price}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#D9D5CA] pt-4">
                    <span className="text-[8px] tracking-[.12em] text-[#626B70]">
                      {car.mileage} km
                      <span className="mx-2">·</span>
                      {car.transmission}
                    </span>

                    <button
                      type="button"
                      onClick={() => openCar(car)}
                      className="inline-flex items-center gap-2 text-[8px] font-semibold tracking-[.16em] text-[#C5A66A] transition-all hover:gap-4 hover:text-[#202527]"
                    >
                      LIHAT DETAIL
                      <Arrow diagonal />
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}

        {/* BANDINGKAN BAR */}
        <AnimatePresence>
          {compareCars.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 30 }}
              className="sticky bottom-4 z-30 mt-12 border border-[#C5A66A]/50 bg-[#202527] p-5 text-white shadow-2xl"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[9px] font-semibold tracking-[.18em] text-[#C5A66A]">
                    VEHICLES TO COMPARE
                  </p>
                  <p className="mt-2 text-xs text-white/65">
                    {compareCars.length} of {MAX_COMPARE_VEHICLES} vehicles selected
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
                        className="border border-white/20 px-3 py-2 text-[8px] tracking-wider transition hover:border-[#C5A66A]"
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
                    className="border border-white/25 px-4 py-3 text-[9px] tracking-[.12em] transition hover:border-[#C5A66A]"
                  >
                    CLEAR ALL
                  </button>

                  <button
                    type="button"
                    onClick={() => setCompareOpen(true)}
                    className="min-h-11 bg-[#C5A66A] px-5 py-3 text-[9px] font-bold tracking-[.15em] text-[#202527] transition hover:bg-[#D6BD88] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A66A]"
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
      <section className="relative overflow-hidden bg-[#202527] px-5 py-12 text-white sm:px-8 sm:py-16 lg:px-14 lg:py-20">
        <div className="absolute -right-10 top-1/2 -translate-y-1/2 select-none text-[220px] font-light leading-none tracking-[-.13em] text-white/[.035] md:text-[360px]">
          PC
        </div>

        <div className="relative mx-auto grid max-w-[1600px] gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <SectionEyebrow light>
              STANDAR PRESTIGE CROWN
            </SectionEyebrow>

            <h2 className="mt-5 max-w-3xl text-3xl font-medium leading-[1] tracking-[-.055em] sm:text-4xl lg:text-5xl">
              Bukan sekadar kendaraan.
              <br />
              <span className="font-light italic text-[#C5A66A]">
                Cara untuk bergerak.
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
            className="inline-flex w-fit items-center gap-5 border-b border-[#C5A66A] pb-3 text-[9px] font-semibold tracking-[.17em] transition-all hover:gap-8"
          >
            HUBUNGI TIM KAMI
            <Arrow />
          </a>
        </div>
      </section>

      {/* WISHLIST MODAL */}
      <AnimatePresence>
        {wishlistOpen && (
          <motion.div
            className="fixed inset-0 z-[140] flex items-center justify-center bg-[#101416]/80 p-4 backdrop-blur-md"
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
              className="max-h-[90vh] w-full max-w-4xl overflow-y-auto bg-[#E7E3D9] p-6 text-[#202527] shadow-2xl sm:p-9"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#D9D5CA] pb-6">
                <div>
                  <p className="text-[9px] font-semibold tracking-[.22em] text-[#C5A66A]">
                    PRESTIGE CROWN
                  </p>
                  <h2 className="mt-3 text-3xl font-medium tracking-[-.06em]">
                    Your collection.
                  </h2>
                  <p className="mt-2 text-xs text-[#626B70]">
                    Your personally selected vehicles.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setWishlistOpen(false)}
                  aria-label="Close wishlist"
                  className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#202527] text-xl text-white transition hover:bg-[#C5A66A]"
                >
                  ×
                </button>
              </div>

              {wishlistVehicles.length === 0 ? (
                <div className="py-20 text-center">
                  <p className="text-4xl text-[#C5A66A]">
                    ♡
                  </p>
                  <h3 className="mt-5 text-xl font-medium">
                    Your wishlist is empty.
                  </h3>
                  <p className="mt-3 text-xs text-[#626B70]">
                    Save your favourite vehicles to see them here.
                  </p>
                  <button
                    type="button"
                    onClick={() => setWishlistOpen(false)}
                    className="mt-7 bg-[#202527] px-7 py-4 text-[9px] font-semibold tracking-[.15em] text-white transition hover:bg-[#C5A66A]"
                  >
                    JELAJAHI KOLEKSI
                  </button>
                </div>
              ) : (
                <div className="mt-7 space-y-5">
                  <div className="flex items-center justify-between">
                    <p className="text-[9px] font-semibold tracking-[.16em]">
                      KENDARAAN TERSIMPAN
                    </p>
                    <span className="text-[9px] tracking-wider text-[#C5A66A]">
                      {wishlistVehicles.length} VEHICLES
                    </span>
                  </div>

                  {wishlistVehicles.map((car) => (
                    <div
                      key={car.slug}
                      className="grid grid-cols-1 gap-4 border-b border-[#D9D5CA] pb-5 sm:grid-cols-[180px_1fr_auto] sm:items-center"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setWishlistOpen(false);
                          openCar(car);
                        }}
                        className="overflow-hidden bg-[#D9D5CA]"
                      >
                        <img
                          src={car.image}
                          alt={car.name}
                          className="aspect-[16/10] w-full object-cover transition duration-700 hover:scale-105"
                        />
                      </button>

                      <div className="min-w-0">
                        <p className="text-[9px] font-semibold tracking-[.18em] text-[#C5A66A]">
                          {car.brand}
                        </p>
                        <h3 className="mt-2 text-xl font-medium tracking-tight">
                          {car.name}
                        </h3>
                        <p className="mt-2 text-[9px] tracking-wider text-[#626B70]">
                          {car.category} · {car.year} · {car.condition}
                        </p>
                        <p className="mt-3 text-sm font-semibold">
                          {car.price}
                        </p>
                        <p className="mt-2 text-[8px] font-semibold tracking-[.14em] text-[#C5A66A]">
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
                          className="flex-1 border border-[#202527] px-4 py-3 text-[8px] font-semibold tracking-[.13em] transition hover:bg-[#202527] hover:text-white"
                        >
                          VIEW
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            toggleFavorite(car.slug)
                          }
                          className="flex-1 border border-[#D9D5CA] px-4 py-3 text-[8px] font-semibold tracking-[.13em] text-[#C5A66A] transition hover:border-red-400 hover:text-red-600"
                        >
                          REMOVE ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-7 flex justify-between border-t border-[#D9D5CA] pt-5">
                <span className="text-[9px] tracking-wider text-[#626B70]">
                  PILIHAN KENDARAAN PRESTIGE CROWN.
                </span>
                <button
                  type="button"
                  onClick={() => setWishlistOpen(false)}
                  className="text-[9px] font-semibold tracking-[.15em] text-[#C5A66A]"
                >
                  TUTUP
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
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#101416]/75 p-0 backdrop-blur-xl sm:p-5 md:p-8"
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
              className="relative my-auto w-full max-w-[1320px] overflow-hidden bg-[#E7E3D9] text-[#202527] shadow-2xl"
            >
              <button
                type="button"
                onClick={closeCar}
                aria-label="Close vehicle details"
                className="absolute right-4 top-4 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-[#202527] text-white transition hover:bg-[#C5A66A] sm:right-6 sm:top-6"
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
                {/* GALLERY / INTERACTIVE 3D STUDIO */}
                <div className="bg-[#101416]">
                  <div className="relative aspect-[16/10] overflow-hidden bg-[#171D20] sm:aspect-[16/9] lg:aspect-[1.1/1]">
                    {selectedCar.model3dUrl && (
                      <div className="absolute left-4 top-4 z-20 flex border border-white/20 bg-[#101416]/85 p-1 backdrop-blur-sm" role="group" aria-label="Pilih media kendaraan">
                        <button type="button" onClick={() => setSelectedViewMode("photo")} aria-pressed={selectedViewMode === "photo"} className={`min-h-10 px-4 text-[9px] font-semibold tracking-[.12em] transition ${selectedViewMode === "photo" ? "bg-[#C5A66A] text-[#101416]" : "text-white hover:bg-white/10"}`}>FOTO</button>
                        <button type="button" onClick={() => setSelectedViewMode("3d")} aria-pressed={selectedViewMode === "3d"} className={`min-h-10 px-4 text-[9px] font-semibold tracking-[.12em] transition ${selectedViewMode === "3d" ? "bg-[#C5A66A] text-[#101416]" : "text-white hover:bg-white/10"}`}>3D STUDIO</button>
                      </div>
                    )}
                    {selectedViewMode === "3d" && selectedCar.model3dUrl ? (
                      <VehicleModelViewer
                        modelUrl={selectedCar.model3dUrl}
                        imageUrl={selectedCar.gallery[0] || selectedCar.image}
                        alt={`${selectedCar.brand} ${selectedCar.name} 3D model`}
                      />
                    ) : (
                      <>
                        <AnimatePresence mode="wait">
                          <motion.img
                            key={selectedCar.gallery[activeImage]}
                            src={selectedCar.gallery[activeImage]}
                            alt={`${selectedCar.name} gallery ${activeImage + 1}`}
                            initial={{ opacity: 0, scale: 1.02 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: reduceMotion ? 0.01 : 0.3 }}
                            onClick={() => setZoomImage(true)}
                            className="h-full w-full cursor-zoom-in object-contain"
                          />
                        </AnimatePresence>
                        <span className="absolute bottom-4 left-4 bg-[#202527]/85 px-3 py-2 text-[9px] tracking-[.12em] text-white">
                          {String(activeImage + 1).padStart(2, "0")} / {String(selectedCar.gallery.length).padStart(2, "0")}
                        </span>
                        <span className="absolute bottom-4 right-4 bg-[#202527]/75 px-3 py-2 text-[9px] tracking-[.12em] text-white">
                          KLIK UNTUK MEMPERBESAR
                        </span>
                      </>
                    )}
                  </div>

                  {selectedViewMode === "photo" && (
                    <div className="grid grid-cols-4 gap-2 p-3 sm:p-5">
                      {selectedCar.gallery.map((image, index) => (
                        <button
                          type="button"
                          key={`${selectedCar.slug}-gallery-${index}`}
                          onClick={() => setActiveImage(index)}
                          aria-label={`Lihat foto kendaraan ${index + 1}`}
                          aria-pressed={activeImage === index}
                          className={`aspect-[4/3] overflow-hidden border-2 transition ${activeImage === index ? "border-[#C5A66A]" : "border-transparent opacity-65 hover:opacity-100"}`}
                        >
                          <img src={image} alt={`Vehicle view ${index + 1}`} className="h-full w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* VEHICLE INFORMATION */}
                <div className="px-6 py-10 sm:px-10 sm:py-12 lg:px-12 lg:py-16">
                  <p className="text-[9px] font-semibold tracking-[.22em] text-[#C5A66A]">
                    {selectedCar.brand}
                    <span className="mx-2">/</span>
                    {selectedCar.condition}
                  </p>

                  <h2 className="mt-4 text-3xl font-medium leading-[1.05] tracking-[-.06em] sm:text-5xl">
                    {selectedCar.name}
                  </h2>

                  <p className="mt-3 text-[9px] tracking-[.16em] text-[#626B70]">
                    {selectedCar.category}
                    <span className="mx-2">/</span>
                    MODEL {selectedCar.year}
                  </p>

                  <div className="mt-5 inline-flex items-center gap-2 border border-[#D9D5CA] px-3 py-2">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        selectedCar.status === "published"
                          ? "bg-[#C5A66A]"
                          : selectedCar.status === "coming_soon"
                            ? "bg-[#171D20]"
                            : selectedCar.status === "reserved"
                              ? "bg-[#626B70]"
                              : "bg-[#202527]"
                      }`}
                    />
                    <span className="text-[8px] font-semibold tracking-[.15em]">
                      {getStatusLabel(selectedCar.status)}
                    </span>
                  </div>

                  <div className="mt-8 border-y border-[#D9D5CA] py-6">
                    <p className="text-[8px] tracking-[.2em] text-[#626B70]">
                      HARGA
                    </p>
                    <p className="mt-2 text-2xl font-medium tracking-[-.04em]">
                      {selectedCar.price}
                    </p>
                  </div>

                  <div className="mt-7">
                    <p className="text-[9px] font-semibold tracking-[.18em]">
                      SPESIFIKASI KENDARAAN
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
                          className="border-b border-[#D9D5CA] py-3"
                        >
                          <p className="text-[8px] tracking-[.14em] text-[#626B70]">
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
                        className="pc-button-motion flex flex-1 items-center justify-center gap-3 bg-[#202527] px-5 py-4 text-[9px] font-semibold tracking-[.16em] text-white transition hover:bg-[#4D575B]"
                      >
                        {configureOpen
                          ? "TUTUP SPECIFICATIONS"
                          : "VIEW RECORDED SPECIFICATIONS"}
                        <Arrow />
                      </button>
                    ) : (
                      <div className="flex flex-1 items-center justify-center border border-[#A8B0B2] px-5 py-4 text-center text-[9px] font-semibold tracking-[.13em] text-[#626B70]">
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
                      className="flex items-center justify-center border border-[#A8B0B2] px-5 py-4 text-[9px] font-semibold tracking-[.16em] transition hover:border-[#C5A66A]"
                    >
                      TANYAKAN
                    </button>

                    <a
                      href={`/shop/${selectedCar.slug}`}
                      className="pc-button-motion flex items-center justify-center border border-[#A8B0B2] px-5 py-4 text-[9px] font-semibold tracking-[.16em] transition hover:border-[#C5A66A]"
                    >
                      {selectedCar.model3dUrl ? "EXPLORE 3D VIEW" : "FULL VEHICLE DETAILS"}
                    </a>
                  </div>

                  {/* RECORDED SPESIFIKASI KENDARAAN */}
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
                          className="mt-7 overflow-hidden border-t border-[#D9D5CA] pt-6"
                        >
                          <p className="text-[9px] font-semibold tracking-[.18em]">
                            SPESIFIKASI KENDARAAN TERCATAT
                          </p>
                          <p className="mt-2 text-[10px] leading-5 text-[#626B70]">
                            These details describe this specific pre-owned vehicle. They are not customisation options.
                          </p>
                          <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div className="border border-[#D9D5CA] bg-white/70 p-3">
                              <dt className="text-[8px] tracking-[.14em] text-[#626B70]">WARNA EKSTERIOR</dt>
                              <dd className="mt-2 text-xs font-medium">{selectedCar.exteriorColor}</dd>
                            </div>
                            <div className="border border-[#D9D5CA] bg-white/70 p-3">
                              <dt className="text-[8px] tracking-[.14em] text-[#626B70]">DESAIN RODA</dt>
                              <dd className="mt-2 text-xs font-medium">{selectedCar.wheelDesign}</dd>
                            </div>
                            <div className="border border-[#D9D5CA] bg-white/70 p-3">
                              <dt className="text-[8px] tracking-[.14em] text-[#626B70]">INTERIOR</dt>
                              <dd className="mt-2 text-xs font-medium">{selectedCar.interiorTrim}</dd>
                            </div>
                          </dl>

                          <button
                            type="button"
                            onClick={() =>
                              openRequest("configuration")
                            }
                            className="pc-button-motion mt-4 flex w-full items-center justify-center gap-3 bg-[#C5A66A] px-5 py-4 text-[9px] font-bold tracking-[.16em] text-[#202527] transition hover:bg-[#C5A66A]"
                          >
                            TANYAKAN SPESIFIKASI INI
                            <Arrow />
                          </button>
                        </motion.div>
                      )}
                  </AnimatePresence>

                  {/* SIMILAR VEHICLES */}
                  {similarCars.length > 0 && (
                    <div className="mt-9 border-t border-[#D9D5CA] pt-6">
                      <p className="text-[9px] font-semibold tracking-[.18em]">
                        UNIT LAIN YANG MUNGKIN SESUAI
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
                              <span className="block text-[8px] tracking-[.15em] text-[#C5A66A]">
                                {car.brand}
                              </span>
                              <span className="mt-1 block truncate text-xs font-semibold">
                                {car.name}
                              </span>
                              <span className="mt-1 block text-[9px] text-[#626B70]">
                                {car.price}
                              </span>
                            </span>
                            <span className="text-[#C5A66A] transition group-hover:translate-x-1">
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

      {/* MODAL PERBANDINGAN */}
      <AnimatePresence>
        {compareOpen && (
          <motion.div
            className="fixed inset-0 z-[120] flex items-center justify-center bg-[#101416]/80 p-4 backdrop-blur-md"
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
              className="max-h-[90vh] w-full max-w-5xl overflow-auto bg-[#E7E3D9] p-5 sm:p-8"
            >
              <div className="flex items-center justify-between gap-4 border-b border-[#D9D5CA] pb-5">
                <div>
                  <p className="text-[9px] tracking-[.2em] text-[#C5A66A]">
                    PRESTIGE CROWN
                  </p>
                  <h2 className="mt-2 text-2xl font-medium tracking-[-.05em] sm:text-4xl">
                    Compare vehicles.
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCompareOpen(false)}
                  className="flex h-10 w-10 items-center justify-center bg-[#202527] text-xl text-white"
                  aria-label="Close comparison"
                >
                  ×
                </button>
              </div>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setCompareOpen(false);
                    router.push("/compare");
                  }}
                  className="min-h-11 border border-[#202527] px-5 text-[9px] font-semibold tracking-[.14em] text-[#202527] transition hover:bg-[#202527] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C6D35]"
                >
                  OPEN FULL COMPARISON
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
                      className="min-w-0 border border-[#D9D5CA] bg-white/50"
                    >
                      <img
                        src={car.image}
                        alt={car.name}
                        className="aspect-[16/9] w-full object-cover"
                      />
                      <div className="p-4">
                        <p className="text-[8px] tracking-[.17em] text-[#C5A66A]">
                          {car.brand}
                        </p>
                        <h3 className="mt-2 text-lg font-medium">
                          {car.name}
                        </h3>
                        <p className="mt-2 text-sm font-semibold">
                          {car.price}
                        </p>

                        <div className="mt-4 space-y-3 border-t border-[#D9D5CA] pt-4">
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
                              <span className="text-[#626B70]">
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
                          className="mt-5 w-full border border-[#202527] py-3 text-[8px] font-semibold tracking-[.15em] transition hover:bg-[#202527] hover:text-white"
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
            className="fixed inset-0 z-[160] flex items-center justify-center overflow-y-auto bg-[#101416]/80 p-4 backdrop-blur-md"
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
                  ? "Spesifikasi kendaraan enquiry"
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
              className="relative my-auto w-full max-w-xl bg-[#E7E3D9] p-6 text-[#202527] shadow-2xl sm:p-9"
            >
              <button
                type="button"
                onClick={() =>
                  !submitting && setRequestOpen(false)
                }
                disabled={submitting}
                aria-label="Close request form"
                className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center bg-[#202527] text-xl text-white transition hover:bg-[#C5A66A] disabled:opacity-50"
              >
                ×
              </button>

              <p className="text-[9px] font-semibold tracking-[.22em] text-[#C5A66A]">
                PRESTIGE CROWN CONCIERGE
              </p>

              <h2 className="mt-4 pr-10 text-3xl font-medium tracking-[-.055em] sm:text-4xl">
                {requestType === "configuration"
                  ? "Your preferences."
                  : "Make an enquiry."}
              </h2>

              <p className="mt-3 text-xs leading-6 text-[#626B70]">
                {requestType === "configuration"
                  ? "Share your preferred vehicle details with our concierge team."
                  : "Tell us how we can assist you with this vehicle."}
              </p>

              <div className="mt-6 border-y border-[#D9D5CA] py-4">
                <p className="text-[8px] tracking-[.18em] text-[#C5A66A]">
                  KENDARAAN DIPILIH
                </p>
                <p className="mt-2 text-sm font-semibold">
                  {selectedCar.brand} {selectedCar.name}
                </p>
                <p className="mt-1 text-[10px] text-[#626B70]">
                  {selectedCar.year} · {selectedCar.condition} ·{" "}
                  {selectedCar.price}
                </p>

                {requestType === "configuration" && (
                  <div className="mt-3 text-[10px] leading-6 text-[#4D575B]">
                    <p>Exterior colour: {selectedCar?.exteriorColor || "Belum dicatat"}</p>
                    <p>Wheel design: {selectedCar?.wheelDesign || "Belum dicatat"}</p>
                    <p>Interior trim: {selectedCar?.interiorTrim || "Belum dicatat"}</p>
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
                    className="mt-5 bg-[#202527] px-6 py-3 text-[9px] font-semibold tracking-[.15em] text-white"
                  >
                    TUTUP
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={submitRequest}
                  className="mt-6 space-y-4"
                >
                  <div>
                    <label className="mb-2 block text-[8px] font-semibold tracking-[.15em] text-[#626B70]">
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
                      className="h-12 w-full border border-[#D9D5CA] bg-white/70 px-4 text-xs outline-none transition focus:border-[#C5A66A]"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-[8px] font-semibold tracking-[.15em] text-[#626B70]">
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
                        className="h-12 w-full border border-[#D9D5CA] bg-white/70 px-4 text-xs outline-none transition focus:border-[#C5A66A]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-[8px] font-semibold tracking-[.15em] text-[#626B70]">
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
                        className="h-12 w-full border border-[#D9D5CA] bg-white/70 px-4 text-xs outline-none transition focus:border-[#C5A66A]"
                      />
                    </div>
                  </div>

                  {requestType === "enquiry" && (
                    <div>
                      <label className="mb-2 block text-[8px] font-semibold tracking-[.15em] text-[#626B70]">
                        JENIS PERTANYAAN *
                      </label>
                      <select
                        value={enquiryType}
                        onChange={async (event) => {
                          const nextType = event.target.value;
                          if (nextType === "test_drive") {
                            try {
                              const response = await fetch("/api/auth/redirect", { cache: "no-store" });
                              if (!response.ok) {
                                router.push("/login");
                                return;
                              }
                              const session = await response.json();
                              if (session.destination !== "/account") {
                                setRequestFeedback("Jadwal test drive tersedia melalui akun customer.");
                                return;
                              }
                            } catch {
                              setRequestFeedback("Sesi akun belum dapat diperiksa. Silakan masuk terlebih dahulu.");
                              router.push("/login");
                              return;
                            }
                          }
                          setEnquiryType(nextType);
                        }}
                        className="h-12 w-full border border-[#D9D5CA] bg-white/70 px-4 text-xs outline-none focus:border-[#C5A66A]"
                      >
                        <option value="availability">
                          Ketersediaan kendaraan
                        </option>
                        <option value="pricing">
                          Informasi harga
                        </option>
                        <option value="specifications">
                          Vehicle specifications
                        </option>
                        <option value="test_drive">
                          Jadwal test drive
                        </option>
                        <option value="financing">
                          Informasi pembiayaan
                        </option>
                        <option value="other">
                          Pertanyaan lainnya
                        </option>
                      </select>
                    
                      {enquiryType === "test_drive" && (
                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                          <label className="block">
                            <span className="mb-2 block text-[8px] font-semibold tracking-[.15em] text-[#626B70]">TANGGAL TEST DRIVE *</span>
                            <input
                              type="date"
                              required
                              value={preferredDate}
                              onChange={(event) => setPreferredDate(event.target.value)}
                              className="h-12 w-full border border-[#D9D5CA] bg-white/70 px-4 text-xs outline-none focus:border-[#C5A66A]"
                            />
                          </label>
                          <label className="block">
                            <span className="mb-2 block text-[8px] font-semibold tracking-[.15em] text-[#626B70]">WAKTU TEST DRIVE *</span>
                            <input
                              type="time"
                              required
                              value={preferredTime}
                              onChange={(event) => setPreferredTime(event.target.value)}
                              className="h-12 w-full border border-[#D9D5CA] bg-white/70 px-4 text-xs outline-none focus:border-[#C5A66A]"
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="mb-2 block text-[8px] font-semibold tracking-[.15em] text-[#626B70]">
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
                      className="w-full resize-y border border-[#D9D5CA] bg-white/70 px-4 py-3 text-xs outline-none transition focus:border-[#C5A66A]"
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
                    className="flex w-full items-center justify-center gap-3 bg-[#202527] px-5 py-4 text-[9px] font-bold tracking-[.17em] text-white transition hover:bg-[#4D575B] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting
                      ? "SUBMITTING REQUEST..."
                      : "SUBMIT TO CONCIERGE"}
                    {!submitting && <Arrow />}
                  </button>

                  <p className="text-center text-[9px] leading-5 text-[#626B70]">
                    Your information will be sent securely to the
                    PRESTIGE CROWN concierge team.
                  </p>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="bg-[#101416] px-6 py-8 text-[9px] tracking-[.15em] text-white/45 md:px-12 lg:px-20">
        <div className="mx-auto flex max-w-[1600px] flex-col justify-between gap-3 md:flex-row">
          <span>
            © 2026 PRESTIGE CROWN. ALL RIGHTS RESERVED.
          </span>
          <span>PILIHAN KENDARAAN PRESTIGE CROWN.</span>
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
