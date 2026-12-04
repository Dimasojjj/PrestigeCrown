"use client";

import { useEffect, useRef, useState } from "react";

const MODEL_URL = "https://tevy.dev/models/supercar/v2/lod0.glb";
const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";
const LOADER_URL = "https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/loaders/GLTFLoader.js";
const KTX2_LOADER_URL = "https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/loaders/KTX2Loader.js";
const BASIS_TRANSCODER_PATH = "https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/libs/basis/";
const MESHOPT_URL = "https://cdn.jsdelivr.net/npm/meshoptimizer@0.22.0/meshopt_decoder.module.js";

type SceneStatus = "loading" | "ready" | "error";

const COMPONENTS = [
  { id: "wheel_FL", name: "Front left wheel", group: "WHEELS", direction: [-1.25, 0.8, 1.15] },
  { id: "wheel_FR", name: "Front right wheel", group: "WHEELS", direction: [1.25, 0.8, 1.15] },
  { id: "wheel_RL", name: "Rear left wheel", group: "WHEELS", direction: [-1.25, 0.8, -1.15] },
  { id: "wheel_RR", name: "Rear right wheel", group: "WHEELS", direction: [1.25, 0.8, -1.15] },
  { id: "door_L", name: "Left door", group: "BODY PANELS", direction: [-1.65, 0.2, 0] },
  { id: "door_R", name: "Right door", group: "BODY PANELS", direction: [1.65, 0.2, 0] },
  { id: "bonnet", name: "Front bonnet", group: "BODY PANELS", direction: [0, 1.2, 1.25] },
  { id: "boot", name: "Rear boot", group: "BODY PANELS", direction: [0, 1.15, -1.25] },
  { id: "wing", name: "Rear wing", group: "AERODYNAMICS", direction: [0, 1.55, -1.65] },
  { id: "steer_FL", name: "Left steering link", group: "MECHANICAL", direction: [-0.8, -0.75, 1.05] },
  { id: "steer_FR", name: "Right steering link", group: "MECHANICAL", direction: [0.8, -0.75, 1.05] },
  { id: "steering_wheel", name: "Steering wheel", group: "INTERIOR", direction: [0, 0.9, 0.5] },
] as const;

