"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import SiteHeader from "@/app/components/SiteHeader";
import VehicleModelViewer from "@/app/components/VehicleModelViewer";

type ShowroomVehicle = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  year: string;
  price: string;
  image: string;
  modelUrl: string;
  condition: string;
};

const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1600&q=85";

function formatPrice(value: unknown) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) return "Contact for price";
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount);
}

export default function VirtualShowroomPage() {
  const [vehicles, setVehicles] = useState<ShowroomVehicle[]>([]);
  const [activeSlug, setActiveSlug] = useState("");
  const [activeCategory, setActiveCategory] = useState("ALL MODELS");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/vehicles", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok || !result.success || !Array.isArray(result.data)) {
          throw new Error(result.message || "The showroom could not be loaded.");
        }
        const models = result.data
          .filter((vehicle: Record<string, unknown>) =>
            ["published", "coming_soon", "reserved"].includes(String(vehicle.status)) &&
            typeof vehicle.model_3d_url === "string" && vehicle.model_3d_url.trim().length > 0
          )
          .map((vehicle: Record<string, unknown>) => ({
            id: String(vehicle.id || vehicle.slug),
            slug: String(vehicle.slug),
            name: String(vehicle.name || "Untitled vehicle"),
            brand: String(vehicle.brand || "PRESTIGE CROWN"),
            category: String(vehicle.category || "COLLECTION"),
            year: String(vehicle.year || ""),
            price: formatPrice(vehicle.price),
            image: typeof vehicle.image === "string" && vehicle.image.trim() ? vehicle.image : FALLBACK_IMAGE,
            modelUrl: String(vehicle.model_3d_url),
            condition: String(vehicle.condition || "Pre-Owned"),
          }));
        if (!active) return;
        setVehicles(models);
        setActiveSlug(models[0]?.slug || "");
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Unable to load the showroom.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  const categories = useMemo(
    () => ["ALL MODELS", ...Array.from(new Set(vehicles.map((vehicle) => vehicle.category.toUpperCase()))).sort()],
    [vehicles]
  );
  const filteredVehicles = useMemo(
    () => activeCategory === "ALL MODELS" ? vehicles : vehicles.filter((vehicle) => vehicle.category.toUpperCase() === activeCategory),
    [vehicles, activeCategory]
  );
  const activeVehicle = useMemo(
    () => filteredVehicles.find((vehicle) => vehicle.slug === activeSlug) || filteredVehicles[0] || null,
    [filteredVehicles, activeSlug]
  );

  return (
    <main className="min-h-screen overflow-x-clip bg-[#101416] text-[#F3F0E8]">
      <SiteHeader />
      <section className="relative isolate flex min-h-[390px] items-end overflow-hidden border-b border-white/10 bg-[#171D20] px-5 pb-10 pt-32 sm:min-h-[470px] sm:px-8 sm:pb-14 lg:min-h-[520px] lg:px-14">
        <div className="pointer-events-none absolute inset-0 opacity-40" aria-hidden="true">
          <div className="absolute inset-x-[8%] top-[22%] h-px bg-white/20" />
          <div className="absolute inset-x-[8%] bottom-[18%] h-px bg-white/15" />
          <div className="absolute left-[16%] top-0 h-full w-px bg-white/10" />
          <div className="absolute right-[16%] top-0 h-full w-px bg-white/10" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(197,166,106,.18),transparent_55%)]" />
        </div>
        <div className="relative mx-auto w-full max-w-[1500px]">
          <p className="text-[10px] font-semibold tracking-[.24em] text-[#C5A66A]">PRESTIGE CROWN · INTERACTIVE GALLERY</p>
          <h1 className="mt-5 max-w-4xl text-[clamp(3rem,8vw,7.5rem)] font-medium leading-[.86] tracking-[-.075em]">THE 3D<br /><span className="font-light italic text-[#C5A66A]">SHOWROOM.</span></h1>
          <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <p className="max-w-lg text-sm leading-7 text-white/65">Explore selected vehicles as interactive 3D models. Rotate each vehicle, inspect its proportions, and move between available models.</p>
            <Link href="/shop" className="inline-flex min-h-12 w-fit items-center gap-4 border border-white/30 px-5 text-[10px] font-semibold tracking-[.15em] transition hover:border-[#C5A66A] hover:bg-[#C5A66A] hover:text-[#101416]">VIEW 2D COLLECTION <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1500px] px-5 py-10 sm:px-8 sm:py-14 lg:px-14">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-white/15 pb-5">
          <div><p className="text-[9px] font-semibold tracking-[.2em] text-[#C5A66A]">INTERACTIVE VEHICLE GALLERY</p><h2 className="mt-2 text-2xl font-medium tracking-[-.04em] sm:text-3xl">Explore in three dimensions</h2></div>
          <p className="text-xs text-white/50">{loading ? "Loading models…" : vehicles.length + " 3D models available"}</p>
        </div>

        {!loading && !error && vehicles.length > 0 && (
          <div className="mb-7 flex flex-wrap gap-2" role="group" aria-label="Filter 3D models by category">
            {categories.map((category) => {
              const count = category === "ALL MODELS" ? vehicles.length : vehicles.filter((vehicle) => vehicle.category.toUpperCase() === category).length;
              return <button key={category} type="button" onClick={() => { setActiveCategory(category); const first = category === "ALL MODELS" ? vehicles[0] : vehicles.find((vehicle) => vehicle.category.toUpperCase() === category); if (first) setActiveSlug(first.slug); }} aria-pressed={activeCategory === category} className={"inline-flex min-h-10 items-center gap-3 border px-4 text-[9px] font-semibold tracking-[.12em] transition " + (activeCategory === category ? "border-[#C5A66A] bg-[#C5A66A] text-[#101416]" : "border-white/15 text-white/65 hover:border-white/45 hover:text-white")}>
                {category}<span className={activeCategory === category ? "text-[#101416]/65" : "text-white/35"}>{String(count).padStart(2, "0")}</span>
              </button>;
            })}
          </div>
        )}

        {loading ? (
          <div className="grid min-h-[460px] place-items-center border border-white/10 bg-[#171D20]"><div className="text-center"><span className="mx-auto block h-8 w-8 animate-spin rounded-full border border-white/20 border-t-[#C5A66A]" /><p className="mt-5 text-[10px] tracking-[.18em] text-white/55">PREPARING THE GALLERY</p></div></div>
        ) : error ? (
          <div className="border border-white/15 bg-[#171D20] px-6 py-20 text-center"><h2 className="text-2xl">The gallery is temporarily unavailable.</h2><p className="mx-auto mt-3 max-w-md text-sm leading-6 text-white/55">{error}</p><Link href="/shop" className="mt-7 inline-flex min-h-11 items-center border border-[#C5A66A] px-5 text-[10px] font-semibold tracking-wider text-[#C5A66A]">EXPLORE 2D COLLECTION</Link></div>
        ) : !activeVehicle ? (
          <div className="grid min-h-[460px] place-items-center border border-white/10 bg-[#171D20] px-6 py-16 text-center">
            <div className="max-w-xl"><p className="text-[9px] font-semibold tracking-[.2em] text-[#C5A66A]">THE 3D GALLERY IS BEING CURATED</p><h2 className="mt-5 text-3xl font-medium tracking-[-.05em] sm:text-4xl">A closer look, when the model is ready.</h2><p className="mt-4 text-sm leading-7 text-white/55">Vehicles without a verified 3D asset are kept in the photo collection, so this gallery stays intentional and complete.</p><Link href="/shop" className="mt-8 inline-flex min-h-12 items-center gap-4 bg-[#C5A66A] px-6 text-[10px] font-bold tracking-[.15em] text-[#101416] transition hover:bg-[#D8C49A]">EXPLORE 2D COLLECTION <span aria-hidden="true">↗</span></Link></div>
          </div>
        ) : (
          <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
            <motion.div key={activeVehicle.slug} initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0.01 : 0.45 }} className="min-w-0">
              <div className="relative h-[420px] overflow-hidden border border-white/10 bg-[#171D20] sm:h-[560px] xl:h-[660px]">
                <VehicleModelViewer modelUrl={activeVehicle.modelUrl} imageUrl={activeVehicle.image} alt={activeVehicle.brand + " " + activeVehicle.name + " interactive 3D model"} />
              </div>
              <div className="flex flex-col gap-4 border-b border-white/15 py-6 sm:flex-row sm:items-end sm:justify-between">
                <div><p className="text-[9px] font-semibold tracking-[.2em] text-[#C5A66A]">{activeVehicle.brand} · {activeVehicle.category}</p><h2 className="mt-2 text-3xl font-medium tracking-[-.05em] sm:text-4xl">{activeVehicle.name}</h2><p className="mt-2 text-xs text-white/50">{activeVehicle.year} · {activeVehicle.condition} · {activeVehicle.price}</p></div>
                <Link href={"/shop/" + activeVehicle.slug} className="inline-flex min-h-11 items-center justify-center gap-3 border border-white/25 px-5 text-[9px] font-semibold tracking-[.14em] transition hover:border-[#C5A66A] hover:text-[#C5A66A]">VEHICLE DETAILS <span aria-hidden="true">↗</span></Link>
              </div>
            </motion.div>
            <aside className="min-w-0">
              <p className="text-[9px] font-semibold tracking-[.18em] text-white/45">AVAILABLE 3D MODELS <span className="ml-2 text-[#C5A66A]">{filteredVehicles.length}</span></p>
              <div className="mt-4 space-y-2">
                {filteredVehicles.map((vehicle) => (
                  <button type="button" key={vehicle.slug} onClick={() => setActiveSlug(vehicle.slug)} aria-pressed={activeVehicle.slug === vehicle.slug} className={"flex w-full items-center gap-3 border p-3 text-left transition " + (activeVehicle.slug === vehicle.slug ? "border-[#C5A66A] bg-white/[.07]" : "border-white/10 hover:border-white/35")}>
                    <img src={vehicle.image} alt="" className="h-16 w-24 shrink-0 object-cover" />
                    <span className="min-w-0"><span className="block truncate text-[9px] font-semibold tracking-[.13em] text-[#C5A66A]">{vehicle.brand}</span><span className="mt-1 block truncate text-sm text-white">{vehicle.name}</span><span className="mt-1 block text-[10px] text-white/45">{vehicle.year} · {vehicle.condition}</span></span>
                    <span className="ml-auto text-white/45" aria-hidden="true">↗</span>
                  </button>
                ))}
              </div>
              <div className="mt-8 border-t border-white/15 pt-6"><p className="text-xs leading-6 text-white/55">Drag to rotate the vehicle. Use the viewer controls to inspect different angles and zoom levels.</p><Link href="/shop" className="mt-5 inline-flex text-[9px] font-semibold tracking-[.15em] text-[#C5A66A] hover:text-white">BROWSE EVERY VEHICLE →</Link></div>
            </aside>
          </div>
        )}
      </section>
    </main>
  );
}
