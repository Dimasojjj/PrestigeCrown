
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";

const WISHLIST_KEY = "prestige-crown-wishlist";
const COMPARE_KEY = "prestige-crown-compare";
const UPDATE_EVENT = "prestige-crown-vehicles-updated";

const menuItems = [
  {
    number: "01",
    title: "All Collection",
    subtitle: "Explore every automobile",
    href: "/shop",
    image:
      "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1800&q=85",
  },
  {
    number: "02",
    title: "New Arrivals",
    subtitle: "The latest expressions of performance",
    href: "/new-cars",
    image:
      "https://images.unsplash.com/photo-1503376780353-7e669276b70?auto=format&fit=crop&w=1800&q=85",
  },
  {
    number: "03",
    title: "Pre-Owned",
    subtitle: "Exceptional cars, carefully selected",
    href: "/used-cars",
    image:
      "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1800&q=85",
  },
  {
    number: "04",
    title: "Our Story",
    subtitle: "Discover the Prestige experience",
    href: "/about",
    image:
      "https://images.unsplash.com/photo-1493238792000-8113da705763?auto=format&fit=crop&w=1800&q=85",
  },
  {
    number: "05",
    title: "Wishlist",
    subtitle: "Your personally selected collection",
    href: "/wishlist",
    image:
      "https://images.unsplash.com/photo-1503376780353-7e669276b70?auto=format&fit=crop&w=1800&q=85",
  },
  {
    number: "06",
    title: "Compare Vehicles",
    subtitle: "Discover the differences between vehicles",
    href: "/compare",
    image:
      "https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=1800&q=85",
  },
  {
    number: "07",
    title: "Auctions",
    subtitle: "Explore exclusive vehicle auctions",
    href: "/auctions",
    image:
      "https://images.unsplash.com/photo-1503376780353-7e669276b70?auto=format&fit=crop&w=1800&q=85",
  },
];

function readCount(key: string) {
  try {
    const value = localStorage.getItem(key);
    if (!value) return 0;

    const parsed = JSON.parse(value);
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
      <span className="flex h-10 w-10 items-center justify-center border border-[#D7B76A] text-[#D7B76A]">
        <CrownMark />
      </span>
      <span className="leading-none">
        <span className="block text-[14px] font-semibold tracking-[0.22em]">
          PRESTIGE
        </span>
        <span className="mt-1.5 block text-[9px] tracking-[0.48em] text-[#D7B76A]">
          CROWN
        </span>
      </span>
    </Link>
  );
}

function CountBadge({ count }: { count: number }) {
  if (count === 0) return null;

  return (
    <span className="absolute -right-2 -top-2 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#D7B76A] px-1 text-[8px] font-bold text-[#151719]">
      {count > 9 ? "9+" : count}
    </span>
  );
}

