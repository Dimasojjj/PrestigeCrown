import Link from "next/link";
import { CrownMark } from "./components/SiteHeader";

export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading Prestige Crown"
      className="min-h-screen bg-[#F4F3EE] text-[#111519]"
    >
      <header className="border-b border-[#111519]/15 bg-[#11161C] px-4 py-4 text-[#F7F7F4] sm:px-6 lg:px-10">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-[2px] bg-[#1C3D6E] border border-[#82AEEB]/40">
              <CrownMark size={22} />
            </span>
            <span className="pc-display text-[15px] font-bold tracking-[0.06em]">
              PRESTIGE CROWN
            </span>
          </Link>
          <span className="text-xs font-medium text-[#B5BEC7]">Preparing showroom</span>
        </div>
      </header>

      <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
        <div className="mb-8 space-y-3">
          <div className="pc-skeleton pc-skeleton--light h-10 w-72 max-w-full" />
          <div className="pc-skeleton pc-skeleton--light h-4 w-96 max-w-full" />
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
          <div className="pc-skeleton pc-skeleton--light min-h-[320px] sm:min-h-[460px]" />
          <div className="space-y-4 border border-[#111519]/12 bg-white p-6">
            <div className="pc-skeleton pc-skeleton--light h-7 w-2/3" />
            <div className="pc-skeleton pc-skeleton--light h-4 w-1/2" />
            <div className="grid grid-cols-2 gap-4 py-4">
              <div className="pc-skeleton pc-skeleton--light h-16" />
              <div className="pc-skeleton pc-skeleton--light h-16" />
            </div>
            <div className="pc-skeleton pc-skeleton--light h-11 w-full" />
          </div>
        </div>
        <span className="sr-only">Loading page content…</span>
      </section>
    </main>
  );
}
