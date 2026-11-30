"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import VehicleModelViewer from "../../components/VehicleModelViewer";

export default function AdminVehiclePreview({
  modelUrl,
  imageUrl,
  alt,
}: {
  modelUrl: string;
  imageUrl: string;
  alt: string;
}) {
  const [mode, setMode] = useState<"3d" | "2d">("3d");
  const reduceMotion = useReducedMotion();

  return (
    <div className="bg-[#eeede8]">
      <div className="relative aspect-[16/10] overflow-hidden bg-[#eeede8]">
        <AnimatePresence initial={false} mode="wait">
          {mode === "3d" ? (
            <motion.div
              key="admin-3d-preview"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: reduceMotion ? 0.12 : 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0"
            >
              <VehicleModelViewer modelUrl={modelUrl} imageUrl={imageUrl} alt={alt} />
            </motion.div>
          ) : (
            <motion.div
              key="admin-2d-preview"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 1.01 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0.12 : 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0"
            >
              {imageUrl ? (
                <img src={imageUrl} alt={alt} className="h-full w-full object-contain" />
              ) : (
                <div className="flex h-full items-center justify-center text-[9px] tracking-[0.18em] text-[#858680]">
                  FOTO KENDARAAN BELUM TERSEDIA
                </div>
              )}
              <span className="absolute bottom-3 left-3 bg-white/90 px-3 py-2 text-[8px] font-semibold tracking-[0.14em] text-[#555]">
                GALERI FOTO 2D
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="grid grid-cols-2 gap-px border-t border-[#deddd7] bg-[#deddd7]" role="group" aria-label="Mode pratinjau kendaraan">
        <button
          type="button"
          aria-pressed={mode === "3d"}
          onClick={() => setMode("3d")}
          className={`min-h-11 px-3 text-[8px] font-semibold tracking-[0.14em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#806a3d] ${mode === "3d" ? "bg-[#17191b] text-white" : "bg-white text-[#777873] hover:bg-[#f8f7f3]"}`}
        >
          MODEL 3D
        </button>
        <button
          type="button"
          aria-pressed={mode === "2d"}
          onClick={() => setMode("2d")}
          className={`min-h-11 px-3 text-[8px] font-semibold tracking-[0.14em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#806a3d] ${mode === "2d" ? "bg-[#17191b] text-white" : "bg-white text-[#777873] hover:bg-[#f8f7f3]"}`}
        >
          GALERI FOTO 2D
        </button>
      </div>
    </div>
  );
}
