"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseAuthBrowser } from "@/lib/supabase/auth-browser";

export default function AdminLogoutButton() {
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

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="mt-3 flex w-full items-center gap-3 border border-white/10 px-4 py-3 text-left text-[9px] font-semibold tracking-[.15em] text-white/55 transition duration-300 hover:border-[#C5A66A]/50 hover:bg-[#C5A66A]/10 hover:text-[#C5A66A] disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span className="text-base">↪</span>
      {loading ? "SIGNING OUT..." : "LOG OUT"}
    </button>
  );
}
