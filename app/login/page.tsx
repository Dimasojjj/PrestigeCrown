"use client";

import { useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseAuthBrowser } from "@/lib/supabase/auth-browser";

export default function LoginPage() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createSupabaseAuthBrowser();

      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (authError) {
        const message = authError.message.toLowerCase();

        if (
          authError.code === "email_not_confirmed" ||
          message.includes("email not confirmed")
        ) {
          throw new Error(
            "Email kamu belum diverifikasi. Silakan periksa inbox atau folder spam untuk menemukan email konfirmasi dari PRESTIGE CROWN."
          );
        }

        throw new Error(
          "Email atau password tidak valid. Silakan periksa kembali."
        );
      }

      const response = await fetch("/api/auth/redirect", {
        method: "GET",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.destination) {
        await supabase.auth.signOut();
        throw new Error(
          result.error || "Gagal menentukan akses akun. Silakan coba kembali."
        );
      }

      router.replace(result.destination);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan. Silakan coba kembali."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.main
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0.12 : 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0D0E11] px-5 py-12 text-[#F4F2EC] sm:py-16"
    >
      <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-[#C8A96E]/10 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-[#C8A96E]/10 blur-[120px]" />

      <div className="relative z-10 w-full max-w-[430px]">
        <Link
          href="/shop"
          className="mb-10 inline-block text-xs tracking-[0.25em] text-[#C8A96E] hover:text-white"
        >
          ← KEMBALI KE SHOWROOM
        </Link>

        <div className="mb-9 text-center">
          <p className="mb-3 text-[10px] tracking-[0.45em] text-[#C8A96E]">
            PRESTIGE CROWN
          </p>

          <h1 className="text-3xl font-light tracking-[0.16em]">
            SELAMAT DATANG KEMBALI
          </h1>

          <p className="mt-4 text-sm text-white/45">
            Masuk untuk melihat akun dan aktivitas Anda.
          </p>
        </div>

        <form
          onSubmit={handleLogin}
          className="space-y-6 border border-white/10 bg-[#16181D]/90 p-7 shadow-2xl sm:p-9"
        >
          <div>
            <label className="mb-2 block text-[10px] tracking-[0.2em] text-white/55">
              ALAMAT EMAIL
            </label>

            <input
              required
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              placeholder="name@example.com"
              className="w-full border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none transition focus:border-[#C8A96E]"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="block text-[10px] tracking-[0.2em] text-white/55">
                KATA SANDI
              </label>

              <Link
                href="/account/forgot-password"
                className="text-[10px] text-[#C8A96E] transition hover:text-white"
              >
                Lupa kata sandi?
              </Link>
            </div>

            <input
              required
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              className="w-full border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none transition focus:border-[#C8A96E]"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-300"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#C8A96E] px-5 py-4 text-xs font-semibold tracking-[0.22em] text-[#0D0E11] transition hover:bg-[#E4D1A5] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "MEMERIKSA AKUN..." : "MASUK"}
          </button>

          <p className="text-center text-xs text-white/45">
            Belum memiliki akun?{" "}
            <Link
              href="/account/register"
              className="text-[#C8A96E] hover:text-white"
            >
              Buat akun
            </Link>
          </p>
        </form>

        <p className="mt-7 text-center text-[9px] tracking-[0.2em] text-white/25">
          PRESTIGE CROWN · DRIVE YOUR PRESTIGE
        </p>
      </div>
    </motion.main>
  );
}