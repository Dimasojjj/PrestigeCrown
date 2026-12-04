"use client";

import { createElement, useMemo, useState } from "react";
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

type Vector3DLike = {
  toString: () => string;
};

type ModelViewerElement = HTMLElement & {
  originalGltfJson?: GltfDocument | null;
  positionAndNormalFromPoint?: (
    x: number,
    y: number,
  ) => { position: Vector3DLike; normal: Vector3DLike } | null;
};

type PartDefinition = {
  id: string;
  label: string;
  description: string;
  hint: string;
};

type Annotation = {
  partId: string;
  position: string;
  normal: string;
};

const MODEL_URL = "https://tevy.dev/models/supercar/v2/lod0.glb";

const PARTS: PartDefinition[] = [
  { id: "wheel_FL", label: "Front left wheel", description: "Front-left wheel assembly. The model lists this as a separate moving component.", hint: "Front · Left" },
  { id: "wheel_FR", label: "Front right wheel", description: "Front-right wheel assembly. Select its visible position on the car to attach this callout.", hint: "Front · Right" },
  { id: "wheel_RL", label: "Rear left wheel", description: "Rear-left wheel assembly, listed separately in the model metadata.", hint: "Rear · Left" },
  { id: "wheel_RR", label: "Rear right wheel", description: "Rear-right wheel assembly, listed separately in the model metadata.", hint: "Rear · Right" },
  { id: "steer_FL", label: "Left steering link", description: "Left steering component. Its exact location should be confirmed from the model view.", hint: "Steering" },
  { id: "steer_FR", label: "Right steering link", description: "Right steering component. Its exact location should be confirmed from the model view.", hint: "Steering" },
  { id: "steering_wheel", label: "Steering wheel", description: "Driver steering wheel inside the cabin.", hint: "Interior" },
  { id: "door_L", label: "Left door", description: "Left-side door panel. The annotation is anchored to the point you select.", hint: "Body" },
  { id: "door_R", label: "Right door", description: "Right-side door panel. The annotation is anchored to the point you select.", hint: "Body" },
  { id: "bonnet", label: "Front bonnet", description: "Front bonnet panel.", hint: "Body" },
  { id: "boot", label: "Rear boot", description: "Rear boot panel.", hint: "Body" },
  { id: "wing", label: "Rear wing", description: "Rear aerodynamic wing.", hint: "Aerodynamics" },
];

