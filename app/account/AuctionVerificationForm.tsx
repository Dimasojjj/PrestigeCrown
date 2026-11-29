"use client";

import { useState, type FormEvent } from "react";

type VerificationMode = "initial" | "revision" | "resubmission";

type AuctionVerificationFormProps = {
  mode?: VerificationMode;
  initialDisplayName?: string;
};

const FORM_CONTENT = {
  initial: {
    eyebrow: "SIMULATION PARTICIPANT",
    title: "Register for Auction Simulation",
    description:
      "Pilih nama tampilan yang akan digunakan pada ruang simulasi. Pengajuan akan diperiksa oleh administrator.",
    button: "Submit Registration",
    loading: "Mengirim pengajuan...",
  },
  revision: {
    eyebrow: "REGISTRATION REVISION",
    title: "Update Participant Name",
    description:
      "Perbarui nama tampilan sesuai catatan administrator. Pengajuan revisi akan diperiksa kembali.",
    button: "Submit Revision",
    loading: "Mengirim revisi...",
  },
  resubmission: {
    eyebrow: "NEW APPLICATION",
    title: "Submit a New Application",
    description:
      "Ajukan kembali nama tampilan peserta untuk simulasi setelah membaca catatan administrator.",
    button: "Submit New Application",
    loading: "Mengirim pengajuan...",
  },
} as const;

export default function AuctionVerificationForm({
  mode = "initial",
  initialDisplayName = "",
}: AuctionVerificationFormProps) {
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const content = FORM_CONTENT[mode];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || submitted) return;

    setLoading(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/account/auction-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: displayName.trim(),
          consent,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Pengajuan gagal dikirim.");
      }

      setMessage(result.message || "Pengajuan berhasil dikirim.");
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengirim pengajuan."
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none transition focus:border-[#c6a56b]";

  return (
    <section className="w-full rounded-2xl border border-white/10 bg-[#111] p-5 text-white sm:p-8">
      <div className="mb-7">
        <p className="text-xs tracking-[0.3em] text-[#c6a56b]">PRESTIGE CROWN</p>
        <p className="mt-3 text-[10px] tracking-[0.25em] text-[#c6a56b]">
          {content.eyebrow}
        </p>
        <h2 className="mt-3 text-2xl font-semibold">{content.title}</h2>
        <p className="mt-2 text-sm leading-6 text-white/50">
          {content.description}
        </p>
      </div>

      {submitted ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-6"
        >
          <p className="text-xs font-semibold tracking-[0.2em] text-[#c6a56b]">
            PENDING ADMIN REVIEW
          </p>
          <h3 className="mt-3 text-xl font-medium text-white">
            Pengajuan berhasil dikirim
          </h3>
          <p className="mt-3 text-sm leading-6 text-white/60">{message}</p>
          <p className="mt-4 text-xs leading-5 text-white/40">
            Periksa halaman registrasi untuk melihat pembaruan status dari Admin.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="auctionDisplayName" className="mb-2 block text-sm text-white/70">
              Nama tampilan peserta
            </label>
            <input
              id="auctionDisplayName"
              name="displayName"
              type="text"
              required
              minLength={2}
              maxLength={40}
              autoComplete="nickname"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              className={inputClass}
              placeholder="Masukkan nama tampilan"
            />
            <p className="mt-2 text-xs text-white/40">
              Nama ini akan ditampilkan pada ruang dan riwayat simulasi.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs font-semibold tracking-[0.15em] text-[#c6a56b]">
              SIMULATION NOTICE
            </p>
            <p className="mt-2 text-xs leading-6 text-white/55">
              Fitur ini hanya untuk demonstrasi dan simulasi akademik. Tidak
              ada transaksi, pembayaran, deposit, atau penawaran yang mengikat.
              Jangan masukkan data identitas atau informasi keuangan.
            </p>
          </div>

          <label className="flex items-start gap-3 text-sm leading-6 text-white/60">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              required
              className="mt-1 accent-[#c6a56b]"
            />
            <span>
              Saya memahami bahwa ini hanya simulasi dan menyetujui penggunaan
              nama tampilan di dalam demonstrasi.
            </span>
          </label>

          {error && (
            <p role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !consent}
            className="w-full rounded-lg bg-[#c6a56b] px-5 py-3 text-sm font-semibold text-black transition hover:bg-[#d8bd8e] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? content.loading : content.button}
          </button>
        </form>
      )}
    </section>
  );
}
