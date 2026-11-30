import Link from "next/link";

function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`pc-skeleton ${className}`} />;
}

export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading PRESTIGE CROWN"
      className="min-h-screen bg-[#101416] text-[#f7f5ef]"
    >
      <header className="pc-glass fixed inset-x-0 top-0 z-50 flex h-[76px] items-center justify-between px-5 sm:px-8">
        <Link href="/" aria-label="PRESTIGE CROWN home" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center border border-[#d7b76a]/60 text-[#d7b76a]">
            <span aria-hidden="true" className="text-xl">♛</span>
          </span>
          <span>
            <span className="block text-xs font-semibold tracking-[0.22em]">PRESTIGE</span>
            <span className="mt-1 block text-[9px] tracking-[0.42em] text-[#d7b76a]">CROWN</span>
          </span>
        </Link>
        <div className="hidden items-center gap-7 md:flex">
          <SkeletonBlock className="h-2 w-12" />
          <SkeletonBlock className="h-2 w-12" />
          <SkeletonBlock className="h-2 w-16" />
          <SkeletonBlock className="h-9 w-28 rounded-full" />
        </div>
        <SkeletonBlock className="h-9 w-9 rounded-full md:hidden" />
      </header>

      <section className="mx-auto max-w-[1440px] px-5 pb-16 pt-28 sm:px-8 lg:px-12">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div className="w-full max-w-md space-y-3">
            <SkeletonBlock className="h-2 w-28" />
            <SkeletonBlock className="h-9 w-4/5 sm:h-12" />
            <SkeletonBlock className="h-3 w-full max-w-sm" />
          </div>
          <SkeletonBlock className="hidden h-10 w-32 rounded-full sm:block" />
        </div>

        <div className="pc-bento-grid">
          <div className="pc-bento-card col-span-12 min-h-[240px] p-4 sm:col-span-8 sm:min-h-[390px] sm:p-6">
            <SkeletonBlock className="h-full min-h-[210px] w-full sm:min-h-[340px]" />
          </div>
          <div className="pc-bento-card col-span-12 space-y-4 p-5 sm:col-span-4 sm:p-6">
            <SkeletonBlock className="h-2 w-24" />
            <SkeletonBlock className="h-8 w-4/5" />
            <SkeletonBlock className="h-3 w-full" />
            <SkeletonBlock className="h-3 w-5/6" />
            <div className="grid grid-cols-2 gap-3 pt-5">
              <SkeletonBlock className="h-20" />
              <SkeletonBlock className="h-20" />
            </div>
            <SkeletonBlock className="mt-4 h-11 w-full rounded-full" />
          </div>
          <div className="pc-bento-card col-span-6 space-y-3 p-4 sm:col-span-4 sm:p-5">
            <SkeletonBlock className="h-2 w-20" />
            <SkeletonBlock className="h-7 w-1/2" />
            <SkeletonBlock className="h-3 w-full" />
          </div>
          <div className="pc-bento-card col-span-6 space-y-3 p-4 sm:col-span-4 sm:p-5">
            <SkeletonBlock className="h-2 w-20" />
            <SkeletonBlock className="h-7 w-1/2" />
            <SkeletonBlock className="h-3 w-full" />
          </div>
          <div className="pc-bento-card col-span-12 space-y-3 p-4 sm:col-span-4 sm:p-5">
            <SkeletonBlock className="h-2 w-20" />
            <SkeletonBlock className="h-7 w-1/2" />
            <SkeletonBlock className="h-3 w-full" />
          </div>
        </div>
        <span className="sr-only">Loading page content…</span>
      </section>
    </main>
  );
}
