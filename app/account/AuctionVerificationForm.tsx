"use client";

import { useState, type FormEvent } from "react";

type VerificationMode = "initial" | "revision" | "resubmission";

type Props = {
  mode?: VerificationMode;
  initialDisplayName?: string;
};

const CONTENT = {
  initial: {
    eyebrow: "PARTICIPANT ENROLLMENT",
    title: "Auction Participant Registration",
    description: "Lengkapi data peserta dan unggah dokumen untuk pemeriksaan administrator.",
    button: "SUBMIT REGISTRATION",
    loading: "SUBMITTING...",
  },
  revision: {
    eyebrow: "REGISTRATION REVISION",
    title: "Update Participant Details",
    description: "Perbarui data dan dokumen sesuai catatan administrator.",
    button: "SUBMIT REVISION",
    loading: "SUBMITTING REVISION...",
  },
  resubmission: {
    eyebrow: "NEW APPLICATION",
    title: "Submit a New Application",
    description: "Periksa kembali seluruh informasi sebelum mengirim pendaftaran.",
    button: "SUBMIT NEW APPLICATION",
    loading: "SUBMITTING...",
  },
} as const;

export default function AuctionVerificationForm({
  mode = "initial",
  initialDisplayName = "",
}: Props) {
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [legalName, setLegalName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [address, setAddress] = useState("");
  const [identityReference, setIdentityReference] = useState("");
  const [identityDocument, setIdentityDocument] = useState<File | null>(null);
  const [profileDocument, setProfileDocument] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const content = CONTENT[mode];
  const inputClass =
    "w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-[#c6a56b]";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || submitted) return;

    const birthDate = dateOfBirth ? new Date(`${dateOfBirth}T00:00:00`) : null;
    const today = new Date();
    const eighteenthBirthdayCutoff = new Date(
      today.getFullYear() - 18,
      today.getMonth(),
      today.getDate()
    );

    if (!birthDate || Number.isNaN(birthDate.getTime()) || birthDate > eighteenthBirthdayCutoff) {
      setError("Peserta lelang wajib berusia minimal 18 tahun pada tanggal pendaftaran.");
      return;
    }

    if (!identityDocument || !profileDocument) {
      setError("Unggah kedua dokumen peserta sebelum mengirim pendaftaran.");
      return;
    }

    if (
      !identityDocument.name.toLowerCase().startsWith("participant-") ||
      !profileDocument.name.toLowerCase().startsWith("participant-")
    ) {
      setError("Gunakan berkas peserta yang nama filenya diawali participant-.");
      return;
    }

    const payload = new FormData();
    payload.set("displayName", displayName.trim());
    payload.set("legalName", legalName.trim());
    payload.set("dateOfBirth", dateOfBirth);
    payload.set("address", address.trim());
    payload.set("identityReference", identityReference.trim());
    payload.set("consent", String(consent));
    payload.set("identityDocument", identityDocument);
    payload.set("profileDocument", profileDocument);

    setLoading(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/account/auction-verification", {
        method: "POST",
        body: payload,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Pengajuan gagal dikirim.");
      setMessage(result.message || "Pendaftaran berhasil dikirim.");
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan saat mengirim pengajuan.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="w-full rounded-2xl border border-white/10 bg-[#111] p-5 text-white sm:p-8">
      <div className="mb-7">
        <p className="text-xs tracking-[0.3em] text-[#c6a56b]">PRESTIGE CROWN</p>
        <p className="mt-3 text-[10px] tracking-[0.25em] text-[#c6a56b]">{content.eyebrow}</p>
        <h2 className="mt-3 text-2xl font-semibold">{content.title}</h2>
        <p className="mt-2 text-sm leading-6 text-white/50">{content.description}</p>
      </div>

      {submitted ? (
        <div role="status" aria-live="polite" className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-6">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#c6a56b]">PENDING ADMIN REVIEW</p>
          <h3 className="mt-3 text-xl font-medium text-white">Pendaftaran berhasil dikirim</h3>
          <p className="mt-3 text-sm leading-6 text-white/60">{message}</p>
          <p className="mt-4 text-xs leading-5 text-white/40">Status pendaftaran dapat diperiksa kembali pada halaman registrasi.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="auctionDisplayName" className="mb-2 block text-sm text-white/70">Nama tampilan peserta</label>
              <input id="auctionDisplayName" name="displayName" type="text" required minLength={2} maxLength={40} autoComplete="off" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className={inputClass} placeholder="Contoh: CrownCollector01" />
              <p className="mt-2 text-xs text-white/40">Nama ini akan terlihat oleh peserta lain di ruang dan riwayat penawaran.</p>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="legalName" className="mb-2 block text-sm text-white/70">Nama lengkap peserta</label>
              <input id="legalName" name="legalName" type="text" required minLength={2} maxLength={80} autoComplete="off" value={legalName} onChange={(e) => setLegalName(e.target.value)} className={inputClass} placeholder="Masukkan nama sesuai dokumen pendaftaran" />
            </div>

            <div>
              <label htmlFor="dateOfBirth" className="mb-2 block text-sm text-white/70">Tanggal lahir</label>
              <input id="dateOfBirth" name="dateOfBirth" type="date" required value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className={inputClass} autoComplete="off" />
              <p className="mt-2 text-xs text-white/40">Peserta wajib berusia minimal 18 tahun pada tanggal pengajuan.</p>
            </div>

            <div>
              <label htmlFor="identityReference" className="mb-2 block text-sm text-white/70">Nomor referensi peserta (16 digit)</label>
              <input id="identityReference" name="identityReference" type="text" inputMode="numeric" pattern="[0-9]{16}" minLength={16} maxLength={16} required autoComplete="off" value={identityReference} onChange={(e) => setIdentityReference(e.target.value.replace(/\D/g, "").slice(0, 16))} className={inputClass} placeholder="0000000000000000" />
              <p className="mt-2 text-xs text-white/40">Masukkan nomor referensi peserta yang tercantum pada dokumen pendaftaran.</p>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="address" className="mb-2 block text-sm text-white/70">Alamat peserta</label>
              <textarea id="address" name="address" required minLength={5} maxLength={200} rows={3} autoComplete="off" value={address} onChange={(e) => setAddress(e.target.value)} className={inputClass} placeholder="Masukkan alamat sesuai data pendaftaran" />
            </div>
          </div>

          <div className="space-y-4 border border-[#c6a56b]/25 bg-[#c6a56b]/[0.06] p-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.15em] text-[#c6a56b]">DOCUMENT SUBMISSION</p>
              <p className="mt-2 text-xs leading-5 text-white/55">Unggah dokumen identitas dan foto peserta untuk pemeriksaan Admin. Gunakan berkas dengan nama yang diawali <span className="font-semibold text-white">participant-</span>. Jangan unggah KTP, NPWP, swafoto, atau dokumen identitas pribadi asli.</p>
            </div>
            <div>
              <label htmlFor="identityDocument" className="mb-2 block text-sm text-white/70">Dokumen identitas peserta</label>
              <input id="identityDocument" type="file" required accept=".jpg,.jpeg,.png,.webp,.pdf" onChange={(e) => setIdentityDocument(e.target.files?.[0] ?? null)} className="block w-full text-xs text-white/65 file:mr-3 file:rounded-md file:border-0 file:bg-[#c6a56b] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-black" />
              <p className="mt-1 text-[10px] text-white/35">JPG, PNG, WEBP, PDF · Maksimal 5 MB</p>
            </div>
            <div>
              <label htmlFor="profileDocument" className="mb-2 block text-sm text-white/70">Foto peserta</label>
              <input id="profileDocument" type="file" required accept=".jpg,.jpeg,.png,.webp" onChange={(e) => setProfileDocument(e.target.files?.[0] ?? null)} className="block w-full text-xs text-white/65 file:mr-3 file:rounded-md file:border-0 file:bg-[#c6a56b] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-black" />
              <p className="mt-1 text-[10px] text-white/35">JPG, PNG, WEBP · Maksimal 5 MB</p>
            </div>
          </div>

          <label className="flex items-start gap-3 text-sm leading-6 text-white/60">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required className="mt-1 accent-[#c6a56b]" />
            <span>Saya menyatakan bahwa seluruh data dan berkas yang dikirim disiapkan khusus untuk kebutuhan PRESTIGE CROWN, tidak memuat dokumen identitas pribadi asli milik saya atau orang lain, dan menyetujui pemeriksaan oleh Admin.</span>
          </label>

          {error && <p role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

          <button type="submit" disabled={loading || !consent} className="w-full rounded-lg bg-[#c6a56b] px-5 py-3 text-sm font-semibold text-black transition hover:bg-[#d8bd8e] disabled:cursor-not-allowed disabled:opacity-50">
            {loading ? content.loading : content.button}
          </button>
        </form>
      )}
    </section>
  );
}
