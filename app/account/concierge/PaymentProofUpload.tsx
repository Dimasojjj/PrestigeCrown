"use client";

import { useState, type FormEvent } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type PaymentProofUploadProps = {
  enquiryId: string;
  paymentType: "inspection_fee" | "down_payment" | "final_payment";
  amount: number | null | undefined;
  status: string | undefined;
  approved: boolean;
  onUploaded: () => void;
};

const labels: Record<string, string> = {
  not_required: "Not required",
  pending: "Awaiting proof",
  submitted: "Under review",
  verified: "Verified",
  rejected: "Rejected — please submit a new file",
};

export default function PaymentProofUpload({
  enquiryId,
  paymentType,
  amount,
  status = "not_required",
  approved,
  onUploaded,
}: PaymentProofUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const canUpload = approved && Number(amount) > 0 && ["pending", "rejected"].includes(status);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || !canUpload || busy) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const signResponse = await fetch("/api/account/concierge/payment-proof", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enquiry_id: enquiryId,
          payment_type: paymentType,
          file_name: file.name,
          file_type: file.type,
          file_size: file.size,
        }),
      });
      const signed = await signResponse.json();
      if (!signResponse.ok || !signed.success) {
        throw new Error(signed.message || "Unable to prepare secure upload.");
      }

      const { error: uploadError } = await supabase.storage
        .from(signed.bucket)
        .uploadToSignedUrl(signed.path, signed.token, file, {
          contentType: file.type,
        });
      if (uploadError) throw new Error(uploadError.message || "File upload failed.");

      const completeResponse = await fetch("/api/account/concierge/payment-proof/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enquiry_id: enquiryId,
          payment_type: paymentType,
          path: signed.path,
          original_filename: signed.original_filename,
          expected_file_size: file.size,
        }),
      });
      const completed = await completeResponse.json();
      if (!completeResponse.ok || !completed.success) {
        throw new Error(completed.message || "Unable to finalize payment proof.");
      }

      setFile(null);
      setSuccess("File submitted. The Concierge team will review it.");
      onUploaded();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit payment proof.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 rounded-lg border border-white/[0.08] bg-[#101416]/70 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10px] text-white/40">
          {paymentType === "inspection_fee" ? "INSPECTION PAYMENT PROOF" : paymentType === "final_payment" ? "FINAL PAYMENT PROOF" : "DOWN PAYMENT PROOF"}
        </span>
        <span className={`rounded-full border px-2.5 py-1 text-[9px] ${status === "verified" ? "border-emerald-400/30 text-emerald-300" : status === "rejected" ? "border-red-400/30 text-red-300" : status === "submitted" ? "border-sky-400/30 text-sky-300" : "border-white/10 text-white/45"}`}>
          {labels[status] || status.replaceAll("_", " ")}
        </span>
      </div>

      {canUpload ? (
        <form onSubmit={submit} className="mt-3 space-y-3">
          <label className="block text-[11px] text-white/55">
            {status === "rejected" ? "Replace payment proof" : "Upload payment proof"}
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
              onChange={(event) => setFile(event.target.files?.[0] || null)}
              disabled={busy}
              className="mt-2 block w-full text-xs text-white/65 file:mr-3 file:rounded-md file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-xs file:text-white hover:file:bg-white/15"
            />
          </label>
          <p className="text-[10px] leading-5 text-white/35">JPG, PNG, WEBP, or PDF · Maximum 5 MB</p>
          {error && <p role="alert" className="text-xs text-red-300">{error}</p>}
          {success && <p role="status" className="text-xs text-emerald-300">{success}</p>}
          <button
            type="submit"
            disabled={!file || busy}
            className="rounded-lg bg-[#C5A66A] px-4 py-2.5 text-[10px] font-semibold tracking-wider text-[#101416] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? "SUBMITTING..." : "SUBMIT PROOF"}
          </button>
        </form>
      ) : (
        <p className="mt-2 text-[10px] leading-5 text-white/40">
          {status === "verified"
            ? "Your payment proof has been verified."
            : status === "submitted"
              ? "Your file is being reviewed by the Concierge team."
              : "Proof upload will be available after the request is approved and the amount is confirmed."}
        </p>
      )}
    </div>
  );
}
