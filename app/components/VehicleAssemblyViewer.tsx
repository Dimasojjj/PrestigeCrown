"use client";

import { createElement, useEffect, useRef, useState } from "react";
import Script from "next/script";

type AssemblyModelElement = HTMLElement & {
  availableAnimations?: string[];
  animationName?: string;
  paused?: boolean;
  play?: () => void;
  pause?: () => void;
};

type VehicleAssemblyViewerProps = {
  modelUrl: string;
  imageUrl?: string;
  vehicleName: string;
  animationLabel?: string;
};

export default function VehicleAssemblyViewer({
  modelUrl,
  imageUrl,
  vehicleName,
  animationLabel = "ASSEMBLY SEQUENCE",
}: VehicleAssemblyViewerProps) {
  const viewerRef = useRef<AssemblyModelElement | null>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [scriptFailed, setScriptFailed] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [modelFailed, setModelFailed] = useState(false);
  const [animations, setAnimations] = useState<string[]>([]);
  const [activeAnimation, setActiveAnimation] = useState("");
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setModelReady(false);
    setModelFailed(false);
    setAnimations([]);
    setActiveAnimation("");
    setPlaying(false);
  }, [modelUrl]);

  const handleLoad = () => {
    const viewer = viewerRef.current;
    const available = viewer?.availableAnimations ?? [];
    setAnimations(available);
    setActiveAnimation(available[0] ?? "");
    setModelReady(true);
    setModelFailed(false);

    if (available[0] && viewer) {
      viewer.animationName = available[0];
      viewer.pause?.();
    }
  };

  const selectAnimation = (name: string) => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    viewer.pause?.();
    viewer.animationName = name;
    setActiveAnimation(name);
    setPlaying(false);
  };

  const togglePlayback = () => {
    const viewer = viewerRef.current;
    if (!viewer || !activeAnimation) return;
    if (playing) {
      viewer.pause?.();
      setPlaying(false);
    } else {
      viewer.play?.();
      setPlaying(true);
    }
  };

  const failed = scriptFailed || modelFailed;

  return (
    <section className="relative isolate overflow-hidden bg-[#101416] text-white" aria-label={`${vehicleName} assembly viewer`}>
      <Script
        src="https://ajax.googleapis.com/ajax/libs/model-viewer/4.4.0/model-viewer.min.js"
        type="module"
        strategy="lazyOnload"
        onReady={() => setScriptReady(true)}
        onError={() => setScriptFailed(true)}
      />

      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute left-1/2 top-1/3 h-[42vw] w-[42vw] max-h-[520px] max-w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#C5A66A]/10 blur-[90px]" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#C5A66A]/50 to-transparent" />
      </div>

      <div className="relative grid min-h-[420px] lg:min-h-[620px] lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="relative min-h-[360px] overflow-hidden sm:min-h-[480px]">
          {imageUrl && (failed || !modelReady) ? (
            <img
              src={imageUrl}
              alt={`${vehicleName} reference view`}
              className="absolute inset-0 h-full w-full object-contain opacity-35"
              loading="lazy"
            />
          ) : null}

          {scriptReady && !failed
            ? createElement("model-viewer", {
                ref: viewerRef,
                src: modelUrl,
                alt: `${vehicleName} interactive 3D assembly model`,
                "camera-controls": true,
                "interaction-prompt": "none",
                "shadow-intensity": "1",
                exposure: "1",
                "environment-image": "https://modelviewer.dev/shared-assets/environments/aircraft_workshop_01_1k.hdr",
                loading: "lazy",
                reveal: "auto",
                style: {
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  background: "transparent",
                  "--poster-color": "transparent",
                },
                onLoad: handleLoad,
                onError: () => {
                  setModelFailed(true);
                  setModelReady(false);
                },
              })
            : null}

          {!modelReady && !failed ? (
            <div className="absolute inset-x-4 bottom-4 z-10 border border-white/15 bg-[#101416]/85 px-4 py-3 text-[9px] tracking-[.15em] text-white/75 backdrop-blur">
              {scriptReady ? "LOADING VEHICLE MODEL" : "PREPARING 3D VIEWER"}
            </div>
          ) : null}

          {failed ? (
            <div role="status" className="absolute inset-x-4 bottom-4 z-10 border border-white/15 bg-[#101416]/90 px-4 py-3 text-xs text-white/75">
              The interactive model is unavailable. The vehicle reference image remains available.
            </div>
          ) : null}

          <div className="absolute left-5 top-5 z-10">
            <p className="text-[8px] font-semibold tracking-[.24em] text-[#D8C49A]">PRESTIGE CROWN / ENGINEERING VIEW</p>
            <h3 className="mt-2 max-w-xl text-2xl font-light tracking-[-.04em] sm:text-4xl">{vehicleName}</h3>
          </div>
        </div>

        <aside className="relative z-10 flex flex-col justify-between border-t border-white/10 bg-[#171D20]/95 p-5 sm:p-7 lg:border-l lg:border-t-0">
          <div>
            <p className="text-[9px] font-semibold tracking-[.2em] text-[#D8C49A]">{animationLabel}</p>
            <h4 className="mt-3 text-xl font-light tracking-[-.03em]">Explore the assembly.</h4>
            <p className="mt-3 text-xs leading-6 text-white/55">
              Animation controls become available when the GLB asset contains an authored assembly animation. Separate meshes alone do not create an animation.
            </p>
          </div>

          <div className="mt-8">
            {modelReady && animations.length > 0 ? (
              <>
                <label htmlFor="pc-assembly-animation" className="text-[8px] font-semibold tracking-[.18em] text-white/45">AVAILABLE SEQUENCES</label>
                <select
                  id="pc-assembly-animation"
                  value={activeAnimation}
                  onChange={(event) => selectAnimation(event.target.value)}
                  className="mt-3 min-h-11 w-full border border-white/20 bg-[#101416] px-3 text-xs text-white outline-none focus:border-[#C5A66A]"
                >
                  {animations.map((animation) => (
                    <option key={animation} value={animation}>{animation}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={togglePlayback}
                  className="mt-3 flex min-h-12 w-full items-center justify-between border border-[#C5A66A] bg-[#C5A66A] px-4 text-[9px] font-bold tracking-[.16em] text-[#101416] transition hover:bg-[#D8C49A]"
                >
                  {playing ? "PAUSE SEQUENCE" : "PLAY SEQUENCE"}
                  <span aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span>
                </button>
              </>
            ) : (
              <div className="border border-white/12 px-4 py-4">
                <p className="text-[8px] font-semibold tracking-[.18em] text-[#D8C49A]">ASSET REQUIREMENT</p>
                <p className="mt-2 text-xs leading-6 text-white/55">
                  {modelReady
                    ? "This model has no embedded animation. A separately animated GLB is required for an automatic assembly sequence."
                    : "A compatible GLB vehicle asset is required before assembly controls can be enabled."}
                </p>
              </div>
            )}
            <p className="mt-4 text-[8px] leading-5 tracking-[.08em] text-white/35">
              COMPONENT EXPLODE AND SCROLL-SYNC CONTROLS REQUIRE A VERIFIED SEPARATE-MESH ASSET.
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
