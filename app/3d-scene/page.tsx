"use client";

import { createElement, useEffect, useRef, useState } from "react";
import Script from "next/script";

type ViewerElement = HTMLElement & {
  autoRotate?: boolean;
  setCameraOrbit?: (orbit: string) => void;
};

const MODEL_URL = "https://tevy.dev/models/supercar/v2/lod0.glb";

const CAMERA_VIEWS = [
  { label: "FRONT THREE-QUARTER", short: "FRONT", orbit: "35deg 72deg 105%" },
  { label: "SIDE PROFILE", short: "SIDE", orbit: "90deg 78deg 112%" },
  { label: "REAR THREE-QUARTER", short: "REAR", orbit: "145deg 72deg 108%" },
  { label: "TOP VIEW", short: "TOP", orbit: "0deg 28deg 125%" },
];

const STORY = [
  { number: "01", title: "Proportion", text: "A low silhouette, sculpted surfaces and a stance designed to command attention." },
  { number: "02", title: "Aerodynamics", text: "Every visible line contributes to the visual language of movement and control." },
  { number: "03", title: "Engineering", text: "A mid-engine layout sits beneath the transparent engine cover of this reference model." },
];

export default function ThreeDScenePage() {
  const viewerRef = useRef<ViewerElement | null>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [activeView, setActiveView] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);

  useEffect(() => {
    if (!scriptReady || !viewerRef.current) return;
    viewerRef.current.autoRotate = autoRotate;
  }, [scriptReady, autoRotate]);

  const changeView = (index: number) => {
    setActiveView(index);
    setAutoRotate(false);
    viewerRef.current?.setCameraOrbit?.(CAMERA_VIEWS[index].orbit);
    if (viewerRef.current) viewerRef.current.autoRotate = false;
  };

  const viewer = scriptReady
    ? createElement("model-viewer", {
        ref: viewerRef,
        src: MODEL_URL,
        alt: "Mid-engine supercar displayed in a dark cinematic studio",
        "camera-controls": true,
        "touch-action": "pan-y",
        "interaction-prompt": "none",
        "shadow-intensity": "1.25",
        "shadow-softness": "1",
        exposure: "1.15",
        "environment-image": "https://modelviewer.dev/shared-assets/environments/aircraft_workshop_01_1k.hdr",
        "tone-mapping": "commerce",
        "camera-orbit": CAMERA_VIEWS[activeView].orbit,
        "min-camera-orbit": "auto 18deg 65%",
        "max-camera-orbit": "auto 145deg 180%",
        "field-of-view": "28deg",
        "auto-rotate": autoRotate,
        "auto-rotate-delay": "800",
        "rotation-per-second": "12deg",
        loading: "eager",
        reveal: "auto",
        onLoad: () => { setLoaded(true); setFailed(false); },
        onError: () => { setFailed(true); setLoaded(false); },
        style: {
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          background: "transparent",
          "--poster-color": "transparent",
          zIndex: 3,
        },
      })
    : null;

  return (
    <main className="min-h-screen overflow-hidden bg-[#0b0e0f] text-[#f2f0e9]">
      <Script
        src="https://ajax.googleapis.com/ajax/libs/model-viewer/4.4.0/model-viewer.min.js"
        type="module"
        strategy="afterInteractive"
        onReady={() => {
          const ModelViewer = customElements.get("model-viewer") as
            | (CustomElementConstructor & { meshoptDecoderLocation?: string })
            | undefined;
          if (!ModelViewer) { setFailed(true); return; }
          ModelViewer.meshoptDecoderLocation = "https://cdn.jsdelivr.net/npm/meshoptimizer/meshopt_decoder.js";
          setScriptReady(true);
        }}
        onError={() => setFailed(true)}
      />

      <nav className="relative z-20 flex items-center justify-between border-b border-white/10 px-5 py-5 sm:px-10 lg:px-16">
        <a href="/" className="text-[10px] font-semibold tracking-[.24em] text-[#d7b76a]">PRESTIGE CROWN</a>
        <span className="text-[9px] tracking-[.2em] text-white/40">DESIGN STUDY / 001</span>
        <a href="/3d-lab" className="text-[9px] tracking-[.14em] text-white/55 transition hover:text-[#d7b76a]">3D WORKSHOP ↗</a>
      </nav>

      <section className="relative min-h-[790px] border-b border-white/10 sm:min-h-[850px]">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-[15%] top-[5%] h-[540px] w-[65%] rounded-full bg-[#b18a49]/[.10] blur-[130px]" />
          <div className="absolute -right-[15%] top-[22%] h-[430px] w-[55%] rounded-full bg-[#8f9b9b]/[.08] blur-[120px]" />
          <div className="absolute inset-x-0 bottom-0 h-[42%] bg-gradient-to-t from-[#171b1c] to-transparent" />
          <div className="absolute inset-x-0 bottom-[13%] h-px bg-gradient-to-r from-transparent via-[#d7b76a]/40 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-[27%] opacity-[.13]" style={{ backgroundImage: "linear-gradient(rgba(215,183,106,.25) 1px, transparent 1px), linear-gradient(90deg, rgba(215,183,106,.25) 1px, transparent 1px)", backgroundSize: "72px 42px", maskImage: "linear-gradient(to bottom, transparent, black)" }} />
        </div>

        <div className="relative z-10 mx-auto flex max-w-[1600px] flex-col px-5 pt-12 sm:px-10 sm:pt-16 lg:px-16">
          <div className="flex items-start justify-between gap-5">
            <div>
              <p className="text-[9px] tracking-[.3em] text-[#d7b76a]">THE ART OF PERFORMANCE</p>
              <h1 className="mt-4 max-w-[760px] text-[clamp(3.5rem,9vw,8.5rem)] font-light leading-[.82] tracking-[-.075em]">
                Form follows<br /><span className="font-serif italic text-[#d7b76a]">feeling.</span>
              </h1>
            </div>
            <p className="hidden max-w-[180px] pt-3 text-right text-[10px] leading-6 tracking-[.08em] text-white/40 md:block">
              A closer look at the silhouette, details and engineering of an extraordinary machine.
            </p>
          </div>

          <div className="relative mt-2 h-[490px] sm:h-[560px] lg:h-[610px]">
            <div className="pointer-events-none absolute bottom-[12%] left-1/2 h-[100px] w-[75%] -translate-x-1/2 rounded-[50%] bg-black/80 blur-[35px]" />
            <div className="pointer-events-none absolute bottom-[14%] left-1/2 h-[1px] w-[78%] -translate-x-1/2 bg-gradient-to-r from-transparent via-[#d7b76a]/60 to-transparent" />
            {viewer}
            {!loaded && !failed && (
              <div className="absolute inset-0 z-[4] flex items-center justify-center">
                <div className="flex items-center gap-3 text-[9px] tracking-[.2em] text-white/45">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#d7b76a]" />
                  PREPARING THE MACHINE
                </div>
              </div>
            )}
            {failed && (
              <div className="absolute inset-0 z-[5] flex items-center justify-center bg-[#111617] text-center">
                <div><p className="text-[10px] tracking-[.2em] text-[#d7b76a]">3D SCENE UNAVAILABLE</p><p className="mt-3 text-xs text-white/50">Periksa koneksi lalu muat ulang halaman.</p></div>
              </div>
            )}
            <div className="pointer-events-none absolute bottom-5 left-0 z-[6] hidden text-[9px] tracking-[.18em] text-white/35 sm:block">MID-ENGINE STUDY / EXTERIOR</div>
            <div className="pointer-events-none absolute bottom-5 right-0 z-[6] hidden text-[9px] tracking-[.18em] text-white/35 sm:block">INTERACTIVE 3D OBJECT</div>
          </div>

          <div className="relative z-10 flex flex-col gap-4 border-t border-white/10 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {CAMERA_VIEWS.map((view, index) => (
                <button key={view.short} type="button" onClick={() => changeView(index)} aria-pressed={activeView === index} className={"min-h-10 border px-3 text-[8px] tracking-[.13em] transition sm:px-4 " + (activeView === index ? "border-[#d7b76a] bg-[#d7b76a] text-[#111516]" : "border-white/15 text-white/55 hover:border-white/40 hover:text-white")}>
                  {view.short}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-4">
              <span className="text-[9px] tracking-[.13em] text-white/35">{CAMERA_VIEWS[activeView].label}</span>
              <button type="button" onClick={() => setAutoRotate((value) => !value)} aria-pressed={autoRotate} className="border-b border-[#d7b76a]/60 pb-1 text-[9px] tracking-[.13em] text-[#d7b76a] hover:text-white">
                {autoRotate ? "PAUSE ROTATION" : "AUTO ROTATION"}
              </button>
            </div>
          </div>
        </div>
        <div className="pointer-events-none absolute right-5 top-[42%] hidden -rotate-90 text-[8px] tracking-[.35em] text-white/20 xl:block">SCROLL TO EXPLORE</div>
      </section>

      <section className="mx-auto grid max-w-[1500px] gap-12 px-5 py-24 sm:px-10 lg:grid-cols-[.8fr_1.2fr] lg:px-16 lg:py-32">
        <div>
          <p className="text-[9px] tracking-[.28em] text-[#d7b76a]">BEYOND THE SURFACE</p>
          <h2 className="mt-5 max-w-xl text-5xl font-light leading-[.95] tracking-[-.055em] sm:text-7xl">A machine with <span className="font-serif italic text-[#d7b76a]">presence.</span></h2>
          <p className="mt-7 max-w-md text-sm leading-7 text-white/45">Explore the design language from every angle. Move the camera, inspect the proportions and discover the details that give this machine its character.</p>
        </div>
        <div className="border-t border-white/15">
          {STORY.map((item) => (
            <article key={item.number} className="grid grid-cols-[52px_1fr] gap-4 border-b border-white/15 py-7 sm:grid-cols-[72px_1fr] sm:py-9">
              <span className="pt-1 font-serif text-lg italic text-[#d7b76a]">{item.number}</span>
              <div><h3 className="text-2xl font-light tracking-[-.03em] sm:text-3xl">{item.title}</h3><p className="mt-3 max-w-lg text-xs leading-6 text-white/45">{item.text}</p></div>
            </article>
          ))}
        </div>
      </section>

      <section className="relative border-y border-white/10 bg-[#121718] px-5 py-16 sm:px-10 lg:px-16">
        <div className="mx-auto flex max-w-[1500px] flex-col justify-between gap-8 sm:flex-row sm:items-end">
          <div><p className="text-[9px] tracking-[.28em] text-[#d7b76a]">THE NEXT CHAPTER</p><h2 className="mt-4 text-4xl font-light tracking-[-.05em] sm:text-6xl">Discover your <span className="font-serif italic text-[#d7b76a]">own drive.</span></h2></div>
          <a href="/shop" className="inline-flex min-h-12 items-center justify-center border border-[#d7b76a]/60 px-7 text-[9px] font-semibold tracking-[.18em] text-[#d7b76a] transition hover:bg-[#d7b76a] hover:text-[#111516]">EXPLORE COLLECTION ↗</a>
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 px-5 py-7 text-[8px] tracking-[.16em] text-white/30 sm:px-10 lg:px-16">
        <span>PRESTIGE CROWN · DRIVE YOUR PRESTIGE</span>
        <span>3D DESIGN STUDY · REFERENCE MODEL BY TEVY · CC0 1.0</span>
      </footer>
    </main>
  );
}
