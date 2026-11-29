"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseAuthBrowser } from "../../../lib/supabase/auth-browser";

type AuctionRealtimeProps = {
  auctionId: string;
};

export default function AuctionRealtime({
  auctionId,
}: AuctionRealtimeProps) {
  const router = useRouter();

  useEffect(() => {
    const supabase = createSupabaseAuthBrowser();
    const topic = `auction:${auctionId}`;

    const channel = supabase
      .channel(topic, {
        config: {
          private: true,
        },
      })
      .on("broadcast", { event: "bid_update" }, () => {
        if (document.visibilityState === "visible") {
          router.refresh();
        }
      })
      .subscribe();

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        router.refresh();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
      void supabase.removeChannel(channel);
    };
  }, [auctionId, router]);

  return null;
}
