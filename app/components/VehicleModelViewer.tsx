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
  "carrara white": [0.9, 0.9, 0.87, 1],
  "jet black": [0.035, 0.04, 0.045, 1],
  "guards red": [0.65, 0.08, 0.07, 1],
  "racing blue": [0.05, 0.18, 0.45, 1],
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
  { label: "Front 3/4", orbit: "35deg 75deg 110%" },
  { label: "Side", orbit: "90deg 75deg 110%" },
  { label: "Rear 3/4", orbit: "145deg 75deg 110%" },
  { label: "Top", orbit: "0deg 28deg 120%" },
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
  const [supportedMaterials, setSupportedMaterials] = useState({
    paint: false,
    wheel: false,
    interior: false,
  });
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
      if (cameraEvent.detail?.source === "user") setActiveCameraView("Free view");
    };

    viewer.addEventListener("camera-change", syncCameraStatus);
    return () => viewer.removeEventListener("camera-change", syncCameraStatus);
  }, [modelLoaded]);

  useEffect(() => {
    if (!modelLoaded) return;
    const materials = modelViewerRef.current?.model?.materials;
    if (!materials?.length) return;

    const paint = (configuration?.paint || selectedPaint).toLowerCase();
    const wheel = (configuration?.wheel || selectedWheel).toLowerCase();
    const interior = (configuration?.interior || selectedInterior).toLowerCase();

    for (const material of materials) {
      const name = material.name?.toLowerCase() || "";
      let factor: [number, number, number, number] | undefined;
      if (/body|paint|exterior|carros/.test(name)) factor = paintFactors[paint];
      else if (/wheel|rim/.test(name)) factor = wheelFactors[wheel];
      else if (/interior|seat|dashboard|trim/.test(name)) factor = interiorFactors[interior];
      if (factor) material.pbrMetallicRoughness?.setBaseColorFactor?.(factor);
    }
  }, [
    configuration?.paint,
    configuration?.wheel,
    configuration?.interior,
    selectedPaint,
    selectedWheel,
    selectedInterior,
    modelLoaded,
  ]);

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
    const materialNames = materials.map((m) => m.name?.toLowerCase() || "").join(" ");
    setSupportedMaterials({
      paint: /body|paint|exterior|carros/.test(materialNames),
      wheel: /wheel|rim/.test(materialNames),
      interior: /interior|seat|dashboard|trim/.test(materialNames),
    });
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
      <div className="relative flex h-full min-h-[280px] w-full items-center justify-center overflow-hidden bg-[#11161C]">
        {imageUrl ? (
          <img src={imageUrl} alt={alt} className="h-full w-full object-contain" />
        ) : (
          <span className="text-sm text-[#B5BEC7]">3D reference unavailable</span>
        )}
        <span className="absolute bottom-4 left-4 rounded-[2px] border border-white/20 bg-[#11161C]/90 px-3 py-1.5 text-xs font-medium text-[#F7F7F4]">
          Photo view
        </span>
      </div>
    );
  }

  const showFallback = scriptFailed || modelFailed;

  return (
    <div
      ref={studioRef}
      className="pc-model-studio relative h-full min-h-[300px] w-full overflow-hidden text-[#F7F7F4]"
    >
      <Script
        src="https://ajax.googleapis.com/ajax/libs/model-viewer/4.4.0/model-viewer.min.js"
        type="module"
        strategy="lazyOnload"
        onReady={() => setScriptReady(true)}
        onError={() => setScriptFailed(true)}
      />

      {showFallback && (
        <div
          role="status"
          aria-live="polite"
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-[#11161C] p-5 text-center"
        >
          {imageUrl ? (
            <img src={imageUrl} alt={alt} className="h-full min-h-0 w-full object-contain" />
          ) : (
            <div className="flex min-h-48 w-full flex-col items-center justify-center rounded-[4px] border border-white/15 px-5">
              <span className="text-xs font-semibold text-[#82AEEB]">Prestige Crown</span>
              <span className="mt-2 text-sm text-[#B5BEC7]">Vehicle preview is unavailable.</span>
            </div>
          )}
          <span className="shrink-0 rounded-[2px] border border-white/20 bg-[#1A2129] px-3 py-1.5 text-xs font-medium text-[#F7F7F4]">
            Photo fallback · 3D reference could not be loaded
          </span>
        </div>
      )}

      {scriptReady && !scriptFailed
        ? createElement("model-viewer", {
            ref: modelViewerRef,
            src: modelUrl,
            alt,
            "camera-controls": "true",
            "interpolation-decay": "80",
            ar: true,
            "ar-modes": "webxr scene-viewer",
            "auto-rotate": autoRotate,
            "interaction-prompt": "none",
            "shadow-intensity": "1.1",
            "shadow-softness": "0.85",
            exposure: "1.1",
            "environment-image":
              "https://modelviewer.dev/shared-assets/environments/aircraft_workshop_01_1k.hdr",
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
        <div
          role="status"
          aria-live="polite"
          className="absolute inset-x-4 bottom-4 z-10 rounded-[4px] border border-white/15 bg-[#11161C]/90 px-4 py-3 sm:inset-x-6 sm:bottom-6"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[#F7F7F4]">
              {scriptFailed ? "3D viewer unavailable" : "Loading illustrative 3D model"}
            </span>
            {!scriptFailed && (
              <span className="pc-mono text-xs text-[#82AEEB]">{loadingProgress}%</span>
            )}
          </div>
          {!scriptFailed && (
            <div
              className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/15"
              role="progressbar"
              aria-label="3D model loading progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={loadingProgress}
            >
              <div
                className="h-full bg-[#82AEEB] transition-[width] duration-200"
                style={{ width: `${loadingProgress}%` }}
              />
            </div>
          )}
          <p className="mt-2 text-xs text-[#B5BEC7]">
            {scriptFailed
              ? "Use the photo gallery to inspect the vehicle."
              : "Illustrative 3D reference · actual photographs remain primary evidence."}
          </p>
        </div>
      )}

      {modelLoaded && !modelFailed && (
        <>
          <div
            className="absolute left-4 top-4 z-10 flex items-center gap-2 rounded-[2px] border border-white/15 bg-[#11161C]/85 px-3 py-1.5 text-xs font-medium text-[#F7F7F4]"
            role="status"
            aria-live="polite"
          >
            <span className="h-2 w-2 rounded-full bg-[#1E6B4B]" aria-hidden="true" />
            <span>3D ready</span>
            <span className="text-white/30" aria-hidden="true">
              |
            </span>
            <span className="text-[#B5BEC7]">{activeCameraView || "Free view"}</span>
          </div>

          <div className="absolute inset-x-3 bottom-3 z-10 flex flex-col gap-2 sm:inset-x-5 sm:bottom-5">
            {(supportedMaterials.paint ||
              supportedMaterials.wheel ||
              supportedMaterials.interior) && (
              <div className="self-start">
                <button
                  type="button"
                  onClick={() => setMaterialsPanelOpen((open) => !open)}
                  aria-expanded={materialsPanelOpen}
                  aria-controls="pc-model-material-options"
                  className="min-h-11 rounded-[2px] border border-white/20 bg-[#11161C]/90 px-4 text-xs font-semibold text-[#F7F7F4] transition-colors hover:border-[#82AEEB]"
                >
                  {materialsPanelOpen ? "Hide materials" : "Preview materials"}
                </button>
                {materialsPanelOpen && (
                  <div
                    id="pc-model-material-options"
                    className="mt-2 grid max-w-full gap-3 rounded-[4px] border border-white/15 bg-[#11161C]/95 p-4 sm:grid-cols-3"
                  >
                    {supportedMaterials.paint && (
                      <fieldset>
                        <legend className="mb-2 text-xs font-medium text-[#B5BEC7]">
                          Exterior finish
                        </legend>
                        <div className="flex flex-wrap gap-2">
                          {Object.keys(paintFactors).map((paint) => (
                            <button
                              key={paint}
                              type="button"
                              onClick={() => setSelectedPaint(paint)}
                              aria-label={paint}
                              aria-pressed={selectedPaint === paint}
                              title={paint}
                              className={`h-8 w-8 rounded-full border-2 transition ${
                                selectedPaint === paint
                                  ? "border-[#82AEEB] ring-2 ring-[#82AEEB]/35"
                                  : "border-white/30"
                              }`}
                              style={{
                                background:
                                  (
                                    {
                                      "carrara white": "#e2dfd5",
                                      "jet black": "#17191b",
                                      "guards red": "#a51e22",
                                      "racing blue": "#123b82",
                                      "crown gold": "#9e7130",
                                    } as Record<string, string>
                                  )[paint],
                              }}
                            />
                          ))}
                        </div>
                      </fieldset>
                    )}
                    {supportedMaterials.wheel && (
                      <fieldset>
                        <legend className="mb-2 text-xs font-medium text-[#B5BEC7]">
                          Wheel finish
                        </legend>
                        <div className="flex flex-wrap gap-1.5">
                          {Object.keys(wheelFactors).map((wheel) => (
                            <button
                              key={wheel}
                              type="button"
                              onClick={() => setSelectedWheel(wheel)}
                              aria-pressed={selectedWheel === wheel}
                              className={`min-h-10 rounded-[2px] border px-2.5 text-xs capitalize ${
                                selectedWheel === wheel
                                  ? "border-[#82AEEB] bg-[#1C3D6E] text-[#F7F7F4]"
                                  : "border-white/20 text-[#F7F7F4]"
                              }`}
                            >
                              {wheel}
                            </button>
                          ))}
                        </div>
                      </fieldset>
                    )}
                    {supportedMaterials.interior && (
                      <fieldset>
                        <legend className="mb-2 text-xs font-medium text-[#B5BEC7]">
                          Interior trim
                        </legend>
                        <div className="flex flex-wrap gap-1.5">
                          {Object.keys(interiorFactors).map((interior) => (
                            <button
                              key={interior}
                              type="button"
                              onClick={() => setSelectedInterior(interior)}
                              aria-pressed={selectedInterior === interior}
                              className={`min-h-10 rounded-[2px] border px-2.5 text-xs capitalize ${
                                selectedInterior === interior
                                  ? "border-[#82AEEB] bg-[#1C3D6E] text-[#F7F7F4]"
                                  : "border-white/20 text-[#F7F7F4]"
                              }`}
                            >
                              {interior}
                            </button>
                          ))}
                        </div>
                      </fieldset>
                    )}
                    <p className="text-xs leading-5 text-[#B5BEC7] sm:col-span-3">
                      Illustrative material preview on the 3D model only; not a confirmation of
                      factory paint or specification.
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className="flex flex-wrap gap-1 rounded-[2px] border border-white/15 bg-[#11161C]/90 p-1"
                role="group"
                aria-label="Camera angle presets"
              >
                {cameraViews.map((view) => (
                  <button
                    key={view.label}
                    type="button"
                    onClick={() => setView(view.orbit, view.label)}
                    aria-label={`Camera angle ${view.label}`}
                    aria-pressed={activeCameraView === view.label}
                    className={`min-h-11 rounded-[2px] px-3 text-xs font-semibold transition-colors ${
                      activeCameraView === view.label
                        ? "bg-[#1C3D6E] text-[#F7F7F4]"
                        : "text-[#F7F7F4] hover:bg-white/10"
                    }`}
                  >
                    {view.label}
                  </button>
                ))}
              </div>
              <div
                className="flex gap-1 rounded-[2px] border border-white/15 bg-[#11161C]/90 p-1"
                role="group"
                aria-label="Model zoom"
              >
                <button
                  type="button"
                  onClick={() => changeZoom(-1)}
                  aria-label="Zoom out"
                  className="h-11 w-11 rounded-[2px] text-base font-semibold text-[#F7F7F4] transition-colors hover:bg-white/10"
                >
                  −
                </button>
                <button
                  type="button"
                  onClick={() => changeZoom(1)}
                  aria-label="Zoom in"
                  className="h-11 w-11 rounded-[2px] text-base font-semibold text-[#F7F7F4] transition-colors hover:bg-white/10"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Additional 3D controls">
              <button
                type="button"
                onClick={() => {
                  setView(cameraViews[0].orbit, cameraViews[0].label);
                  setAutoRotate(false);
                  if (modelViewerRef.current) modelViewerRef.current.autoRotate = false;
                }}
                className="min-h-11 rounded-[2px] border border-white/20 bg-[#11161C]/90 px-3.5 text-xs font-semibold text-[#F7F7F4] hover:border-[#82AEEB]"
              >
                Reset view
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !autoRotate;
                  setAutoRotate(next);
                  if (modelViewerRef.current) modelViewerRef.current.autoRotate = next;
                }}
                aria-pressed={autoRotate}
                className={`min-h-11 rounded-[2px] border px-3.5 text-xs font-semibold transition-colors ${
                  autoRotate
                    ? "border-[#82AEEB] bg-[#1C3D6E] text-[#F7F7F4]"
                    : "border-white/20 bg-[#11161C]/90 text-[#F7F7F4] hover:border-[#82AEEB]"
                }`}
              >
                {autoRotate ? "Pause rotation" : "Auto-rotate"}
              </button>
              <button
                type="button"
                onClick={() => {
                  const root = studioRef.current;
                  if (!root) return;
                  if (document.fullscreenElement === root) void document.exitFullscreen();
                  else if (root.requestFullscreen) void root.requestFullscreen();
                }}
                aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                aria-pressed={isFullscreen}
                className="min-h-11 rounded-[2px] border border-white/20 bg-[#11161C]/90 px-3.5 text-xs font-semibold text-[#F7F7F4] hover:border-[#82AEEB]"
              >
                {isFullscreen ? "Exit fullscreen" : "Fullscreen"}
              </button>
              {supportsAR && (
                <button
                  type="button"
                  onClick={() => {
                    void modelViewerRef.current?.activateAR?.();
                  }}
                  aria-label="View vehicle in augmented reality"
                  className="min-h-11 rounded-[2px] border border-[#82AEEB] bg-[#1C3D6E] px-3.5 text-xs font-semibold text-[#F7F7F4]"
                >
                  View in AR
                </button>
              )}
            </div>

            {availableAnimations.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 rounded-[2px] border border-white/15 bg-[#11161C]/90 p-2">
                <label htmlFor="pc-model-animation" className="px-2 text-xs font-medium text-[#B5BEC7]">
                  Animation
                </label>
                <select
                  id="pc-model-animation"
                  value={activeAnimation}
                  onChange={(event) => {
                    setActiveAnimation(event.target.value);
                    if (modelViewerRef.current)
                      modelViewerRef.current.animationName = event.target.value;
                    setAnimationPlaying(false);
                  }}
                  className="min-h-11 min-w-0 flex-1 rounded-[2px] border border-white/15 bg-[#1A2129] px-3 text-xs text-[#F7F7F4]"
                >
                  {availableAnimations.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const viewer = modelViewerRef.current;
                    if (!viewer) return;
                    if (animationPlaying) viewer.pause?.();
                    else viewer.play?.();
                    setAnimationPlaying(!animationPlaying);
                  }}
                  aria-pressed={animationPlaying}
                  className="min-h-11 rounded-[2px] bg-[#1C3D6E] px-4 text-xs font-semibold text-[#F7F7F4] hover:bg-[#152F56]"
                >
                  {animationPlaying ? "Pause" : "Play"}
                </button>
              </div>
            )}

            <p className="px-1 text-xs text-[#B5BEC7]">
              Drag to orbit · use + / − to zoom · illustrative 3D reference alongside real photos.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
