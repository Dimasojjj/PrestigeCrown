"use client";

import { useState } from "react";

type Proof = {
  id: string;
  payment_type: "inspection_fee" | "down_payment" | "final_payment";
  original_filename: string;
  mime_type: string;
  file_size: number;
  status: "submitted" | "verified" | "rejected";
  review_note: string | null;
  submitted_at: string;
  signed_url: string | null;
};

type Props = {
  enquiryId: string;
  paymentType: "inspection_fee" | "down_payment" | "final_payment";
  onReviewed?: (status: "verified" | "rejected") => void;
};

export default function PaymentProofReview({ enquiryId, paymentType, onReviewed }: Props) {
  const [proofs, setProofs] = useState<Proof[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadProofs() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/concierge/payment-proof?enquiry_id=${encodeURIComponent(enquiryId)}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Unable to load payment proofs.");
      setProofs((result.data || []).filter((item: Proof) => item.payment_type === paymentType));
      setExpanded(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load payment proofs.");
    } finally {
      setLoading(false);
    }
  }

  async function review(proofId: string, status: "verified" | "rejected") {
    if (busyId) return;
    setBusyId(proofId);
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/api/admin/concierge/payment-proof", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proof_id: proofId, status, review_note: note }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Unable to update proof status.");
      setProofs((current) => current.map((item) => item.id === proofId ? { ...item, status, review_note: note.trim() || null } : item));
      setNote("");
      setSuccess(result.message || "Proof status updated.");
      onReviewed?.(status);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update proof status.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <section className="mt-3 rounded-lg border border-[#E3E8F0] bg-[#F4F6FA] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[10px] tracking-wider text-[#657087]">
            {paymentType === "inspection_fee" ? "INSPECTION PAYMENT PROOFS" : paymentType === "down_payment" ? "DOWN PAYMENT PROOFS" : "FINAL PAYMENT PROOFS"}
          </p>
          <p className="mt-1 text-[10px] text-[#8490A3]">Private files · Admin access only</p>
        </div>
        <button type="button" onClick={expanded ? () => setExpanded(false) : loadProofs} disabled={loading} className="rounded-md border border-[#C5A66A]/35 px-3 py-2 text-[10px] text-[#2457C5] hover:bg-[#C5A66A]/10 disabled:opacity-50">
          {loading ? "Loading..." : expanded ? "Hide proofs" : "Review proofs"}
        </button>
      </div>

      {expanded && (
        <div className="mt-3 space-y-3">
          {proofs.length === 0 ? <p className="text-xs text-[#657087]">No payment proof has been submitted.</p> : proofs.map((proof) => (
            <article key={proof.id} className="rounded-lg border border-[#E3E8F0] bg-white p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="break-all text-xs text-[#172033]">{proof.original_filename}</p>
                  <p className="mt-1 text-[10px] text-[#8490A3]">{new Date(proof.submitted_at).toLocaleString("id-ID")} · {(proof.file_size / 1024).toFixed(0)} KB</p>
                </div>
                <span className={`rounded-full border px-2.5 py-1 text-[9px] ${proof.status === "verified" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : proof.status === "rejected" ? "border-red-200 bg-red-50 text-red-700" : "border-sky-200 bg-sky-50 text-sky-700"}`}>
                  {proof.status.replaceAll("_", " ")}
                </span>
              </div>
              {proof.signed_url && <a href={proof.signed_url} target="_blank" rel="noreferrer" className="mt-3 inline-flex text-xs text-[#2457C5] underline underline-offset-4 hover:text-[#172033]">Open private proof ↗</a>}
              {proof.review_note && <p className="mt-2 text-xs text-[#526078]">Review note: {proof.review_note}</p>}
              {proof.status === "submitted" && (
                <div className="mt-3 space-y-2">
                  <label className="block text-[10px] text-[#657087]">Review note (optional)
                    <textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={1000} rows={2} className="mt-1 w-full rounded-md border border-[#DCE2EC] bg-white px-3 py-2 text-xs text-[#172033] outline-none focus:border-[#C5A66A]/60" />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => review(proof.id, "verified")} disabled={!!busyId} className="rounded-md bg-emerald-700/80 px-3 py-2 text-[10px] font-semibold text-white hover:bg-emerald-600 disabled:opacity-50">{busyId === proof.id ? "Saving..." : "Verify proof"}</button>
                    <button type="button" onClick={() => review(proof.id, "rejected")} disabled={!!busyId} className="rounded-md border border-red-400/30 px-3 py-2 text-[10px] text-red-700 hover:bg-red-400/10 disabled:opacity-50">Reject proof</button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-xs text-red-700">{error}</p>}
      {success && <p role="status" className="mt-3 text-xs text-emerald-700">{success}</p>}
    </section>
  );
}
