"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

type AdminNavigationItem = {
  label: string;
  href: string;
  active?: boolean;
};

export default function AdminMobileNavigation({
  items,
}: {
  items: AdminNavigationItem[];
}) {
  const [open, setOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const panel = panelRef.current;
    const focusable = panel?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled])'
    );
    focusable?.[0]?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }

      if (event.key !== "Tab" || !focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      triggerRef.current?.focus();
    };
  }, [open]);

  return (
    <div className="px-4 py-3 lg:hidden">
      <button
        type="button"
        ref={triggerRef}
        aria-expanded={open}
        aria-controls="admin-mobile-navigation"
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-11 w-full items-center justify-between border border-white/15 px-4 text-[9px] font-semibold tracking-[0.18em] text-white/85 transition-colors hover:border-[#C8A96E] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96E]"
      >
        <span>NAVIGASI ADMIN</span>
        <span className="text-[#C8A96E]">{open ? "TUTUP" : "BUKA"}</span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <>
            <motion.button
              key="admin-mobile-navigation-backdrop"
              type="button"
              aria-label="Tutup navigasi admin"
              onClick={() => setOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0.12 : 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-0 z-[90] bg-black/60 lg:hidden"
            />
            <motion.div
              key="admin-mobile-navigation-panel"
              ref={panelRef}
              id="admin-mobile-navigation"
              role="dialog"
              aria-modal="true"
              aria-label="Navigasi admin"
              initial={reduceMotion ? { opacity: 0 } : { x: "-100%" }}
              animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { x: "-100%" }}
              transition={{ duration: reduceMotion ? 0.12 : 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 left-0 z-[91] flex w-[min(84vw,340px)] flex-col border-r border-white/10 bg-[#0D0E11] px-5 pb-6 pt-7 text-white shadow-2xl lg:hidden"
            >
              <div className="flex items-start justify-between border-b border-white/10 pb-6">
                <div>
                  <p className="text-[9px] font-semibold tracking-[0.28em] text-[#C8A96E]">PRESTIGE CROWN</p>
                  <p className="mt-2 text-[9px] tracking-[0.2em] text-white/45">MENU ADMINISTRASI</p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Tutup menu"
                  className="flex h-11 w-11 items-center justify-center border border-white/15 text-lg text-white/75 transition-colors hover:border-[#C8A96E] hover:text-[#C8A96E]"
                >
                  ×
                </button>
              </div>

              <nav aria-label="Tautan administrasi" className="mt-6 grid gap-1">
                {items.map((item, index) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={item.active ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={`flex min-h-12 items-center gap-4 border-b border-white/10 px-3 text-[10px] font-semibold tracking-[0.14em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C8A96E] ${item.active ? "bg-[#C8A96E] text-[#0D0E11]" : "text-white/65 hover:bg-white/5 hover:text-white"}`}
                  >
                    <span className={item.active ? "text-[#0D0E11]/60" : "text-[#C8A96E]"}>{String(index + 1).padStart(2, "0")}</span>
                    {item.label}
                  </Link>
                ))}
              </nav>
              <p className="mt-auto pt-8 text-[8px] leading-5 tracking-[0.12em] text-white/35">
                PRESTIGE CROWN · PANEL ADMINISTRASI
              </p>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
