"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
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
    case "published":
      return "Available";
    case "coming_soon":
      return "Coming soon";
    case "reserved":
      return "Reserved";
    case "sold":
      return "Sold";
    default:
      return "Not recorded";
  }
}

function formatPrice(price: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);
}

const specs: Array<{ label: string; getValue: (car: Vehicle) => string }> = [
  { label: "Brand", getValue: (car) => car.brand },
  { label: "Model Year", getValue: (car) => (car.year > 0 ? String(car.year) : "Not recorded") },
  { label: "Category", getValue: (car) => car.category },
  { label: "Condition", getValue: (car) => car.condition },
  { label: "Availability", getValue: (car) => getStatusLabel(car.status) },
  { label: "Engine Power", getValue: (car) => car.power },
  { label: "Transmission", getValue: (car) => car.transmission },
  { label: "Mileage", getValue: (car) => car.mileage },
  { label: "Exterior Colour", getValue: (car) => car.exterior_color },
  { label: "Wheel Design", getValue: (car) => car.wheel_design },
  { label: "Interior Trim", getValue: (car) => car.interior_trim },
  { label: "Price", getValue: (car) => car.priceLabel },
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
    // Ignore storage errors.
  }
}

export default function ComparePage() {
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);
  const [vehiclesError, setVehiclesError] = useState("");
  const [search, setSearch] = useState("");
  const [showSelector, setShowSelector] = useState(false);

  const loadVehicles = useCallback(async () => {
    setVehiclesError("");
    try {
      const response = await fetch("/api/vehicles", { method: "GET", cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.success || !Array.isArray(result.data)) {
        throw new Error(result.message || "Unable to load vehicles.");
      }

      const mapped: Vehicle[] = result.data.map((v: Record<string, unknown>) => {
        const price = Number(v.price || 0);
        return {
          slug: String(v.slug || ""),
          name: String(v.name || ""),
          brand: String(v.brand || "Prestige Crown"),
          category: String(v.category || "Other"),
          year: Number(v.year || 0),
          condition: String(v.condition || "Pre-Owned"),
          power: String(v.power || "Not recorded"),
          transmission: String(v.transmission || "Not recorded"),
          mileage: String(v.mileage || "Not recorded"),
          price,
          priceLabel: price > 0 ? formatPrice(price) : "Price on enquiry",
          image: String(v.image || ""),
          status: String(v.status || "published"),
          exterior_color: String(v.exterior_color || "Not recorded"),
          wheel_design: String(v.wheel_design || "Not recorded"),
          interior_trim: String(v.interior_trim || "Not recorded"),
        };
      });

      setVehicles(mapped);
    } catch (error) {
      setVehiclesError(error instanceof Error ? error.message : "Unable to load vehicles.");
    } finally {
      setVehiclesLoading(false);
    }
  }, []);

  useEffect(() => {
    setCompareSlugs(readCompareList());
    void loadVehicles();

    const sync = () => setCompareSlugs(readCompareList());
    window.addEventListener("storage", sync);
    window.addEventListener(VEHICLES_UPDATED_EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(VEHICLES_UPDATED_EVENT, sync);
    };
  }, [loadVehicles]);

  const selectedVehicles = useMemo(
    () =>
      compareSlugs
        .map((slug) => vehicles.find((v) => v.slug === slug))
        .filter((v): v is Vehicle => Boolean(v)),
    [compareSlugs, vehicles]
  );

  const availableToAdd = useMemo(() => {
    const q = search.toLowerCase().trim();
    return vehicles.filter(
      (v) =>
        !compareSlugs.includes(v.slug) &&
        (!q || v.name.toLowerCase().includes(q) || v.brand.toLowerCase().includes(q))
    );
  }, [vehicles, compareSlugs, search]);

  const removeVehicle = (slug: string) => {
    const next = compareSlugs.filter((item) => item !== slug);
    setCompareSlugs(next);
    saveCompareList(next);
  };

  const addVehicle = (slug: string) => {
    if (compareSlugs.length >= MAX_COMPARE_VEHICLES || compareSlugs.includes(slug)) return;
    const next = [...compareSlugs, slug];
    setCompareSlugs(next);
    saveCompareList(next);
    if (next.length >= MAX_COMPARE_VEHICLES) setShowSelector(false);
  };

  const clearAll = () => {
    setCompareSlugs([]);
    saveCompareList([]);
  };

  return (
    <main className="pc-compare-page min-h-screen overflow-x-clip bg-[#F3F0E8] text-[#202527]">
      <SiteHeader />

      <section className="pc-dark-surface px-4 pb-12 pt-28 sm:px-6 sm:pt-32 lg:px-10">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <h1 className="pc-display text-3xl font-bold text-[#F7F7F4] sm:text-4xl">
              Compare Vehicles
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#B5BEC7] sm:text-base">
              Place up to {MAX_COMPARE_VEHICLES} vehicles side by side to compare recorded
              specifications, mileage, and asking price.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {selectedVehicles.length < MAX_COMPARE_VEHICLES && (
              <button
                type="button"
                onClick={() => setShowSelector((open) => !open)}
                className="pc-btn pc-btn-signal"
              >
                {showSelector ? "Close selector" : "+ Add vehicle"}
              </button>
            )}
            {selectedVehicles.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="pc-btn pc-btn-outline-dark"
              >
                Clear all
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="px-4 py-10 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-[1440px] space-y-8">
          {showSelector && (
            <div className="pc-compare-selector rounded-[4px] border border-[#111519]/15 bg-[#FFFFFF] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#111519]/12 pb-4">
                <h2 className="pc-display text-xl font-bold">Select a vehicle to add</h2>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter by brand or model..."
                  className="min-h-11 w-full rounded-[2px] border border-[#111519]/20 px-3.5 text-sm sm:w-72"
                />
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {availableToAdd.slice(0, 9).map((car) => (
                  <button
                    key={car.slug}
                    type="button"
                    onClick={() => addVehicle(car.slug)}
                    className="pc-compare-option flex items-center gap-3 rounded-[4px] border border-[#111519]/15 p-2.5 text-left hover:border-[#8B6E3F]"
                  >
                    {car.image && (
                      <img
                        src={car.image}
                        alt=""
                        className="h-12 w-16 shrink-0 rounded-[2px] object-cover"
                      />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold text-[#8B6E3F]">
                        {car.brand}
                      </span>
                      <span className="block truncate text-sm font-bold text-[#111519]">
                        {car.name}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {vehiclesLoading ? (
            <div className="pc-skeleton pc-skeleton--light h-72 w-full" aria-busy="true" />
          ) : vehiclesError ? (
            <div className="rounded-[4px] border border-[#B42824]/30 bg-white p-8 text-center">
              <p className="text-sm text-[#B42824]">{vehiclesError}</p>
            </div>
          ) : selectedVehicles.length === 0 ? (
            <div className="rounded-[4px] border border-[#111519]/15 bg-[#FFFFFF] px-6 py-16 text-center">
              <h2 className="pc-display text-2xl font-bold text-[#111519]">
                No vehicles selected for comparison
              </h2>
              <p className="mt-2 text-sm text-[#4E565E]">
                Choose vehicles from the Collection or use the Add vehicle button above.
              </p>
              <Link href="/shop" className="pc-btn pc-btn-cobalt mt-6">
                Browse Collection
              </Link>
            </div>
          ) : (
            <div className="pc-compare-table overflow-x-auto rounded-[4px] border border-[#111519]/15 bg-[#FFFFFF]">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#111519]/15 bg-[#F4F3EE]">
                    <th className="sticky left-0 z-10 w-44 border-r border-[#111519]/12 bg-[#F4F3EE] p-4 text-xs font-semibold text-[#4E565E]">
                      Specification
                    </th>
                    {selectedVehicles.map((car) => (
                      <th key={car.slug} className="min-w-[210px] p-4 align-top">
                        {car.image && (
                          <Link href={`/shop/${car.slug}`} className="block aspect-[16/10] overflow-hidden rounded-[2px] bg-[#E6E4DD]">
                            <img
                              src={car.image}
                              alt={`${car.brand} ${car.name}`}
                              className="h-full w-full object-cover"
                            />
                          </Link>
                        )}
                        <p className="mt-3 text-xs font-semibold text-[#8B6E3F]">{car.brand}</p>
                        <Link
                          href={`/shop/${car.slug}`}
                          className="pc-display mt-0.5 block text-lg font-bold text-[#111519] hover:underline"
                        >
                          {car.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeVehicle(car.slug)}
                          className="mt-3 inline-flex min-h-10 items-center rounded-[2px] border border-[#111519]/20 px-3 text-xs font-semibold text-[#4E565E] hover:border-[#B42824] hover:text-[#B42824]"
                        >
                          Remove
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#111519]/12">
                  {specs.map((spec) => (
                    <tr key={spec.label} className="hover:bg-[#F4F3EE]/50">
                      <th
                        scope="row"
                        className="sticky left-0 z-10 border-r border-[#111519]/12 bg-[#FFFFFF] p-4 text-xs font-semibold text-[#4E565E]"
                      >
                        {spec.label}
                      </th>
                      {selectedVehicles.map((car) => (
                        <td key={car.slug} className="pc-numeric p-4 font-medium text-[#111519]">
                          {spec.getValue(car)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
