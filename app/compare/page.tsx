
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import SiteHeader from "../components/SiteHeader";
import {
  COMPARE_STORAGE_KEY,
  MAX_COMPARE_VEHICLES,
  VEHICLES_UPDATED_EVENT,
  normalizeCompareSlugs,
} from "@/lib/vehicle-compare";
type Vehicle = {
  slug: string;
  name: string;
  brand: string;
  category: string;
  year: number;
  condition: string;
  power: string;
  transmission: string;
  mileage: string;
  price: number;
  priceLabel: string;
  image: string;
  status: string;
  exterior_color: string;
  wheel_design: string;
  interior_trim: string;
};

function getStatusLabel(status: string) {
  switch (status) {
    case "published": return "Available";
    case "coming_soon": return "Coming soon";
    case "reserved": return "Reserved";
    case "sold": return "Sold";
    default: return "Not recorded";
  }
}

function formatPrice(price: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);
}

const MAX_COMPARE = MAX_COMPARE_VEHICLES;

type Spec = {
  label: string;
  getValue: (car: Vehicle) => string;
};

const specs: Spec[] = [
  { label: "BRAND", getValue: (car) => car.brand },
  { label: "MODEL YEAR", getValue: (car) => car.year > 0 ? String(car.year) : "Not recorded" },
  { label: "CATEGORY", getValue: (car) => car.category },
  { label: "CONDITION", getValue: (car) => car.condition },
  { label: "AVAILABILITY", getValue: (car) => getStatusLabel(car.status) },
  { label: "ENGINE POWER", getValue: (car) => car.power },
  { label: "TRANSMISSION", getValue: (car) => car.transmission },
  { label: "MILEAGE", getValue: (car) => car.mileage },
  { label: "EXTERIOR COLOUR", getValue: (car) => car.exterior_color },
  { label: "WHEEL DESIGN", getValue: (car) => car.wheel_design },
  { label: "INTERIOR TRIM", getValue: (car) => car.interior_trim },
  { label: "PRICE", getValue: (car) => car.priceLabel },
];

function readCompareList(): string[] {
  try {
    const stored = localStorage.getItem(COMPARE_STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : [];

    return normalizeCompareSlugs(parsed);
  } catch {
    return [];
  }
}

function saveCompareList(slugs: string[]) {
  try {
    localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(normalizeCompareSlugs(slugs)));
    window.dispatchEvent(new Event(VEHICLES_UPDATED_EVENT));
  } catch {
    // Keep the comparison UI usable when browser storage is unavailable.
  }
}

function parseNumericMetric(value: string): number | null {
  const match = value.match(/-?\d[\d.,]*/);
  if (!match) return null;

  const normalized = match[0]
    .replace(/\.(?=\d{3}(?:\D|$))/g, "")
    .replace(/,(?=\d{3}(?:\D|$))/g, "")
    .replace(",", ".");
  const parsed = Number(normalized);

  return Number.isFinite(parsed) ? parsed : null;
}

