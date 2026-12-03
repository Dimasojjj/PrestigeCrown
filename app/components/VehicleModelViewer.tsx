"use client";

import { createElement, useEffect, useRef, useState } from "react";
import Script from "next/script";

type VehicleConfiguration = {
  paint?: string;
  wheel?: string;
  interior?: string;
};

type VehicleModelViewerProps = {
  modelUrl?: string | null;
  imageUrl: string;
  alt: string;
  configuration?: VehicleConfiguration;
};

type ModelViewerMaterial = {
  name?: string;
  pbrMetallicRoughness?: {
    setBaseColorFactor?: (factor: [number, number, number, number]) => void;
  };
};

type CameraOrbit = { theta: number; phi: number; radius: number };
type ModelViewerElement = HTMLElement & {
  model?: { materials?: ModelViewerMaterial[] };
  canActivateAR?: boolean;
  activateAR?: () => Promise<void>;
  autoRotate?: boolean;
  availableAnimations?: string[];
  animationName?: string;
  paused?: boolean;
  play?: () => void;
  pause?: () => void;
  getCameraOrbit?: () => CameraOrbit;
  setCameraOrbit?: (orbit: string) => void;
};

const paintFactors: Record<string, [number, number, number, number]> = {
  "carrara white": [0.88, 0.87, 0.82, 1],
  "jet black": [0.035, 0.04, 0.045, 1],
  "guards red": [0.58, 0.055, 0.045, 1],
  "racing blue": [0.035, 0.16, 0.48, 1],
  "crown gold": [0.62, 0.43, 0.16, 1],
};

const wheelFactors: Record<string, [number, number, number, number]> = {
  classic: [0.68, 0.7, 0.69, 1],
  sport: [0.28, 0.3, 0.29, 1],
  performance: [0.09, 0.1, 0.1, 1],
};

const interiorFactors: Record<string, [number, number, number, number]> = {
  "black leather": [0.08, 0.075, 0.07, 1],
  "tan leather": [0.53, 0.34, 0.18, 1],
  bordeaux: [0.28, 0.045, 0.075, 1],
};

const cameraViews = [
  { label: "FRONT 3/4", orbit: "35deg 75deg 110%" },
  { label: "SIDE", orbit: "90deg 75deg 110%" },
  { label: "REAR 3/4", orbit: "145deg 75deg 110%" },
  { label: "TOP", orbit: "0deg 28deg 120%" },
] as const;

