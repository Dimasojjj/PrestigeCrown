"use client";

import { createElement, useEffect, useState } from "react";
import Script from "next/script";

type VehicleModelViewerProps = {
  modelUrl?: string | null;
  imageUrl: string;
  alt: string;
};

const cameraViews = [
  { label: "FRONT", orbit: "0deg 75deg 105%" },
  { label: "SIDE", orbit: "90deg 75deg 105%" },
  { label: "REAR", orbit: "180deg 75deg 105%" },
  { label: "RESET", orbit: "45deg 75deg 105%" },
] as const;

export default function VehicleModelViewer({
  modelUrl,
  imageUrl,
  alt,
}: VehicleModelViewerProps) {
  const [scriptReady, setScriptReady] = useState(false);
  const [scriptFailed, setScriptFailed] = useState(false);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [modelFailed, setModelFailed] = useState(false);
  const [cameraOrbit, setCameraOrbit] = useState<string>("45deg 75deg 105%");

  useEffect(() => {
    setModelLoaded(false);
    setModelFailed(false);
    setCameraOrbit("45deg 75deg 105%");
  }, [modelUrl]);

  if (!modelUrl) {
    return (
      <div className="relative h-full min-h-[280px] w-full overflow-hidden bg-[#E8E3D7]">
        {imageUrl ? (
          <img src={imageUrl} alt={alt} className="h-full w-full object-contain" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-[#F5F2E9] text-[9px] tracking-[.2em] text-[#68716B]">
            PRESTIGE CROWN
          </div>
        )}
        <span className="absolute bottom-4 left-4 border border-[#202723]/15 bg-white/85 px-3 py-2 text-[8px] font-semibold tracking-[.16em] text-[#424A45]">
          PHOTO VIEW
        </span>
      </div>
    );
  }

  const showFallback = scriptFailed || modelFailed;
  const statusLabel = scriptFailed
    ? "3D VIEWER COULD NOT START"
    : modelFailed
      ? "MODEL COULD NOT LOAD — PHOTO SHOWN"
      : modelLoaded
        ? "DRAG TO EXPLORE · PINCH TO ZOOM"
        : "PREPARING 3D MODEL";

  return (
    <div className="relative h-full min-h-[280px] w-full overflow-hidden bg-[#E8E3D7]">
      <Script
        src="https://ajax.googleapis.com/ajax/libs/model-viewer/4.4.0/model-viewer.min.js"
        type="module"
        strategy="lazyOnload"
        onReady={() => setScriptReady(true)}
        onError={() => setScriptFailed(true)}
      />

      {imageUrl ? (
        <img
          src={imageUrl}
          alt={alt}
          className="absolute inset-0 h-full w-full object-contain"
          loading="eager"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-[#F5F2E9] text-[9px] tracking-[.2em] text-[#68716B]">
          PRESTIGE CROWN
        </div>
      )}

      {scriptReady && !scriptFailed
        ? createElement("model-viewer", {
            src: modelUrl,
            poster: imageUrl || undefined,
            alt,
            "camera-controls": "true",
            "interaction-prompt": "auto",
            "shadow-intensity": "0.65",
            exposure: "0.95",
            "environment-image": "neutral",
            loading: "eager",
            reveal: "auto",
            "camera-orbit": cameraOrbit,
            "min-camera-orbit": "auto 15deg 70%",
            "max-camera-orbit": "auto 150deg 180%",
            style: {
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              background: "transparent",
              touchAction: "pan-y",
              opacity: showFallback ? 0 : 1,
            },
            onLoad: () => {
              setModelLoaded(true);
              setModelFailed(false);
            },
            onError: () => {
              setModelFailed(true);
              setModelLoaded(false);
            },
          })
        : null}

      {!modelLoaded && (
        <div className="absolute inset-x-4 bottom-4 z-10 flex items-center justify-between gap-3 border border-white/70 bg-white/90 px-3 py-2.5 backdrop-blur">
          <span className="text-[8px] font-semibold tracking-[.13em] text-[#424A45]">
            {statusLabel}
          </span>
          {!showFallback && <span className="pc-skeleton pc-skeleton--light h-2 w-14 shrink-0" />}
        </div>
      )}

      {modelLoaded && !modelFailed && (
        <div
          className="absolute bottom-4 right-4 z-10 flex max-w-[calc(100%-2rem)] flex-wrap justify-end gap-1 border border-white/60 bg-white/90 p-1 backdrop-blur"
          role="group"
          aria-label="3D camera viewpoints"
        >
          {cameraViews.map((view) => (
            <button
              key={view.label}
              type="button"
              onClick={() => setCameraOrbit(view.orbit)}
              aria-pressed={cameraOrbit === view.orbit}
              className={`min-h-8 px-2 text-[7px] font-semibold tracking-[.1em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#A64F3D] ${
                cameraOrbit === view.orbit
                  ? "bg-[#171C19] text-white"
                  : "text-[#424A45] hover:bg-[#E8E3D7]"
              }`}
            >
              {view.label}
            </button>
          ))}
        </div>
      )}

      <span className="absolute left-4 top-4 z-10 border border-[#202723]/15 bg-white/85 px-3 py-2 text-[8px] font-semibold tracking-[.16em] text-[#424A45]">
        INTERACTIVE 3D
      </span>
    </div>
  );
}
