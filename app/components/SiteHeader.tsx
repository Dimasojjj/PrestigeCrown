
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { createSupabaseAuthBrowser } from "@/lib/supabase/auth-browser";
import {
  COMPARE_STORAGE_KEY,
  MAX_COMPARE_VEHICLES,
  VEHICLES_UPDATED_EVENT,
  normalizeCompareSlugs,
} from "@/lib/vehicle-compare";

const WISHLIST_KEY = "prestige-crown-wishlist";

type HeaderNotification = {
  key: string;
  type: string;
  title: string;
  message: string;
  href: string;
  created_at: string;
  read: boolean;
};

const menuItems = [
  {
    number: "01",
    title: "Home",
    subtitle: "Return to the Prestige Crown homepage",
    href: "/",
    image:
      "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1800&q=85",
  },
  {
    number: "02",
    title: "Collection",
    subtitle: "Explore the full vehicle collection",
    href: "/shop",
    image:
      "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1800&q=85",
  },
  {
    number: "03",
    title: "3D Showroom",
    subtitle: "Inspect available 3D vehicle models from every angle",
    href: "/shop/showroom",
    image:
      "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1800&q=85",
  },
  {
    number: "04",
    title: "Compare",
    subtitle: "Compare vehicle specifications side by side",
    href: "/compare",
    image:
      "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1800&q=85",
  },
  {
    number: "05",
    title: "Wishlist",
    subtitle: "Revisit vehicles saved to your collection",
    href: "/wishlist",
    image:
      "https://images.unsplash.com/photo-1493238792000-8113da705763?auto=format&fit=crop&w=1800&q=85",
  },
  {
    number: "06",
    title: "Experience",
    subtitle: "Personal assistance and showroom experiences",
    href: "/services",
    image:
      "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1800&q=85",
  },
  {
    number: "07",
    title: "Auction",
    subtitle: "Auction events and information",
    href: "/auctions",
    image:
      "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1800&q=85",
  },
  {
    number: "08",
    title: "About Us",
    subtitle: "Discover Prestige Crown",
    href: "/about",
    image:
      "https://images.unsplash.com/photo-1493238792000-8113da705763?auto=format&fit=crop&w=1800&q=85",
  },
];

