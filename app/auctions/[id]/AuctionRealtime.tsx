"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

type AuctionRealtimeProps = {
  auctionId: string;
};

export default function AuctionRealtime({
  auctionId,
}: AuctionRealtimeProps) {
  const router = useRouter();

  useEffect(() => {
    // Refresh through the server so private auction tables stay protected by RLS.
    const refreshAuction = () => {
      if (document.visibilityState === "visible") {
        router.refresh();
      }
    };

    const intervalId = window.setInterval(refreshAuction, 5000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [auctionId, router]);

  return null;
}
