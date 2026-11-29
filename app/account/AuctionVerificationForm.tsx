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

          <div className="space-y-5 rounded-xl border border-white/10 bg-white/[0.025] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="text-[10px] font-semibold tracking-[0.24em] text-[#c6a56b]">DOCUMENT CENTER</p>
                <h3 className="mt-2 text-base font-medium text-white">Kelengkapan Berkas</h3>
                <p className="mt-1 text-xs text-white/40">Pilih berkas untuk melengkapi pendaftaran peserta.</p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#c6a56b]/25 bg-[#c6a56b]/10 text-[#c6a56b]">
                <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true"><path d="M7 3.75h7l4.25 4.5v12A.75.75 0 0 1 17.5 21h-10a.75.75 0 0 1-.75-.75v-16A.5.5 0 0 1 7 3.75Z" stroke="currentColor" strokeWidth="1.4"/><path d="M14 4v4h4M9 13h6M9 16.5h6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-white/10 bg-[#090909]/60 p-4 transition hover:border-[#c6a56b]/40">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-white">Dokumen peserta</p>
                    <p className="mt-1 text-[11px] text-white/40">JPG, PNG, WEBP, PDF</p>
                  </div>
                  <span className="rounded-full border border-white/10 px-2 py-1 text-[9px] tracking-wider text-white/45">WAJIB</span>
                </div>
                <label htmlFor="identityDocument" className="mt-4 flex min-h-[112px] cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-white/15 bg-white/[0.025] px-3 py-4 text-center transition hover:border-[#c6a56b]/60 hover:bg-[#c6a56b]/[0.06]">
                  <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6 text-[#c6a56b]" aria-hidden="true"><path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 15.5v3A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5v-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  <span className="mt-2 text-xs font-medium text-white/80">Pilih dokumen</span>
                  <span className="mt-1 text-[10px] text-white/35">Maksimal 5 MB</span>
                </label>
                <input id="identityDocument" type="file" required accept=".jpg,.jpeg,.png,.webp,.pdf" onChange={(e) => setIdentityDocument(e.target.files?.[0] ?? null)} className="sr-only" />
                <div className="mt-3 flex min-h-8 items-center gap-2 text-[11px]">
                  <span className={identityDocument ? "text-emerald-400" : "text-white/30"}>{identityDocument ? "✓" : "○"}</span>
                  <span className={identityDocument ? "min-w-0 flex-1 truncate text-white/75" : "text-white/35"}>{identityDocument ? identityDocument.name : "Belum ada berkas dipilih"}</span>
                  {identityDocument && <button type="button" onClick={() => setIdentityDocument(null)} className="shrink-0 text-white/40 transition hover:text-red-300">Hapus</button>}
                </div>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#090909]/60 p-4 transition hover:border-[#c6a56b]/40">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-white">Foto peserta</p>
                    <p className="mt-1 text-[11px] text-white/40">JPG, PNG, WEBP</p>
                  </div>
                  <span className="rounded-full border border-white/10 px-2 py-1 text-[9px] tracking-wider text-white/45">WAJIB</span>
                </div>
                <label htmlFor="profileDocument" className="mt-4 flex min-h-[112px] cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-white/15 bg-white/[0.025] px-3 py-4 text-center transition hover:border-[#c6a56b]/60 hover:bg-[#c6a56b]/[0.06]">
                  <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6 text-[#c6a56b]" aria-hidden="true"><path d="M12 12a3.25 3.25 0 1 0 0-6.5 3.25 3.25 0 0 0 0 6.5ZM5 19c.7-2.7 3.1-4.25 7-4.25S18.3 16.3 19 19" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/><path d="M4 4h2M18 4h2M4 20h2M18 20h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
                  <span className="mt-2 text-xs font-medium text-white/80">Pilih foto</span>
                  <span className="mt-1 text-[10px] text-white/35">Maksimal 5 MB</span>
                </label>
                <input id="profileDocument" type="file" required accept=".jpg,.jpeg,.png,.webp" onChange={(e) => setProfileDocument(e.target.files?.[0] ?? null)} className="sr-only" />
                <div className="mt-3 flex min-h-8 items-center gap-2 text-[11px]">
                  <span className={profileDocument ? "text-emerald-400" : "text-white/30"}>{profileDocument ? "✓" : "○"}</span>
                  <span className={profileDocument ? "min-w-0 flex-1 truncate text-white/75" : "text-white/35"}>{profileDocument ? profileDocument.name : "Belum ada berkas dipilih"}</span>
                  {profileDocument && <button type="button" onClick={() => setProfileDocument(null)} className="shrink-0 text-white/40 transition hover:text-red-300">Hapus</button>}
                </div>
              </div>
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