function readCount(key: string) {
  try {
    const value = localStorage.getItem(key);
    if (!value) return 0;

    const parsed = JSON.parse(value);
    if (key === COMPARE_STORAGE_KEY) return normalizeCompareSlugs(parsed).length;
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

function ArrowIcon({ diagonal = false }: { diagonal?: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      {diagonal ? (
        <path
          d="M7 17 17 7M7 7h10v10"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M4 12h15m-6-6 6 6-6 6"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M20.8 8.8c0 4.2-8.8 10-8.8 10s-8.8-5.8-8.8-10A4.7 4.7 0 0 1 12 6.2a4.7 4.7 0 0 1 8.8 2.6Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CompareIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M8 4 4 8l4 4M4 8h12a4 4 0 0 1 4 4v1M16 20l4-4-4-4m4 4H8a4 4 0 0 1-4-4v-1"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CrownMark() {
  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="m4 10 7 6 5-11 5 11 7-6-3 15H7L4 10Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M8 28h16" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function BrandLogo() {
  return (
    <Link
      href="/"
      aria-label="Prestige Crown Home"
      className="flex items-center gap-3 text-white"
    >
      <span className="pc-brand-mark flex h-10 w-10 items-center justify-center border border-[#C5A66A]/70 text-[#D8C49A]">
        <CrownMark />
      </span>
      <span className="leading-none">
        <span className="pc-brand-wordmark block text-[14px] font-semibold tracking-[0.22em]">
          PRESTIGE
        </span>
        <span className="pc-brand-submark mt-1.5 block text-[9px] tracking-[0.48em] text-[#C5A66A]">
          CROWN
        </span>
      </span>
    </Link>
  );
}

function CountBadge({ count }: { count: number }) {
  if (count === 0) return null;

  return (
    <span className="absolute -right-2 -top-2 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#C5A66A] px-1 text-[8px] font-bold text-[#101416]">
      {count > 9 ? "9+" : count}
    </span>
  );
}

export default function SiteHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountDestination, setAccountDestination] = useState<"/admin" | "/account" | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [compareCount, setCompareCount] = useState(0);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState<HeaderNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const updateCounts = () => {
      setWishlistCount(readCount(WISHLIST_KEY));
      setCompareCount(readCount(COMPARE_STORAGE_KEY));
    };

    updateCounts();

    window.addEventListener("storage", updateCounts);
    window.addEventListener(VEHICLES_UPDATED_EVENT, updateCounts);

    return () => {
      window.removeEventListener("storage", updateCounts);
      window.removeEventListener(VEHICLES_UPDATED_EVENT, updateCounts);
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadAccountDestination() {
      try {
        const response = await fetch("/api/auth/redirect", { cache: "no-store" });
        const result = await response.json();
        if (!active || !response.ok) return;
        if (result.destination === "/admin" || result.destination === "/account") {
          setAccountDestination(result.destination);
        }
      } catch {
        // Keep guest navigation available when session lookup is unavailable.
      }
    }

    void loadAccountDestination();
    return () => { active = false; };
  }, []);

  async function handleLogout() {
    const { error } = await createSupabaseAuthBrowser().auth.signOut();
    if (error) return;
    setAccountDestination(null);
    setAccountMenuOpen(false);
    router.push("/");
    router.refresh();
  }

  useEffect(() => {
    let active = true;

    const loadNotifications = async () => {
      try {
        const response = await fetch("/api/account/notifications", {
          cache: "no-store",
        });
        if (response.status === 401) {
          if (active) {
            setNotifications([]);
            setUnreadCount(0);
          }
          return;
        }
        const result = await response.json();
        if (!active || !response.ok || !result.success) return;
        setNotifications(result.notifications ?? []);
        setUnreadCount(result.unread_count ?? 0);
      } catch {
        // Keep the header usable when the notification endpoint is unavailable.
      }
    };

    void loadNotifications();
    const interval = window.setInterval(loadNotifications, 60000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  const markNotificationsRead = async (keys: string[]) => {
    if (keys.length === 0) return;

    setNotifications((current) =>
      current.map((item) => keys.includes(item.key) ? { ...item, read: true } : item)
    );
    setUnreadCount((count) => Math.max(0, count - notifications.filter(
      (item) => keys.includes(item.key) && !item.read
    ).length));

    try {
      await fetch("/api/account/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keys }),
        keepalive: true,
      });
    } catch {
      // The next refresh will reconcile the read state with the server.
    }
  };

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    if (!menuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <>
      <motion.header
        initial={reduceMotion ? false : { y: -18, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: reduceMotion ? 0.01 : 0.48, delay: reduceMotion ? 0 : 0.08, ease: [0.22, 1, 0.36, 1] }}
        className={`pc-site-header pc-glass fixed inset-x-0 top-0 z-[60] border-b transition-all duration-500 ${
          menuOpen
            ? "border-[#C5A66A]/30 bg-[#101416]"
            : "border-[#C5A66A]/30 bg-[#101416]/80 backdrop-blur-xl"
        }`}
      >
        <div className="mx-auto flex h-[76px] sm:h-[84px] max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6 md:px-12 lg:px-20">
          <BrandLogo />

          <nav aria-label="Main navigation" className="hidden items-center gap-7 xl:flex">
            <Link href="/" aria-current={pathname === "/" ? "page" : undefined} className="pc-nav-link">Home</Link>
            <Link href="/shop" aria-current={pathname === "/shop" ? "page" : undefined} className="pc-nav-link">Collection</Link>
            <Link href="/shop/showroom" aria-current={pathname === "/shop/showroom" ? "page" : undefined} className="pc-nav-link whitespace-nowrap">3D Showroom</Link>
            <Link href="/compare" aria-current={pathname === "/compare" ? "page" : undefined} className="pc-nav-link whitespace-nowrap">Compare{compareCount > 0 ? <span className="ml-1.5 text-[10px] text-[#C5A66A]">{compareCount}/{MAX_COMPARE_VEHICLES}</span> : null}</Link>
            <Link href="/services" aria-current={pathname === "/services" ? "page" : undefined} className="pc-nav-link">Experience</Link>
            <Link href="/about" aria-current={pathname === "/about" ? "page" : undefined} className="pc-nav-link">About</Link>
            <Link href="/auctions" aria-current={pathname.startsWith("/auctions") ? "page" : undefined} className="pc-nav-link">Auction</Link>
          </nav>

          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            <Link
              href="/wishlist"  
              aria-label={`Wishlist, ${wishlistCount} saved vehicles`}
              title="Wishlist"
              className="relative flex h-10 w-9 items-center justify-center text-white/80 transition hover:text-[#C5A66A]"
            >
              <HeartIcon />
              <CountBadge count={wishlistCount} />
            </Link>

            <Link
              href="/compare"
              aria-label={`Compare, ${compareCount} selected vehicles`}
              title="Compare vehicles"
              className="relative flex h-11 w-11 items-center justify-center text-white/80 transition hover:text-[#C5A66A] xl:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A66A]"
            >
              <CompareIcon />
              <CountBadge count={compareCount} />
            </Link>
<div className="relative">
  <button
    type="button"
    aria-label={`Notifications, ${unreadCount} unread`}
    aria-expanded={notificationOpen}
    onClick={() => setNotificationOpen((open) => !open)}
    className="relative flex h-10 w-9 items-center justify-center text-white/80 transition hover:text-[#C5A66A]"
  >
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    <CountBadge count={unreadCount} />
  </button>

  <AnimatePresence>
    {notificationOpen && (
      <>
        <button
          type="button"
          aria-label="Close notifications"
          onClick={() => setNotificationOpen(false)}
          className="fixed inset-0 z-[70] cursor-default"
        />
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.18 }}
          className="absolute right-0 top-14 z-[80] w-[min(390px,calc(100vw-32px))] overflow-hidden border border-white/10 bg-[#171D20] shadow-2xl shadow-black/40"
        >
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div>
              <p className="text-[9px] tracking-[0.25em] text-[#C5A66A]">PRESTIGE CROWN</p>
              <h3 className="mt-1 text-sm tracking-[0.12em] text-white">Notifications</h3>
            </div>
            <button
              type="button"
              disabled={unreadCount === 0}
              onClick={() => void markNotificationsRead(notifications.filter((item) => !item.read).map((item) => item.key))}
              className="text-[9px] tracking-wider text-[#C5A66A] transition hover:text-white disabled:cursor-default disabled:opacity-30"
            >
              MARK AS READ
            </button>
          </div>

          <div className="max-h-[min(65vh,440px)] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm text-white/75">No notifications yet</p>
                <p className="mt-2 text-xs leading-6 text-white/35">Auction and Concierge updates will appear here.</p>
              </div>
            ) : (
              notifications.map((item) => (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={() => {
                    void markNotificationsRead([item.key]);
                    setNotificationOpen(false);
                  }}
                  className={`block border-b border-white/[0.06] px-5 py-4 transition hover:bg-white/[0.04] ${item.read ? "opacity-55" : "bg-[#C5A66A]/[0.045]"}`}
                >
                  <div className="flex items-start gap-3">
                    <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${item.read ? "bg-white/20" : "bg-[#C5A66A]"}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-medium text-white">{item.title}</span>
                      <span className="mt-1 block text-[11px] leading-5 text-white/45">{item.message}</span>
                      <span className="mt-2 block text-[9px] tracking-wider text-white/25">
                        {new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.created_at))}
                      </span>
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </motion.div>
      </>
    )}
  </AnimatePresence>
</div>

{accountDestination ? (
  <div className="relative hidden xl:block">
    <button
      type="button"
      aria-expanded={accountMenuOpen}
      aria-haspopup="menu"
      onClick={() => setAccountMenuOpen((open) => !open)}
      className="inline-flex min-h-11 items-center border border-[#C5A66A]/70 px-4 text-[9px] font-semibold tracking-[0.14em] text-[#C5A66A] transition-colors hover:bg-[#C5A66A] hover:text-[#101416]"
    >
      {accountDestination === "/admin" ? "ADMIN" : "MY ACCOUNT"}
    </button>
    <AnimatePresence>
      {accountMenuOpen && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 4 }}
          transition={{ duration: 0.16 }}
          role="menu"
          className="absolute right-0 top-full z-[90] mt-2 min-w-48 border border-white/10 bg-[#252D30] p-2 shadow-xl"
        >
          <Link
            href={accountDestination}
            role="menuitem"
            onClick={() => setAccountMenuOpen(false)}
            className="flex min-h-11 items-center px-3 text-[10px] font-semibold tracking-[0.1em] text-white/85 transition-colors hover:bg-white/[0.05] hover:text-[#C5A66A]"
          >
            {accountDestination === "/admin" ? "Admin workspace" : "Customer account"}
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => void handleLogout()}
            className="flex min-h-11 w-full items-center px-3 text-left text-[10px] font-semibold tracking-[0.1em] text-white/55 transition-colors hover:bg-white/[0.05] hover:text-white"
          >
            Sign out
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  </div>
) : (
  <Link
    href="/login"
    className="hidden min-h-11 items-center justify-center border border-[#C5A66A]/70 px-5 text-[9px] font-semibold tracking-[0.16em] text-[#C5A66A] transition-colors hover:bg-[#C5A66A] hover:text-[#101416] xl:inline-flex"
  >
    Sign In / Register
  </Link>
)}

<Link
  href="/contact"
  className="hidden items-center gap-3 border border-[#C5A66A]/70 px-5 py-3 text-[9px] font-semibold tracking-[0.2em] text-white transition-all duration-300 hover:bg-[#C5A66A] hover:text-[#101416] xl:inline-flex"
>
  Contact us <ArrowIcon diagonal />
</Link>
            <button
              type="button"
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className="group flex h-11 w-11 shrink-0 flex-col items-center justify-center gap-[7px] border border-white/20 transition hover:border-[#C5A66A]"
            >
              <motion.span
                animate={
                  menuOpen
                    ? { rotate: 45, y: 4.5, width: 21 }
                    : { rotate: 0, y: 0, width: 21 }
                }
                className="h-px bg-white"
              />
              <motion.span
                animate={
                  menuOpen
                    ? { rotate: -45, y: -4.5, width: 21 }
                    : { rotate: 0, y: 0, width: 14 }
                }
                className="h-px bg-white"
              />
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: reduceMotion ? 0.12 : 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 overflow-y-auto bg-[#101416] pt-[76px] lg:pt-[84px] text-white"
          >
            <div className="mx-auto grid min-h-[calc(100vh-76px)] lg:min-h-[calc(100vh-84px)] max-w-[1600px] lg:grid-cols-[1.05fr_0.95fr]">
              <div className="flex flex-col justify-center px-6 py-12 md:px-12 lg:px-20">
                <div className="flex items-center gap-3 text-[9px] font-semibold tracking-[0.28em] text-[#C5A66A]">
                  <span className="h-px w-8 bg-[#C5A66A]" />
                  Explore Prestige Crown
                </div>

                <div className="mt-9">
                  {menuItems.map((item, index) => (
                    <motion.div
                      key={item.href}
                      initial={reduceMotion ? false : { opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        delay: reduceMotion ? 0 : index * 0.045,
                        duration: reduceMotion ? 0.01 : 0.24,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      <Link
                        href={item.href}
                        onMouseEnter={() => setActiveMenu(index)}
                        onFocus={() => setActiveMenu(index)}
                        onClick={closeMenu}
                        className={`group flex items-center justify-between border-b py-4 transition-colors duration-300 ${
                          activeMenu === index
                            ? "border-[#C5A66A]/60"
                            : "border-white/10"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-0">
                          <span
                            className={`text-xl font-light tracking-tight transition-all duration-300 md:text-3xl ${
                              activeMenu === index
                                ? "translate-x-2 text-[#C5A66A]"
                                : "text-white/65 group-hover:translate-x-2 group-hover:text-white"
                            }`}
                          >
                            {item.title}
                            {item.href === "/wishlist" &&
                              wishlistCount > 0 && (
                                <span className="ml-3 text-xs text-[#C5A66A]">
                                  {wishlistCount}
                                </span>
                              )}
                            {item.href === "/compare" &&
                              compareCount > 0 && (
                                <span className="ml-3 text-xs text-[#C5A66A]">
                                  {compareCount}/3
                                </span>
                              )}
                          </span>
                        </span>

                        <span className="text-white/40 transition group-hover:translate-x-1 group-hover:text-[#C5A66A]">
                          <ArrowIcon diagonal />
                        </span>
                      </Link>
                    </motion.div>
                  ))}
                </div>

                <div className="mt-12 flex flex-wrap gap-8 text-[9px] tracking-[0.18em] text-white/45">
                  <Link
                    href="/contact"
                    onClick={closeMenu}
                    className="hover:text-[#C5A66A]"
                  >
                    KONTAK
                  </Link>
                  <Link
                    href="/about"
                    onClick={closeMenu}
                    className="hover:text-[#C5A66A]"
                  >
                    ABOUT US
                  </Link>
                  <span>THE PRESTIGE CROWN COLLECTION.</span>
                </div>
                <div className="mt-8 flex flex-wrap gap-3">
                  {accountDestination ? (
                    <>
                      <Link
                        href={accountDestination}
                        onClick={closeMenu}
                        className="inline-flex min-h-11 items-center border border-[#C5A66A]/60 px-5 text-[9px] font-semibold tracking-[0.14em] text-[#C5A66A] transition-colors hover:bg-[#C5A66A] hover:text-[#101416]"
                      >
                        {accountDestination === "/admin" ? "Admin workspace" : "Customer account"}
                      </Link>
                      <button
                        type="button"
                        onClick={() => { closeMenu(); void handleLogout(); }}
                        className="inline-flex min-h-11 items-center border border-white/15 px-5 text-[9px] font-semibold tracking-[0.14em] text-white/65 transition-colors hover:border-white/40 hover:text-white"
                      >
                        Sign out
                      </button>
                    </>
                  ) : (
                    <Link
                      href="/login"
                      onClick={closeMenu}
                      className="inline-flex min-h-11 items-center border border-[#C5A66A]/60 px-5 text-[9px] font-semibold tracking-[0.14em] text-[#C5A66A] transition-colors hover:bg-[#C5A66A] hover:text-[#101416]"
                    >
                      Sign In / Register
                    </Link>
                  )}
                </div>
              </div>

              <div className="relative hidden min-h-[600px] overflow-hidden lg:block">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeMenu}
                    initial={{ opacity: 0, scale: 1.08 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.03 }}
                    transition={{ duration: 0.65 }}
                    className="absolute inset-0 bg-cover bg-center"
                    style={{
                      backgroundImage: `url('${menuItems[activeMenu].image}')`,
                    }}
                  />
                </AnimatePresence>

                <div className="absolute inset-0 bg-gradient-to-t from-[#101416] via-[#101416]/10 to-transparent" />

                <div className="absolute bottom-14 left-12 right-12">
                  <p className="text-[9px] tracking-[0.28em] text-[#C5A66A]">
                    {menuItems[activeMenu].number} / PRESTIGE CROWN
                  </p>
                  <h3 className="mt-4 text-4xl font-light">
                    {menuItems[activeMenu].title}
                  </h3>
                  <p className="mt-3 text-sm text-white/60">
                    {menuItems[activeMenu].subtitle}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
