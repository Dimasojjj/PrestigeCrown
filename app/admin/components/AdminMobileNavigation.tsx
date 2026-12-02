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
  const [query, setQuery] = useState("");
  const filteredItems = items.filter((item) =>
    item.label.toLowerCase().includes(query.trim().toLowerCase())
  );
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
        className="flex min-h-11 w-full items-center justify-between border border-[#DDD8CC] bg-white px-4 text-[9px] font-semibold tracking-[0.18em] text-[#202527] transition-colors hover:border-[#C5A66A] hover:bg-[#FBF8F0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8B6828]"
      >
        <span>Admin navigation</span>
        <span className="text-[#C5A66A]">{open ? "Close" : "Open"}</span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.button
            key="admin-mobile-navigation-backdrop"
            type="button"
            aria-label="Close admin navigation"
            onClick={() => setOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0.12 : 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[90] bg-black/60 lg:hidden"
          />
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="admin-mobile-navigation-panel"
            ref={panelRef}
            id="admin-mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation"
            initial={reduceMotion ? { opacity: 0 } : { x: "-100%" }}
            animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { x: "-100%" }}
            transition={{ duration: reduceMotion ? 0.12 : 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-y-0 left-0 z-[91] flex w-[min(84vw,340px)] flex-col overscroll-contain border-r border-white/10 bg-[#101416] px-5 pb-6 pt-7 text-white shadow-2xl lg:hidden"
          >
            <div className="flex items-start justify-between border-b border-white/10 pb-6">
              <div>
                <p className="text-[9px] font-semibold tracking-[0.28em] text-[#C5A66A]">PRESTIGE CROWN</p>
                <p className="mt-2 text-[9px] tracking-[0.2em] text-white/45">Administration workspace</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="flex h-11 w-11 items-center justify-center border border-white/15 text-lg text-white/75 transition-colors hover:border-[#C5A66A] hover:text-[#C5A66A]"
              >
                ×
              </button>
            </div>

            <label className="mt-6 flex min-h-11 items-center gap-3 border border-white/15 px-3 text-white/45 focus-within:border-[#C5A66A]">
              <span aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg></span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search menu..."
                aria-label="Search administration menu"
                className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/35"
              />
            </label>

            <nav aria-label="Administration links" className="mt-4 grid gap-1">
              {filteredItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={item.active ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className={`flex min-h-12 items-center gap-4 border-b border-white/10 px-3 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C5A66A] ${item.active ? "bg-[#252D30] text-[#FCFAF5]" : "text-white/65 hover:bg-white/5 hover:text-white"}`}
                >
                  <span className={item.active ? "h-1.5 w-1.5 rounded-full bg-[#C5A66A]" : "h-1.5 w-1.5 rounded-full bg-white/25"} aria-hidden="true" />
                  {item.label}
                </Link>
              ))}
              {query.trim() && filteredItems.length === 0 && (
                <p className="px-3 py-4 text-xs text-white/45">No matching menu found.</p>
              )}
            </nav>
            <p className="mt-auto pt-8 text-[8px] leading-5 tracking-[0.12em] text-white/35">
              Prestige Crown · Administration
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
