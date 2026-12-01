
"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import { createSupabaseAuthBrowser } from "../../../lib/supabase/auth-browser";

export default function AdminLoginPage() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");

   try {
  const supabase = createSupabaseAuthBrowser();

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;

  router.replace("/admin");
  router.refresh();
}
 catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Login failed. Check your email and password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.main
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0.12 : 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="flex min-h-screen items-center justify-center overflow-x-clip bg-[#101416] px-5 py-10 sm:py-12"
    >
      <div className="w-full max-w-[430px]">
        <div className="text-center mb-10">
          <p className="text-[#C5A66A] tracking-[0.4em] text-xs font-semibold">
            PRESTIGE CROWN
          </p>
          <h1 className="text-white text-3xl font-light mt-5 tracking-wide">
            PORTAL ADMIN
          </h1>
          <p className="text-white/45 text-sm mt-3">
            Masuk untuk mengelola operasional Prestige Crown.
          </p>
        </div>

        <form
          onSubmit={handleLogin}
          className="border border-white/10 bg-[#171D20] p-6 shadow-[0_24px_80px_-48px_rgba(0,0,0,.8)] sm:p-8 md:p-10"
        >
          <h2 className="text-white text-xl mb-7">Selamat Datang</h2>

          <label className="block text-white/65 text-xs mb-2">
            ALAMAT EMAIL
          </label>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="admin@example.com"
            className="w-full bg-[#101416] border border-white/10 px-4 py-3 text-white text-sm outline-none focus:border-[#C5A66A] mb-6"
          />

          <label className="block text-white/65 text-xs mb-2">
            KATA SANDI
          </label>
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Masukkan kata sandi"
            className="w-full bg-[#101416] border border-white/10 px-4 py-3 text-white text-sm outline-none focus:border-[#C5A66A]"
          />

          {error && (
            <p className="text-red-400 text-sm mt-4">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-8 bg-[#C5A66A] text-[#101416] py-3.5 text-xs font-bold tracking-[0.2em] hover:bg-[#D8C49A] transition disabled:opacity-50"
          >
            {loading ? "MEMERIKSA AKUN..." : "MASUK"}
          </button>
        </form>

        <p className="text-center text-white/30 text-[10px] tracking-widest mt-8">
          PRESTIGE CROWN · ADMINISTRATION
        </p>
      </div>
    </motion.main>
  );
}
