"use client";

import { createElement, useState } from "react";
import Script from "next/script";
import { useReducedMotion } from "motion/react";

type VehicleModelViewerProps = {
  modelUrl?: string | null;
  imageUrl: string;
  alt: string;
};

export default function VehicleModelViewer({
  modelUrl,
  imageUrl,
  alt,
}: VehicleModelViewerProps) {
  const [scriptReady, setScriptReady] = useState(false);
  const [scriptFailed, setScriptFailed] = useState(false);
  const reduceMotion = useReducedMotion();

  const fallbackImage = imageUrl ? (
    <img
      src={imageUrl}
      alt={alt}
      className="absolute inset-0 h-full w-full object-contain"
      loading="eager"
    />
  ) : (
    <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_50%_35%,#f9f7f1,#e5e2d9)] text-[9px] tracking-[.2em] text-[#858680]">
      PRESTIGE CROWN
    </div>
  );

  if (!modelUrl) {
    return (
      <div className="relative h-full min-h-[280px] w-full overflow-hidden bg-[#f1f0eb]">
        <img src={imageUrl} alt={alt} className="h-full w-full object-contain" />
        <span className="absolute bottom-4 left-4 border border-black/10 bg-white/85 px-3 py-2 text-[8px] font-semibold tracking-[.16em] text-[#555]">
          PHOTO GALLERY
        </span>
      </div>
    );
  }

  return (
    <div className="relative h-full min-h-[280px] w-full overflow-hidden bg-[#f1f0eb]">
      <Script
        src="https://ajax.googleapis.com/ajax/libs/model-viewer/4.4.0/model-viewer.min.js"
        type="module"
        strategy="lazyOnload"
        onReady={() => setScriptReady(true)}
        onError={() => setScriptFailed(true)}
      />
      {fallbackImage}
      {scriptReady && !scriptFailed
        ? createElement("model-viewer", {
            src: modelUrl,
            poster: imageUrl || undefined,
            alt,
            "camera-controls": "true",
            "auto-rotate": reduceMotion ? undefined : "true",
            "interaction-prompt": "auto",
            "shadow-intensity": "0.65",
            "exposure": "0.95",
            "environment-image": "neutral",
            "loading": "eager",
            "reveal": "auto",
            style: {
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              background: "transparent",
            },
          })
        : (
          <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 border border-white/70 bg-white/85 px-3 py-2 backdrop-blur">
            <span className="text-[8px] font-semibold tracking-[.14em] text-[#555]">
              {scriptFailed ? "3D VIEW UNAVAILABLE" : "PREPARING 3D MODEL"}
            </span>
            {!scriptFailed && <span className="pc-skeleton pc-skeleton--light h-2 w-16" />}
          </div>
        )}
      <span className="absolute left-4 top-4 border border-black/10 bg-white/85 px-3 py-2 text-[8px] font-semibold tracking-[.16em] text-[#555]">
        INTERACTIVE 3D MODEL
      </span>
    </div>
  );
}
