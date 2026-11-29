"use client";

import { useState, type FormEvent } from "react";

type VerificationMode = "initial" | "revision" | "resubmission";

type AuctionVerificationFormProps = {
  mode?: VerificationMode;
  initialDisplayName?: string;
};

const FORM_CONTENT = {
  initial: {
    eyebrow: "PARTICIPANT ENROLLMENT",
    title: "Auction Participant Registration",
    description:
      "Lengkapi profil peserta dan kirim untuk pemeriksaan administrator.",
    button: "SUBMIT REGISTRATION",
    loading: "SUBMITTING...",
  },
  revision: {
    eyebrow: "REGISTRATION REVISION",
    title: "Update Participant Details",
    description:
      "Perbarui informasi pendaftaran sesuai catatan administrator.",
    button: "SUBMIT REVISION",
    loading: "SUBMITTING REVISION...",
  },
  resubmission: {
    eyebrow: "NEW APPLICATION",
    title: "Submit a New Application",
    description:
      "Periksa kembali seluruh informasi sebelum mengirim pendaftaran baru.",
    button: "SUBMIT NEW APPLICATION",
    loading: "SUBMITTING...",
  },
} as const;

export default function AuctionVerificationForm({
  mode = "initial",
  initialDisplayName = "",
}: AuctionVerificationFormProps) {
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [legalName, setLegalName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [address, setAddress] = useState("");
  const [identityLast4, setIdentityLast4] = useState("");
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const content = FORM_CONTENT[mode];
  const inputClass =
    "w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-[#c6a56b]";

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
          legalName: legalName.trim(),
          dateOfBirth,
          address: address.trim(),
          identityLast4: identityLast4.trim(),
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
            Pendaftaran berhasil dikirim
          </h3>
          <p className="mt-3 text-sm leading-6 text-white/60">{message}</p>
          <p className="mt-4 text-xs leading-5 text-white/40">
            Status pendaftaran dapat diperiksa kembali pada halaman registrasi.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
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
                autoComplete="off"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                className={inputClass}
                placeholder="Contoh: CrownCollector01"
              />
              <p className="mt-2 text-xs text-white/40">
                Nama ini akan terlihat oleh peserta lain di ruang dan riwayat penawaran.
              </p>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="legalName" className="mb-2 block text-sm text-white/70">
                Nama lengkap peserta contoh
              </label>
              <input
                id="legalName"
                name="legalName"
                type="text"
                required
                minLength={2}
                maxLength={80}
                autoComplete="off"
                value={legalName}
                onChange={(event) => setLegalName(event.target.value)}
                className={inputClass}
                placeholder="Gunakan nama fiktif"
              />
            </div>

            <div>
              <label htmlFor="dateOfBirth" className="mb-2 block text-sm text-white/70">
                Tanggal lahir contoh
              </label>
              <input
                id="dateOfBirth"
                name="dateOfBirth"
                type="date"
                required
                value={dateOfBirth}
                onChange={(event) => setDateOfBirth(event.target.value)}
                className={inputClass}
                autoComplete="off"
              />
            </div>

            <div>
              <label htmlFor="identityLast4" className="mb-2 block text-sm text-white/70">
                4 digit referensi identitas fiktif
              </label>
              <input
                id="identityLast4"
                name="identityLast4"
                type="text"
                inputMode="numeric"
                pattern="[0-9]{4}"
                minLength={4}
                maxLength={4}
                required
                autoComplete="off"
                value={identityLast4}
                onChange={(event) =>
                  setIdentityLast4(event.target.value.replace(/\D/g, "").slice(0, 4))
                }
                className={inputClass}
                placeholder="0000"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="address" className="mb-2 block text-sm text-white/70">
                Alamat contoh
              </label>
              <textarea
                id="address"
                name="address"
                required
                minLength={5}
                maxLength={200}
                rows={3}
                autoComplete="off"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                className={inputClass}
                placeholder="Gunakan alamat fiktif, bukan alamat tempat tinggal asli"
              />
            </div>
          </div>

          <div className="border border-[#c6a56b]/25 bg-[#c6a56b]/[0.06] p-4">
            <p className="text-xs font-semibold tracking-[0.15em] text-[#c6a56b]">
              DOCUMENT REVIEW CHECKLIST
            </p>
            <div className="mt-3 space-y-2 text-xs leading-5 text-white/55">
              <p>• Profil peserta: informasi contoh telah diisi.</p>
              <p>• Referensi identitas: empat digit fiktif tercatat.</p>
              <p>• Dokumen identitas dan swafoto: tidak diunggah atau dikumpulkan.</p>
            </div>
            <p className="mt-3 border-t border-white/10 pt-3 text-[11px] leading-5 text-white/45">
              Untuk keamanan, jangan masukkan NIK, NPWP, tanggal lahir, alamat,
              foto KTP, swafoto, atau dokumen pribadi yang sebenarnya. Gunakan
              data rekaan sepenuhnya. Formulir ini tidak memverifikasi identitas
              hukum peserta.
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
              Saya memastikan seluruh informasi yang dimasukkan adalah data
              fiktif untuk demonstrasi dan menyetujui pemeriksaan oleh Admin.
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
