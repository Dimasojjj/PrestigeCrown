
"use client";

import { useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseAuthBrowser } from "@/lib/supabase/auth-browser";

export default function CustomerRegisterPage() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (password.length < 8) {
      setError("Password minimal harus 8 karakter.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Konfirmasi password tidak cocok.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createSupabaseAuthBrowser();

      const { data, error: authError } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/account/login`,
        },
      });

      if (authError) throw authError;

      if (data.session) {
        router.replace("/account");
        router.refresh();
        return;
      }

      setSuccess(
        "Pendaftaran berhasil dikirim. Silakan periksa email untuk melakukan konfirmasi akun sebelum login."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat membuat akun."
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

      <div className="relative z-10 w-full max-w-[560px]">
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
          <h1 className="text-3xl font-light tracking-[0.16em] sm:text-4xl">
            BUAT AKUN
          </h1>
          <p className="mt-4 text-sm text-white/45">
            Buat akun untuk menyimpan kendaraan dan mengikuti aktivitas showroom.
          </p>
        </div>

        <form
          onSubmit={handleRegister}
          className="space-y-5 border border-white/10 bg-[#16181D]/90 p-6 shadow-2xl sm:p-9"
        >
          <div>
            <label className="mb-2 block text-[10px] tracking-[0.2em] text-white/55">
              NAMA LENGKAP
            </label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              autoComplete="name"
              placeholder="Masukkan nama lengkap"
              className="w-full border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none transition focus:border-[#C8A96E]"
            />
          </div>

          <div>
            <label className="mb-2 block text-[10px] tracking-[0.2em] text-white/55">
              ALAMAT EMAIL
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="name@example.com"
              className="w-full border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none transition focus:border-[#C8A96E]"
            />
          </div>

          <div>
            <label className="mb-2 block text-[10px] tracking-[0.2em] text-white/55">
              NOMOR TELEPON
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel"
              placeholder="Masukkan nomor telepon"
              className="w-full border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none transition focus:border-[#C8A96E]"
            />
          </div>

          <div>
            <label className="mb-2 block text-[10px] tracking-[0.2em] text-white/55">
              KATA SANDI
            </label>
            <input
              required
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="Minimal 8 karakter"
              className="w-full border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none transition focus:border-[#C8A96E]"
            />
          </div>

          <div>
            <label className="mb-2 block text-[10px] tracking-[0.2em] text-white/55">
              CONFIRM KATA SANDI
            </label>
            <input
              required
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="Masukkan kembali kata sandi"
              className="w-full border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none transition focus:border-[#C8A96E]"
            />
          </div>

          {error && (
            <div className="border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-300">
              {error}
            </div>
          )}

          {success && (
            <div className="border border-[#C8A96E]/20 bg-[#C8A96E]/10 p-3 text-xs leading-6 text-[#C8A96E]">
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#C8A96E] px-5 py-4 text-xs font-semibold tracking-[0.22em] text-[#0D0E11] transition hover:bg-[#E4D1A5] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "MEMBUAT AKUN..." : "BUAT AKUN"}
          </button>

          <p className="text-center text-xs text-white/45">
            Sudah memiliki akun?{" "}
            <Link
              href="/account/login"
              className="text-[#C8A96E] hover:text-white"
            >
              Masuk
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
