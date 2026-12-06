"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";

const WISHLIST_KEY = "prestige-crown-wishlist";
const VEHICLES_UPDATED_EVENT = "prestige-crown-vehicles-updated";

type Vehicle = {
  id?: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  year: string;
  condition: string;
  price: number;
  image: string;
  status: string;
};

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1400&q=85";

function formatPrice(price: number) {
  if (!Number.isFinite(price) || price <= 0) {
    return "Price on enquiry";
  }
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);
}

function mapVehicle(vehicle: Record<string, unknown>): Vehicle | null {
  if (typeof vehicle.slug !== "string" || typeof vehicle.name !== "string") {
    return null;
  }
  const image =
    typeof vehicle.image === "string" && vehicle.image.trim()
      ? vehicle.image
      : FALLBACK_IMAGE;

  return {
    id: typeof vehicle.id === "string" ? vehicle.id : undefined,
    slug: vehicle.slug,
    name: vehicle.name,
    brand: String(vehicle.brand || "Prestige Crown"),
    category: String(vehicle.category || "Other"),
    year: String(vehicle.year || ""),
    condition: String(vehicle.condition).toLowerCase() === "new" ? "New" : "Pre-Owned",
    price: Number(vehicle.price) || 0,
    image,
    status: String(vehicle.status || "published"),
  };
}

export default function WishlistPage() {
  const [favorites, setFavorites] = useState<string[]>([]);
  const [cars, setCars] = useState<Vehicle[]>([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);
  const [vehiclesError, setVehiclesError] = useState("");

  const readWishlist = useCallback(() => {
    try {
      const stored = localStorage.getItem(WISHLIST_KEY);
      const parsed = stored ? JSON.parse(stored) : [];
      setFavorites(
        Array.isArray(parsed)
          ? parsed.filter((item): item is string => typeof item === "string")
          : []
      );
    } catch {
      setFavorites([]);
    }
  }, []);

  const loadVehicles = useCallback(async () => {
    setVehiclesError("");
    try {
      const response = await fetch("/api/vehicles", { method: "GET", cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.success || !Array.isArray(result.data)) {
        throw new Error(result.message || "Unable to load vehicle collection.");
      }

      const mappedVehicles = result.data
        .map((vehicle: Record<string, unknown>) => mapVehicle(vehicle))
        .filter((vehicle: Vehicle | null): vehicle is Vehicle => vehicle !== null);

      setCars(mappedVehicles);
    } catch (error) {
      setVehiclesError(error instanceof Error ? error.message : "Unable to load wishlist.");
    } finally {
      setVehiclesLoading(false);
    }
  }, []);

  useEffect(() => {
    readWishlist();
    void loadVehicles();

    window.addEventListener("storage", readWishlist);
    window.addEventListener(VEHICLES_UPDATED_EVENT, readWishlist);
    return () => {
      window.removeEventListener("storage", readWishlist);
      window.removeEventListener(VEHICLES_UPDATED_EVENT, readWishlist);
    };
  }, [readWishlist, loadVehicles]);

  const savedVehicles = useMemo(
    () => cars.filter((car) => favorites.includes(car.slug)),
    [cars, favorites]
  );

  const removeFavorite = (slug: string) => {
    const next = favorites.filter((item) => item !== slug);
    setFavorites(next);
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(VEHICLES_UPDATED_EVENT));
  };

  const clearAll = () => {
    setFavorites([]);
    localStorage.setItem(WISHLIST_KEY, JSON.stringify([]));
    window.dispatchEvent(new Event(VEHICLES_UPDATED_EVENT));
  };

  return (
    <main className="min-h-screen bg-[#F4F3EE] text-[#111519]">
      <SiteHeader />

      <section className="pc-dark-surface px-4 pb-12 pt-28 sm:px-6 sm:pt-32 lg:px-10">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <h1 className="pc-display text-3xl font-bold text-[#F7F7F4] sm:text-5xl">
              Saved Wishlist
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#B5BEC7] sm:text-base">
              Keep your shortlisted vehicles close at hand for side-by-side comparison or concierge
              enquiries.
            </p>
          </div>
          {savedVehicles.length > 0 && (
            <button type="button" onClick={clearAll} className="pc-btn pc-btn-outline-dark w-fit">
              Clear all
            </button>
          )}
        </div>
      </section>

      <section className="px-4 py-10 sm:px-6 sm:py-14 lg:px-10">
        <div className="mx-auto max-w-[1440px]">
          {vehiclesLoading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
              {[1, 2, 3].map((i) => (
                <div key={i} className="pc-skeleton pc-skeleton--light h-80 rounded-[4px]" />
              ))}
            </div>
          ) : vehiclesError ? (
            <div className="rounded-[4px] border border-[#B42824]/30 bg-white p-8 text-center">
              <p className="text-sm text-[#B42824]">{vehiclesError}</p>
            </div>
          ) : savedVehicles.length === 0 ? (
            <div className="rounded-[4px] border border-[#111519]/15 bg-[#FFFFFF] px-6 py-16 text-center">
              <h2 className="pc-display text-2xl font-bold text-[#111519]">
                Your wishlist is empty
              </h2>
              <p className="mt-2 text-sm text-[#4E565E]">
                Browse the Collection and click Save on any vehicle to add it here.
              </p>
              <Link href="/shop" className="pc-btn pc-btn-cobalt mt-6">
                Browse Collection
              </Link>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {savedVehicles.map((car) => (
                <article key={car.slug} className="pc-card flex flex-col overflow-hidden">
                  <Link
                    href={`/shop/${car.slug}`}
                    className="pc-image-frame relative block aspect-[16/10]"
                  >
                    <img
                      src={car.image}
                      alt={`${car.brand} ${car.name}`}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#1C3D6E]">{car.brand}</span>
                        <span className="pc-numeric text-[#4E565E]">{car.year}</span>
                      </div>
                      <h2 className="pc-display mt-1.5 text-xl font-bold text-[#111519]">
                        <Link href={`/shop/${car.slug}`} className="hover:text-[#1C3D6E]">
                          {car.name}
                        </Link>
                      </h2>
                      <p className="pc-numeric mt-3 text-lg font-bold text-[#111519]">
                        {formatPrice(car.price)}
                      </p>
                    </div>
                    <div className="mt-5 flex gap-2">
                      <Link href={`/shop/${car.slug}`} className="pc-btn pc-btn-cobalt flex-1">
                        View dossier
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFavorite(car.slug)}
                        className="pc-btn pc-btn-outline-light"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
