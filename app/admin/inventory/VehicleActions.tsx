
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
        className="border border-[#D9D5CA] px-3 py-2 text-[8px] font-semibold tracking-[.1em] text-[#626B70] transition hover:border-[#C5A66A] hover:bg-[#F8F4EA]"
      >
        VIEW
      </Link>

      <Link
        href={`/admin/inventory/${vehicleId}/edit`}
        className="bg-[#202527] px-3 py-2 text-[8px] font-semibold tracking-[.1em] text-white transition hover:bg-[#8C7040]"
      >
        EDIT
      </Link>

      <button
        type="button"
        onClick={handleDelete}
        disabled={deleting}
        className="border border-[#E8D7D3] px-3 py-2 text-[8px] font-semibold tracking-[.1em] text-[#985B50] transition hover:bg-[#F9F1EF] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {deleting ? "DELETING..." : "DELETE"}
      </button>
    </div>
  );
}