export default function ThreeDLabPage() {
  const [scriptReady, setScriptReady] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [modelFailed, setModelFailed] = useState(false);
  const [nodes, setNodes] = useState<GltfNode[]>([]);
  const [meshNames, setMeshNames] = useState<string[]>([]);
  const [activePartId, setActivePartId] = useState(PARTS[0].id);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [placementMode, setPlacementMode] = useState(true);

  const namedNodes = useMemo(() => nodes.filter((node) => Boolean(node.name)), [nodes]);
  const foundParts = PARTS.filter((part) =>
    namedNodes.some((node) => node.name?.toLowerCase().includes(part.id.toLowerCase())),
  );
  const activePart = PARTS.find((part) => part.id === activePartId) ?? PARTS[0];
  const selectedPart = PARTS.find((part) => part.id === selectedPartId) ?? null;

  const handleModelLoad = (event: Event) => {
    const viewer = event.currentTarget as ModelViewerElement;
    const document = viewer.originalGltfJson;
    setNodes(document?.nodes || []);
    setMeshNames((document?.meshes || []).map((mesh) => mesh.name || "Unnamed mesh"));
    setModelReady(true);
    setModelFailed(false);
  };

  const handleModelClick = (event: React.MouseEvent<HTMLElement>) => {
    if (!placementMode || !modelReady) return;

    const viewer = event.currentTarget as ModelViewerElement;
    const getPoint = viewer.positionAndNormalFromPoint;
    if (!getPoint) return;

    const rect = viewer.getBoundingClientRect();
    const hit = getPoint(event.clientX - rect.left, event.clientY - rect.top);
    if (!hit) return;

    const nextAnnotation: Annotation = {
      partId: activePartId,
      position: hit.position.toString(),
      normal: hit.normal.toString(),
    };

    setAnnotations((current) => [
      ...current.filter((annotation) => annotation.partId !== activePartId),
      nextAnnotation,
    ]);
    setSelectedPartId(activePartId);
    setPlacementMode(false);
  };

  const viewerChildren = annotations.map((annotation) => {
    const part = PARTS.find((item) => item.id === annotation.partId);
    if (!part) return null;

    return createElement(
      "button",
      {
        key: annotation.partId,
        slot: `hotspot-${annotation.partId}`,
        type: "button",
        "data-position": annotation.position,
        "data-normal": annotation.normal,
        "aria-label": `Show information for ${part.label}`,
        onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
          event.stopPropagation();
          setSelectedPartId(annotation.partId);
          setActivePartId(annotation.partId);
          setPlacementMode(false);
        },
        className: "group pointer-events-auto flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 text-left",
      },
      createElement("span", {
        className: "h-3 w-3 shrink-0 rounded-full border-2 border-[#101416] bg-[#D7B76A] shadow-[0_0_0_4px_rgba(215,183,106,.2)]",
      }),
      createElement("span", {
        className: "h-px w-5 shrink-0 bg-[#D7B76A]/80",
      }),
      createElement(
        "span",
        {
          className: "w-[172px] border border-[#D7B76A]/45 bg-[#101416]/95 px-3 py-2 text-left shadow-xl backdrop-blur-sm transition-colors group-hover:border-[#D7B76A]",
        },
        createElement("span", { className: "block text-[10px] font-semibold leading-4 text-[#F3F0E8]" }, part.label),
        createElement("span", { className: "mt-1 block text-[9px] leading-4 text-white/55" }, part.description),
      ),
    );
  });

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

          ModelViewer.meshoptDecoderLocation =
            "https://cdn.jsdelivr.net/npm/meshoptimizer/meshopt_decoder.js";
          setScriptReady(true);
        }}
        onError={() => setModelFailed(true)}
      />

      <div className="mx-auto max-w-[1500px]">
        <a href="/" className="text-[10px] tracking-[.18em] text-[#D7B76A] hover:text-white">
          ← BACK TO PRESTIGE CROWN
        </a>

        <header className="mt-8 flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-3xl">
            <p className="text-[10px] font-semibold tracking-[.24em] text-[#D7B76A]">
              PRESTIGE CROWN / 3D WORKSHOP
            </p>
            <h1 className="mt-4 text-4xl font-light tracking-[-.05em] sm:text-6xl">
              Mechanical <span className="italic text-[#D7B76A]">scene.</span>
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-white/60">
              Place information pins directly on the vehicle. Each pin stays attached to its 3D
              position as you rotate or zoom the model.
            </p>
          </div>
          <div className="border border-white/10 px-4 py-3 text-right">
            <p className="text-[9px] tracking-[.18em] text-white/40">ANNOTATIONS PLACED</p>
            <p className="mt-1 text-2xl tabular-nums text-[#D7B76A]">{annotations.length}<span className="text-sm text-white/35"> / {PARTS.length}</span></p>
          </div>
        </header>

        <section className="mt-8 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0">
            <div className="relative overflow-hidden border border-white/10 bg-[#171D20]">
              {scriptReady
                ? createElement(
                    "model-viewer",
                    {
                      src: MODEL_URL,
                      alt: "Mid-engine supercar with glass engine cover",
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
                      onLoad: handleModelLoad,
                      onError: () => setModelFailed(true),
                      onClick: handleModelClick,
                      style: {
                        display: "block",
                        width: "100%",
                        height: "min(72vh, 760px)",
                        minHeight: "440px",
                        background: "radial-gradient(ellipse at 50% 42%, #30383a 0%, #171d20 68%)",
                        "--poster-color": "#171d20",
                        "--min-hotspot-opacity": "0.25",
                        "--max-hotspot-opacity": "1",
                      },
                    },
                    ...viewerChildren,
                  )
                : null}

              {!modelReady && !modelFailed && (
                <div className="pointer-events-none absolute inset-x-4 bottom-4 border border-white/10 bg-[#101416]/90 px-4 py-3 text-xs text-white/70">
                  Loading 3D vehicle scene…
                </div>
              )}
              {modelFailed && (
                <div className="absolute inset-0 flex items-center justify-center p-8 text-center text-sm text-white/70">
                  The external 3D model could not be loaded. Check the connection and try again.
                </div>
              )}
              <span className="pointer-events-none absolute left-4 top-4 border border-[#D7B76A]/40 bg-[#101416]/80 px-3 py-2 text-[9px] tracking-[.16em] text-[#D7B76A]">
                INTERACTIVE 3D SCENE · CC0 1.0
              </span>
              {modelReady && placementMode && (
                <div className="pointer-events-none absolute bottom-4 left-4 right-4 border border-[#D7B76A]/40 bg-[#101416]/90 px-4 py-3 text-xs text-white/80 backdrop-blur-sm">
                  <span className="font-semibold text-[#D7B76A]">PLACE {activePart.label.toUpperCase()}</span>
                  <span className="ml-2 text-white/55">Click the exact component on the vehicle to attach its label.</span>
                </div>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[10px] text-white/40">
              <span>Drag to rotate · Scroll or pinch to zoom</span>
              <span>Labels are anchored in model space</span>
            </div>
          </div>

          <aside className="border border-white/10 bg-[#151a1c] p-5 sm:p-6">
            <p className="text-[9px] tracking-[.2em] text-[#D7B76A]">SCENE ANNOTATIONS</p>
            <h2 className="mt-3 text-xl font-medium">Component information</h2>
            <p className="mt-2 text-xs leading-6 text-white/55">
              Choose a component, then click its actual location on the 3D vehicle. Its callout will
              follow that 3D point when the camera moves.
            </p>

            <div className="mt-5 border border-white/10 bg-[#101416] p-3">
              <p className="text-[9px] tracking-[.14em] text-white/40">SELECTED COMPONENT</p>
              <p className="mt-2 text-sm font-medium text-[#D7B76A]">{selectedPart?.label ?? activePart.label}</p>
              <p className="mt-2 text-xs leading-5 text-white/60">{selectedPart?.description ?? activePart.description}</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedPartId(null);
                  setPlacementMode(true);
                }}
                disabled={!modelReady}
                className="mt-3 w-full border border-[#D7B76A]/50 px-3 py-2 text-[10px] font-semibold tracking-[.12em] text-[#D7B76A] transition-colors hover:bg-[#D7B76A] hover:text-[#101416] disabled:opacity-40"
              >
                PLACE / REPOSITION PIN
              </button>
            </div>

            <div className="mt-5 flex items-center justify-between gap-2">
              <h3 className="text-[10px] font-semibold tracking-[.12em]">MODEL COMPONENTS</h3>
              <span className="text-[10px] tabular-nums text-white/40">{foundParts.length} names detected</span>
            </div>
            <div className="mt-3 max-h-[440px] space-y-1 overflow-y-auto pr-1">
              {PARTS.map((part) => {
                const placed = annotations.some((annotation) => annotation.partId === part.id);
                const detected = foundParts.some((item) => item.id === part.id);
                const active = activePartId === part.id;
                return (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => {
                      setActivePartId(part.id);
                      setSelectedPartId(placed ? part.id : null);
                      setPlacementMode(!placed || selectedPartId === part.id);
                    }}
                    className={`flex w-full items-center justify-between gap-3 border px-3 py-3 text-left transition-colors ${active ? "border-[#D7B76A]/55 bg-[#D7B76A]/[.08]" : "border-white/[.07] hover:border-white/20"}`}
                  >
                    <span className="min-w-0">
                      <span className="block text-xs text-white/85">{part.label}</span>
                      <span className="mt-1 block text-[9px] tracking-[.08em] text-white/35">{part.hint}</span>
                    </span>
                    <span className="shrink-0 text-[9px] tracking-[.08em]">
                      {placed ? <span className="text-[#D7B76A]">PINNED</span> : detected ? <span className="text-white/45">IN MODEL</span> : <span className="text-white/25">UNVERIFIED</span>}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 border-t border-white/10 pt-4 text-[10px] leading-5 text-white/40">
              <p>{modelReady ? `${nodes.length} nodes · ${meshNames.length} meshes` : "Reading model structure…"}</p>
              <p className="mt-1">Pin positions are selected on the visible surface, not guessed from component names.</p>
            </div>
          </aside>
        </section>

        <section className="mt-6 border border-white/10 bg-[#151a1c] p-5 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[9px] tracking-[.2em] text-[#D7B76A]">MODEL STRUCTURE</p>
              <h2 className="mt-2 text-lg font-medium">Named scene nodes</h2>
            </div>
            <p className="text-[10px] text-white/40">{modelReady ? `${namedNodes.length} named nodes detected` : "Waiting for model"}</p>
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
