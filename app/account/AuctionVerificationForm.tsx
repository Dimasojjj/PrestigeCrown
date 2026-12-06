"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

type VerificationMode = "initial" | "revision" | "resubmission";

type Props = {
  mode?: VerificationMode;
  initialDisplayName?: string;
};

const CONTENT = {
  initial: {
    title: "Auction Participant Registration",
    description:
      "Submit demonstration participant details for administrator review. Do not enter real government IDs, NPWP, or sensitive identity documents.",
    button: "Submit registration",
    loading: "Submitting...",
  },
  revision: {
    title: "Update Participant Details",
    description:
      "Update your demonstration participant details according to administrator notes.",
    button: "Submit revision",
    loading: "Submitting revision...",
  },
  resubmission: {
    title: "Submit a New Application",
    description: "Review your demonstration participant details before resubmitting.",
    button: "Submit new application",
    loading: "Submitting...",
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
    "mt-1.5 min-h-11 w-full rounded-[2px] border border-[#111519]/25 bg-[#FAF9F6] px-3.5 text-sm text-[#111519] focus:border-[#1C3D6E]";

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
      setError("Participants must be at least 18 years old.");
      return;
    }

    if (!identityDocument || !profileDocument) {
      setError("Please attach both sample demonstration files before submitting.");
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
      if (!response.ok) throw new Error(result.error || "Unable to submit registration.");
      setMessage(result.message || "Registration submitted for administrator review.");
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred while submitting.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="w-full rounded-[4px] border border-[#111519]/15 bg-[#FFFFFF] p-6 text-[#111519] sm:p-8">
      <div className="mb-6 border-b border-[#111519]/12 pb-5">
        <span className="inline-block rounded-[2px] bg-[#B92B27] px-2.5 py-1 text-xs font-semibold text-[#F7F7F4]">
          Demonstration Only
        </span>
        <h2 className="pc-display mt-3 text-2xl font-bold text-[#111519]">{content.title}</h2>
        <p className="mt-2 text-sm leading-6 text-[#4E565E]">{content.description}</p>
      </div>

      {submitted ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[4px] border border-[#1E6B4B]/30 bg-[#1E6B4B]/10 p-6"
        >
          <p className="text-xs font-semibold text-[#1E6B4B]">Pending Admin Review</p>
          <h3 className="pc-display mt-2 text-xl font-bold text-[#111519]">
            Registration submitted
          </h3>
          <p className="mt-2 text-sm text-[#4E565E]">{message}</p>
          <Link href="/auctions" className="pc-btn pc-btn-cobalt mt-5">
            Return to Auctions
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="auctionDisplayName" className="block text-xs font-semibold text-[#111519]">
                Public display name *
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
                onChange={(e) => setDisplayName(e.target.value)}
                className={inputClass}
                placeholder="e.g. Collector01"
              />
              <p className="mt-1 text-xs text-[#4E565E]">
                Visible to other participants in the auction room and bid history.
              </p>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="legalName" className="block text-xs font-semibold text-[#111519]">
                Participant name (demo) *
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
                onChange={(e) => setLegalName(e.target.value)}
                className={inputClass}
                placeholder="Enter a demo participant name"
              />
            </div>

            <div>
              <label htmlFor="dateOfBirth" className="block text-xs font-semibold text-[#111519]">
                Date of birth *
              </label>
              <input
                id="dateOfBirth"
                name="dateOfBirth"
                type="date"
                required
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className={inputClass}
                autoComplete="off"
              />
            </div>

            <div>
              <label htmlFor="identityReference" className="block text-xs font-semibold text-[#111519]">
                Demo reference code (16 digits) *
              </label>
              <input
                id="identityReference"
                name="identityReference"
                type="text"
                inputMode="numeric"
                pattern="[0-9]{16}"
                minLength={16}
                maxLength={16}
                required
                autoComplete="off"
                value={identityReference}
                onChange={(e) => setIdentityReference(e.target.value.replace(/\D/g, "").slice(0, 16))}
                className={`pc-mono ${inputClass}`}
                placeholder="0000000000000001"
              />
              <p className="mt-1 text-xs text-[#4E565E]">
                Use a 16-digit placeholder only. Never enter a real ID or NPWP.
              </p>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="address" className="block text-xs font-semibold text-[#111519]">
                City / District (demo) *
              </label>
              <textarea
                id="address"
                name="address"
                required
                minLength={5}
                maxLength={200}
                rows={2}
                autoComplete="off"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="mt-1.5 w-full rounded-[2px] border border-[#111519]/25 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#111519] focus:border-[#1C3D6E]"
                placeholder="Enter a sample city or district"
              />
            </div>
          </div>

          <div className="space-y-4 rounded-[4px] border border-[#111519]/15 bg-[#F4F3EE] p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#1C3D6E]">
              Sample Attachments (Placeholder files only — never upload real IDs)
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-medium text-[#111519]">
                  Sample reference image (JPG/PNG/PDF) *
                </span>
                <input
                  type="file"
                  required
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) => setIdentityDocument(e.target.files?.[0] ?? null)}
                  className="mt-1.5 block w-full text-xs text-[#4E565E]"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[#111519]">
                  Sample avatar image (JPG/PNG) *
                </span>
                <input
                  type="file"
                  required
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setProfileDocument(e.target.files?.[0] ?? null)}
                  className="mt-1.5 block w-full text-xs text-[#4E565E]"
                />
              </label>
            </div>
          </div>

          <label className="flex items-start gap-3 text-xs leading-5 text-[#4E565E]">
            <input
              type="checkbox"
              required
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-1 h-4 w-4 shrink-0"
            />
            <span>
              I understand this is a demonstration prototype, have read the{" "}
              <Link href="/auctions/terms" className="font-semibold text-[#1C3D6E] underline">
                Auction Terms &amp; Procedures
              </Link>
              , and have not uploaded real government IDs or financial credentials.
            </span>
          </label>

          {error && (
            <p role="alert" className="rounded-[2px] bg-[#B42824]/10 px-4 py-3 text-sm text-[#B42824]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="pc-btn pc-btn-signal w-full disabled:opacity-60"
          >
            {loading ? content.loading : content.button}
          </button>
        </form>
      )}
    </section>
  );
}