function SectionLabel({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return (
    <p className={`text-[10px] font-semibold uppercase tracking-[.25em] ${light ? "text-[#C5A66A]" : "text-[#80642E]"}`}>
      {children}
    </p>
  );
}

export default function ComparePage() {
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);
  const [vehiclesError, setVehiclesError] = useState("");
  const [retryToken, setRetryToken] = useState(0);
  const [search, setSearch] = useState("");
  const [showSelector, setShowSelector] = useState(false);
  const [mounted, setMounted] = useState(false);

  const syncCompare = useCallback(() => {
    setCompareSlugs(readCompareList());
  }, []);

  useEffect(() => {
    const hydration = window.setTimeout(() => {
      setMounted(true);
      syncCompare();
    }, 0);

    window.addEventListener("storage", syncCompare);
    window.addEventListener(VEHICLES_UPDATED_EVENT, syncCompare);

    return () => {
      window.clearTimeout(hydration);
      window.removeEventListener("storage", syncCompare);
      window.removeEventListener(VEHICLES_UPDATED_EVENT, syncCompare);
    };
  }, [syncCompare]);

  useEffect(() => {
    let active = true;

    async function loadVehicles() {
      setVehiclesLoading(true);
      setVehiclesError("");

      try {
        const response = await fetch("/api/vehicles", { cache: "no-store" });
        const result = await response.json();

        if (!response.ok || !result.success || !Array.isArray(result.data)) {
          throw new Error(result.message || "Unable to load comparison vehicles.");
        }

        const mapped: Vehicle[] = result.data
          .map((item: Record<string, unknown>) => {
            const rawPrice = Number(item.price ?? 0);
            const price = Number.isFinite(rawPrice) && rawPrice > 0 ? rawPrice : 0;

            return {
              slug: String(item.slug || ""),
              name: String(item.name || ""),
              brand: String(item.brand || "Not recorded"),
              category: String(item.category || "Not recorded"),
              year: Number(item.year || 0),
              condition: String(item.condition || "Not recorded"),
              power: String(item.power || "Not recorded"),
              transmission: String(item.transmission || "Not recorded"),
              mileage: String(item.mileage || "Not recorded"),
              price,
              priceLabel: price > 0 ? formatPrice(price) : "Price on request",
              image: String(item.image || ""),
              status: String(item.status || "unavailable"),
              exterior_color: String(item.exterior_color || "Not recorded"),
              wheel_design: String(item.wheel_design || "Not recorded"),
              interior_trim: String(item.interior_trim || "Not recorded"),
            };
          })
          .filter((item: Vehicle) => Boolean(item.slug));

        if (active) {
          setVehicles(mapped);

          const storedSlugs = readCompareList();
          const validSlugs = new Set(mapped.map((item) => item.slug));
          const validCompareSlugs = storedSlugs.filter((slug) => validSlugs.has(slug));

          setCompareSlugs(validCompareSlugs);
          if (validCompareSlugs.length !== storedSlugs.length) {
            saveCompareList(validCompareSlugs);
          }
        }
      } catch (error) {
        if (active) {
          setVehicles([]);
          setVehiclesError(
            error instanceof Error
              ? error.message
              : "Unable to load comparison vehicles."
          );
        }
      } finally {
        if (active) setVehiclesLoading(false);
      }
    }

    void loadVehicles();
    return () => {
      active = false;
    };
  }, [retryToken]);

  const selectedCars = useMemo(
    () => compareSlugs
      .map((slug) => vehicles.find((car) => car.slug === slug))
      .filter((car): car is Vehicle => Boolean(car)),
    [compareSlugs, vehicles]
  );

  const availableCars = useMemo(() => {
    const query = search.trim().toLowerCase();

    return vehicles.filter((car) => {
      const notSelected = !compareSlugs.includes(car.slug);
      const matchesSearch =
        !query ||
        car.name.toLowerCase().includes(query) ||
        car.brand.toLowerCase().includes(query) ||
        car.category.toLowerCase().includes(query);

      return notSelected && matchesSearch;
    });
  }, [search, compareSlugs, vehicles]);

  const addCar = (slug: string) => {
    if (compareSlugs.length >= MAX_COMPARE) return;
    if (compareSlugs.includes(slug)) return;

    const updated = [...compareSlugs, slug];
    setCompareSlugs(updated);
    saveCompareList(updated);
    setSearch("");
  };

  const removeCar = (slug: string) => {
    const updated = compareSlugs.filter((item) => item !== slug);
    setCompareSlugs(updated);
    saveCompareList(updated);
  };

  const clearAll = () => {
    setCompareSlugs([]);
    saveCompareList([]);
    setShowSelector(false);
  };

  const pricedCars = selectedCars.filter((car) => car.price > 0);
  const powerValues = selectedCars
    .map((car) => parseNumericMetric(car.power))
    .filter((value): value is number => value !== null);
  const mileageValues = selectedCars
    .map((car) => parseNumericMetric(car.mileage))
    .filter((value): value is number => value !== null);
  const yearValues = selectedCars
    .map((car) => car.year)
    .filter((year) => Number.isFinite(year) && year > 0);

  const lowestPrice = pricedCars.length
    ? Math.min(...pricedCars.map((car) => car.price))
    : null;
  const highestPrice = pricedCars.length
    ? Math.max(...pricedCars.map((car) => car.price))
    : null;
  const highestPower = powerValues.length ? Math.max(...powerValues) : null;
  const lowestMileage = mileageValues.length ? Math.min(...mileageValues) : null;
  const newestYear = yearValues.length ? Math.max(...yearValues) : null;
  const priceSpread = pricedCars.length >= 2 && lowestPrice !== null && highestPrice !== null
    ? highestPrice - lowestPrice
    : null;

  const getDifference = (spec: Spec) => {
    const values = selectedCars.map((car) => spec.getValue(car));
    return new Set(values).size > 1;
  };

  const getHighlight = (
    car: (typeof vehicles)[number],
    spec: Spec
  ) => {
    if (spec.label === "PRICE" && lowestPrice !== null && car.price > 0 && car.price === lowestPrice) {
      return "lowest";
    }

    if (
      spec.label === "ENGINE POWER" &&
      highestPower !== null &&
      parseNumericMetric(car.power) === highestPower
    ) {
      return "highest";
    }

    if (spec.label === "MODEL YEAR" && newestYear !== null && car.year === newestYear) {
      return "newest";
    }

    if (spec.label === "MILEAGE" && lowestMileage !== null && parseNumericMetric(car.mileage) === lowestMileage) {
      return "lowest-mileage";
    }

    return "";
  };

  if (!mounted || vehiclesLoading) {
    return (
      <main className="min-h-screen overflow-x-clip bg-[#f4f2ed]">
        <SiteHeader />
        <section className="mx-auto max-w-[1500px] space-y-5 px-5 pb-16 pt-28 sm:px-8 md:px-12 md:pb-20 lg:px-[7.5vw] lg:pt-32">
          <div className="pc-skeleton pc-skeleton--light h-3 w-32" />
          <div className="pc-skeleton pc-skeleton--light h-12 w-2/3 max-w-xl" />
          <div className="grid gap-4 md:grid-cols-3">
            <div className="pc-skeleton pc-skeleton--light h-64" />
            <div className="pc-skeleton pc-skeleton--light h-64" />
            <div className="pc-skeleton pc-skeleton--light h-64" />
          </div>
        </section>
      </main>
    );
  }

  if (vehiclesError) {
    return (
      <main className="min-h-screen overflow-x-clip bg-[#F3F0E8] text-[#202527]">
        <SiteHeader />
        <section className="mx-auto flex min-h-[70vh] max-w-[1100px] flex-col justify-center px-5 pb-16 pt-32 sm:px-8 md:px-12">
          <SectionLabel>COLLECTION DATA</SectionLabel>
          <h1 className="mt-5 max-w-3xl font-serif text-4xl leading-tight tracking-tight md:text-6xl">
            Comparison could not be loaded.
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-7 text-[#626B70]">
            Vehicle information is temporarily unavailable. Please try again.
          </p>
          <p className="mt-3 max-w-xl break-words text-xs text-[#626B70]">
            {vehiclesError}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setRetryToken((current) => current + 1)}
              className="min-h-11 bg-[#202527] px-6 text-xs font-semibold tracking-[.12em] text-white transition hover:bg-[#3B4549] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C5A66A]"
            >
              TRY AGAIN
            </button>
            <Link
              href="/shop"
              className="flex min-h-11 items-center border border-[#A8B0B2] px-6 text-xs font-semibold tracking-[.12em] transition hover:border-[#202527] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C5A66A]"
            >
              BACK TO COLLECTION
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#f8f8f6] text-[#17191b]">
      <SiteHeader />

      {/* HERO */}
      <section className="relative overflow-hidden bg-[#17191b] px-5 pb-16 pt-36 text-white md:px-12 md:pb-24 md:pt-44 lg:px-[7.5vw]">
        <div className="pointer-events-none absolute -right-20 -top-20 h-96 w-96 rounded-full border border-white/[.06]" />
        <div className="pointer-events-none absolute -right-8 -top-8 h-72 w-72 rounded-full border border-white/[.06]" />

        <div className="relative mx-auto max-w-[1500px]">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <SectionLabel light>PRESTIGE CROWN / VEHICLE COMPARISON</SectionLabel>

            <span className="text-[10px] tracking-[.17em] text-white/70">
              {selectedCars.length} / {MAX_COMPARE} VEHICLES SELECTED
            </span>
          </div>

          <div className="mt-12 grid items-end gap-10 lg:grid-cols-[1fr_auto]">
            <div>
              <p className="text-[10px] tracking-[.22em] text-[#b49a62]">
                MAKE AN INFORMED DECISION
              </p>

              <h1 className="mt-5 max-w-4xl text-[clamp(3rem,8vw,7.5rem)] font-light leading-[.9] tracking-[-.07em]">
                Every detail.
                <br />
                <span className="text-[#b49a62]">
                  Side by side.
                </span>
              </h1>

              <p className="mt-7 max-w-xl text-sm leading-8 text-white/65">
                Explore the differences between your selected vehicles.
                Compare specifications, pricing, and characteristics before
                choosing your next journey.
              </p>
            </div>

            <div className="flex gap-8 border-t border-white/15 pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <div>
                <p className="text-3xl font-light tabular-nums">
                  {String(selectedCars.length).padStart(2, "0")}
                </p>
                <p className="mt-2 text-[10px] tracking-[.16em] text-white/70">
                  SELECTED
                </p>
              </div>
              <div>
                <p className="text-3xl font-light tabular-nums">
                  {String(MAX_COMPARE).padStart(2, "0")}
                </p>
                <p className="mt-2 text-[10px] tracking-[.16em] text-white/70">
                  MAXIMUM
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT */}
      <section className="mx-auto max-w-[1700px] px-5 py-14 md:px-12 md:py-20 lg:px-[7.5vw]">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <SectionLabel>01 / SELECTED COLLECTION</SectionLabel>
            <h2 className="mt-4 text-3xl font-light tracking-[-.045em] md:text-4xl">
              Your comparison list.
            </h2>
            <p className="mt-3 text-xs leading-6 text-[#626B70]">
              Add up to three vehicles to explore their differences.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {selectedCars.length > 0 && (
              <button
                onClick={clearAll}
                className="min-h-11 border border-[#deddd6] px-5 text-[10px] font-semibold tracking-[.14em] transition hover:border-red-400 hover:text-red-600"
              >
                CLEAR ALL
              </button>
            )}

            <button
              onClick={() => setShowSelector(!showSelector)}
              disabled={selectedCars.length >= MAX_COMPARE}
              className="min-h-11 bg-[#17191b] px-6 text-[10px] font-semibold tracking-[.14em] text-white transition hover:bg-[#a18a5c] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {showSelector ? "CLOSE SELECTOR" : "+ ADD VEHICLE"}
            </button>
          </div>
        </div>

        {/* VEHICLE SELECTOR */}
        {showSelector && (
          <div className="mt-8 border border-[#e3e2dc] bg-white p-5 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <SectionLabel>EXPLORE THE COLLECTION</SectionLabel>
                <h3 className="mt-3 text-xl font-light">
                  Choose another vehicle.
                </h3>
              </div>

              <div className="w-full sm:w-72">
                <label htmlFor="compare-vehicle-search" className="mb-2 block text-xs font-medium text-[#202527]">Search collection</label>
                <input
                  id="compare-vehicle-search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name, brand, category..."
                  className="h-11 w-full border border-[#deddd6] bg-[#fafaf8] px-4 text-sm outline-none transition focus:border-[#80642E] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80642E]"
                />
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {availableCars.map((car) => (
                <button
                  key={car.slug}
                  onClick={() => addCar(car.slug)}
                  className="group flex items-center gap-4 border border-[#e8e7e1] p-3 text-left transition hover:border-[#a18a5c] hover:bg-[#faf9f5]"
                >
                  {car.image ? (
                    <img
                      src={car.image}
                      alt={car.name}
                      className="h-20 w-28 shrink-0 object-cover"
                    />
                  ) : (
                    <span className="flex h-20 w-28 shrink-0 items-center justify-center bg-[#E9E5DC] px-2 text-center text-[10px] font-semibold tracking-[.08em] text-[#626B70]">
                      PHOTO NOT AVAILABLE
                    </span>
                  )}

                  <span className="min-w-0 flex-1">
                    <span className="block text-[10px] tracking-[.14em] text-[#80642E]">
                      {car.brand}
                    </span>
                    <span className="mt-2 block truncate text-xs font-semibold">
                      {car.name}
                    </span>
                    <span className="mt-1 block text-[10px] text-[#626B70]">
                      {car.priceLabel}
                    </span>
                  </span>

                  <span className="text-lg text-[#80642E] transition group-hover:translate-x-1">
                    +
                  </span>
                </button>
              ))}

              {availableCars.length === 0 && (
                <p className="col-span-full py-8 text-center text-xs text-[#626B70]">
                  No matching vehicles found.
                </p>
              )}
            </div>
          </div>
        )}

        {/* SELECTED VEHICLE CARDS */}
        {selectedCars.length === 0 ? (
          <div className="mt-10 border border-dashed border-[#d6d4cb] bg-white px-6 py-20 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#e5e3da] text-2xl font-light text-[#b49a62]">
              +
            </div>

            <SectionLabel>YOUR GARAGE AWAITS</SectionLabel>

            <h3 className="mt-5 text-3xl font-light tracking-tight">
              Start your comparison.
            </h3>

            <p className="mx-auto mt-4 max-w-md text-xs leading-7 text-[#626B70]">
              Your selected vehicles will appear here. Visit our collection
              and add the vehicles you want to compare.
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/shop"
                className="flex min-h-12 items-center bg-[#17191b] px-7 text-[10px] font-semibold tracking-[.15em] text-white transition hover:bg-[#a18a5c]"
              >
                EXPLORE COLLECTION ↗
              </Link>

              <button
                onClick={() => setShowSelector(true)}
                className="min-h-12 border border-[#d9d8d1] px-7 text-[10px] font-semibold tracking-[.15em] transition hover:border-[#17191b]"
              >
                SELECT VEHICLES
              </button>
            </div>
          </div>
        ) : (
          <>
            <div
              className={`mt-9 grid gap-4 ${
                selectedCars.length === 1
                  ? "md:grid-cols-2"
                  : selectedCars.length === 2
                    ? "md:grid-cols-2"
                    : "md:grid-cols-3"
              }`}
            >
              {selectedCars.map((car, index) => (
                <article
                  key={car.slug}
                  className="group overflow-hidden border border-[#e5e4de] bg-white"
                >
                  <div className="relative overflow-hidden bg-[#eeeee9]">
                    {car.image ? (
                      <img
                        src={car.image}
                        alt={car.name}
                        className="aspect-[1.55/1] w-full object-cover transition duration-700 group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="flex aspect-[1.55/1] w-full items-center justify-center bg-[#E9E5DC] text-xs font-semibold tracking-[.12em] text-[#626B70]">
                        PHOTO NOT AVAILABLE
                      </div>
                    )}

                    <span className="absolute left-4 top-4 bg-[#17191b]/90 px-3 py-2 text-[10px] font-semibold tracking-[.15em] text-white">
                      VEHICLE 0{index + 1}
                    </span>

                    <button
                      onClick={() => removeCar(car.slug)}
                      aria-label={`Remove ${car.name}`}
                      className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-sm transition hover:bg-red-600 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A66A]"
                    >
                      ×
                    </button>
                  </div>

                  <div className="p-5 md:p-6">
                    <p className="text-[10px] font-semibold tracking-[.17em] text-[#80642E]">
                      {car.brand}
                    </p>

                    <h3 className="mt-3 text-xl font-light tracking-tight">
                      {car.name}
                    </h3>

                    <p className="mt-3 text-lg font-medium">
                      {car.priceLabel}
                    </p>

                    <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#e8e7e1] pt-5">
                      <div>
                        <p className="text-[10px] tracking-[.13em] text-[#626B70]">
                          YEAR
                        </p>
                        <p className="mt-2 text-xs">{car.year > 0 ? car.year : "Not recorded"}</p>
                      </div>
                      <div>
                        <p className="text-[10px] tracking-[.13em] text-[#626B70]">
                          POWER
                        </p>
                        <p className="mt-2 text-xs">{car.power}</p>
                      </div>
                    </div>

                    <Link
                      href={`/shop/${car.slug}`}
                      className="mt-6 flex min-h-11 items-center justify-between border border-[#deddd6] px-4 text-[10px] font-semibold tracking-[.13em] transition hover:border-[#17191b]"
                    >
                      VIEW VEHICLE DETAILS <span>↗</span>
                    </Link>
                  </div>
                </article>
              ))}

              {selectedCars.length < MAX_COMPARE && (
                <button
                  onClick={() => setShowSelector(true)}
                  className="flex min-h-64 flex-col items-center justify-center border border-dashed border-[#d6d4cb] bg-white p-6 transition hover:border-[#a18a5c] hover:bg-[#faf9f5]"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#e1dfd6] text-2xl font-light text-[#80642E]">
                    +
                  </span>
                  <span className="mt-5 text-[10px] font-semibold tracking-[.16em]">
                    ADD ANOTHER VEHICLE
                  </span>
                  <span className="mt-2 text-[10px] text-[#626B70]">
                    {MAX_COMPARE - selectedCars.length} {MAX_COMPARE - selectedCars.length === 1 ? "slot" : "slots"} available
                  </span>
                </button>
              )}
            </div>

            {/* KEY INSIGHTS */}
            {selectedCars.length >= 2 && (
              <section className="mt-14">
                <SectionLabel>02 / COMPARISON INSIGHTS</SectionLabel>
                <h2 className="mt-4 text-3xl font-light tracking-tight">
                  The highlights.
                </h2>

                <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="border border-[#e5e4de] bg-white p-6">
                    <p className="text-[10px] font-semibold tracking-[.12em] text-[#626B70]">LOWEST LISTED PRICE</p>
                    <p className="mt-4 text-lg font-medium">{lowestPrice !== null ? selectedCars.find((car) => car.price === lowestPrice)?.name : "Not recorded"}</p>
                    <p className="mt-2 text-sm text-[#8C6D35]">{lowestPrice !== null ? formatPrice(lowestPrice) : "No verified price"}</p>
                  </div>

                  <div className="border border-[#e5e4de] bg-white p-6">
                    <p className="text-[10px] font-semibold tracking-[.12em] text-[#626B70]">HIGHEST RECORDED POWER</p>
                    <p className="mt-4 text-lg font-medium">{highestPower !== null ? selectedCars.find((car) => parseNumericMetric(car.power) === highestPower)?.name : "Not recorded"}</p>
                    <p className="mt-2 text-sm text-[#8C6D35]">{highestPower !== null ? selectedCars.find((car) => parseNumericMetric(car.power) === highestPower)?.power : "No verified power value"}</p>
                  </div>

                  <div className="border border-[#e5e4de] bg-white p-6">
                    <p className="text-[10px] font-semibold tracking-[.12em] text-[#626B70]">LOWEST RECORDED MILEAGE</p>
                    <p className="mt-4 text-lg font-medium">{lowestMileage !== null ? selectedCars.find((car) => parseNumericMetric(car.mileage) === lowestMileage)?.name : "Not recorded"}</p>
                    <p className="mt-2 text-sm text-[#8C6D35]">{lowestMileage !== null ? selectedCars.find((car) => parseNumericMetric(car.mileage) === lowestMileage)?.mileage : "No numeric mileage recorded"}</p>
                  </div>

                  <div className="border border-[#e5e4de] bg-white p-6">
                    <p className="text-[10px] font-semibold tracking-[.12em] text-[#626B70]">LATEST MODEL YEAR</p>
                    <p className="mt-4 text-lg font-medium">{newestYear !== null ? selectedCars.find((car) => car.year === newestYear)?.name : "Not recorded"}</p>
                    <p className="mt-2 text-sm text-[#8C6D35]">{newestYear ?? "No verified year"}</p>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-[.8fr_1.2fr]">
                  <div className="border border-[#e5e4de] bg-[#F3F0E8] p-5">
                    <p className="text-[10px] font-semibold tracking-[.12em] text-[#626B70]">PRICE DIFFERENCE</p>
                    <p className="mt-3 text-2xl font-medium">{priceSpread !== null ? formatPrice(priceSpread) : "Not recorded"}</p>
                    <p className="mt-2 text-xs leading-6 text-[#626B70]">Difference between the highest and lowest listed prices.</p>
                  </div>
                  <div className="border border-[#e5e4de] bg-white p-5">
                    <p className="text-[10px] font-semibold tracking-[.12em] text-[#626B70]">VEHICLE ADVANTAGES</p>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {selectedCars.map((car) => {
                        const advantages = [
                          lowestPrice !== null && car.price > 0 && car.price === lowestPrice ? "Lowest listed price" : null,
                          highestPower !== null && parseNumericMetric(car.power) === highestPower ? "Highest recorded power" : null,
                          lowestMileage !== null && parseNumericMetric(car.mileage) === lowestMileage ? "Lowest recorded mileage" : null,
                          newestYear !== null && car.year === newestYear ? "Latest model year" : null,
                        ].filter((item): item is string => Boolean(item));

                        return (
                          <div key={car.slug} className="border-l border-[#C5A66A] pl-3">
                            <p className="text-xs font-semibold">{car.name}</p>
                            <p className="mt-2 text-xs leading-5 text-[#626B70]">
                              {advantages.length ? advantages.join(" · ") : "No standout metric in the recorded specifications."}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* SPECIFICATION TABLE */}
            <section className="mt-16">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <SectionLabel>03 / DETAILED SPECIFICATIONS</SectionLabel>
                  <h2 className="mt-4 text-3xl font-light tracking-tight md:text-4xl">
                    Compare every detail.
                  </h2>
                </div>

                <p className="text-[10px] tracking-[.13em] text-[#626B70]">
                  {selectedCars.length} VEHICLES / {specs.length + 1} SPECIFICATIONS
                </p>
              </div>

              <div className="mt-8 overflow-x-auto border border-[#e4e3dd] bg-white">
                <table className="w-full min-w-[650px] border-collapse text-left">
                  <thead>
                    <tr className="bg-[#17191b] text-white">
                      <th scope="col" className="sticky left-0 z-10 w-36 bg-[#17191b] px-5 py-5 text-[10px] font-semibold tracking-[.16em] md:w-48">
                        SPECIFICATION
                      </th>

                      {selectedCars.map((car) => (
                        <th
                          key={car.slug}
                          scope="col"
                          className="min-w-44 border-l border-white/10 px-5 py-5"
                        >
                          <span className="block text-[10px] font-medium tracking-[.14em] text-[#b49a62]">
                            {car.brand}
                          </span>
                          <span className="mt-2 block text-xs font-medium">
                            {car.name}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {specs.map((spec) => {
                      const different = getDifference(spec);

                      return (
                        <tr
                          key={spec.label}
                          className="border-b border-[#eeede8] last:border-0"
                        >
                          <th scope="row" className="sticky left-0 z-[1] bg-[#f8f8f6] px-5 py-5 text-[10px] font-semibold tracking-[.13em] text-[#626B70]">
                            <span>{spec.label}</span>
                            {different && (
                              <span className="mt-2 block text-[10px] font-semibold tracking-[.1em] text-[#80642E]">
                                DIFFERENT
                              </span>
                            )}
                          </th>

                          {selectedCars.map((car) => {
                            const highlight = getHighlight(car, spec);

                            return (
                              <td
                                key={car.slug}
                                className={`border-l border-[#eeede8] px-5 py-5 text-xs ${
                                  highlight
                                    ? "bg-[#faf8f1] font-semibold text-[#80642E]"
                                    : "text-[#333532]"
                                }`}
                              >
                                <span className="flex items-center gap-2">
                                  {spec.getValue(car)}
                                  {highlight && (
                                    <span className="text-[10px]">✦</span>
                                  )}
                                </span>
                                {highlight && (
                                  <span className="mt-1 block text-[10px] font-medium tracking-[.1em]">
                                    {highlight === "lowest"
                                      ? "LOWEST PRICE"
                                      : highlight === "highest"
                                        ? "HIGHEST POWER"
                                        : highlight === "lowest-mileage"
                                          ? "LOWEST MILEAGE"
                                          : "LATEST YEAR"}
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                    <tr className="border-t border-[#D9D5CA] bg-[#F3F0E8]">
                      <td className="px-5 py-5 text-[10px] font-semibold tracking-[.12em] text-[#626B70]">PRICE DIFFERENCE</td>
                      {selectedCars.map((car) => (
                        <td key={car.slug} className="border-l border-[#D9D5CA] px-5 py-5 text-xs font-medium text-[#202527]">
                          {lowestPrice !== null && car.price > 0
                            ? car.price === lowestPrice
                              ? "Lowest listed price"
                              : "+" + formatPrice(car.price - lowestPrice)
                            : "Not recorded"}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>

              <p className="mt-4 text-[10px] leading-6 text-[#626B70]">
                Comparison insights use the vehicle information currently recorded in the collection. Engine capacity, torque, and dimensions are omitted because they are not currently exposed by the vehicle record used on this page. Confirm specifications and availability with the showroom team.
              </p>
            </section>

            {/* FINAL ACTION */}
            <section className="mt-16 overflow-hidden bg-[#17191b] px-6 py-12 text-white md:px-12 md:py-16">
              <div className="grid items-end gap-8 md:grid-cols-[1fr_auto]">
                <div>
                  <SectionLabel light>04 / YOUR NEXT JOURNEY</SectionLabel>
                  <h2 className="mt-5 max-w-2xl text-3xl font-light leading-tight tracking-[-.04em] md:text-5xl">
                    Found the one that speaks to you?
                  </h2>
                  <p className="mt-5 max-w-lg text-xs leading-7 text-white/65">
                    Explore the vehicle in greater detail or connect with our
                    team for assistance with your selection.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/shop"
                    className="flex min-h-12 items-center border border-white/30 px-6 text-[10px] font-semibold tracking-[.14em] transition hover:border-[#b49a62]"
                  >
                    BACK TO SHOP
                  </Link>

                  <Link
                    href="/contact"
                    className="flex min-h-12 items-center bg-[#b49a62] px-6 text-[10px] font-semibold tracking-[.14em] text-[#17191b] transition hover:bg-white"
                  >
                    CONTACT OUR TEAM ↗
                  </Link>
                </div>
              </div>
            </section>
          </>
        )}
      </section>

      {/* FOOTER */}
      <footer className="bg-[#111315] px-6 py-10 text-center text-white">
        <p className="text-[10px] font-semibold tracking-[.25em]">
          PRESTIGE CROWN
        </p>
        <p className="mt-3 text-[10px] tracking-[.2em] text-white/70">
          DRIVE YOUR PRESTIGE.
        </p>
        <div className="mx-auto mt-7 h-px max-w-32 bg-[#b49a62]/50" />
        <p className="mt-5 text-[10px] tracking-[.12em] text-white/60">
          © {new Date().getFullYear()} PRESTIGE CROWN. ALL RIGHTS RESERVED.
        </p>
      </footer>
    </main>
  );
}
