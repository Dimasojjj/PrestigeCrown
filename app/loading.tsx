import Link from "next/link";

function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`pc-skeleton ${className}`} />;
}

export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="Memuat Prestige Crown"
      className="pc-branded-loading min-h-screen bg-[#101416] text-[#F3F0E8]"
    >
      <header className="pc-branded-loading__header fixed inset-x-0 top-0 z-50 flex h-[72px] items-center justify-between px-5 sm:px-8">
        <Link href="/" aria-label="PRESTIGE CROWN home" className="flex items-center gap-3">
          <span className="pc-branded-loading__mark flex h-10 w-10 items-center justify-center border border-[#C5A66A]/60 text-[#D8C49A]">
            <svg viewBox="0 0 32 32" width="28" height="28" fill="none" aria-hidden="true">
              <path d="m4 10 7 6 5-11 5 11 7-6-3 15H7L4 10Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
              <path d="M8 28h16" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </span>
          <span>
            <span className="block text-xs font-semibold tracking-[0.22em]">PRESTIGE</span>
            <span className="mt-1 block text-[9px] tracking-[0.42em] text-[#C5A66A]">CROWN</span>
          </span>
        </Link>
        <span className="text-[9px] tracking-[.2em] text-white/35">DRIVE YOUR PRESTIGE</span>
      </header>

      <section className="mx-auto flex min-h-screen max-w-[1440px] flex-col justify-center px-5 pb-16 pt-28 sm:px-8 lg:px-12">
        <div className="pc-branded-loading__intro mb-8 flex items-end justify-between gap-5">
          <div>
            <p className="text-[9px] tracking-[.24em] text-[#C5A66A]">A MORE CONSIDERED DRIVE</p>
            <h1 className="pc-branded-loading__title mt-4 font-serif text-5xl font-light tracking-[-.06em] sm:text-7xl">The collection awaits.</h1>
          </div>
          <span className="hidden text-[9px] tracking-[.2em] text-white/35 sm:block">EST. 2026</span>
        </div>

        <div className="pc-branded-loading__layout grid gap-3 lg:grid-cols-[1.45fr_.8fr]">
          <div className="pc-branded-loading__visual relative min-h-[260px] overflow-hidden sm:min-h-[430px]">
            <div className="pc-branded-loading__light" />
            <div className="pc-branded-loading__scan" />
            <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between">
              <span className="text-[9px] tracking-[.2em] text-white/50">PRESTIGE CROWN / SHOWROOM</span>
              <span className="pc-branded-loading__pulse h-2 w-2 rounded-full bg-[#C5A66A]" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <div className="pc-branded-loading__panel flex min-h-[150px] flex-col justify-between p-5">
              <SkeletonBlock className="h-2 w-20" />
              <div className="space-y-3">
                <SkeletonBlock className="h-7 w-4/5" />
                <SkeletonBlock className="h-2 w-full" />
                <SkeletonBlock className="h-2 w-3/4" />
              </div>
            </div>
            <div className="pc-branded-loading__panel flex min-h-[150px] flex-col justify-between p-5">
              <SkeletonBlock className="h-2 w-24" />
              <div className="grid grid-cols-2 gap-3">
                <SkeletonBlock className="h-16" />
                <SkeletonBlock className="h-16" />
              </div>
              <SkeletonBlock className="h-2 w-2/3" />
            </div>
          </div>
        </div>

        <div className="mt-7 flex items-center gap-4">
          <span className="pc-branded-loading__progress h-px flex-1 bg-white/10" />
          <span className="text-[9px] tracking-[.22em] text-white/40">PREPARING YOUR EXPERIENCE</span>
        </div>
        <span className="sr-only">Loading page content…</span>
      </section>
    </main>
  );
}
