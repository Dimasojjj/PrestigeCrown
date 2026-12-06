import Link from "next/link";
import { CrownMark } from "./SiteHeader";

const footerLinkClass =
  "inline-flex min-h-9 items-center text-sm text-[#A5ADAE] transition-colors duration-200 hover:text-[#E0CCA0]";

export default function SiteFooter() {
  return (
    <footer className="pc-dark-surface border-t border-white/10 px-4 pb-8 pt-14 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-[1440px]">
        <div className="grid gap-12 border-b border-white/10 pb-12 md:grid-cols-[1.5fr_0.8fr_1fr] lg:gap-20">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-3 text-[#F3F0E8]"
            >
              <span className="flex h-10 w-10 items-center justify-center border border-[#E0CCA0] bg-[#C5A66A] text-[#101416]">
                <CrownMark size={22} />
              </span>
              <span className="leading-none">
                <span className="pc-display block text-base font-bold tracking-[0.06em]">
                  PRESTIGE CROWN
                </span>
                <span className="mt-1 block text-[10px] tracking-[0.16em] text-[#A5ADAE]">
                  CURATED AUTOMOTIVE SHOWROOM
                </span>
              </span>
            </Link>

            <p className="mt-6 max-w-md text-sm leading-7 text-[#A5ADAE]">
              A considered collection of pre-owned performance and collector
              vehicles, supported by documented details and personal
              concierge assistance.
            </p>

            <p className="mt-7 text-[10px] font-semibold tracking-[0.2em] text-[#C5A66A]">
              DRIVE YOUR PRESTIGE
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-[0.16em] text-[#F3F0E8]">
              THE SHOWROOM
            </h2>
            <ul className="mt-5 space-y-2">
              <li><Link href="/shop" className={footerLinkClass}>Collection</Link></li>
              <li><Link href="/compare" className={footerLinkClass}>Compare vehicles</Link></li>
              <li><Link href="/wishlist" className={footerLinkClass}>Saved shortlist</Link></li>
              <li><Link href="/services" className={footerLinkClass}>Showroom services</Link></li>
              <li><Link href="/about" className={footerLinkClass}>About Prestige Crown</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-[0.16em] text-[#F3F0E8]">
              ASSISTANCE
            </h2>
            <ul className="mt-5 space-y-2">
              <li><Link href="/auctions" className={footerLinkClass}>Auction lots</Link></li>
              <li><Link href="/auctions/terms" className={footerLinkClass}>Auction terms & procedures</Link></li>
              <li><Link href="/concierge" className={footerLinkClass}>Private concierge</Link></li>
              <li><Link href="/contact" className={footerLinkClass}>Contact showroom</Link></li>
              <li><Link href="/login" className={footerLinkClass}>Account sign in</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-7 flex flex-col gap-3 text-xs text-[#A5ADAE] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Prestige Crown. All rights reserved.</p>
          <p className="max-w-xl leading-5 sm:text-right">
            Auction deposit and verification records on this site are
            for account record purposes only. No payments or identity verification are processed.
          </p>
        </div>
      </div>
    </footer>
  );
}
