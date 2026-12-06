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
    title: "Collection",
    subtitle: "Browse every curated vehicle with recorded specifications and condition notes.",
    href: "/shop",
    image:
      "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1800&q=85",
  },
  {
    title: "Auctions",
    subtitle: "Explore live, scheduled, and completed auction listings and review the auction rules.",
    href: "/auctions",
    image:
      "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1800&q=85",
  },
  {
    title: "Services",
    subtitle: "Private viewings, vehicle sourcing, inspection guidance, and concierge support.",
    href: "/services",
    image:
      "https://images.unsplash.com/photo-1489824904134-891ab64532f1?auto=format&fit=crop&w=1800&q=85",
  },
  {
    title: "About",
    subtitle: "How Prestige Crown selects, documents, and presents each vehicle.",
    href: "/about",
    image:
      "https://images.unsplash.com/photo-1493238792000-8113da705763?auto=format&fit=crop&w=1800&q=85",
  },
  {
    title: "Contact",
    subtitle: "Speak directly with our showroom concierge about availability or a viewing.",
    href: "/contact",
    image:
      "https://images.unsplash.com/photo-1504215680853-026ed2a45def?auto=format&fit=crop&w=1800&q=85",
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
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {diagonal ? (
        <path
          d="M7 17 17 7M7 7h10v10"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M4 12h15m-6-6 6 6-6 6"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M20.8 8.8c0 4.2-8.8 10-8.8 10s-8.8-5.8-8.8-10A4.7 4.7 0 0 1 12 6.2a4.7 4.7 0 0 1 8.8 2.6Z"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CompareIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M8 4 4 8l4 4M4 8h12a4 4 0 0 1 4 4v1M16 20l4-4-4-4m4 4H8a4 4 0 0 1-4-4v-1"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CrownMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path
        d="m4 11 7 5.5L16 6l5 10.5L28 11l-3 14H7L4 11Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M8 28h16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function BrandLogo() {
  return (
    <Link
      href="/"
      aria-label="Prestige Crown Home"
      className="flex items-center gap-3 text-[#F3F0E8] shrink-0"
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-[2px] bg-[#C5A66A] border border-[#E0CCA0] text-[#101416]">
        <CrownMark size={22} />
      </span>
      <span className="leading-none">
        <span className="pc-display block text-base font-bold tracking-[0.06em] text-[#F3F0E8]">
          PRESTIGE CROWN
        </span>
        <span className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-[#A5ADAE]">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#C5A66A]" aria-hidden="true" />
          Automotive Atelier
        </span>
      </span>
    </Link>
  );
}

function CountBadge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="pc-numeric absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#C5A66A] px-1 text-[10px] font-bold text-[#101416]">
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
        // Keep guest navigation available when session lookup fails.
      }
    }
    void loadAccountDestination();
    return () => {
      active = false;
    };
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
        const response = await fetch("/api/account/notifications", { cache: "no-store" });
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
        // Keep header usable if notification endpoint fails.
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
      current.map((item) => (keys.includes(item.key) ? { ...item, read: true } : item))
    );
    setUnreadCount((count) =>
      Math.max(0, count - notifications.filter((item) => keys.includes(item.key) && !item.read).length)
    );

    try {
      await fetch("/api/account/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keys }),
        keepalive: true,
      });
    } catch {
      // Next refresh reconciles state.
    }
  };

  useEffect(() => {
    if (!menuOpen && !notificationOpen && !accountMenuOpen) return;
    const previousOverflow = menuOpen ? document.body.style.overflow : "";
    if (menuOpen) document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setNotificationOpen(false);
        setAccountMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      if (menuOpen) document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen, notificationOpen, accountMenuOpen]);

  return (
    <>
      <header
        className={`pc-site-header fixed inset-x-0 top-0 z-[60] transition-colors duration-200 ${
          menuOpen ? "bg-[#101416] border-b border-white/15" : "pc-glass-header"
        }`}
      >
        <div className="mx-auto flex h-[74px] md:h-[84px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
          <BrandLogo />

          <nav aria-label="Main navigation" className="hidden items-center gap-5 xl:flex">
            <Link href="/" aria-current={pathname === "/" ? "page" : undefined} className="pc-nav-link">
              Home
            </Link>
            <Link
              href="/shop"
              aria-current={pathname.startsWith("/shop") ? "page" : undefined}
              className="pc-nav-link"
            >
              Collection
            </Link>
            <Link
              href="/services"
              aria-current={pathname === "/services" ? "page" : undefined}
              className="pc-nav-link"
            >
              Experience
            </Link>
            <Link
              href="/concierge"
              aria-current={pathname === "/concierge" ? "page" : undefined}
              className="pc-nav-link"
            >
              Concierge
            </Link>
            <Link
              href="/auctions"
              aria-current={pathname.startsWith("/auctions") ? "page" : undefined}
              className="pc-nav-link"
            >
              Auction
            </Link>
            <Link
              href="/about"
              aria-current={pathname === "/about" ? "page" : undefined}
              className="pc-nav-link"
            >
              About
            </Link>
            <Link
              href="/compare"
              aria-current={pathname === "/compare" ? "page" : undefined}
              className="pc-nav-link whitespace-nowrap"
            >
              Compare
              {compareCount > 0 && (
                <span className="pc-numeric ml-1.5 rounded-[2px] bg-[#C5A66A] px-1.5 py-0.5 text-[11px] font-semibold text-[#101416]">
                  {compareCount}/{MAX_COMPARE_VEHICLES}
                </span>
              )}
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              href="/wishlist"
              aria-label={`Wishlist, ${wishlistCount} saved vehicles`}
              title="Wishlist"
              className="relative flex h-11 w-11 items-center justify-center rounded-[2px] text-[#F3F0E8]/85 transition-colors hover:bg-white/10 hover:text-[#F3F0E8]"
            >
              <HeartIcon />
              <CountBadge count={wishlistCount} />
            </Link>

            <Link
              href="/compare"
              aria-label={`Compare, ${compareCount} selected vehicles`}
              title="Compare vehicles"
              className="relative flex h-11 w-11 items-center justify-center rounded-[2px] text-[#F3F0E8]/85 transition-colors hover:bg-white/10 hover:text-[#F3F0E8] xl:hidden"
            >
              <CompareIcon />
              <CountBadge count={compareCount} />
            </Link>

            <div className="relative">
              <button
                type="button"
                aria-label={`Notifications, ${unreadCount} unread`}
                aria-expanded={notificationOpen}
                onClick={() => {
                  setAccountMenuOpen(false);
                  setNotificationOpen((open) => !open);
                }}
                className="relative flex h-11 w-11 items-center justify-center rounded-[2px] text-[#F3F0E8]/85 transition-colors hover:bg-white/10 hover:text-[#F3F0E8]"
              >
                <BellIcon />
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
                      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 top-13 z-[80] w-[min(380px,calc(100vw-24px))] overflow-hidden rounded-[4px] border border-white/15 bg-[#171D20] text-[#F3F0E8] shadow-[0_24px_56px_rgb(17_22_28/45%)]"
                    >
                      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
                        <h3 className="text-sm font-semibold text-[#F3F0E8]">Notifications</h3>
                        <button
                          type="button"
                          disabled={unreadCount === 0}
                          onClick={() =>
                            void markNotificationsRead(
                              notifications.filter((item) => !item.read).map((item) => item.key)
                            )
                          }
                          className="min-h-9 px-2 text-xs font-semibold text-[#E0CCA0] transition hover:text-[#F3F0E8] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Mark all read
                        </button>
                      </div>

                      <div className="max-h-[min(60vh,420px)] overflow-y-auto">
                        {notifications.length === 0 ? (
                          <div className="px-5 py-10 text-center">
                            <p className="text-sm font-medium text-[#F3F0E8]">No notifications yet</p>
                            <p className="mt-1.5 text-xs leading-5 text-[#A5ADAE]">
                              Auction and concierge updates appear here when you are signed in.
                            </p>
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
                              className={`block border-b border-white/10 px-4 py-3.5 transition-colors hover:bg-white/[0.06] ${
                                item.read ? "opacity-70" : "bg-[#C5A66A]/25"
                              }`}
                            >
                              <div className="flex items-start gap-3">
                                <span
                                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                                    item.read ? "bg-white/25" : "bg-[#C5A66A]"
                                  }`}
                                />
                                <span className="min-w-0 flex-1">
                                  <span className="block text-sm font-medium text-[#F3F0E8]">
                                    {item.title}
                                  </span>
                                  <span className="mt-1 block text-xs leading-5 text-[#A5ADAE]">
                                    {item.message}
                                  </span>
                                  <time
                                    dateTime={item.created_at}
                                    className="pc-numeric mt-1.5 block text-xs text-[#A5ADAE]/75"
                                  >
                                    {new Intl.DateTimeFormat("en-US", {
                                      dateStyle: "medium",
                                      timeStyle: "short",
                                    }).format(new Date(item.created_at))}
                                  </time>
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
                  onClick={() => {
                    setNotificationOpen(false);
                    setAccountMenuOpen((open) => !open);
                  }}
                  className="inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-white/25 px-3.5 text-xs font-semibold text-[#F3F0E8] transition-colors hover:border-[#E0CCA0] hover:bg-white/10"
                >
                  {accountDestination === "/admin" ? "Admin" : "Account"}
                </button>
                <AnimatePresence>
                  {accountMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{ duration: 0.14 }}
                      role="menu"
                      className="absolute right-0 top-full z-[90] mt-2 min-w-48 rounded-[4px] border border-white/15 bg-[#171D20] p-1.5 shadow-xl"
                    >
                      <Link
                        href={accountDestination}
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex min-h-11 items-center rounded-[2px] px-3 text-sm font-medium text-[#F3F0E8] transition-colors hover:bg-white/10"
                      >
                        {accountDestination === "/admin" ? "Admin workspace" : "Customer account"}
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => void handleLogout()}
                        className="flex min-h-11 w-full items-center rounded-[2px] px-3 text-left text-sm font-medium text-[#A5ADAE] transition-colors hover:bg-white/10 hover:text-[#F3F0E8]"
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
                className="hidden min-h-11 items-center justify-center rounded-[2px] border border-white/25 px-3.5 text-xs font-semibold text-[#F3F0E8] transition-colors hover:border-[#E0CCA0] hover:bg-white/10 xl:inline-flex"
              >
                Sign in
              </Link>
            )}

            <Link
              href="/contact"
              className="hidden min-h-11 items-center gap-2 rounded-[2px] bg-[#C5A66A] px-4 text-xs font-semibold text-[#101416] transition-colors hover:bg-[#E0CCA0] xl:inline-flex"
            >
              Contact
              <ArrowIcon diagonal />
            </Link>

            <button
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className="flex h-11 items-center gap-2 rounded-[2px] border border-white/25 px-3 text-xs font-semibold text-[#F3F0E8] transition-colors hover:border-[#E0CCA0] hover:bg-white/10"
            >
              <span className="hidden sm:inline">{menuOpen ? "Close" : "Menu"}</span>
              <span className="flex flex-col gap-1.5" aria-hidden="true">
                <span
                  className={`block h-[1.5px] w-4 bg-current transition-transform ${
                    menuOpen ? "translate-y-[3.75px] rotate-45" : ""
                  }`}
                />
                <span
                  className={`block h-[1.5px] w-4 bg-current transition-transform ${
                    menuOpen ? "-translate-y-[3.75px] -rotate-45" : ""
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: reduceMotion ? 0.12 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="pc-dark-surface fixed inset-0 z-50 overflow-y-auto pt-[74px] md:pt-[84px]"
          >
            <div className="mx-auto grid min-h-[calc(100vh-84px)] max-w-[1440px] lg:grid-cols-[1.05fr_0.95fr]">
              <div className="flex flex-col justify-between px-5 py-10 sm:px-8 lg:px-14 lg:py-14">
                <div>
                  <p className="text-xs font-semibold text-[#E0CCA0]">Showroom Directory</p>
                  <nav aria-label="Full navigation" className="mt-6 divide-y divide-white/12 border-y border-white/12">
                    {menuItems.map((item, index) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onMouseEnter={() => setActiveMenu(index)}
                        onFocus={() => setActiveMenu(index)}
                        onClick={() => setMenuOpen(false)}
                        className="group flex min-h-14 items-center justify-between gap-4 py-4 transition-colors"
                      >
                        <span className="min-w-0">
                          <span
                            className={`pc-display block text-2xl font-semibold sm:text-3xl transition-colors ${
                              activeMenu === index
                                ? "text-[#F3F0E8]"
                                : "text-[#A5ADAE] group-hover:text-[#F3F0E8]"
                            }`}
                          >
                            {item.title}
                          </span>
                          <span className="mt-1 block text-xs text-[#A5ADAE]">
                            {item.subtitle}
                          </span>
                        </span>
                        <span className="shrink-0 text-[#E0CCA0] transition-transform group-hover:translate-x-1">
                          <ArrowIcon diagonal />
                        </span>
                      </Link>
                    ))}
                  </nav>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-3 pt-4">
                  <Link
                    href="/wishlist"
                    onClick={() => setMenuOpen(false)}
                    className="pc-btn pc-btn-outline-dark"
                  >
                    Wishlist ({wishlistCount})
                  </Link>
                  <Link
                    href="/compare"
                    onClick={() => setMenuOpen(false)}
                    className="pc-btn pc-btn-outline-dark"
                  >
                    Compare ({compareCount}/{MAX_COMPARE_VEHICLES})
                  </Link>
                  {accountDestination ? (
                    <>
                      <Link
                        href={accountDestination}
                        onClick={() => setMenuOpen(false)}
                        className="pc-btn pc-btn-cobalt"
                      >
                        {accountDestination === "/admin" ? "Admin workspace" : "Customer account"}
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          void handleLogout();
                        }}
                        className="pc-btn pc-btn-outline-dark"
                      >
                        Sign out
                      </button>
                    </>
                  ) : (
                    <Link
                      href="/login"
                      onClick={() => setMenuOpen(false)}
                      className="pc-btn pc-btn-signal"
                    >
                      Sign in / Register
                    </Link>
                  )}
                </div>
              </div>

              <div className="relative hidden min-h-[540px] overflow-hidden border-l border-white/10 lg:block">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeMenu}
                    initial={{ opacity: 0, scale: 1.03 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.45 }}
                    className="absolute inset-0 bg-cover bg-center"
                    style={{ backgroundImage: `url('${menuItems[activeMenu].image}')` }}
                  />
                </AnimatePresence>
                <div className="absolute inset-0 bg-gradient-to-t from-[#101416] via-[#101416]/35 to-transparent" />
                <div className="absolute inset-x-10 bottom-10">
                  <h3 className="pc-display text-3xl font-bold text-[#F3F0E8]">
                    {menuItems[activeMenu].title}
                  </h3>
                  <p className="mt-2 max-w-md text-sm leading-6 text-[#A5ADAE]">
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
