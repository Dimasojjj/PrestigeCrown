"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import SiteHeader from "@/app/components/SiteHeader";

type ShowroomVehicle = {
  id: string; slug: string; name: string; brand: string; category: string;
  year: string; price: string; image: string; modelUrl: string; condition: string;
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
  const frameRef = useRef<HTMLIFrameElement | null>(null);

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
            id: String(vehicle.id || vehicle.slug), slug: String(vehicle.slug),
            name: String(vehicle.name || "Untitled vehicle"), brand: String(vehicle.brand || "PRESTIGE CROWN"),
            category: String(vehicle.category || "COLLECTION"), year: String(vehicle.year || ""),
            price: formatPrice(vehicle.price),
            image: typeof vehicle.image === "string" && vehicle.image.trim() ? vehicle.image : FALLBACK_IMAGE,
            modelUrl: String(vehicle.model_3d_url), condition: String(vehicle.condition || "Pre-Owned"),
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

  const sendVehiclesToScene = useCallback(() => {
    frameRef.current?.contentWindow?.postMessage({
      type: "prestige-showroom-vehicles",
      vehicles: vehicles.map(({ slug, name, modelUrl, brand, category, year, condition, price, image }) => ({ slug, name, modelUrl, brand, category, year, condition, price, image })),
    }, window.location.origin);
  }, [vehicles]);

  useEffect(() => {
    if (!vehicles.length) return;
    sendVehiclesToScene();
  }, [vehicles, sendVehiclesToScene]);

  useEffect(() => {
    const receiveSceneMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === "prestige-showroom-select" && typeof event.data.slug === "string") {
        setActiveSlug(event.data.slug);
      }
      if (event.data?.type === "prestige-showroom-details" && typeof event.data.slug === "string") {
        window.location.assign("/shop/" + encodeURIComponent(event.data.slug));
      }
    };
    window.addEventListener("message", receiveSceneMessage);
    return () => window.removeEventListener("message", receiveSceneMessage);
  }, []);

  const categories = useMemo(
    () => ["ALL MODELS", ...Array.from(new Set(vehicles.map((vehicle) => vehicle.category.toUpperCase()))).sort()],
    [vehicles]
  );
  const filteredVehicles = useMemo(
    () => activeCategory === "ALL MODELS" ? vehicles : vehicles.filter((vehicle) => vehicle.category.toUpperCase() === activeCategory),
    [vehicles, activeCategory]
  );
  return (
    <main className="min-h-screen overflow-x-clip bg-[#101416] text-[#F3F0E8]">
      <SiteHeader />
      <section className="mx-auto max-w-[1680px] px-4 pb-16 pt-28 sm:px-7 lg:px-12">
        <div className="mb-7 flex flex-col gap-5 border-b border-white/15 pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[9px] font-semibold tracking-[.24em] text-[#C5A66A]">PRESTIGE CROWN · IMMERSIVE EXPERIENCE</p>
            <h1 className="mt-3 text-[clamp(2.8rem,7vw,6.5rem)] font-medium leading-[.88] tracking-[-.075em]">THE VIRTUAL<br /><span className="font-light italic text-[#C5A66A]">SHOWROOM.</span></h1>
            <p className="mt-5 max-w-xl text-sm leading-7 text-white/60">Step inside. Explore the collection at your own pace, discover each vehicle from every angle, and choose the one that speaks to you.</p>
          </div>
          <Link href="/shop" className="inline-flex min-h-12 w-fit items-center gap-4 border border-white/30 px-5 text-[10px] font-semibold tracking-[.15em] transition hover:border-[#C5A66A] hover:bg-[#C5A66A] hover:text-[#101416]">BACK TO COLLECTION ↗</Link>
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-[9px] font-semibold tracking-[.2em] text-[#C5A66A]">FIRST-PERSON EXPLORATION</p><p className="mt-1 text-xs text-white/50">Explore the gallery in first person. Use the on-screen joystick and drag controls on mobile.</p></div>
          <p className="text-[10px] tracking-[.12em] text-white/50">{loading ? "LOADING VEHICLES…" : String(vehicles.length).padStart(2, "0") + " 3D VEHICLES"}</p>
        </div>

        {error ? (
          <div className="grid min-h-[420px] place-items-center border border-white/10 bg-[#171D20] px-6 text-center"><div><h2 className="text-2xl">The showroom is temporarily unavailable.</h2><p className="mt-3 text-sm text-white/55">{error}</p></div></div>
        ) : (
          <div className="relative overflow-hidden border border-white/15 bg-[#101416] shadow-2xl shadow-black/30">
            <iframe
              ref={frameRef}
              src="/showroom/experience.html"
              title="Prestige Crown first-person virtual showroom"
              onLoad={sendVehiclesToScene}
              allow="fullscreen; pointer-lock"
              className="block h-[620px] w-full sm:h-[720px] lg:h-[790px]"
            />
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[9px] tracking-[.1em] text-white/45">
          <p><span className="text-[#C5A66A]">W A S D</span> MOVE &nbsp;·&nbsp; <span className="text-[#C5A66A]">MOUSE</span> LOOK &nbsp;·&nbsp; <span className="text-[#C5A66A]">CLICK</span> SELECT VEHICLE</p>
          <p>PRESS ESC TO RELEASE THE CAMERA</p>
        </div>

        {!loading && !error && (
          <section className="mt-14">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-white/15 pb-5">
              <div><p className="text-[9px] font-semibold tracking-[.2em] text-[#C5A66A]">THE COLLECTION</p><h2 className="mt-2 text-2xl font-medium tracking-[-.04em] sm:text-3xl">Vehicles inside the showroom</h2></div>
              <p className="text-xs text-white/50">{filteredVehicles.length} available 3D models</p>
            </div>
            <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Filter showroom vehicles">
              {categories.map((category) => (
                <button key={category} type="button" onClick={() => setActiveCategory(category)} aria-pressed={activeCategory === category} className={"min-h-10 border px-4 text-[9px] font-semibold tracking-[.12em] transition " + (activeCategory === category ? "border-[#C5A66A] bg-[#C5A66A] text-[#101416]" : "border-white/15 text-white/65 hover:border-white/45 hover:text-white")}>{category}</button>
              ))}
            </div>
            {vehicles.length === 0 ? (
              <div className="border border-white/10 bg-[#171D20] px-6 py-16 text-center"><p className="text-[10px] tracking-[.16em] text-[#C5A66A]">THE COLLECTION IS BEING CURATED</p><h3 className="mt-3 text-2xl">No 3D vehicles are available yet.</h3><p className="mt-3 text-sm text-white/55">Published vehicles with a 3D model will appear here automatically.</p></div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredVehicles.map((vehicle) => (
                  <article key={vehicle.slug} className={"overflow-hidden border transition " + (activeSlug === vehicle.slug ? "border-[#C5A66A] bg-white/[.06]" : "border-white/10 bg-[#171D20] hover:border-white/35")}>
                    <img src={vehicle.image} alt={vehicle.brand + " " + vehicle.name} className="h-44 w-full object-cover" loading="lazy" />
                    <div className="p-4">
                      <p className="text-[9px] tracking-[.16em] text-[#C5A66A]">{vehicle.brand} · {vehicle.category}</p>
                      <h3 className="mt-2 text-xl tracking-[-.04em]">{vehicle.name}</h3>
                      <p className="mt-1 text-[10px] text-white/45">{vehicle.year} · {vehicle.condition}</p>
                      <p className="mt-3 text-xs text-white/70">{vehicle.price}</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveSlug(vehicle.slug);
                            frameRef.current?.contentWindow?.postMessage(
                              { type: "prestige-showroom-focus", slug: vehicle.slug },
                              window.location.origin
                            );
                            document.querySelector("iframe[title='Prestige Crown first-person virtual showroom']")?.scrollIntoView({ behavior: "smooth", block: "center" });
                          }}
                          className="inline-flex min-h-10 items-center border border-[#C5A66A] bg-[#C5A66A] px-4 text-[9px] font-semibold tracking-[.12em] text-[#101416] transition hover:bg-[#dfc58f]"
                        >
                          VIEW IN 3D SHOWROOM ↗
                        </button>
                        <Link href={"/shop/" + vehicle.slug} className="inline-flex min-h-10 items-center border border-white/20 px-4 text-[9px] font-semibold tracking-[.12em] transition hover:border-[#C5A66A] hover:text-[#C5A66A]">DETAILS</Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </section>
    </main>
  );
}
