import Link from "next/link";

export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="Memuat halaman Prestige Crown"
      className="flex min-h-screen items-center justify-center bg-[#101416] px-5 text-[#F3F0E8]"
    >
      <div
        className="flex w-full max-w-sm flex-col items-center text-center"
        role="status"
        aria-live="polite"
      >
        <Link
          href="/"
          aria-label="PRESTIGE CROWN home"
          className="mb-8 flex items-center gap-3"
        >
          <span className="flex h-11 w-11 items-center justify-center border border-[#C5A66A]/70 text-[#C5A66A]">
            <svg
              viewBox="0 0 32 32"
              width="28"
              height="28"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="m4 10 7 6 5-11 5 11 7-6-3 15H7L4 10Z"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <path
                d="M8 28h16"
                stroke="currentColor"
                strokeWidth="1.4"
              />
            </svg>
          </span>

          <span className="text-left leading-none">
            <span className="block text-sm font-semibold tracking-[0.2em]">
              PRESTIGE
            </span>
            <span className="mt-1.5 block text-[9px] tracking-[0.42em] text-[#C5A66A]">
              CROWN
            </span>
          </span>
        </Link>

        <span
          className="mb-5 h-7 w-7 rounded-full border border-white/15 border-t-[#C5A66A] motion-safe:animate-spin"
          aria-hidden="true"
        />

        <p className="text-sm text-white/70">
          Menyiapkan halaman...
        </p>
      </div>
    </main>
  );
}
