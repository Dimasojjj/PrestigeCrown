"use client";

import { createElement, useState } from "react";
import Script from "next/script";

type GltfNode = {
  name?: string;
  mesh?: number;
  children?: number[];
};

type GltfDocument = {
  nodes?: GltfNode[];
  meshes?: Array<{ name?: string }>;
};

type ModelViewerElement = HTMLElement & {
  originalGltfJson?: GltfDocument | null;
};

const MODEL_URL = "https://tevy.dev/models/supercar/v2/lod0.glb";
const EXPECTED_PARTS = [
  "wheel_FL", "wheel_FR", "wheel_RL", "wheel_RR",
  "steer_FL", "steer_FR", "steering_wheel",
  "door_L", "door_R", "bonnet", "boot", "wing",
];

export default function ThreeDLabPage() {
  const [scriptReady, setScriptReady] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [modelFailed, setModelFailed] = useState(false);
  const [nodes, setNodes] = useState<GltfNode[]>([]);
  const [meshNames, setMeshNames] = useState<string[]>([]);

  const handleModelLoad = (event: Event) => {
    const viewer = event.currentTarget as ModelViewerElement;
    const document = viewer.originalGltfJson;
    setNodes(document?.nodes || []);
    setMeshNames((document?.meshes || []).map((mesh) => mesh.name || "Unnamed mesh"));
    setModelReady(true);
    setModelFailed(false);
  };

  const namedNodes = nodes.filter((node) => Boolean(node.name));
  const foundParts = EXPECTED_PARTS.filter((part) =>
    namedNodes.some((node) => node.name?.toLowerCase().includes(part.toLowerCase())),
  );

  return (
    <main className="min-h-screen bg-[#101416] px-4 py-8 text-[#F3F0E8] sm:px-8 lg:px-12">
      <Script
        src="https://ajax.googleapis.com/ajax/libs/model-viewer/4.4.0/model-viewer.min.js"
        type="module"
        strategy="afterInteractive"
        onReady={() => {
          const ModelViewer = customElements.get("model-viewer") as
            | (CustomElementConstructor & { meshoptDecoderLocation?: string })
            | undefined;

          if (!ModelViewer) {
            setModelFailed(true);
            return;
          }

          // The selected GLB uses EXT_meshopt_compression. Configure its decoder
          // before rendering the first <model-viewer> element.
          ModelViewer.meshoptDecoderLocation =
            "https://cdn.jsdelivr.net/npm/meshoptimizer/meshopt_decoder.js";
          setScriptReady(true);
        }}
        onError={() => setModelFailed(true)}
      />

      <div className="mx-auto max-w-[1440px]">
        <a href="/" className="text-[10px] tracking-[.18em] text-[#D7B76A] hover:text-white">
          ← BACK TO PRESTIGE CROWN
        </a>

        <header className="mt-8 max-w-3xl">
          <p className="text-[10px] font-semibold tracking-[.24em] text-[#D7B76A]">
            PRESTIGE CROWN / 3D WORKSHOP
          </p>
          <h1 className="mt-4 text-4xl font-light tracking-[-.05em] sm:text-6xl">
            Mechanical <span className="italic text-[#D7B76A]">study.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/60">
            A technical preview to inspect the model structure before building a scroll-controlled
            assembly sequence. The production homepage is not changed by this test page.
          </p>
        </header>

        <section className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(300px,.5fr)]">
          <div className="relative min-h-[380px] overflow-hidden border border-white/10 bg-[#171D20] sm:min-h-[560px]">
            {scriptReady
              ? createElement("model-viewer", {
                  src: MODEL_URL,
                  alt: "Generic mid-engine supercar with glass engine cover",
                  "camera-controls": true,
                  "touch-action": "pan-y",
                  "shadow-intensity": "1.1",
                  "shadow-softness": "0.9",
                  exposure: "1.05",
                  "environment-image": "https://modelviewer.dev/shared-assets/environments/aircraft_workshop_01_1k.hdr",
                  "camera-orbit": "35deg 72deg 105%",
                  "min-camera-orbit": "auto 15deg 65%",
                  "max-camera-orbit": "auto 150deg 180%",
                  "interaction-prompt": "auto",
                  loading: "eager",
                  style: {
                    width: "100%",
                    height: "100%",
                    minHeight: "380px",
                    background: "radial-gradient(ellipse at 50% 42%, #30383a 0%, #171d20 68%)",
                    "--poster-color": "#171d20",
                  },
                  onLoad: handleModelLoad,
                  onError: () => setModelFailed(true),
                })
              : null}

            {!modelReady && !modelFailed && (
              <div className="pointer-events-none absolute inset-x-4 bottom-4 border border-white/10 bg-[#101416]/90 px-4 py-3 text-xs text-white/70">
                Loading 3D model…
              </div>
            )}
            {modelFailed && (
              <div className="absolute inset-0 flex items-center justify-center p-8 text-center text-sm text-white/70">
                The external 3D model could not be loaded. Check the connection and try again.
              </div>
            )}
            <span className="absolute left-4 top-4 border border-[#D7B76A]/40 bg-[#101416]/80 px-3 py-2 text-[9px] tracking-[.16em] text-[#D7B76A]">
              INTERACTIVE MODEL · CC0 1.0
            </span>
          </div>

          <aside className="border border-white/10 bg-[#151a1c] p-5 sm:p-6">
            <p className="text-[9px] tracking-[.2em] text-[#D7B76A]">MODEL INSPECTION</p>
            <h2 className="mt-3 text-xl font-medium">Scene structure</h2>
            <p className="mt-2 text-xs leading-6 text-white/55">
              The model file is inspected after it loads. This tells us which objects are actually
              separate nodes, rather than guessing from the preview image.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="border border-white/10 p-3">
                <p className="text-[9px] tracking-[.12em] text-white/45">NODES</p>
                <p className="mt-1 text-2xl tabular-nums">{modelReady ? nodes.length : "—"}</p>
              </div>
              <div className="border border-white/10 p-3">
                <p className="text-[9px] tracking-[.12em] text-white/45">MESHES</p>
                <p className="mt-1 text-2xl tabular-nums">{modelReady ? meshNames.length : "—"}</p>
              </div>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-xs font-semibold tracking-[.1em]">EXPECTED MOVING PARTS</h3>
                <span className="text-[10px] tabular-nums text-[#D7B76A]">
                  {modelReady ? foundParts.length + "/" + EXPECTED_PARTS.length : "Checking"}
                </span>
              </div>
              <ul className="mt-3 space-y-2">
                {EXPECTED_PARTS.map((part) => {
                  const found = namedNodes.some((node) =>
                    node.name?.toLowerCase().includes(part.toLowerCase()),
                  );
                  return (
                    <li key={part} className="flex items-center justify-between border-b border-white/[.07] pb-2 text-xs">
                      <span className="font-mono text-white/70">{part}</span>
                      <span className={modelReady ? (found ? "text-[#D7B76A]" : "text-white/30") : "text-white/30"}>
                        {modelReady ? (found ? "FOUND" : "NOT FOUND") : "—"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        </section>

        <section className="mt-6 border border-white/10 bg-[#151a1c] p-5 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[9px] tracking-[.2em] text-[#D7B76A]">RAW GLTF HIERARCHY</p>
              <h2 className="mt-2 text-lg font-medium">Named scene nodes</h2>
            </div>
            <p className="text-[10px] text-white/40">
              {modelReady ? namedNodes.length + " named nodes detected" : "Waiting for model"}
            </p>
          </div>
          {modelReady ? (
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {namedNodes.map((node, index) => (
                <div key={(node.name || "node") + "-" + index} className="border border-white/[.08] px-3 py-2">
                  <p className="truncate font-mono text-[11px] text-white/75">{node.name}</p>
                  <p className="mt-1 text-[9px] text-white/35">
                    {node.mesh === undefined ? "Transform node" : "Mesh index " + node.mesh}
                    {node.children?.length ? " · " + node.children.length + " children" : ""}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-xs text-white/45">Node data will appear when the model finishes loading.</p>
          )}
        </section>

        <footer className="mt-8 border-t border-white/10 pt-5 text-[10px] leading-6 text-white/40">
          Asset: Mid-Engine Supercar by tevy · CC0 1.0 · Pinned version v2 ·
          <a className="ml-1 text-[#D7B76A] underline underline-offset-4" href="https://tevy.dev/models/supercar" target="_blank" rel="noreferrer">
            Asset details
          </a>
          <p className="mt-1">This workshop is an isolated technical test. No customer, admin, auction, or inventory flow is modified.</p>
        </footer>
      </div>
    </main>
  );
}
