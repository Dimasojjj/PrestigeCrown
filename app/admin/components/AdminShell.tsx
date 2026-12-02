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

function CrownMark() {
  return (
    <svg width="25" height="25" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="m4 10 7 6 5-11 5 11 7-6-3 15H7L4 10Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M8 28h16" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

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
    <main className="pc-admin min-h-screen overflow-x-clip bg-[#F3F0E8] text-[#202527] lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh min-h-0 flex-col border-r border-[#DDD8CC] bg-white text-[#202527] lg:flex">
        <div className="border-b border-[#E5E1D8] px-7 py-7">
          <Link href="/" className="flex items-center gap-3" aria-label="Prestige Crown website">
            <span className="flex h-11 w-11 items-center justify-center border border-[#D7B66B] text-[#A77B2E]">
              <CrownMark />
            </span>
            <span className="leading-none">
              <span className="block text-sm font-bold tracking-[.18em] text-[#202527]">PRESTIGE</span>
              <span className="mt-1.5 block text-[10px] tracking-[.38em] text-[#A77B2E]">CROWN</span>
            </span>
          </Link>
          <div className="mt-7 flex items-center gap-2 rounded-lg bg-[#F3F0E8] px-3 py-2.5">
            <span className="h-2 w-2 rounded-full bg-[#2F9B72]" />
            <p className="text-[11px] font-medium text-[#687074]">Showroom administration</p>
          </div>
        </div>

        <nav aria-label="Admin navigation" className="min-h-0 flex-1 space-y-7 overflow-y-auto overscroll-contain px-4 py-6">
          {navigationGroups.map((group) => (
            <div key={group.label}>
              <p className="px-3 text-[9px] font-bold tracking-[.16em] text-[#9AA4B5]">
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
                      className={`group flex min-h-11 items-center gap-3 rounded-lg px-3 text-[12px] font-semibold transition-colors duration-200 ${
                        active
                          ? "bg-[#F1E8D7] text-[#8B6828]"
                          : "text-[#687074] hover:bg-[#F3F0E8] hover:text-[#202527]"
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${
                        active ? "bg-[#8B6828]" : "bg-[#B8B4AA] group-hover:bg-[#8B6828]"
                      }`} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-[#E5E1D8] px-6 py-5">
          <Link
            href="/"
            className="flex min-h-10 items-center text-xs font-medium text-[#687074] transition-colors hover:text-[#8B6828]"
          >
            ← View showroom
          </Link>
          <div className="mt-3">
            <AdminLogoutButton variant="light" />
          </div>
        </div>
      </aside>

      <section className="min-w-0">
        <div className="border-b border-[#DDD8CC] bg-white lg:hidden">
          <AdminMobileNavigation items={mobileItems} />
        </div>

        <header className="sticky top-0 z-40 flex min-h-[88px] items-center justify-between gap-4 border-b border-[#DDD8CC] bg-white/95 px-5 backdrop-blur-md sm:px-8 lg:px-10">
          <div className="min-w-0">
            <p className="text-[9px] font-bold tracking-[.19em] text-[#687074]">
              PRESTIGE CROWN <span className="px-1 text-[#8B6828]">/</span> {eyebrow}
            </p>
            <h1 className="mt-2 truncate text-xl font-bold tracking-[-.035em] text-[#202527] sm:text-2xl">
              {title}
            </h1>
            {description && (
              <p className="mt-1 max-w-2xl text-xs leading-5 text-[#687074]">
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
