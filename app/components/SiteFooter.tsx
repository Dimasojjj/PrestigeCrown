import Link from "next/link";
import { CrownMark } from "./SiteHeader";

export default function SiteFooter() {
  return (
    <footer className="pc-dark-surface border-t border-white/12 px-4 pb-10 pt-14 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-[1440px]">
        <div className="grid gap-10 border-b border-white/12 pb-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Link href="/" className="inline-flex items-center gap-3 text-[#F7F7F4]">
              <span className="flex h-10 w-10 items-center justify-center rounded-[2px] bg-[#1C3D6E] border border-[#82AEEB]/40 text-[#F7F7F4]">
                <CrownMark size={22} />
              </span>
              <span className="leading-none">
                <span className="pc-display block text-base font-bold tracking-[0.06em]">
                  PRESTIGE CROWN
                </span>
                <span className="mt-1 block text-xs text-[#B5BEC7]">
                  Curated Automotive Showroom
                </span>
              </span>
            </Link>
            <p className="mt-5 max-w-md text-sm leading-6 text-[#B5BEC7]">
              Curated pre-owned collector and performance vehicles presented with real photography,
              recorded specifications, transparent demonstration auctions, and personal concierge support.
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-[#F7F7F4]">Showroom</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[#B5BEC7]">
              <li>
                <Link href="/shop" className="inline-flex min-h-9 items-center transition-colors hover:text-[#F7F7F4]">
                  Collection
                </Link>
              </li>
              <li>
                <Link href="/compare" className="inline-flex min-h-9 items-center transition-colors hover:text-[#F7F7F4]">
                  Compare vehicles
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className="inline-flex min-h-9 items-center transition-colors hover:text-[#F7F7F4]">
                  Saved shortlist
                </Link>
              </li>
              <li>
                <Link href="/services" className="inline-flex min-h-9 items-center transition-colors hover:text-[#F7F7F4]">
                  Showroom services
                </Link>
              </li>
              <li>
                <Link href="/about" className="inline-flex min-h-9 items-center transition-colors hover:text-[#F7F7F4]">
                  About Prestige Crown
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-[#F7F7F4]">Auctions & Concierge</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[#B5BEC7]">
              <li>
                <Link href="/auctions" className="inline-flex min-h-9 items-center transition-colors hover:text-[#F7F7F4]">
                  Auction lots
                </Link>
              </li>
              <li>
                <Link href="/auctions/terms" className="inline-flex min-h-9 items-center transition-colors hover:text-[#F7F7F4]">
                  Auction terms & procedures
                </Link>
              </li>
              <li>
                <Link href="/contact" className="inline-flex min-h-9 items-center transition-colors hover:text-[#F7F7F4]">
                  Contact concierge
                </Link>
              </li>
              <li>
                <Link href="/login" className="inline-flex min-h-9 items-center transition-colors hover:text-[#F7F7F4]">
                  Account sign in
                </Link>
              </li>
              <li>
                <a
                  href="mailto:hello@prestigecrown.example"
                  className="inline-flex min-h-9 items-center transition-colors hover:text-[#F7F7F4]"
                >
                  hello@prestigecrown.example
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col justify-between gap-3 text-xs text-[#B5BEC7] sm:flex-row sm:items-center">
          <p>© 2026 Prestige Crown. All rights reserved.</p>
          <p>Auction deposit and verification records on this site are demonstration-only.</p>
        </div>
      </div>
    </footer>
  );
}
