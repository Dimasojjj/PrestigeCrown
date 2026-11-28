
"use client";

import { useState, type FormEvent } from "react";

type VerificationMode = "initial" | "revision" | "resubmission";

type AuctionVerificationFormProps = {
  mode?: VerificationMode;
};

const FORM_CONTENT = {
  initial: {
    eyebrow: "PARTICIPANT REGISTRATION",
    title: "Auction Identity Verification",
    description:
      "Lengkapi informasi untuk mengajukan verifikasi peserta lelang. Pengajuan akan diperiksa oleh administrator.",
    button: "Submit Verification",
    loading: "Mengirim pengajuan...",
  },
  revision: {
    eyebrow: "REQUIRED CORRECTIONS",
    title: "Complete Required Revisions",
    description:
      "Perbaiki informasi atau dokumen berdasarkan catatan administrator. Pengajuan ini merupakan revisi dari pemeriksaan sebelumnya.",
    button: "Submit Required Revisions",
    loading: "Mengirim revisi...",
  },
  resubmission: {
    eyebrow: "NEW APPLICATION",
    title: "New Verification Application",
    description:
      "Pengajuan sebelumnya tidak disetujui. Anda dapat memulai pengajuan baru dengan melengkapi kembali informasi yang diperlukan.",
    button: "Submit New Application",
    loading: "Mengirim pengajuan baru...",
  },
} as const;

export default function AuctionVerificationForm({
  mode = "initial",
}: AuctionVerificationFormProps) {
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
      const form = event.currentTarget;
      const formData = new FormData(form);

      const response = await fetch("/api/account/auction-verification", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Pengajuan verifikasi gagal.");
      }

      setMessage(
        result.message || "Pengajuan verifikasi berhasil dikirim."
      );

      setSubmitted(true);
      form.reset();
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

  return (
    <section className="w-full rounded-2xl border border-white/10 bg-[#111] p-5 text-white sm:p-8">
      <div className="mb-7">
        <p className="text-xs tracking-[0.3em] text-[#c6a56b]">
          PRESTIGE CROWN
        </p>

        <p className="mt-3 text-[10px] tracking-[0.25em] text-[#c6a56b]">
          {content.eyebrow}
        </p>

        <h2 className="mt-3 text-2xl font-semibold">
          {content.title}
        </h2>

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
            VERIFICATION IN REVIEW
          </p>

          <h3 className="mt-3 text-xl font-medium text-white">
            Pengajuan berhasil dikirim
          </h3>

          <p className="mt-3 text-sm leading-6 text-white/60">
            {message} Anda tidak perlu mengirim ulang dokumen selama
            pengajuan masih dalam pemeriksaan.
          </p>

          <p className="mt-4 text-xs leading-5 text-white/40">
            Periksa menu akun untuk melihat pembaruan status dari
            administrator.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="legalName" className="mb-2 block text-sm text-white/70">
              Nama lengkap sesuai identitas
            </label>
            <input
              id="legalName"
              name="legalName"
              type="text"
              required
              maxLength={150}
              autoComplete="name"
              className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-[#c6a56b]"
              placeholder="Nama lengkap"
            />
          </div>

          <div>
            <label htmlFor="dateOfBirth" className="mb-2 block text-sm text-white/70">
              Tanggal lahir
            </label>
            <input
              id="dateOfBirth"
              name="dateOfBirth"
              type="date"
              required
              className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-[#c6a56b]"
            />
            <p className="mt-2 text-xs text-white/40">
              Peserta lelang wajib berusia minimal 18 tahun.
            </p>
          </div>

          <div>
            <label htmlFor="address" className="mb-2 block text-sm text-white/70">
              Alamat lengkap
            </label>
            <textarea
              id="address"
              name="address"
              required
              maxLength={1000}
              rows={3}
              autoComplete="street-address"
              className="w-full resize-y rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-[#c6a56b]"
              placeholder="Alamat sesuai identitas"
            />
          </div>

          <div>
            <label htmlFor="identityNumber" className="mb-2 block text-sm text-white/70">
              Nomor identitas
            </label>
            <input
              id="identityNumber"
              name="identityNumber"
              type="text"
              inputMode="numeric"
              pattern="[0-9]{16}"
              minLength={16}
              maxLength={16}
              required
              className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-[#c6a56b]"
              placeholder="16 digit nomor identitas"
            />
            <p className="mt-2 text-xs text-white/40">
              Sistem hanya menyimpan empat digit terakhir di database.
            </p>
          </div>

          <div>
            <label htmlFor="identityDocument" className="mb-2 block text-sm text-white/70">
              Dokumen identitas
            </label>
            <input
              id="identityDocument"
              name="identityDocument"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              required
              className="block w-full text-sm text-white/60 file:mr-4 file:rounded-lg file:border-0 file:bg-[#c6a56b] file:px-4 file:py-2 file:text-sm file:font-medium file:text-black"
            />
            <p className="mt-2 text-xs text-white/40">
              JPG, PNG, WEBP, atau PDF. Maksimal 5 MB.
            </p>
          </div>

          <div>
            <label htmlFor="selfieDocument" className="mb-2 block text-sm text-white/70">
              Foto selfie untuk pemeriksaan
            </label>
            <input
              id="selfieDocument"
              name="selfieDocument"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required
              className="block w-full text-sm text-white/60 file:mr-4 file:rounded-lg file:border-0 file:bg-[#c6a56b] file:px-4 file:py-2 file:text-sm file:font-medium file:text-black"
            />
            <p className="mt-2 text-xs text-white/40">
              JPG, PNG, atau WEBP. Maksimal 5 MB.
            </p>
          </div>

          <label className="flex items-start gap-3 text-sm leading-6 text-white/60">
            <input
              type="checkbox"
              name="consent"
              value="true"
              required
              className="mt-1 accent-[#c6a56b]"
            />
            <span>
              Saya menyatakan informasi yang diberikan benar dan
              menyetujui penggunaan dokumen untuk proses verifikasi
              peserta lelang.
            </span>
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#c6a56b] px-5 py-3 text-sm font-semibold text-black transition hover:bg-[#d8bd8e] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? content.loading : content.button}
          </button>
        </form>
      )}

      <p className="mt-5 text-xs leading-5 text-white/35">
        Dokumen identitas disimpan dalam penyimpanan privat dan hanya
        boleh diakses oleh pihak berwenang untuk keperluan verifikasi.
      </p>
    </section>
  );
}
