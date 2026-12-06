"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import AdminLogoutButton from "./AdminLogoutButton";
import AdminMobileNavigation from "./AdminMobileNavigation";

const navigationGroups = [
  {
    label: "WORKSPACE",
    items: [
      { label: "Overview", href: "/admin" },
      { label: "Inventory", href: "/admin/inventory" },
      { label: "Selected Collection", href: "/admin/selected-collection" },
      { label: "Add vehicle", href: "/admin/inventory/new" },
      { label: "3D model library", href: "/admin/3d-models" },
    ],
  },
  {
    label: "CUSTOMER RELATIONS",
    items: [
      { label: "Concierge", href: "/admin/concierge" },
      { label: "Test Drive requests", href: "/admin/concierge?type=test_drive" },
      { label: "Vehicle Purchase & DP", href: "/admin/concierge?type=purchase_intention" },
      { label: "Customer support", href: "/admin/customer-support" },
    ],
  },
  {
    label: "AUCTION MANAGEMENT",
    items: [
      { label: "Auction sessions", href: "/admin/auctions" },
      { label: "Bid activity", href: "/admin/auctions/bids" },
      { label: "Auction approval", href: "/admin/auction-approval" },
      { label: "Auction Deposits", href: "/admin/auction-deposits" },
      { label: "Results", href: "/admin/auction-results" },
      { label: "Settlements", href: "/admin/auction-settlements" },
      { label: "Post-sale operations", href: "/admin/post-sale" },
      { label: "Auction Terms", href: "/auctions/terms" },
    ],
  },
];

const allItems = navigationGroups.flatMap((group) => group.items);

type AdminShellProps = {
  activeHref: string;
  title: string;
  eyebrow?: string;
  description?: string;
  children: ReactNode;
};

export default function AdminShell({
  activeHref,
  title,
  eyebrow = "ADMINISTRATION",
  description,
  children,
}: AdminShellProps) {
  const mobileItems = allItems.map((item) => ({
    ...item,
    active: item.href === activeHref,
  }));

  return (
    <main className="pc-admin min-h-screen overflow-x-clip bg-[#F4F3EE] text-[#111519] lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh min-h-0 flex-col bg-[#11161C] text-[#F7F7F4] lg:flex">
        <div className="border-b border-white/10 px-7 py-7">
          <Link href="/" className="flex items-center gap-3" aria-label="Prestige Crown website">
            <span className="flex h-10 w-10 items-center justify-center border border-[#C5A66A] text-[#C5A66A]">
              <svg width="25" height="25" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <path d="m4 10 7 6 5-11 5 11 7-6-3 15H7L4 10Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                <path d="M8 28h16" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </span>
            <span className="leading-none">
              <span className="block text-sm font-semibold tracking-[.18em]">PRESTIGE</span>
              <span className="mt-1.5 block text-[10px] tracking-[.38em] text-[#C5A66A]">CROWN</span>
            </span>
          </Link>
          <p className="mt-7 text-xs text-white/45">Administration workspace</p>
        </div>

        <nav aria-label="Admin navigation" className="min-h-0 flex-1 space-y-7 overflow-y-auto overscroll-contain px-4 py-6">
          {navigationGroups.map((group) => (
            <div key={group.label}>
              <p className="px-3 text-[9px] font-semibold tracking-[.17em] text-white/35">
                {group.label}
              </p>
              <div className="mt-3 space-y-1">
                {group.items.map((item) => {
                  const active = item.href === activeHref;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`group flex min-h-11 items-center gap-3 px-3 text-[13px] transition-colors duration-200 ${
                        active
                          ? "bg-[#1C3D6E] text-[#F7F7F4]"
                          : "text-[#B5BEC7] hover:bg-white/[.06] hover:text-white"
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${
                        active ? "bg-[#C5A66A]" : "bg-white/20 group-hover:bg-[#C5A66A]"
                      }`} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/10 px-6 py-5">
          <Link
            href="/"
            className="flex min-h-10 items-center text-xs text-white/55 transition-colors hover:text-[#C5A66A]"
          >
            ← View showroom
          </Link>
          <div className="mt-3">
            <AdminLogoutButton />
          </div>
        </div>
      </aside>

      <section className="min-w-0">
        <div className="bg-[#101416] lg:hidden">
          <AdminMobileNavigation items={mobileItems} />
        </div>

        <header className="sticky top-0 z-40 flex min-h-[84px] items-center justify-between gap-4 border-b border-[#D9D5CA] bg-[#FCFAF5]/95 px-5 backdrop-blur-md sm:px-8 lg:px-10">
          <div className="min-w-0">
            <p className="text-[9px] font-semibold tracking-[.2em] text-[#9A8050]">
              PRESTIGE CROWN <span className="px-1 text-[#C5A66A]">/</span> {eyebrow}
            </p>
            <h1 className="mt-2 truncate text-xl font-medium tracking-[-.035em] sm:text-2xl">
              {title}
            </h1>
            {description && (
              <p className="mt-1 max-w-2xl text-xs leading-5 text-[#73766F]">
                {description}
              </p>
            )}
          </div>
          <div className="shrink-0 lg:hidden">
            <AdminLogoutButton variant="light" />
          </div>
        </header>

        <div className="mx-auto w-full max-w-[1600px] px-5 py-7 sm:px-8 sm:py-9 lg:px-10 lg:py-10">
          {children}
        </div>
      </section>
    </main>
  );
}
