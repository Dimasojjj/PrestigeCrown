
"use client";

import { useCallback, useEffect, useState } from "react";
import AuctionApprovalActions from "./AuctionApprovalActions";

type Submission = {
  id: string;
  customer_id: string;
  legal_name: string;
  date_of_birth: string;
  address: string;
  identity_number_last4: string;
  status: "pending" | "needs_revision" | "approved" | "rejected";
  admin_note: string | null;
  created_at: string;
  reviewed_at: string | null;
  identity_document_url: string | null;
  selfie_document_url: string | null;
  customer: {
    id: string;
    full_name: string;
    email: string;
    phone: string | null;
    auction_display_name: string | null;
    auction_access_status: string;
    auction_verified: boolean;
  } | null;
};

export default function AuctionVerificationReview() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSubmissions = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/auction-approval", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Gagal mengambil pengajuan verifikasi."
        );
      }

      setSubmissions(result.submissions || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions]);

  const pendingCount = submissions.filter(
    (item) =>
      item.status === "pending" ||
      item.status === "needs_revision"
  ).length;

  const approvedCount = submissions.filter(
    (item) => item.status === "approved"
  ).length;

  if (loading) {
    return (
      <div className="border border-[#dedbd3] bg-white p-10 text-center">
        <p className="text-xs tracking-[0.2em] text-[#9b8055]">
          LOADING VERIFICATION SUBMISSIONS...
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <div className="border border-[#dedbd3] bg-white p-6">
          <p className="text-[9px] tracking-[0.18em] text-[#85867f]">
            TOTAL SUBMISSIONS
          </p>
          <p className="mt-3 text-4xl font-light">
            {submissions.length}
          </p>
        </div>

        <div className="border border-[#dedbd3] bg-white p-6">
          <p className="text-[9px] tracking-[0.18em] text-[#85867f]">
            AWAITING REVIEW
          </p>
          <p className="mt-3 text-4xl font-light">
            {pendingCount}
          </p>
        </div>

        <div className="border border-[#dedbd3] bg-white p-6">
          <p className="text-[9px] tracking-[0.18em] text-[#85867f]">
            APPROVED SUBMISSIONS
          </p>
          <p className="mt-3 text-4xl font-light">
            {approvedCount}
          </p>
        </div>
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.15em]">
            IDENTITY VERIFICATION REVIEW
          </p>
          <p className="mt-2 text-xs text-[#85867f]">
            Review submitted identity information and documents.
          </p>
        </div>

        <button
          type="button"
          onClick={loadSubmissions}
          className="border border-[#dedbd3] bg-white px-4 py-2 text-[9px] tracking-wider transition hover:border-[#c5a46d]"
        >
          REFRESH
        </button>
      </div>

      {error && (
        <div className="mb-5 border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {error}
        </div>
      )}

      {!error && submissions.length === 0 && (
        <div className="border border-[#dedbd3] bg-white px-5 py-16 text-center">
          <p className="text-sm text-[#85867f]">
            Belum ada pengajuan verifikasi identitas.
          </p>
        </div>
      )}

      <div className="space-y-5">
        {submissions.map((item) => (
          <article
            key={item.id}
            className="border border-[#dedbd3] bg-white"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e8e7e2] px-5 py-4">
              <div>
                <p className="text-[9px] tracking-[0.2em] text-[#9b8055]">
                  SUBMISSION
                </p>
                <p className="mt-1 break-all font-mono text-[10px] text-black/45">
                  {item.id}
                </p>
              </div>

              <span className="border border-[#dedbd3] bg-[#f8f7f3] px-3 py-2 text-[9px] uppercase tracking-wider">
                {item.status.replace("_", " ")}
              </span>
            </div>

            <div className="grid gap-7 p-5 lg:grid-cols-2 lg:p-7">
              <div className="space-y-5">
                <div>
                  <p className="text-[9px] tracking-[0.18em] text-[#85867f]">
                    LEGAL NAME
                  </p>
                  <p className="mt-2 text-sm font-semibold">
                    {item.legal_name}
                  </p>
                </div>

                <div>
                  <p className="text-[9px] tracking-[0.18em] text-[#85867f]">
                    DATE OF BIRTH
                  </p>
                  <p className="mt-2 text-sm">
                    {item.date_of_birth}
                  </p>
                </div>

                <div>
                  <p className="text-[9px] tracking-[0.18em] text-[#85867f]">
                    ADDRESS
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
                    {item.address}
                  </p>
                </div>

                <div>
                  <p className="text-[9px] tracking-[0.18em] text-[#85867f]">
                    IDENTITY NUMBER
                  </p>
                  <p className="mt-2 font-mono text-sm">
                    ••••••••••••{item.identity_number_last4}
                  </p>
                </div>

                <div className="border-t border-[#eeede8] pt-5">
                  <p className="text-[9px] tracking-[0.18em] text-[#85867f]">
                    CUSTOMER ACCOUNT
                  </p>
                  <p className="mt-2 text-sm">
                    {item.customer?.full_name || "Unknown"}
                  </p>
                  <p className="mt-1 break-all text-xs text-[#85867f]">
                    {item.customer?.email || "No email"}
                  </p>
                  <p className="mt-1 text-xs text-[#85867f]">
                    {item.customer?.phone || "No phone"}
                  </p>
                  <p className="mt-2 text-xs text-[#9b8055]">
                    Auction name:{" "}
                    {item.customer?.auction_display_name || "Not configured"}
                  </p>
                </div>

                {item.admin_note && (
                  <div className="border-l-2 border-[#c5a46d] bg-[#f8f7f3] p-4">
                    <p className="text-[9px] tracking-wider text-[#9b8055]">
                      PREVIOUS ADMIN NOTE
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-xs leading-5">
                      {item.admin_note}
                    </p>
                  </div>
                )}
              </div>

              <div>
                <p className="mb-3 text-[9px] tracking-[0.18em] text-[#85867f]">
                  SUBMITTED DOCUMENTS
                </p>

                <div className="space-y-4">
                  <div className="border border-[#eeede8] p-4">
                    <p className="mb-3 text-xs font-medium">
                      Identity Document
                    </p>

                    {item.identity_document_url ? (
                      <a
                        href={item.identity_document_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block bg-[#17191b] px-4 py-3 text-[9px] tracking-wider text-white hover:bg-[#9b8055]"
                      >
                        OPEN IDENTITY DOCUMENT ↗
                      </a>
                    ) : (
                      <p className="text-xs text-red-600">
                        Document tidak dapat diakses.
                      </p>
                    )}
                  </div>

                  <div className="border border-[#eeede8] p-4">
                    <p className="mb-3 text-xs font-medium">
                      Selfie Document
                    </p>

                    {item.selfie_document_url ? (
                      <a
                        href={item.selfie_document_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block bg-[#17191b] px-4 py-3 text-[9px] tracking-wider text-white hover:bg-[#9b8055]"
                      >
                        OPEN SELFIE DOCUMENT ↗
                      </a>
                    ) : (
                      <p className="text-xs text-red-600">
                        Document tidak dapat diakses.
                      </p>
                    )}
                  </div>
                </div>

                <p className="mt-4 text-[10px] leading-5 text-[#85867f]">
                  Signed document links expire after five minutes.
                  Review the documents before making a decision.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-4 border-t border-[#e8e7e2] bg-[#faf9f6] p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[9px] tracking-wider text-[#85867f]">
                  SUBMITTED AT
                </p>
                <p className="mt-1 text-xs">
                  {new Date(item.created_at).toLocaleString("id-ID")}
                </p>
              </div>

              <AuctionApprovalActions
                submissionId={item.id}
                status={item.status}
              />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
