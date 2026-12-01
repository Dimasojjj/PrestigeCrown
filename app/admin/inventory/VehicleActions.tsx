
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function VehicleActions({
  vehicleId,
  vehicleName,
}: {
  vehicleId: string;
  vehicleName: string;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    const confirmed = window.confirm(
      `Are you sure you want to delete the vehicle "${vehicleName}"?\n\nThe vehicle record will be removed from Inventory.`
    );

    if (!confirmed) return;

    setDeleting(true);

    try {
      const response = await fetch("/api/admin/vehicles", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: vehicleId }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Unable to delete the vehicle.");
      }

      window.alert("Vehicle deleted successfully.");
      router.refresh();
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : "Something went wrong while deleting the vehicle."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        href={`/admin/inventory/${vehicleId}`}
        className="border border-[#deddd7] px-3 py-2 text-[8px] font-semibold tracking-[.1em] text-[#555750] transition hover:border-[#b49a62] hover:bg-[#f8f6f0]"
      >
        VIEW
      </Link>

      <Link
        href={`/admin/inventory/${vehicleId}/edit`}
        className="bg-[#17191b] px-3 py-2 text-[8px] font-semibold tracking-[.1em] text-white transition hover:bg-[#806a3d]"
      >
        EDIT
      </Link>

      <button
        type="button"
        onClick={handleDelete}
        disabled={deleting}
        className="border border-red-200 px-3 py-2 text-[8px] font-semibold tracking-[.1em] text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {deleting ? "DELETING..." : "DELETE"}
      </button>
    </div>
  );
}
