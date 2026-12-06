
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import SiteHeader from "../components/SiteHeader";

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

function formatPrice(price: number) {
  if (!Number.isFinite(price) || price <= 0) {
    return "Price on request";
  }

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);
}

function mapVehicle(vehicle: Record<string, unknown>): Vehicle | null {
  if (
    typeof vehicle.slug !== "string" ||
    typeof vehicle.name !== "string"
  ) {
    return null;
  }

  const image =
    typeof vehicle.image === "string" && vehicle.image.trim()
      ? vehicle.image
      : "";

  return {
    id: typeof vehicle.id === "string" ? vehicle.id : undefined,
    slug: vehicle.slug,
    name: vehicle.name,
    brand: String(vehicle.brand || "PRESTIGE CROWN"),
    category: String(vehicle.category || "OTHER"),
    year: String(vehicle.year || ""),
    condition:
      String(vehicle.condition).toLowerCase() === "new"
        ? "NEW"
        : "PRE-OWNED",
    price: Number(vehicle.price) || 0,
    image,
    status: String(vehicle.status || "published"),
  };
}

function VehiclePhoto({ src, alt }: { src: string; alt: string }) {
  if (!src) {
    return (
      <div role="img" aria-label={`${alt}, foto belum tersedia`} className="flex h-full w-full items-center justify-center bg-[#171D20] px-4 text-center text-[9px] font-semibold tracking-[.14em] text-white/45">
        FOTO BELUM TERSEDIA
      </div>
    );
  }

  return <img src={src} alt={alt} className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.02]" loading="lazy" />;
}

