"use client";

import { createElement, useState } from "react";
import Script from "next/script";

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

  const fallbackImage = imageUrl ? (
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
  );

  if (!modelUrl) {
    return (
      <div className="relative h-full min-h-[280px] w-full overflow-hidden bg-[#E8E3D7]">
        <img src={imageUrl} alt={alt} className="h-full w-full object-contain" />
        <span className="absolute bottom-4 left-4 border border-[#202723]/15 bg-white/85 px-3 py-2 text-[8px] font-semibold tracking-[.16em] text-[#424A45]">
          GALERI FOTO 2D
        </span>
      </div>
    );
  }

  return (
    <div className="relative h-full min-h-[280px] w-full overflow-hidden bg-[#E8E3D7]">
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
              touchAction: "pan-y",
            },
          })
        : (
          <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 border border-white/70 bg-white/85 px-3 py-2 backdrop-blur">
            <span className="text-[8px] font-semibold tracking-[.14em] text-[#424A45]">
              {scriptFailed ? "MODEL 3D TIDAK TERSEDIA" : "MENYIAPKAN MODEL 3D"}
            </span>
            {!scriptFailed && <span className="pc-skeleton pc-skeleton--light h-2 w-16" />}
          </div>
        )}
      <span className="absolute left-4 top-4 border border-[#202723]/15 bg-white/85 px-3 py-2 text-[8px] font-semibold tracking-[.16em] text-[#424A45]">
        MODEL 3D INTERAKTIF
      </span>
    </div>
  );
}