export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [compareCount, setCompareCount] = useState(0);

  useEffect(() => {
    const updateCounts = () => {
      setWishlistCount(readCount(WISHLIST_KEY));
      setCompareCount(readCount(COMPARE_KEY));
    };

    updateCounts();

    window.addEventListener("storage", updateCounts);
    window.addEventListener(UPDATE_EVENT, updateCounts);

    return () => {
      window.removeEventListener("storage", updateCounts);
      window.removeEventListener(UPDATE_EVENT, updateCounts);
    };
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <motion.header
        initial={{ y: -90, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className={`fixed inset-x-0 top-0 z-[60] border-b transition-all duration-500 ${
          menuOpen
            ? "border-white/10 bg-[#111416]"
            : "border-white/10 bg-[#111416]/80 backdrop-blur-xl"
        }`}
      >
        <div className="mx-auto flex h-[82px] max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6 md:px-12 lg:px-20">
          <BrandLogo />

          <nav className="hidden items-center gap-6 xl:flex">
            <Link href="/" className="pc-nav-link">
              HOME
            </Link>
            <Link href="/shop" className="pc-nav-link">
              SHOP
            </Link>
            <Link href="/new-cars" className="pc-nav-link">
              NEW CARS
            </Link>
            <Link href="/used-cars" className="pc-nav-link">
              PRE-OWNED
            </Link>
            <Link href="/auctions" className="pc-nav-link">
              AUCTIONS
            </Link>

            <Link
              href="/compare"
              className="pc-nav-link flex items-center gap-2"
            >
              COMPARE
              {compareCount > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D7B76A] px-1 text-[8px] text-[#151719]">
                  {compareCount}
                </span>
              )}
            </Link>

            <Link href="/about" className="pc-nav-link">
              ABOUT
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            <Link
              href="/wishlist"  
              aria-label={`Wishlist, ${wishlistCount} saved vehicles`}
              title="Wishlist"
              className="relative flex h-10 w-9 items-center justify-center text-white/80 transition hover:text-[#D7B76A]"
            >
              <HeartIcon />
              <CountBadge count={wishlistCount} />
            </Link>

            <Link
              href="/compare"
              aria-label={`Compare, ${compareCount} selected vehicles`}
              title="Compare vehicles"
              className="relative flex h-10 w-9 items-center justify-center text-white/80 transition hover:text-[#D7B76A] xl:hidden"
            >
              <CompareIcon />
              <CountBadge count={compareCount} />
            </Link>
<Link
  href="/login"
  className="hidden items-center justify-center border border-[#D7B76A]/70 px-5 py-3 text-[9px] font-semibold tracking-[0.2em] text-[#D7B76A] transition-all duration-300 hover:bg-[#D7B76A] hover:text-[#151719] md:inline-flex"
>
  LOGIN
</Link>

<Link
  href="/contact"
  className="hidden items-center gap-3 border border-[#D7B76A]/70 px-5 py-3 text-[9px] font-semibold tracking-[0.2em] text-white transition-all duration-300 hover:bg-[#D7B76A] hover:text-[#151719] md:inline-flex"
>
  GET IN TOUCH <ArrowIcon diagonal />
</Link>
            <button
              type="button"
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className="group flex h-11 w-11 shrink-0 flex-col items-center justify-center gap-[7px] border border-white/20 transition hover:border-[#D7B76A]"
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
            initial={{ opacity: 0, clipPath: "inset(0 0 100% 0)" }}
            animate={{ opacity: 1, clipPath: "inset(0 0 0% 0)" }}
            exit={{ opacity: 0, clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.65, ease: [0.76, 0, 0.24, 1] }}
            className="fixed inset-0 z-50 overflow-y-auto bg-[#111416] pt-[82px] text-white"
          >
            <div className="mx-auto grid min-h-[calc(100vh-82px)] max-w-[1600px] lg:grid-cols-[1.05fr_0.95fr]">
              <div className="flex flex-col justify-center px-6 py-12 md:px-12 lg:px-20">
                <div className="flex items-center gap-3 text-[9px] font-semibold tracking-[0.28em] text-[#D7B76A]">
                  <span className="h-px w-8 bg-[#D7B76A]" />
                  EXPLORE PRESTIGE CROWN
                </div>

                <div className="mt-9">
                  {menuItems.map((item, index) => (
                    <motion.div
                      key={item.number}
                      initial={{ opacity: 0, x: -30 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        delay: 0.12 + index * 0.07,
                        duration: 0.5,
                      }}
                    >
                      <Link
                        href={item.href}
                        onMouseEnter={() => setActiveMenu(index)}
                        onFocus={() => setActiveMenu(index)}
                        onClick={closeMenu}
                        className={`group flex items-center justify-between border-b py-4 transition-colors duration-300 ${
                          activeMenu === index
                            ? "border-[#D7B76A]/60"
                            : "border-white/10"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-5">
                          <span className="text-[9px] tracking-widest text-[#D7B76A]">
                            {item.number}
                          </span>

                          <span
                            className={`text-xl font-light tracking-tight transition-all duration-300 md:text-3xl ${
                              activeMenu === index
                                ? "translate-x-2 text-[#D7B76A]"
                                : "text-white/65 group-hover:translate-x-2 group-hover:text-white"
                            }`}
                          >
                            {item.title}
                            {item.href === "/wishlist" &&
                              wishlistCount > 0 && (
                                <span className="ml-3 text-xs text-[#D7B76A]">
                                  {wishlistCount}
                                </span>
                              )}
                            {item.href === "/compare" &&
                              compareCount > 0 && (
                                <span className="ml-3 text-xs text-[#D7B76A]">
                                  {compareCount}/3
                                </span>
                              )}
                          </span>
                        </span>

                        <span className="text-white/40 transition group-hover:translate-x-1 group-hover:text-[#D7B76A]">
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
                    className="hover:text-[#D7B76A]"
                  >
                    CONTACT
                  </Link>
                  <Link
                    href="/about"
                    onClick={closeMenu}
                    className="hover:text-[#D7B76A]"
                  >
                    OUR STORY
                  </Link>
                  <span>DRIVE YOUR PRESTIGE.</span>
                </div>
              </div>
              <Link
  href="/login"
  onClick={closeMenu}
  className="text-[#D7B76A] transition hover:text-white"
>
  LOGIN / ACCOUNT
</Link>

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

                <div className="absolute inset-0 bg-gradient-to-t from-[#111416] via-[#111416]/10 to-transparent" />

                <div className="absolute bottom-14 left-12 right-12">
                  <p className="text-[9px] tracking-[0.28em] text-[#D7B76A]">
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
