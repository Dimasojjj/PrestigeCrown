
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type VerificationStatus =
  | "pending"
  | "needs_revision"
  | "approved"
  | "rejected";

export default function AuctionApprovalActions({
  submissionId,
  status,
}: {
  submissionId: string;
  status: VerificationStatus;
}) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function updateStatus(
    nextStatus: "approved" | "needs_revision" | "rejected"
  ) {
    if (loading) return;

    let adminNote = "";

    if (nextStatus !== "approved") {
      adminNote = window.prompt(
        nextStatus === "needs_revision"
          ? "Describe the information that needs to be corrected in the participant profile:"
          : "Enter the reason for rejecting this application:"
      )?.trim() || "";

      if (!adminNote) {
        alert("An admin note is required.");
        return;
      }
    }

    const confirmation = window.confirm(
      nextStatus === "approved"
        ? "Approve this participant registration?"
        : nextStatus === "needs_revision"
          ? "Return this display-name registration for revision?"
          : "Reject this participant registration?"
    );

    if (!confirmation) return;

    setLoading(true);

    try {
      const response = await fetch("/api/admin/auction-approval", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          submissionId,
          status: nextStatus,
          adminNote,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to update the application."
        );
      }

      alert(result.message || "Status updated successfully.");
      router.refresh();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  if (status === "approved" || status === "rejected") {
    return (
      <span className="text-[10px] tracking-wider text-black/40">
        REVIEW COMPLETED
      </span>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        disabled={loading}
        onClick={() => updateStatus("approved")}
        className="bg-[#17191b] px-4 py-3 text-[9px] tracking-wider text-white transition hover:bg-[#806a3d] hover:text-white disabled:opacity-40"
      >
        {loading ? "PROCESSING..." : "APPROVE"}
      </button>

      <button
        type="button"
        disabled={loading}
        onClick={() => updateStatus("needs_revision")}
        className="border border-amber-600/40 px-4 py-3 text-[9px] tracking-wider text-amber-700 transition hover:bg-amber-50 disabled:opacity-40"
      >
        NEEDS REVISION
      </button>

      <button
        type="button"
        disabled={loading}
        onClick={() => updateStatus("rejected")}
        className="border border-red-600/30 px-4 py-3 text-[9px] tracking-wider text-red-700 transition hover:bg-red-50 disabled:opacity-40"
      >
        REJECT
      </button>
    </div>
  );
}