export default function VehicleModelViewer({
  modelUrl,
  imageUrl,
  alt,
  configuration,
}: VehicleModelViewerProps) {
  const [scriptReady, setScriptReady] = useState(false);
  const [scriptFailed, setScriptFailed] = useState(false);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [modelFailed, setModelFailed] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [cameraOrbit, setCameraOrbit] = useState<string>(cameraViews[0].orbit);
  const [activeCameraView, setActiveCameraView] = useState<string>(cameraViews[0].label);
  const [availableAnimations, setAvailableAnimations] = useState<string[]>([]);
  const [activeAnimation, setActiveAnimation] = useState("");
  const [animationPlaying, setAnimationPlaying] = useState(false);
  const [supportedMaterials, setSupportedMaterials] = useState({ paint: false, wheel: false, interior: false });
  const [materialsPanelOpen, setMaterialsPanelOpen] = useState(false);
  const [supportsAR, setSupportsAR] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const studioRef = useRef<HTMLDivElement | null>(null);
  const [selectedPaint, setSelectedPaint] = useState("carrara white");
  const [selectedWheel, setSelectedWheel] = useState("classic");
  const [selectedInterior, setSelectedInterior] = useState("black leather");
  const modelViewerRef = useRef<ModelViewerElement | null>(null);

  useEffect(() => {
    setModelLoaded(false);
    setModelFailed(false);
    setLoadingProgress(0);
    setCameraOrbit(cameraViews[0].orbit);
    setActiveCameraView(cameraViews[0].label);
    setAvailableAnimations([]);
    setActiveAnimation("");
    setAnimationPlaying(false);
    setSupportedMaterials({ paint: false, wheel: false, interior: false });
    setMaterialsPanelOpen(false);
    setSupportsAR(false);
    setAutoRotate(false);
  }, [modelUrl]);

  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(document.fullscreenElement === studioRef.current);
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  useEffect(() => {
    const viewer = modelViewerRef.current;
    if (!scriptReady || !viewer) return;

    const syncLoadingProgress = (event: Event) => {
      const progressEvent = event as CustomEvent<{ totalProgress?: number }>;
      const progress = Number(progressEvent.detail?.totalProgress ?? 0);
      setLoadingProgress(Math.max(0, Math.min(100, Math.round(progress * 100))));
    };

    viewer.addEventListener("progress", syncLoadingProgress);
    return () => viewer.removeEventListener("progress", syncLoadingProgress);
  }, [scriptReady, modelUrl]);

  useEffect(() => {
    const viewer = modelViewerRef.current;
    if (!modelLoaded || !viewer) return;

    const syncCameraStatus = (event: Event) => {
      const cameraEvent = event as Event & { detail?: { source?: string } };
      if (cameraEvent.detail?.source === "user") setActiveCameraView("FREE VIEW");
    };

    viewer.addEventListener("camera-change", syncCameraStatus);
    return () => viewer.removeEventListener("camera-change", syncCameraStatus);
  }, [modelLoaded]);

  useEffect(() => {
    if (configuration?.paint) setSelectedPaint(configuration.paint.toLowerCase());
    if (configuration?.wheel) setSelectedWheel(configuration.wheel.toLowerCase());
    if (configuration?.interior) setSelectedInterior(configuration.interior.toLowerCase());
  }, [configuration?.paint, configuration?.wheel, configuration?.interior]);

  useEffect(() => {
    if (!modelLoaded) return;

    const materials = modelViewerRef.current?.model?.materials;
    if (!materials?.length) return;

    const paint = selectedPaint.toLowerCase();
    const wheel = selectedWheel.toLowerCase();
    const interior = selectedInterior.toLowerCase();

    for (const material of materials) {
      const name = material.name?.toLowerCase() || "";
      let factor: [number, number, number, number] | undefined;
      if (/body|paint|exterior|carros/.test(name)) factor = paintFactors[paint];
      else if (/wheel|rim/.test(name)) factor = wheelFactors[wheel];
      else if (/interior|seat|dashboard|trim/.test(name)) factor = interiorFactors[interior];
      if (factor) material.pbrMetallicRoughness?.setBaseColorFactor?.(factor);
    }
  }, [selectedPaint, selectedWheel, selectedInterior, modelLoaded]);

  const setView = (orbit: string, label?: string) => {
    setCameraOrbit(orbit);
    setActiveCameraView(label || cameraViews.find((view) => view.orbit === orbit)?.label || "");
    modelViewerRef.current?.setCameraOrbit?.(orbit);
  };

  const changeZoom = (direction: -1 | 1) => {
    const viewer = modelViewerRef.current;
    const current = viewer?.getCameraOrbit?.();
    const currentRadius = current?.radius || 1.05;
    const nextRadius = Math.min(1.8, Math.max(0.7, currentRadius - direction * 0.15));
    const theta = current?.theta ?? (45 * Math.PI) / 180;
    const phi = current?.phi ?? (75 * Math.PI) / 180;
    const degrees = (value: number) => (value * 180) / Math.PI;
    const orbit = `${degrees(theta)}deg ${degrees(phi)}deg ${nextRadius.toFixed(2)}m`;
    setView(orbit);
  };

  const handleModelLoad = () => {
    setModelLoaded(true);
    setModelFailed(false);
    setLoadingProgress(100);
    const materials = modelViewerRef.current?.model?.materials || [];
    const materialNames = materials.map((material) => material.name?.toLowerCase() || "").join(" ");
    setSupportedMaterials({ paint: /body|paint|exterior|carros/.test(materialNames), wheel: /wheel|rim/.test(materialNames), interior: /interior|seat|dashboard|trim/.test(materialNames) });
    setSupportsAR(Boolean(modelViewerRef.current?.canActivateAR));
    const animations = modelViewerRef.current?.availableAnimations || [];
    setAvailableAnimations(animations);
    if (animations.length) {
      setActiveAnimation(animations[0]);
      modelViewerRef.current!.animationName = animations[0];
    }
  };

  if (!modelUrl) {
    return (
      <div className="relative flex h-full min-h-[280px] w-full items-center justify-center overflow-hidden bg-[#171D20]">
        {imageUrl ? <img src={imageUrl} alt={alt} className="h-full w-full object-contain" /> : <span className="text-sm text-white/50">3D model unavailable</span>}
        <span className="absolute bottom-4 left-4 border border-white/20 bg-[#101416]/85 px-3 py-2 text-[10px] text-white">PHOTO VIEW</span>
      </div>
    );
  }

  const showFallback = scriptFailed || modelFailed;

  return (
    <div
      ref={studioRef}
      className="pc-model-studio relative h-full min-h-[280px] w-full overflow-hidden"
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse" || !studioRef.current) return;
        const bounds = studioRef.current.getBoundingClientRect();
        studioRef.current.style.setProperty("--pc-pointer-x", `${event.clientX - bounds.left}px`);
        studioRef.current.style.setProperty("--pc-pointer-y", `${event.clientY - bounds.top}px`);
      }}
      onPointerLeave={() => {
        studioRef.current?.style.setProperty("--pc-pointer-x", "50%");
        studioRef.current?.style.setProperty("--pc-pointer-y", "45%");
      }}
    >
      <Script
        src="https://ajax.googleapis.com/ajax/libs/model-viewer/4.4.0/model-viewer.min.js"
        type="module"
        strategy="lazyOnload"
        onReady={() => setScriptReady(true)}
        onError={() => setScriptFailed(true)}
      />

      <div className="pc-model-studio__architecture absolute inset-0" aria-hidden="true">
        <span className="pc-model-studio__light" />
        <span className="pc-model-studio__floor" />
        <span className="pc-model-studio__plinth" />
      </div>

      {showFallback && (
        <div role="status" aria-live="polite" className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-[#171D20] p-5 text-center">
          {imageUrl ? (
            <img src={imageUrl} alt={alt} className="h-full min-h-0 w-full object-contain" />
          ) : (
            <div className="flex min-h-48 w-full flex-col items-center justify-center border border-white/10 px-5">
              <span className="text-[10px] font-semibold tracking-[.2em] text-[#D8C49A]">PRESTIGE CROWN</span>
              <span className="mt-3 text-sm text-white/75">Vehicle preview is unavailable.</span>
            </div>
          )}
          <span className="shrink-0 border border-white/20 bg-[#101416]/90 px-3 py-2 text-center text-[10px] tracking-[.1em] text-white">
            PHOTO FALLBACK · 3D MODEL UNAVAILABLE
          </span>
        </div>
      )}

      {scriptReady && !scriptFailed
        ? createElement("model-viewer", {
            ref: modelViewerRef,
            className: "pc-model-studio__viewer",
            src: modelUrl,
            alt,
            "camera-controls": "true",
            "interpolation-decay": "80",
            ar: true,
            "ar-modes": "webxr scene-viewer",
            "auto-rotate": autoRotate,
            "interaction-prompt": "none",
            "shadow-intensity": "1.15",
            "shadow-softness": "0.85",
            exposure: "1.1",
            "environment-image": "https://modelviewer.dev/shared-assets/environments/aircraft_workshop_01_1k.hdr",
            "tone-mapping": "commerce",
            loading: "lazy",
            reveal: "auto",
            "camera-orbit": cameraOrbit,
            "min-camera-orbit": "auto 15deg 70%",
            "max-camera-orbit": "auto 150deg 180%",
            style: {
              position: "absolute",
              inset: 0,
              zIndex: 2,
              width: "100%",
              height: "100%",
              background: "transparent",
              touchAction: "pan-y",
              opacity: showFallback ? 0 : 1,
            },
            onLoad: handleModelLoad,
            onError: () => {
              setModelFailed(true);
              setModelLoaded(false);
            },
          })
        : null}

      {!modelLoaded && !showFallback && (
        <div role="status" aria-live="polite" className="absolute inset-x-4 bottom-5 z-10 border border-white/15 bg-[#101416]/90 px-4 py-3 text-white backdrop-blur-md sm:inset-x-6 sm:bottom-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[9px] font-semibold tracking-[.16em]">{scriptFailed ? "3D VIEWER COULD NOT BE LOADED" : "PREPARING 3D MODEL"}</span>
            {!scriptFailed && <span className="font-mono text-[10px] tabular-nums text-[#D8C49A]">{loadingProgress}%</span>}
          </div>
          {!scriptFailed && (
            <div className="mt-3 h-[2px] overflow-hidden bg-white/15" role="progressbar" aria-label="Progres pemuatan model 3D" aria-valuemin={0} aria-valuemax={100} aria-valuenow={loadingProgress}>
              <div className="h-full bg-[#C5A66A] transition-[width] duration-200" style={{ width: loadingProgress + "%" }} />
            </div>
          )}
          <p className="mt-2 text-[8px] tracking-[.08em] text-white/45">{scriptFailed ? "Use the photo gallery to view this vehicle." : "Loading the 3D vehicle asset · Photos remain available as an alternative."}</p>
        </div>
      )}

      {modelLoaded && !modelFailed && (
        <>
          <div className="absolute left-4 top-4 z-10 flex items-center gap-2 border border-white/15 bg-[#101416]/75 px-3 py-2 text-[9px] tracking-[.14em] text-white backdrop-blur-sm" role="status" aria-live="polite">
            <span className="h-1.5 w-1.5 rounded-full bg-[#C5A66A]" />
            MODEL READY
            <span className="mx-1 h-3 w-px bg-white/20" aria-hidden="true" />
            <span className="text-white/55">{activeCameraView || "FREE VIEW"}</span>
          </div>

          <div className="pc-model-studio__controls absolute inset-x-3 bottom-3 z-10 flex flex-col gap-2 sm:inset-x-5 sm:bottom-5">
            {(supportedMaterials.paint || supportedMaterials.wheel || supportedMaterials.interior) && (
              <div className="self-start">
                <button type="button" onClick={() => setMaterialsPanelOpen((open) => !open)} aria-expanded={materialsPanelOpen} aria-controls="pc-model-material-options" className="min-h-10 border border-white/15 bg-[#101416]/85 px-4 text-[9px] font-semibold tracking-[.12em] text-white backdrop-blur-sm transition hover:border-[#C5A66A]">{materialsPanelOpen ? "CLOSE MATERIALS" : "MATERIAL PREVIEW"}</button>
                {materialsPanelOpen && (
                  <div id="pc-model-material-options" className="mt-2 grid max-w-full gap-3 border border-white/15 bg-[#101416]/90 p-3 backdrop-blur-sm sm:grid-cols-3">
                    {supportedMaterials.paint && <fieldset><legend className="mb-2 text-[9px] tracking-[.1em] text-white/65">EXTERIOR FINISH</legend><div className="flex flex-wrap gap-2">{Object.keys(paintFactors).map((paint) => <button key={paint} type="button" onClick={() => setSelectedPaint(paint)} aria-label={paint} aria-pressed={selectedPaint === paint} title={paint} className={"h-8 w-8 rounded-full border-2 transition " + (selectedPaint === paint ? "border-[#C5A66A] ring-2 ring-[#C5A66A]/30" : "border-white/30")} style={{ background: ({ "carrara white": "#e2dfd5", "jet black": "#17191b", "guards red": "#a51e22", "racing blue": "#123b82", "crown gold": "#9e7130" } as Record<string, string>)[paint] }} />)}</div></fieldset>}
                    {supportedMaterials.wheel && <fieldset><legend className="mb-2 text-[9px] tracking-[.1em] text-white/65">WHEEL FINISH</legend><div className="flex flex-wrap gap-1">{Object.keys(wheelFactors).map((wheel) => <button key={wheel} type="button" onClick={() => setSelectedWheel(wheel)} aria-pressed={selectedWheel === wheel} className={"min-h-9 border px-2 text-[9px] capitalize " + (selectedWheel === wheel ? "border-[#C5A66A] bg-[#C5A66A] text-[#101416]" : "border-white/20 text-white")}>{wheel}</button>)}</div></fieldset>}
                    {supportedMaterials.interior && <fieldset><legend className="mb-2 text-[9px] tracking-[.1em] text-white/65">INTERIOR FINISH</legend><div className="flex flex-wrap gap-1">{Object.keys(interiorFactors).map((interior) => <button key={interior} type="button" onClick={() => setSelectedInterior(interior)} aria-pressed={selectedInterior === interior} className={"min-h-9 border px-2 text-[9px] capitalize " + (selectedInterior === interior ? "border-[#C5A66A] bg-[#C5A66A] text-[#101416]" : "border-white/20 text-white")}>{interior}</button>)}</div></fieldset>}
                    <p className="text-[9px] leading-4 text-white/50 sm:col-span-3">Visual material preview only. This does not confirm the vehicle’s actual colour or specification.</p>
                  </div>
                )}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="pc-model-camera-presets flex flex-wrap gap-1 border border-white/15 bg-[#101416]/85 p-1 backdrop-blur-sm" role="group" aria-label="Preset sudut pandang model">
                {cameraViews.map((view) => (
                  <button key={view.label} type="button" onClick={() => setView(view.orbit, view.label)} aria-label={"Camera angle " + view.label.toLowerCase()} aria-pressed={activeCameraView === view.label} className={`pc-model-view-preset min-h-11 px-3 text-[9px] font-semibold tracking-[.08em] transition ${activeCameraView === view.label ? "bg-[#C5A66A] text-[#101416]" : "text-white hover:bg-white/10"}`}>
                    {view.label}
                  </button>
                ))}
              </div>
              <div className="flex gap-1 border border-white/15 bg-[#101416]/85 p-1 backdrop-blur-sm" role="group" aria-label="Zoom model">
                <button type="button" onClick={() => changeZoom(-1)} aria-label="Zoom out" className="h-11 w-11 text-lg text-white transition hover:bg-white/10">−</button>
                <button type="button" onClick={() => changeZoom(1)} aria-label="Zoom in" className="h-11 w-11 text-lg text-white transition hover:bg-white/10">+</button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Kontrol tambahan model">
              <button type="button" onClick={() => { setView(cameraViews[0].orbit, cameraViews[0].label); setAutoRotate(false); if (modelViewerRef.current) modelViewerRef.current.autoRotate = false; }} className="pc-model-control">RESET VIEW</button>
              <button type="button" onClick={() => { const next = !autoRotate; setAutoRotate(next); if (modelViewerRef.current) modelViewerRef.current.autoRotate = next; }} aria-pressed={autoRotate} className={`pc-model-control ${autoRotate ? "pc-model-control--active" : ""}`}>{autoRotate ? "PAUSE ROTATION" : "AUTO ROTATE"}</button>
              <button type="button" onClick={() => { const root = studioRef.current; if (!root) return; if (document.fullscreenElement === root) void document.exitFullscreen(); else if (root.requestFullscreen) void root.requestFullscreen(); }} aria-label={isFullscreen ? "Exit fullscreen" : "View 3D studio fullscreen"} aria-pressed={isFullscreen} className="pc-model-control">{isFullscreen ? "KELUAR FULLSCREEN" : "FULLSCREEN"}</button>
              {supportsAR && <button type="button" onClick={() => { void modelViewerRef.current?.activateAR?.(); }} aria-label="Lihat kendaraan menggunakan augmented reality" className="pc-model-control pc-model-control--active">VIEW IN YOUR SPACE · AR</button>}
            </div>
            {availableAnimations.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border border-white/15 bg-[#101416]/85 p-2 backdrop-blur-sm">
                <label htmlFor="pc-model-animation" className="px-2 text-[9px] tracking-[.1em] text-white/70">MODEL ANIMATION</label>
                <select id="pc-model-animation" value={activeAnimation} onChange={(event) => { setActiveAnimation(event.target.value); if (modelViewerRef.current) modelViewerRef.current.animationName = event.target.value; setAnimationPlaying(false); }} className="min-h-10 min-w-0 flex-1 bg-[#252D30] px-3 text-xs text-white">
                  {availableAnimations.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
                <button type="button" onClick={() => { const viewer = modelViewerRef.current; if (!viewer) return; if (animationPlaying) viewer.pause?.(); else viewer.play?.(); setAnimationPlaying(!animationPlaying); }} aria-pressed={animationPlaying} className="min-h-11 border border-[#C5A66A] px-4 text-[9px] font-semibold tracking-[.1em] text-[#E7D5AE] hover:bg-[#C5A66A] hover:text-[#101416]">
                  {animationPlaying ? "PAUSE ANIMATION" : "PLAY ANIMATION"}
                </button>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1 text-[9px] tracking-[.08em] text-white/60">
              <p>Drag to orbit the vehicle · scroll or use + / − to zoom</p>
              <p className="text-white/40">SUDUT: {activeCameraView || "FREE VIEW"}</p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
