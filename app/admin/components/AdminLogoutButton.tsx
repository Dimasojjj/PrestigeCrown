"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseAuthBrowser } from "@/lib/supabase/auth-browser";

export default function AdminLogoutButton({
  variant = "dark",
}: {
  variant?: "dark" | "light";
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    if (loading) return;

    const confirmed = window.confirm(
      "Are you sure you want to sign out of the Admin Dashboard?"
    );

    if (!confirmed) return;

    setLoading(true);

    try {
      const supabase = createSupabaseAuthBrowser();
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      router.replace("/admin/login");
      router.refresh();
    } catch (error) {
      console.error("Admin logout error:", error);
      window.alert("Sign out failed. Please try again.");
      setLoading(false);
    }
  }

  const appearance =
    variant === "light"
      ? "border-[#D9D5CA] text-[#4D575B] hover:border-[#A17D43] hover:bg-[#F3F0E8] hover:text-[#202527]"
      : "border-white/15 text-white/80 hover:border-[#C5A66A]/65 hover:bg-white/[.06] hover:text-[#F3E6C8]";

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className={`mt-3 flex min-h-11 w-full items-center gap-3 border px-4 py-3 text-left text-[10px] font-semibold tracking-[.13em] transition duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A17D43] disabled:cursor-not-allowed disabled:opacity-55 ${appearance}`}
    >
      <span className="text-base" aria-hidden="true">↪</span>
      {loading ? "SIGNING OUT..." : "LOG OUT"}
    </button>
  );
}
