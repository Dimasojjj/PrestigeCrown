
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import SiteHeader from "../components/SiteHeader";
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

function VehiclePhoto({ src, alt, className }: { src: string; alt: string; className: string }) {
  if (!src) {
    return (
      <div role="img" aria-label={`${alt}, foto belum tersedia`} className={`flex items-center justify-center bg-[#171D20] px-3 text-center text-[9px] font-semibold tracking-[.12em] text-white/45 ${className}`}>
        FOTO BELUM TERSEDIA
      </div>
    );
  }

  return <img src={src} alt={alt} className={className} loading="lazy" />;
}

function formatPrice(price: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);
}

const COMPARE_KEY = "prestige-crown-compare";
const VEHICLES_UPDATED_EVENT = "prestige-crown-vehicles-updated";
const MAX_COMPARE = 3;

type Spec = {
  label: string;
  getValue: (car: Vehicle) => string;
};

const specs: Spec[] = [
  { label: "BRAND", getValue: (car) => car.brand },
  { label: "MODEL YEAR", getValue: (car) => String(car.year) },
  { label: "CATEGORY", getValue: (car) => car.category },
  { label: "CONDITION", getValue: (car) => car.condition },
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
    const stored = localStorage.getItem(COMPARE_KEY);
    const parsed = stored ? JSON.parse(stored) : [];

    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((item): item is string => typeof item === "string")
      .slice(0, MAX_COMPARE);
  } catch {
    return [];
  }
}

function saveCompareList(slugs: string[]) {
  localStorage.setItem(COMPARE_KEY, JSON.stringify(slugs));
  window.dispatchEvent(new Event(VEHICLES_UPDATED_EVENT));
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[9px] font-semibold uppercase tracking-[.25em] text-[#C5A66A]">
      {children}
    </p>
  );
}

function formatCompactPrice(price: number) {
  if (price >= 1_000_000_000) {
    return `Rp ${(price / 1_000_000_000).toLocaleString("id-ID", {
      maximumFractionDigits: 2,
    })} M`;
  }

  return `Rp ${(price / 1_000_000).toLocaleString("id-ID", {
    maximumFractionDigits: 0,
  })} Jt`;
}