export default function WishlistPage() {
  const [favorites, setFavorites] = useState<string[]>([]);
  const [cars, setCars] = useState<Vehicle[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);
  const [vehiclesError, setVehiclesError] = useState("");

  const readWishlist = useCallback(() => {
    try {
      const stored = localStorage.getItem(WISHLIST_KEY);
      const parsed = stored ? JSON.parse(stored) : [];

      setFavorites(
        Array.isArray(parsed)
          ? parsed.filter(
              (item): item is string => typeof item === "string"
            )
          : []
      );
    } catch {
      setFavorites([]);
    }

    setLoaded(true);
  }, []);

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
          result.message || "Unable to load vehicle collection."
        );
      }

      if (!Array.isArray(result.data)) {
        throw new Error("Invalid vehicle data received from server.");
      }

      const mappedVehicles = result.data
        .map((vehicle: Record<string, unknown>) =>
          mapVehicle(vehicle)
        )
        .filter(
          (vehicle: Vehicle | null): vehicle is Vehicle =>
            vehicle !== null
        );

      setCars(mappedVehicles);
    } catch (error) {
      console.error("Wishlist vehicle loading error:", error);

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
    const wishlistSync = window.setTimeout(() => readWishlist(), 0);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- wishlist inventory is updated after the asynchronous request.
    void loadVehicles();

    window.addEventListener("storage", readWishlist);
    window.addEventListener(VEHICLES_UPDATED_EVENT, readWishlist);

    return () => {
      window.clearTimeout(wishlistSync);
      window.removeEventListener("storage", readWishlist);
      window.removeEventListener(
        VEHICLES_UPDATED_EVENT,
        readWishlist
      );
    };
  }, [readWishlist, loadVehicles]);

  const favoriteVehicles = useMemo(
    () => cars.filter((car) => favorites.includes(car.slug)),
    [cars, favorites]
  );

  const removeFavorite = (slug: string) => {
    const updated = favorites.filter((item) => item !== slug);

    setFavorites(updated);

    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(updated));
      window.dispatchEvent(new Event(VEHICLES_UPDATED_EVENT));
    } catch (error) {
      console.error("Unable to update wishlist:", error);
    }
  };

  const clearWishlist = () => {
    setFavorites([]);

    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify([]));
      window.dispatchEvent(new Event(VEHICLES_UPDATED_EVENT));
    } catch (error) {
      console.error("Unable to clear wishlist:", error);
    }
  };

  return (
    <main className="min-h-screen overflow-x-clip bg-[#101416] text-[#F3F0E8]">
      <SiteHeader />

      <section className="relative overflow-hidden border-b border-white/10 px-5 pb-12 pt-24 sm:px-8 sm:pb-16 sm:pt-28 md:px-12 md:pb-20 lg:pt-32">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#C5A66A]/10 blur-[110px]" />

        <div className="relative mx-auto max-w-[1400px]">
          <p className="mb-5 text-[10px] tracking-[0.4em] text-[#C5A66A]">
            YOUR PERSONAL COLLECTION
          </p>

          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <div>
              <h1 className="text-[clamp(2.5rem,7vw,5.2rem)] font-light tracking-[-0.055em]">
                YOUR <span className="font-semibold">WISHLIST.</span>
              </h1>

              <p className="mt-5 max-w-xl text-sm leading-7 text-white/50">
                Simpan kendaraan yang menarik perhatian Anda agar mudah ditemukan kembali. Anda dapat membuka detail unit kapan saja dari halaman ini.
              </p>
            </div>

            <div className="flex items-center gap-5">
              <div>
                <p className="text-3xl font-light tabular-nums">
                  {favorites.length.toString().padStart(2, "0")}
                </p>

                <p className="mt-1 text-[9px] tracking-[0.25em] text-white/40">
                  SAVED VEHICLES
                </p>
              </div>

              {favoriteVehicles.length > 0 && (
                <button
                  onClick={clearWishlist}
                  className="border border-white/15 px-5 py-3 text-[9px] tracking-[0.2em] text-white/60 transition hover:border-[#C5A66A] hover:text-[#C5A66A]"
                >
                  HAPUS SEMUA
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto min-h-[500px] max-w-[1400px] px-6 py-16 md:px-12 md:py-20">
        {!loaded || vehiclesLoading ? (
          <div className="py-24 text-center text-xs tracking-[0.2em] text-white/40">
            MEMUAT WISHLIST...
          </div>
        ) : vehiclesError ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center text-center">
            <p className="text-[10px] tracking-[0.3em] text-[#C5A66A]">
              COLLECTION TIDAK TERSEDIA
            </p>

            <p className="mt-4 max-w-md text-sm text-white/50">
              {vehiclesError}
            </p>

            <button
              onClick={() => void loadVehicles()}
              className="mt-8 bg-[#C5A66A] px-8 py-4 text-[10px] font-semibold tracking-[0.2em] text-[#101416] transition hover:bg-[#F0D69B]"
            >
              COBA LAGI
            </button>
          </div>
        ) : favoriteVehicles.length === 0 ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center text-center">
            <div className="mb-7 flex h-20 w-20 items-center justify-center rounded-full border border-white/10">
              <svg
                viewBox="0 0 24 24"
                className="h-8 w-8"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
              >
                <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
              </svg>
            </div>

            <p className="mb-4 text-[10px] tracking-[0.35em] text-[#C5A66A]">
              BELUM ADA KENDARAAN TERSIMPAN
            </p>

            <h2 className="text-3xl font-light md:text-4xl">
              YOUR COLLECTION <span className="font-semibold">AWAITS.</span>
            </h2>

            <p className="mt-4 max-w-md text-sm leading-7 text-white/40">
              Jelajahi Collection dan simpan kendaraan yang ingin Anda pertimbangkan. Unit pilihan akan muncul di halaman Wishlist ini.
            </p>

            <Link
              href="/shop"
              className="mt-9 bg-[#C5A66A] px-8 py-4 text-[10px] font-semibold tracking-[0.2em] text-[#101416] transition hover:bg-[#F0D69B]"
            >
              JELAJAHI COLLECTION
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-8 flex items-center justify-between border-b border-white/10 pb-5">
              <p className="text-[10px] tracking-[0.25em] text-white/45">
                YOUR SAVED SELECTION
              </p>

              <p className="text-[10px] tracking-[0.15em] text-white/35">
                {favoriteVehicles.length} VEHICLES
              </p>
            </div>

            <div className="grid grid-cols-1 gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {favoriteVehicles.map((car) => (
                <article key={car.slug} className="group min-w-0">
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#222629]">
                    <Link href={`/shop/${car.slug}`}>
                      <VehiclePhoto src={car.image} alt={car.name} />
                    </Link>

                    <button
                      onClick={() => removeFavorite(car.slug)}
                      aria-label={`Remove ${car.name} from wishlist`}
                      className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/50 text-[#C5A66A] backdrop-blur-md transition hover:bg-[#C5A66A] hover:text-[#101416]"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="h-5 w-5"
                        fill="currentColor"
                      >
                        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
                      </svg>
                    </button>

                    <span className="absolute bottom-4 left-4 bg-black/60 px-3 py-2 text-[9px] tracking-[0.2em] backdrop-blur-md">
                      {car.condition}
                    </span>
                  </div>

                  <div className="border-b border-white/10 py-6">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <p className="text-[9px] tracking-[0.25em] text-[#C5A66A]">
                        {car.brand.toUpperCase()}
                      </p>

                      <p className="text-[9px] tracking-[0.15em] text-white/35">
                        {car.year}
                      </p>
                    </div>

                    <h3 className="text-xl font-medium tracking-wide">
                      {car.name}
                    </h3>

                    <p className="mt-2 text-[9px] tracking-[0.15em] text-white/35">
                      {car.category.toUpperCase()}
                    </p>

                    <p className="mt-3 text-sm text-white/55">
                      {formatPrice(car.price)}
                    </p>

                    <div className="mt-6 flex items-center justify-between gap-3">
                      <Link
                        href={`/shop/${car.slug}`}
                        className="border border-[#C5A66A]/60 px-5 py-3 text-[9px] tracking-[0.2em] text-[#C5A66A] transition hover:bg-[#C5A66A] hover:text-[#101416]"
                      >
                        VIEW DETAILS
                      </Link>

                      <button
                        onClick={() => removeFavorite(car.slug)}
                        className="text-[9px] tracking-[0.15em] text-white/40 transition hover:text-white"
                      >
                        REMOVE
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>

      <footer className="border-t border-white/10 px-6 py-8 md:px-12">
        <div className="mx-auto flex max-w-[1400px] flex-col justify-between gap-3 text-[9px] tracking-[0.2em] text-white/30 md:flex-row">
          <p>PRESTIGE CROWN — DRIVE YOUR PRESTIGE.</p>
          <p>YOUR PERSONAL VEHICLE COLLECTION</p>
        </div>
      </footer>
    </main>
  );
}