export default function ThreeDScenePage() {
  const mountRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const [status, setStatus] = useState<SceneStatus>("loading");
  const [progress, setProgress] = useState(0);
  const [matched, setMatched] = useState<string[]>([]);
  const [activePart, setActivePart] = useState<string | null>(null);
  const [modelError, setModelError] = useState("");

  useEffect(() => {
    let disposed = false;
    let frame = 0;
    let renderer: any;
    let resizeObserver: ResizeObserver | undefined;
    let scrollHandler: (() => void) | undefined;
    let scene: any;
    let camera: any;
    let car: any;
    let THREE: any;
    const animatedNodes: Array<{ node: any; origin: any; offset: any; id: string }> = [];
    let scrollProgress = 0;
    let currentProgress = 0;
    let pointerX = 0;

    const init = async () => {
      try {
        // The import map lets the official GLTFLoader resolve the same Three.js module.
        if (!document.querySelector('script[type="importmap"][data-prestige-three]')) {
          const importMap = document.createElement("script");
          importMap.type = "importmap";
          importMap.dataset.prestigeThree = "true";
          importMap.textContent = JSON.stringify({ imports: { three: THREE_URL } });
          document.head.appendChild(importMap);
        }

        THREE = await import(/* webpackIgnore: true */ THREE_URL);
        const [{ GLTFLoader }, { KTX2Loader }, { MeshoptDecoder }] = await Promise.all([
          import(/* webpackIgnore: true */ LOADER_URL),
          import(/* webpackIgnore: true */ KTX2_LOADER_URL),
          import(/* webpackIgnore: true */ MESHOPT_URL),
        ]);
        if (disposed || !mountRef.current) return;

        scene = new THREE.Scene();
        scene.background = new THREE.Color("#090c0d");
        scene.fog = new THREE.FogExp2("#090c0d", 0.035);

        camera = new THREE.PerspectiveCamera(33, 1, 0.1, 100);
        camera.position.set(7.4, 3.6, 8.8);

        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.domElement.className = "block h-full w-full";
        mountRef.current.appendChild(renderer.domElement);

        scene.add(new THREE.HemisphereLight(0xbfcbd0, 0x111416, 2.1));
        const key = new THREE.DirectionalLight(0xffe3b0, 4.2);
        key.position.set(5, 8, 5);
        key.castShadow = true;
        scene.add(key);
        const rim = new THREE.DirectionalLight(0xd7b76a, 5.2);
        rim.position.set(-6, 3, -5);
        scene.add(rim);
        const fill = new THREE.PointLight(0x8da6b2, 2.2, 18);
        fill.position.set(-4, 1.5, 4);
        scene.add(fill);

        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(200, 200),
          new THREE.MeshStandardMaterial({ color: "#111718", roughness: 0.34, metalness: 0.48 })
        );
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -1.05;
        floor.receiveShadow = true;
        scene.add(floor);

        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(4.6, 0.012, 8, 160),
          new THREE.MeshBasicMaterial({ color: "#8c713d", transparent: true, opacity: 0.45 })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = -1.025;
        scene.add(ring);

        const ktx2Loader = new KTX2Loader();
        ktx2Loader.setTranscoderPath(BASIS_TRANSCODER_PATH);
        ktx2Loader.detectSupport(renderer);

        const loader = new GLTFLoader();
        loader.setMeshoptDecoder(MeshoptDecoder);
        loader.setKTX2Loader(ktx2Loader);
        const gltf = await loader.loadAsync(MODEL_URL);
        if (disposed) return;
        car = gltf.scene;
        car.position.set(0, -0.45, 0);
        car.scale.setScalar(1.12);
        car.traverse((object: any) => {
          if (object.isMesh) {
            object.castShadow = true;
            object.receiveShadow = true;
            if (object.material) {
              object.material.envMapIntensity = 1.25;
              object.material.needsUpdate = true;
            }
          }
        });

        const matchedIds: string[] = [];
        for (const part of COMPONENTS) {
          let found: any = null;
          car.traverse((object: any) => {
            if (!found && object.name && object.name.toLowerCase() === part.id.toLowerCase()) found = object;
          });
          if (!found) {
            car.traverse((object: any) => {
              if (!found && object.name && object.name.toLowerCase().includes(part.id.toLowerCase())) found = object;
            });
          }
          if (found) {
            const origin = found.position.clone();
            const offset = new THREE.Vector3(...part.direction);
            animatedNodes.push({ node: found, origin, offset, id: part.id });
            matchedIds.push(part.id);
          }
        }
        scene.add(car);
        setMatched(matchedIds);
        setStatus("ready");

        const updateScroll = () => {
          if (!stageRef.current) return;
          const rect = stageRef.current.getBoundingClientRect();
          const distance = Math.max(1, stageRef.current.offsetHeight - window.innerHeight);
          scrollProgress = THREE.MathUtils.clamp(-rect.top / distance, 0, 1);
        };
        scrollHandler = updateScroll;
        window.addEventListener("scroll", updateScroll, { passive: true });
        updateScroll();

        resizeObserver = new ResizeObserver(() => {
          if (!mountRef.current || !renderer || !camera) return;
          const width = mountRef.current.clientWidth;
          const height = mountRef.current.clientHeight;
          if (!width || !height) return;
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
        });
        resizeObserver.observe(mountRef.current);

        const animate = () => {
          if (disposed) return;
          frame = window.requestAnimationFrame(animate);
          currentProgress += (scrollProgress - currentProgress) * 0.075;
          for (const part of animatedNodes) {
            const separation = 1 - currentProgress;
            part.node.position.copy(part.origin).addScaledVector(part.offset, separation);
          }
          const orbit = 0.62 + currentProgress * 0.78 + pointerX * 0.08;
          const radius = 9.6 - currentProgress * 0.7;
          camera.position.x = Math.sin(orbit) * radius;
          camera.position.z = Math.cos(orbit) * radius;
          camera.position.y = 3.1 + Math.sin(currentProgress * Math.PI) * 1.1;
          camera.lookAt(0, -0.1, 0);
          renderer.render(scene, camera);
          setProgress((value) => Math.abs(value - currentProgress) > 0.012 ? currentProgress : value);
        };
        animate();
      } catch (error) {
        console.error("Prestige Crown 3D scene failed:", error);
        if (!disposed) {
          setStatus("error");
          setModelError(error instanceof Error ? error.message : "Unable to initialize the 3D scene.");
        }
      }
    };

    void init();
    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      if (scrollHandler) window.removeEventListener("scroll", scrollHandler);
      resizeObserver?.disconnect();
      if (renderer) {
        renderer.dispose();
        renderer.domElement.remove();
      }
      scene?.traverse?.((object: any) => {
        object.geometry?.dispose?.();
        if (Array.isArray(object.material)) object.material.forEach((material: any) => material.dispose?.());
        else object.material?.dispose?.();
      });
    };
  }, []);

  const jumpToAssembly = () => {
    stageRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <main className="min-h-screen overflow-clip bg-[#090c0d] text-[#f2f0e9]">
      <nav className="relative z-20 flex items-center justify-between border-b border-white/10 px-5 py-5 sm:px-10 lg:px-16">
        <a href="/" className="text-[10px] font-semibold tracking-[.24em] text-[#d7b76a]">PRESTIGE CROWN</a>
        <span className="hidden text-[9px] tracking-[.2em] text-white/35 sm:block">MECHANICAL STUDY / 001</span>
        <a href="/3d-lab" className="text-[9px] tracking-[.14em] text-white/50 transition hover:text-[#d7b76a]">COMPONENT LAB ↗</a>
      </nav>

      <section className="relative flex min-h-[calc(100svh-65px)] flex-col justify-between px-5 pb-5 pt-12 sm:px-10 sm:pt-16 lg:px-16">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-32 top-0 h-[480px] w-[480px] rounded-full bg-[#b18a49]/[.08] blur-[130px]" />
          <div className="absolute bottom-0 right-0 h-[400px] w-[400px] rounded-full bg-[#657a82]/[.08] blur-[120px]" />
        </div>
        <div className="relative z-10 mx-auto flex w-full max-w-[1500px] items-end justify-between gap-6">
          <div>
            <p className="text-[9px] tracking-[.32em] text-[#d7b76a]">THE ENGINEERING OF PRESENCE</p>
            <h1 className="mt-5 text-[clamp(3.4rem,9vw,8.7rem)] font-light leading-[.82] tracking-[-.075em]">
              Beyond<br /><span className="font-serif italic text-[#d7b76a]">the machine.</span>
            </h1>
          </div>
          <p className="hidden max-w-[190px] pb-2 text-right text-[10px] leading-6 tracking-[.08em] text-white/40 md:block">
            A machine is more than its silhouette. Discover how every element finds its place.
          </p>
        </div>
        <div className="relative z-10 mx-auto mt-8 flex w-full max-w-[1500px] items-center justify-between border-t border-white/10 pt-4 text-[9px] tracking-[.16em] text-white/40">
          <span>01 / EXPLODED VIEW</span>
          <span className="text-[#d7b76a]">{status === "ready" ? "3D MODEL LOADED" : status === "error" ? "SCENE ERROR" : "LOADING MODEL"}</span>
        </div>
      </section>

      <section ref={stageRef} className="relative h-[260svh] border-y border-white/10">
        <div className="sticky top-0 h-[100svh] min-h-[620px] overflow-hidden bg-[#090c0d]">
          <div ref={mountRef} className="absolute inset-0" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_55%,transparent_20%,rgba(5,8,9,.2)_72%,rgba(5,8,9,.72)_100%)]" />
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-between px-5 pt-6 sm:px-10 lg:px-16">
            <div><p className="text-[9px] tracking-[.24em] text-[#d7b76a]">ASSEMBLY SEQUENCE</p><p className="mt-2 text-[10px] tracking-[.12em] text-white/45">SCROLL TO REASSEMBLE</p></div>
            <div className="text-right"><p className="text-[9px] tracking-[.2em] text-white/35">COMPONENTS FOUND</p><p className="mt-1 text-lg tabular-nums text-[#d7b76a]">{matched.length.toString().padStart(2, "0")} <span className="text-xs text-white/30">/ 12</span></p></div>
          </div>
          <div className="pointer-events-none absolute inset-x-5 bottom-8 z-10 flex items-end justify-between sm:inset-x-10 lg:inset-x-16">
            <div className="max-w-[260px]">
              <p className="text-[9px] tracking-[.24em] text-[#d7b76a]">{progress < 0.18 ? "01 — DISASSEMBLED" : progress < 0.82 ? "02 — PRECISION ASSEMBLY" : "03 — COMPLETE"}</p>
              <p className="mt-2 text-2xl font-light tracking-[-.04em] sm:text-4xl">{progress < 0.18 ? "Every part. In its place." : progress < 0.82 ? "Form finds function." : "One complete vision."}</p>
            </div>
            <div className="w-[34%] max-w-[260px]">
              <div className="mb-2 flex justify-between text-[8px] tracking-[.16em] text-white/40"><span>ASSEMBLY</span><span>{Math.round(progress * 100)}%</span></div>
              <div className="h-px bg-white/20"><div className="h-px bg-[#d7b76a] transition-[width] duration-100" style={{ width: (progress * 100) + "%" }} /></div>
            </div>
          </div>
          {status === "loading" && <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#090c0d]/70"><div className="text-center"><div className="mx-auto h-8 w-8 animate-spin rounded-full border border-white/15 border-t-[#d7b76a]" /><p className="mt-5 text-[9px] tracking-[.25em] text-white/55">PREPARING THE MACHINE</p></div></div>}
          {status === "error" && <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#090c0d]/90 px-6 text-center"><div><p className="text-[10px] tracking-[.2em] text-[#d7b76a]">3D SCENE COULD NOT LOAD</p><p className="mt-3 max-w-lg text-xs leading-6 text-white/55">{modelError}</p><p className="mt-2 text-[10px] text-white/35">Periksa koneksi internet dan muat ulang halaman.</p></div></div>}
        </div>
      </section>

      <section className="mx-auto grid max-w-[1500px] gap-12 px-5 py-24 sm:px-10 lg:grid-cols-[.85fr_1.15fr] lg:px-16 lg:py-32">
        <div>
          <p className="text-[9px] tracking-[.28em] text-[#d7b76a]">THE FINAL FORM</p>
          <h2 className="mt-5 max-w-xl text-5xl font-light leading-[.95] tracking-[-.06em] sm:text-7xl">Precision in <span className="font-serif italic text-[#d7b76a]">every detail.</span></h2>
          <p className="mt-7 max-w-md text-sm leading-7 text-white/45">The assembly resolves into one continuous silhouette. Scroll back up to separate the components and watch the sequence in reverse.</p>
          <button onClick={jumpToAssembly} className="mt-8 inline-flex min-h-12 items-center border border-[#d7b76a]/55 px-6 text-[9px] tracking-[.18em] text-[#d7b76a] transition hover:bg-[#d7b76a] hover:text-[#101416]">REPLAY ASSEMBLY ↗</button>
        </div>
        <div className="border-t border-white/15">
          {["WHEELS", "BODY PANELS", "AERODYNAMICS", "MECHANICAL", "INTERIOR"].map((group) => {
            const parts = COMPONENTS.filter((part) => part.group === group);
            return (
              <div key={group} className="grid grid-cols-[110px_1fr] gap-4 border-b border-white/15 py-5 sm:grid-cols-[150px_1fr]">
                <p className="pt-1 text-[8px] tracking-[.18em] text-[#d7b76a]">{group}</p>
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {parts.map((part) => {
                    const isFound = matched.includes(part.id);
                    return <button key={part.id} onClick={() => setActivePart(activePart === part.id ? null : part.id)} className={"text-left text-[11px] transition " + (activePart === part.id ? "text-[#d7b76a]" : isFound ? "text-white/65 hover:text-white" : "text-white/25")} title={isFound ? "Component detected in model" : "Component name not detected in this model"}>{part.name}{isFound ? " ·" : " —"}</button>;
                  })}
                </div>
              </div>
            );
          })}
          {activePart && <p className="mt-4 text-[10px] leading-5 text-white/45">Selected: {COMPONENTS.find((part) => part.id === activePart)?.name}. Component highlighting is available after its mesh is confirmed in the model.</p>}
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 px-5 py-7 text-[8px] tracking-[.16em] text-white/30 sm:px-10 lg:px-16">
        <span>PRESTIGE CROWN · DRIVE YOUR PRESTIGE</span>
        <span>INTERACTIVE 3D ASSEMBLY STUDY · REFERENCE MODEL BY TEVY · CC0 1.0</span>
      </footer>
    </main>
  );
}
