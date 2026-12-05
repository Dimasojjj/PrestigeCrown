"use client";

import { useEffect, useRef, useState } from "react";

const MODEL_URL = "https://tevy.dev/models/supercar/v2/lod0.glb";
const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";
const LOADER_URL = "https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/loaders/GLTFLoader.js";
const KTX2_LOADER_URL = "https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/loaders/KTX2Loader.js";
const BASIS_TRANSCODER_PATH = "https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/libs/basis/";
const MESHOPT_URL = "https://cdn.jsdelivr.net/npm/meshoptimizer@0.22.0/meshopt_decoder.module.js";

type SceneStatus = "loading" | "ready" | "error";

export default function ThreeDScenePage() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<SceneStatus>("loading");
  const [modelError, setModelError] = useState("");
  const [entered, setEntered] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    let disposed = false;
    let frame = 0;
    let renderer: any;
    let resizeObserver: ResizeObserver | undefined;
    let scene: any;
    let camera: any;
    let car: any;
    let THREE: any;
    let pointerX = 0;
    let pointerY = 0;
    let targetX = 0;
    let targetY = 0;
    let dragging = false;
    let lastPointerX = 0;
    let dragRotation = 0;
    let ktx2Loader: any;

    const onPointerDown = (event: PointerEvent) => {
      dragging = true;
      lastPointerX = event.clientX;
      mountRef.current?.setPointerCapture?.(event.pointerId);
    };
    const onPointerUp = () => { dragging = false; };
    const onPointerMove = (event: PointerEvent) => {
      if (!mountRef.current) return;
      const rect = mountRef.current.getBoundingClientRect();
      targetX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      targetY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      if (dragging) {
        dragRotation += (event.clientX - lastPointerX) * 0.008;
        lastPointerX = event.clientX;
      }
    };

    const init = async () => {
      try {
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
        scene.background = new THREE.Color("#080b0c");
        scene.fog = new THREE.Fog("#080b0c", 13, 30);

        camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
        camera.position.set(7.0, 2.65, 8.0);
        camera.lookAt(0, 0, 0);

        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.18;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.domElement.className = "block h-full w-full";
        renderer.domElement.setAttribute("aria-label", "Interactive 3D luxury sports car");
        mountRef.current.appendChild(renderer.domElement);
        mountRef.current.addEventListener("pointerdown", onPointerDown);
        mountRef.current.addEventListener("pointerup", onPointerUp);
        mountRef.current.addEventListener("pointercancel", onPointerUp);
        mountRef.current.addEventListener("pointerleave", onPointerUp);
        mountRef.current.addEventListener("pointermove", onPointerMove, { passive: true });

        scene.add(new THREE.HemisphereLight(0xcbd4d7, 0x101416, 2.25));
        const key = new THREE.DirectionalLight(0xffe5bd, 4.1);
        key.position.set(5, 8, 6);
        key.castShadow = true;
        scene.add(key);
        const rim = new THREE.DirectionalLight(0xd7b76a, 5.4);
        rim.position.set(-6, 4, -5);
        scene.add(rim);
        const strip = new THREE.PointLight(0xd6e0e5, 2.4, 20);
        strip.position.set(-4, 2.5, 4);
        scene.add(strip);
        const lowFill = new THREE.PointLight(0x8da6b2, 1.4, 18);
        lowFill.position.set(4, -0.3, -4);
        scene.add(lowFill);

        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(200, 200),
          new THREE.MeshStandardMaterial({ color: "#111617", roughness: 0.3, metalness: 0.42 })
        );
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -1.06;
        floor.receiveShadow = true;
        scene.add(floor);

        // Architectural studio shell: restrained dark surfaces and precise light lines.
        const wallMaterial = new THREE.MeshStandardMaterial({ color: "#101617", roughness: 0.72, metalness: 0.24 });
        const rearWall = new THREE.Mesh(new THREE.PlaneGeometry(24, 9), wallMaterial);
        rearWall.position.set(0, 3.2, -8.5);
        scene.add(rearWall);
        const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), wallMaterial);
        leftWall.rotation.y = Math.PI / 2;
        leftWall.position.set(-9, 3.2, 0);
        scene.add(leftWall);
        const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), wallMaterial);
        rightWall.rotation.y = -Math.PI / 2;
        rightWall.position.set(9, 3.2, 0);
        scene.add(rightWall);

        const makeLightBar = (width: number, height: number, depth: number, x: number, y: number, z: number, opacity = 0.72) => {
          const bar = new THREE.Mesh(
            new THREE.BoxGeometry(width, height, depth),
            new THREE.MeshBasicMaterial({ color: "#f1dfbd", transparent: true, opacity })
          );
          bar.position.set(x, y, z);
          scene.add(bar);
          return bar;
        };
        makeLightBar(12, 0.025, 0.055, 0, 7.45, -5.8, 0.62);
        makeLightBar(0.035, 5.8, 0.06, -7.8, 2.7, -5.4, 0.5);
        makeLightBar(0.035, 5.8, 0.06, 7.8, 2.7, -5.4, 0.5);
        makeLightBar(7.5, 0.018, 0.045, -4.4, 5.9, -2.8, 0.4);
        makeLightBar(7.5, 0.018, 0.045, 4.4, 5.9, -2.8, 0.4);

        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(4.2, 0.012, 8, 180),
          new THREE.MeshBasicMaterial({ color: "#a88a50", transparent: true, opacity: 0.42 })
        );
        halo.rotation.x = Math.PI / 2;
        halo.position.y = -1.045;
        scene.add(halo);

        ktx2Loader = new KTX2Loader();
        ktx2Loader.setTranscoderPath(BASIS_TRANSCODER_PATH);
        ktx2Loader.detectSupport(renderer);
        const loader = new GLTFLoader();
        loader.setMeshoptDecoder(MeshoptDecoder);
        loader.setKTX2Loader(ktx2Loader);
        const gltf = await loader.loadAsync(MODEL_URL);
        if (disposed) return;

        car = gltf.scene;
        const bounds = new THREE.Box3().setFromObject(car);
        const center = bounds.getCenter(new THREE.Vector3());
        const size = bounds.getSize(new THREE.Vector3());
        car.position.sub(center);
        car.position.y -= 0.18;
        const maxDimension = Math.max(size.x, size.y, size.z);
        const scale = 8.0 / Math.max(maxDimension, 0.001);
        car.scale.setScalar(scale);
        car.traverse((object: any) => {
          if (object.isMesh) {
            object.castShadow = true;
            object.receiveShadow = true;
            if (object.material) {
              object.material.envMapIntensity = 1.35;
              object.material.needsUpdate = true;
            }
          }
        });
        scene.add(car);
        setStatus("ready");

        const resize = () => {
          if (!mountRef.current || !renderer || !camera) return;
          const width = mountRef.current.clientWidth;
          const height = mountRef.current.clientHeight;
          if (!width || !height) return;
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
        };
        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(mountRef.current);
        resize();

        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const animate = () => {
          if (disposed) return;
          frame = window.requestAnimationFrame(animate);
          pointerX += (targetX - pointerX) * 0.035;
          pointerY += (targetY - pointerY) * 0.035;
          const time = performance.now() * 0.00012;
          if (car) {
            car.rotation.y = (reduceMotion ? 0.12 : time * 0.22) + pointerX * 0.08 + dragRotation;
            car.rotation.x = -pointerY * 0.018;
          }
          camera.position.y += ((2.55 - pointerY * 0.18) - camera.position.y) * 0.025;
          camera.lookAt(0, -0.1, 0);
          renderer.render(scene, camera);
        };
        animate();
      } catch (error) {
        console.error("Prestige Crown experience failed:", error);
        if (!disposed) {
          setStatus("error");
          setModelError(error instanceof Error ? error.message : "Unable to load the 3D vehicle.");
        }
      }
    };

    void init();
    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      if (mountRef.current) {
        mountRef.current.removeEventListener("pointerdown", onPointerDown);
        mountRef.current.removeEventListener("pointerup", onPointerUp);
        mountRef.current.removeEventListener("pointercancel", onPointerUp);
        mountRef.current.removeEventListener("pointerleave", onPointerUp);
        mountRef.current.removeEventListener("pointermove", onPointerMove);
      }
      if (renderer) {
        renderer.dispose();
        renderer.domElement.remove();
      }
      ktx2Loader?.dispose?.();
      scene?.traverse?.((object: any) => {
        object.geometry?.dispose?.();
        if (Array.isArray(object.material)) object.material.forEach((material: any) => material.dispose?.());
        else object.material?.dispose?.();
      });
    };
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / max)));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const enterExperience = () => setEntered(true);
  const exploreCollection = () => document.getElementById("experience-story")?.scrollIntoView({ behavior: "smooth" });

  return (
    <main className="min-h-screen overflow-x-clip bg-[#080b0c] text-[#f3f0e8] selection:bg-[#d7b76a] selection:text-[#101315]">
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-px bg-white/10">
        <div className="h-full bg-[#d7b76a]" style={{ width: (scrollProgress * 100) + "%" }} />
      </div>

      <div className={"fixed inset-0 z-[80] flex flex-col items-center justify-center overflow-hidden px-6 text-center transition-[opacity,visibility,transform] duration-[1500ms] ease-[cubic-bezier(.22,1,.36,1)] " + (entered ? "pointer-events-none invisible scale-[1.025] opacity-0" : "visible opacity-100")}>
        <div className="absolute inset-0 bg-[#080b0c]/75" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_43%,rgba(190,157,98,.2),transparent_38%),linear-gradient(180deg,rgba(5,8,9,.32)_0%,rgba(5,8,9,.08)_48%,rgba(5,8,9,.78)_100%)]" />
        <div className="absolute inset-0 opacity-35 [background-image:linear-gradient(rgba(215,183,106,.055)_1px,transparent_1px),linear-gradient(90deg,rgba(215,183,106,.055)_1px,transparent_1px)] [background-size:84px_84px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_76%)]" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#d7b76a]/80 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
        <div className="absolute left-7 top-7 hidden text-[8px] tracking-[.28em] text-white/35 sm:block">PRESTIGE CROWN <span className="mx-2 text-[#d7b76a]/70">/</span> PRIVATE MOTORING</div>
        <div className="absolute right-7 top-7 hidden items-center gap-2 text-[8px] tracking-[.2em] text-white/40 sm:flex"><span className="h-1 w-1 rounded-full bg-[#d7b76a] shadow-[0_0_12px_#d7b76a]" /> {status === "ready" ? "EXPERIENCE READY" : "PREPARING EXPERIENCE"}</div>
        <div className="relative flex w-full max-w-5xl flex-col items-center">
          <div className="mb-8 flex h-[76px] w-[76px] items-center justify-center rounded-full border border-[#d7b76a]/45 bg-black/20 shadow-[0_0_70px_rgba(215,183,106,.12)]">
            <svg viewBox="0 0 48 48" className="h-9 w-9" fill="none" aria-hidden="true">
              <path d="M7 34.5h34M10 31l3.2-17 10.8 10 4-13 4.2 13L39 14l-2 17H10Z" stroke="#D7B76A" strokeWidth="1.35" strokeLinejoin="round"/>
              <path d="M14 38h20" stroke="#D7B76A" strokeWidth="1.1" strokeLinecap="round" opacity=".65"/>
            </svg>
          </div>
          <p className="text-[9px] font-medium tracking-[.52em] text-[#d7b76a]">A DIFFERENT KIND OF DRIVE</p>
          <h1 className="mt-8 text-[clamp(2.8rem,8.2vw,7.4rem)] font-light leading-[.86] tracking-[-.078em] text-[#f4f0e7]">PRESTIGE <span className="font-serif italic font-normal text-[#d7b76a]">CROWN</span></h1>
          <div className="mt-7 flex items-center gap-4">
            <span className="h-px w-10 bg-gradient-to-r from-transparent to-[#d7b76a]/70" />
            <p className="text-[9px] tracking-[.36em] text-white/55">DRIVE YOUR PRESTIGE</p>
            <span className="h-px w-10 bg-gradient-to-l from-transparent to-[#d7b76a]/70" />
          </div>
          <button onClick={enterExperience} className="group relative mt-14 inline-flex min-h-[58px] items-center gap-8 overflow-hidden border border-[#d7b76a]/65 bg-[#0b0e0e]/45 px-9 text-[9px] font-medium tracking-[.28em] text-[#eadbb9] backdrop-blur-md transition-all duration-700 hover:border-[#e5cb91] hover:bg-[#d7b76a] hover:text-[#101315]">
            <span className="absolute inset-y-0 left-0 w-0 bg-[#d7b76a] transition-all duration-700 group-hover:w-full" />
            <span className="relative z-10">ENTER EXPERIENCE</span>
            <span className="relative z-10 text-base transition-transform duration-500 group-hover:translate-x-2">↗</span>
          </button>
          <p className="mt-7 text-[8px] tracking-[.22em] text-white/35">AN AUTOMOTIVE EXPERIENCE, CURATED WITH INTENTION</p>
        </div>
        <div className="absolute bottom-8 left-8 hidden text-[8px] tracking-[.24em] text-white/30 sm:block">EST. FOR THE EXCEPTIONAL</div>
        <div className="absolute bottom-8 right-8 hidden text-[8px] tracking-[.24em] text-white/30 sm:block">INDONESIA <span className="ml-2 text-[#d7b76a]/60">—</span> 01</div>
      </div>

      <header className="absolute inset-x-0 top-0 z-30 flex items-center justify-between px-5 py-6 sm:px-10 lg:px-16">
        <a href="/" className="text-[10px] font-semibold tracking-[.25em] text-[#e4d4b0]">PRESTIGE CROWN</a>
        <div className="hidden items-center gap-8 text-[8px] tracking-[.2em] text-white/55 md:flex">
          <a href="#experience-story" className="transition hover:text-[#d7b76a]">THE EXPERIENCE</a>
          <a href="/shop" className="transition hover:text-[#d7b76a]">COLLECTION</a>
          <a href="/concierge" className="transition hover:text-[#d7b76a]">CONCIERGE</a>
        </div>
        <a href="/shop" className="border border-white/20 px-4 py-2.5 text-[8px] tracking-[.18em] transition hover:border-[#d7b76a] hover:text-[#d7b76a]">DISCOVER CARS ↗</a>
      </header>

      <section className="relative flex min-h-[100svh] items-end overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_58%_48%,rgba(111,126,128,.18),transparent_40%),linear-gradient(110deg,#080b0c_0%,#101617_48%,#080b0c_100%)]" />
        <div className="absolute inset-x-0 bottom-0 z-10 h-[28%] bg-gradient-to-t from-[#080b0c] to-transparent" />
        <div ref={mountRef} className="absolute inset-0 z-[1] cursor-grab active:cursor-grabbing" />
        {status === "loading" && <div className="absolute inset-0 z-[2] flex items-center justify-center bg-[#080b0c]/40"><div className="text-center"><div className="mx-auto h-7 w-7 animate-spin rounded-full border border-white/15 border-t-[#d7b76a]" /><p className="mt-5 text-[8px] tracking-[.28em] text-white/45">PREPARING YOUR EXPERIENCE</p></div></div>}
        {status === "error" && <div className="absolute inset-0 z-[2] flex items-center justify-center bg-[#080b0c]/90 px-6 text-center"><div><p className="text-[9px] tracking-[.22em] text-[#d7b76a]">THE EXPERIENCE IS UNAVAILABLE</p><p className="mt-3 max-w-lg text-xs leading-6 text-white/55">{modelError}</p><button onClick={() => window.location.reload()} className="mt-5 border border-white/20 px-5 py-3 text-[9px] tracking-[.16em]">TRY AGAIN</button></div></div>}
        <div className="pointer-events-none relative z-10 w-full px-5 pb-10 pt-36 sm:px-10 sm:pb-14 lg:px-16">
          <div className="mx-auto flex w-full max-w-[1600px] items-end justify-between gap-8">
            <div className="max-w-[720px]">
              <p className="mb-5 text-[9px] tracking-[.34em] text-[#d7b76a]">CURATED AUTOMOTIVE EXCELLENCE</p>
              <h2 className="text-[clamp(3.6rem,10vw,9.5rem)] font-light leading-[.78] tracking-[-.085em]">BEYOND<br /><span className="font-serif italic text-[#d7b76a]">ordinary.</span></h2>
              <p className="mt-7 max-w-[330px] text-[11px] leading-6 text-white/50 sm:text-xs">A considered collection. Distinctive machines. An experience shaped around the art of driving.</p>
              <button onClick={exploreCollection} className="pointer-events-auto mt-8 inline-flex items-center gap-5 border-b border-[#d7b76a]/70 pb-3 text-[9px] tracking-[.2em] text-[#e5d6b6] transition hover:gap-8">EXPLORE THE EXPERIENCE <span>↗</span></button>
            </div>
            <div className="hidden pb-2 text-right md:block">
              <p className="text-[8px] tracking-[.24em] text-white/35">INTERACTIVE 3D DISPLAY</p>
              <p className="mt-2 text-[9px] tracking-[.16em] text-white/60">DRAG TO EXPLORE THE FORM</p>
              <div className="ml-auto mt-5 h-px w-20 bg-[#d7b76a]/70" />
            </div>
          </div>
        </div>
        <div className="absolute bottom-5 right-5 z-20 text-[8px] tracking-[.2em] text-white/35 sm:right-10 lg:right-16">01 / 03</div>
      </section>

      <section id="experience-story" className="relative mx-auto grid max-w-[1600px] gap-12 px-5 py-24 sm:px-10 lg:grid-cols-[.9fr_1.1fr] lg:gap-24 lg:px-16 lg:py-36">
        <div className="reveal-copy">
          <p className="text-[9px] tracking-[.3em] text-[#d7b76a]">A STANDARD BEYOND EXPECTATION</p>
          <h2 className="mt-6 text-[clamp(2.8rem,6vw,6rem)] font-light leading-[.92] tracking-[-.07em]">Not simply<br />a vehicle.<br /><span className="font-serif italic text-[#d7b76a]">A statement.</span></h2>
        </div>
        <div className="flex flex-col justify-end lg:pb-2">
          <p className="max-w-xl text-sm leading-8 text-white/50">Prestige is found in the details: the character of a machine, the confidence of its presence, and the feeling that every journey begins with something extraordinary.</p>
          <div className="mt-12 grid grid-cols-3 border-y border-white/15 py-6">
            <div><p className="text-2xl font-light tracking-[-.05em] text-[#d7b76a]">01</p><p className="mt-2 text-[8px] tracking-[.17em] text-white/40">CURATED</p></div>
            <div><p className="text-2xl font-light tracking-[-.05em] text-[#d7b76a]">02</p><p className="mt-2 text-[8px] tracking-[.17em] text-white/40">DISTINCTIVE</p></div>
            <div><p className="text-2xl font-light tracking-[-.05em] text-[#d7b76a]">03</p><p className="mt-2 text-[8px] tracking-[.17em] text-white/40">PERSONAL</p></div>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden border-y border-white/10 bg-[#101516] px-5 py-24 sm:px-10 lg:px-16 lg:py-32">
        <div className="absolute -right-24 -top-40 h-[500px] w-[500px] rounded-full border border-[#d7b76a]/10" />
        <div className="absolute -right-8 -top-24 h-[360px] w-[360px] rounded-full border border-[#d7b76a]/10" />
        <div className="relative mx-auto flex max-w-[1600px] flex-col justify-between gap-10 lg:flex-row lg:items-end">
          <div><p className="text-[9px] tracking-[.3em] text-[#d7b76a]">YOUR NEXT CHAPTER STARTS HERE</p><h2 className="mt-6 max-w-3xl text-[clamp(3rem,7vw,7rem)] font-light leading-[.88] tracking-[-.075em]">Find your<br /><span className="font-serif italic text-[#d7b76a]">next drive.</span></h2></div>
          <div className="max-w-sm"><p className="text-xs leading-7 text-white/45">Explore a collection selected for those who appreciate individuality, performance, and timeless design.</p><a href="/shop" className="mt-8 inline-flex items-center gap-6 border border-[#d7b76a]/60 px-7 py-4 text-[9px] tracking-[.2em] text-[#e8d9b8] transition hover:bg-[#d7b76a] hover:text-[#101315]">VIEW THE COLLECTION <span>↗</span></a></div>
        </div>
      </section>

      <footer className="flex flex-col gap-5 px-5 py-8 text-[8px] tracking-[.18em] text-white/35 sm:flex-row sm:items-center sm:justify-between sm:px-10 lg:px-16">
        <a href="/" className="font-semibold tracking-[.25em] text-[#d7b76a]">PRESTIGE CROWN</a>
        <span>DRIVE YOUR PRESTIGE</span>
        <div className="flex gap-6"><a href="/shop" className="transition hover:text-white">COLLECTION</a><a href="/concierge" className="transition hover:text-white">CONCIERGE</a><a href="/account" className="transition hover:text-white">ACCOUNT</a></div>
      </footer>
      <style jsx>{`
        @media (prefers-reduced-motion: no-preference) {
          .reveal-copy { animation: reveal-copy 1s both; animation-timeline: view(); animation-range: entry 5% cover 35%; }
          @keyframes reveal-copy { from { opacity: .15; transform: translateY(38px); } to { opacity: 1; transform: translateY(0); } }
        }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { scroll-behavior: auto !important; animation-duration: .01ms !important; transition-duration: .01ms !important; }
        }
      `}</style>
    </main>
  );
}
