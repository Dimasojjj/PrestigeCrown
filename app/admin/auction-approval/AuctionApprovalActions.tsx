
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
          ? "Tuliskan perbaikan nama tampilan atau informasi pengajuan simulasi:"
          : "Tuliskan alasan penolakan pengajuan:"
      )?.trim() || "";

      if (!adminNote) {
        alert("Catatan admin wajib diisi.");
        return;
      }
    }

    const confirmation = window.confirm(
      nextStatus === "approved"
        ? "Setujui pendaftaran nama tampilan peserta simulasi ini?"
        : nextStatus === "needs_revision"
          ? "Kembalikan pendaftaran nama tampilan untuk diperbaiki?"
          : "Tolak pendaftaran peserta simulasi ini?"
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
          result.error || "Gagal memperbarui pengajuan."
        );
      }

      alert(result.message || "Status berhasil diperbarui.");
      router.refresh();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan."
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
        className="bg-[#17191b] px-4 py-3 text-[9px] tracking-wider text-white transition hover:bg-[#9b8055] disabled:opacity-40"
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