export default function ComparePage() {
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);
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

      try {
        const response = await fetch("/api/vehicles", { cache: "no-store" });
        const result = await response.json();

        if (!response.ok || !result.success || !Array.isArray(result.data)) {
          throw new Error("Unable to load comparison vehicles.");
        }

        const mapped: Vehicle[] = result.data.map((item: Record<string, unknown>) => {
          const price = Number(item.price || 0);
          return {
            slug: String(item.slug || ""),
            name: String(item.name || ""),
            brand: String(item.brand || ""),
            category: String(item.category || ""),
            year: Number(item.year || 0),
            condition: String(item.condition || "pre-owned").toLowerCase() === "new" ? "New" : "Pre-Owned",
            power: String(item.power || "Not specified"),
            transmission: String(item.transmission || "Not specified"),
            mileage: String(item.mileage || "Not specified"),
            price,
            priceLabel: price > 0 ? formatPrice(price) : "Price on request",
            image: String(item.image || ""),
            status: String(item.status || "unavailable"),
            exterior_color: String(item.exterior_color || "Not recorded"),
            wheel_design: String(item.wheel_design || "Not recorded"),
            interior_trim: String(item.interior_trim || "Not recorded"),
          };
        }).filter((item: Vehicle) => Boolean(item.slug));

        if (active) {
          setVehicles(mapped);
          const validSlugs = new Set(mapped.map((item) => item.slug));
          setCompareSlugs((current) => current.filter((slug) => validSlugs.has(slug)));
        }
      } catch {
        if (active) setVehicles([]);
      } finally {
        if (active) setVehiclesLoading(false);
      }
    }

    void loadVehicles();
    return () => {
      active = false;
    };
  }, []);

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

  const lowestPrice = selectedCars.length
    ? Math.min(...selectedCars.map((car) => car.price))
    : 0;

  const highestPower = selectedCars.length
    ? Math.max(
        ...selectedCars.map((car) => Number.parseInt(car.power, 10) || 0)
      )
    : 0;

  const newestYear = selectedCars.length
    ? Math.max(...selectedCars.map((car) => car.year))
    : 0;

  const getDifference = (spec: Spec) => {
    const values = selectedCars.map((car) => spec.getValue(car));
    return new Set(values).size > 1;
  };

  const getHighlight = (
    car: (typeof vehicles)[number],
    spec: Spec
  ) => {
    if (spec.label === "PRICE" && car.price === lowestPrice) {
      return "lowest";
    }

    if (
      spec.label === "ENGINE POWER" &&
      Number.parseInt(car.power, 10) === highestPower
    ) {
      return "highest";
    }

    if (spec.label === "MODEL YEAR" && car.year === newestYear) {
      return "newest";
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

  return (
    <main className="min-h-screen overflow-hidden bg-[#f8f8f6] text-[#17191b]">
      <SiteHeader />

      {/* HERO */}
      <section className="relative overflow-hidden bg-[#17191b] px-5 pb-16 pt-36 text-white md:px-12 md:pb-24 md:pt-44 lg:px-[7.5vw]">
        <div className="pointer-events-none absolute -right-20 -top-20 h-96 w-96 rounded-full border border-white/[.06]" />
        <div className="pointer-events-none absolute -right-8 -top-8 h-72 w-72 rounded-full border border-white/[.06]" />

        <div className="relative mx-auto max-w-[1500px]">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <SectionLabel>PRESTIGE CROWN / VEHICLE COMPARISON</SectionLabel>

            <span className="text-[9px] tracking-[.17em] text-white/40">
              {selectedCars.length} / {MAX_COMPARE} VEHICLES SELECTED
            </span>
          </div>

          <div className="mt-12 grid items-end gap-10 lg:grid-cols-[1fr_auto]">
            <div>
              <p className="text-[9px] tracking-[.22em] text-[#C5A66A]">
                MAKE AN INFORMED DECISION
              </p>

              <h1 className="mt-5 max-w-4xl text-[clamp(3rem,8vw,7.5rem)] font-light leading-[.9] tracking-[-.07em]">
                Every detail.
                <br />
                <span className="text-[#C5A66A]">
                  Side by side.
                </span>
              </h1>

              <p className="mt-7 max-w-xl text-sm leading-8 text-white/50">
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
                <p className="mt-2 text-[8px] tracking-[.16em] text-white/40">
                  SELECTED
                </p>
              </div>
              <div>
                <p className="text-3xl font-light tabular-nums">
                  {String(MAX_COMPARE).padStart(2, "0")}
                </p>
                <p className="mt-2 text-[8px] tracking-[.16em] text-white/40">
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
            <p className="mt-3 text-xs leading-6 text-[#858680]">
              Add up to three vehicles to explore their differences.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {selectedCars.length > 0 && (
              <button
                onClick={clearAll}
                className="min-h-11 border border-[#deddd6] px-5 text-[9px] font-semibold tracking-[.14em] transition hover:border-red-400 hover:text-red-600"
              >
                CLEAR ALL
              </button>
            )}

            <button
              onClick={() => setShowSelector(!showSelector)}
              disabled={selectedCars.length >= MAX_COMPARE}
              className="min-h-11 bg-[#17191b] px-6 text-[9px] font-semibold tracking-[.14em] text-white transition hover:bg-[#C5A66A] disabled:cursor-not-allowed disabled:opacity-40"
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
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name, brand, category..."
                  className="h-11 w-full border border-[#deddd6] bg-[#fafaf8] px-4 text-xs outline-none transition focus:border-[#C5A66A]"
                />
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {availableCars.map((car) => (
                <button
                  key={car.slug}
                  onClick={() => addCar(car.slug)}
                  className="group flex items-center gap-4 border border-[#e8e7e1] p-3 text-left transition hover:border-[#C5A66A] hover:bg-[#faf9f5]"
                >
                  <VehiclePhoto src={car.image} alt={car.name} className="h-20 w-28 shrink-0 object-cover" />

                  <span className="min-w-0 flex-1">
                    <span className="block text-[8px] tracking-[.14em] text-[#C5A66A]">
                      {car.brand}
                    </span>
                    <span className="mt-2 block truncate text-xs font-semibold">
                      {car.name}
                    </span>
                    <span className="mt-1 block text-[10px] text-[#858680]">
                      {car.priceLabel}
                    </span>
                  </span>

                  <span className="text-lg text-[#C5A66A] transition group-hover:translate-x-1">
                    +
                  </span>
                </button>
              ))}

              {availableCars.length === 0 && (
                <p className="col-span-full py-8 text-center text-xs text-[#858680]">
                  No matching vehicles found.
                </p>
              )}
            </div>
          </div>
        )}

        {/* SELECTED VEHICLE CARDS */}
        {selectedCars.length === 0 ? (
          <div className="mt-10 border border-dashed border-[#d6d4cb] bg-white px-6 py-20 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#e5e3da] text-2xl font-light text-[#C5A66A]">
              +
            </div>

            <SectionLabel>YOUR GARAGE AWAITS</SectionLabel>

            <h3 className="mt-5 text-3xl font-light tracking-tight">
              Start your comparison.
            </h3>

            <p className="mx-auto mt-4 max-w-md text-xs leading-7 text-[#858680]">
              Your selected vehicles will appear here. Visit our collection
              and add the vehicles you want to compare.
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/shop"
                className="flex min-h-12 items-center bg-[#17191b] px-7 text-[9px] font-semibold tracking-[.15em] text-white transition hover:bg-[#C5A66A]"
              >
                EXPLORE COLLECTION ↗
              </Link>

              <button
                onClick={() => setShowSelector(true)}
                className="min-h-12 border border-[#d9d8d1] px-7 text-[9px] font-semibold tracking-[.15em] transition hover:border-[#17191b]"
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
                    <VehiclePhoto src={car.image} alt={car.name} className="aspect-[1.55/1] w-full object-cover transition duration-700 group-hover:scale-[1.02]" />

                    <span className="absolute left-4 top-4 bg-[#17191b]/90 px-3 py-2 text-[8px] font-semibold tracking-[.15em] text-white">
                      VEHICLE 0{index + 1}
                    </span>

                    <button
                      onClick={() => removeCar(car.slug)}
                      aria-label={`Remove ${car.name}`}
                      className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-sm transition hover:bg-red-600 hover:text-white"
                    >
                      ×
                    </button>
                  </div>

                  <div className="p-5 md:p-6">
                    <p className="text-[9px] font-semibold tracking-[.17em] text-[#C5A66A]">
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
                        <p className="text-[8px] tracking-[.13em] text-[#999991]">
                          YEAR
                        </p>
                        <p className="mt-2 text-xs">{car.year}</p>
                      </div>
                      <div>
                        <p className="text-[8px] tracking-[.13em] text-[#999991]">
                          POWER
                        </p>
                        <p className="mt-2 text-xs">{car.power}</p>
                      </div>
                    </div>

                    <Link
                      href={`/shop/${car.slug}`}
                      className="mt-6 flex min-h-11 items-center justify-between border border-[#deddd6] px-4 text-[9px] font-semibold tracking-[.13em] transition hover:border-[#17191b]"
                    >
                      VIEW VEHICLE DETAILS <span>↗</span>
                    </Link>
                  </div>
                </article>
              ))}

              {selectedCars.length < MAX_COMPARE && (
                <button
                  onClick={() => setShowSelector(true)}
                  className="flex min-h-64 flex-col items-center justify-center border border-dashed border-[#d6d4cb] bg-white p-6 transition hover:border-[#C5A66A] hover:bg-[#faf9f5]"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#e1dfd6] text-2xl font-light text-[#C5A66A]">
                    +
                  </span>
                  <span className="mt-5 text-[9px] font-semibold tracking-[.16em]">
                    ADD ANOTHER VEHICLE
                  </span>
                  <span className="mt-2 text-[10px] text-[#999991]">
                    {MAX_COMPARE - selectedCars.length} slot available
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

                <div className="mt-7 grid gap-3 md:grid-cols-3">
                  <div className="border border-[#e5e4de] bg-white p-6">
                    <p className="text-[8px] font-semibold tracking-[.16em] text-[#858680]">
                      LOWEST LISTED PRICE
                    </p>
                    <p className="mt-4 text-xl font-light">
                      {selectedCars.find((car) => car.price === lowestPrice)?.name}
                    </p>
                    <p className="mt-2 text-sm font-medium text-[#C5A66A]">
                      {formatPrice(lowestPrice)}
                    </p>
                  </div>

                  <div className="border border-[#e5e4de] bg-white p-6">
                    <p className="text-[8px] font-semibold tracking-[.16em] text-[#858680]">
                      HIGHEST ENGINE POWER
                    </p>
                    <p className="mt-4 text-xl font-light">
                      {
                        selectedCars.find(
                          (car) =>
                            Number.parseInt(car.power, 10) === highestPower
                        )?.name
                      }
                    </p>
                    <p className="mt-2 text-sm font-medium text-[#C5A66A]">
                      {highestPower} PS
                    </p>
                  </div>

                  <div className="border border-[#e5e4de] bg-white p-6">
                    <p className="text-[8px] font-semibold tracking-[.16em] text-[#858680]">
                      LATEST MODEL YEAR
                    </p>
                    <p className="mt-4 text-xl font-light">
                      {selectedCars.find((car) => car.year === newestYear)?.name}
                    </p>
                    <p className="mt-2 text-sm font-medium text-[#C5A66A]">
                      {newestYear}
                    </p>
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

                <p className="text-[9px] tracking-[.13em] text-[#92928c]">
                  {selectedCars.length} VEHICLES / {specs.length} SPECIFICATIONS
                </p>
              </div>

              <div className="mt-8 overflow-x-auto border border-[#e4e3dd] bg-white">
                <table className="w-full min-w-[650px] border-collapse text-left">
                  <thead>
                    <tr className="bg-[#17191b] text-white">
                      <th className="w-36 px-5 py-5 text-[8px] font-semibold tracking-[.16em] md:w-48">
                        SPECIFICATION
                      </th>

                      {selectedCars.map((car) => (
                        <th
                          key={car.slug}
                          className="min-w-44 border-l border-white/10 px-5 py-5"
                        >
                          <span className="block text-[8px] font-medium tracking-[.14em] text-[#C5A66A]">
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
                          <td className="bg-[#f8f8f6] px-5 py-5 text-[8px] font-semibold tracking-[.13em] text-[#858680]">
                            <span>{spec.label}</span>
                            {different && (
                              <span className="mt-2 block text-[7px] font-semibold tracking-[.1em] text-[#C5A66A]">
                                DIFFERENT
                              </span>
                            )}
                          </td>

                          {selectedCars.map((car) => {
                            const highlight = getHighlight(car, spec);

                            return (
                              <td
                                key={car.slug}
                                className={`border-l border-[#eeede8] px-5 py-5 text-xs ${
                                  highlight
                                    ? "bg-[#faf8f1] font-semibold text-[#94783f]"
                                    : "text-[#333532]"
                                }`}
                              >
                                <span className="flex items-center gap-2">
                                  {spec.getValue(car)}
                                  {highlight && (
                                    <span className="text-[9px]">✦</span>
                                  )}
                                </span>
                                {highlight && (
                                  <span className="mt-1 block text-[7px] font-medium tracking-[.1em]">
                                    {highlight === "lowest"
                                      ? "LOWEST PRICE"
                                      : highlight === "highest"
                                        ? "HIGHEST POWER"
                                        : "LATEST YEAR"}
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <p className="mt-4 text-[9px] leading-6 text-[#999991]">
                Comparison insights are based on the vehicle information
                currently available in our collection. Actual specifications,
                prices, and availability should be confirmed with our team.
              </p>
            </section>

            {/* FINAL ACTION */}
            <section className="mt-16 overflow-hidden bg-[#17191b] px-6 py-12 text-white md:px-12 md:py-16">
              <div className="grid items-end gap-8 md:grid-cols-[1fr_auto]">
                <div>
                  <SectionLabel>04 / YOUR NEXT JOURNEY</SectionLabel>
                  <h2 className="mt-5 max-w-2xl text-3xl font-light leading-tight tracking-[-.04em] md:text-5xl">
                    Found the one that speaks to you?
                  </h2>
                  <p className="mt-5 max-w-lg text-xs leading-7 text-white/50">
                    Explore the vehicle in greater detail or connect with our
                    team for assistance with your selection.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/shop"
                    className="flex min-h-12 items-center border border-white/30 px-6 text-[9px] font-semibold tracking-[.14em] transition hover:border-[#C5A66A]"
                  >
                    BACK TO SHOP
                  </Link>

                  <Link
                    href="/contact"
                    className="flex min-h-12 items-center bg-[#C5A66A] px-6 text-[9px] font-semibold tracking-[.14em] text-[#17191b] transition hover:bg-white"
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
        <p className="mt-3 text-[8px] tracking-[.2em] text-white/40">
          DRIVE YOUR PRESTIGE.
        </p>
        <div className="mx-auto mt-7 h-px max-w-32 bg-[#C5A66A]/50" />
        <p className="mt-5 text-[8px] tracking-[.12em] text-white/30">
          © {new Date().getFullYear()} PRESTIGE CROWN. ALL RIGHTS RESERVED.
        </p>
      </footer>
    </main>
  );
}
