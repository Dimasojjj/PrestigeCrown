
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseAuthBrowser } from "@/lib/supabase/auth-browser";

export default function CustomerRegisterPage() {
  const router = useRouter();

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
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#101315] px-5 py-12 text-[#F4F2EC] sm:py-16">
      <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-[#D7B76A]/10 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-[#D7B76A]/10 blur-[120px]" />

      <div className="relative z-10 w-full max-w-[560px]">
        <Link
          href="/shop"
          className="mb-10 inline-block text-xs tracking-[0.25em] text-[#D7B76A] hover:text-white"
        >
          ← BACK TO SHOWROOM
        </Link>

        <div className="mb-9 text-center">
          <p className="mb-3 text-[10px] tracking-[0.45em] text-[#D7B76A]">
            PRESTIGE CROWN
          </p>
          <h1 className="text-3xl font-light tracking-[0.16em] sm:text-4xl">
            CREATE ACCOUNT
          </h1>
          <p className="mt-4 text-sm text-white/45">
            Begin your personalized automotive experience.
          </p>
        </div>

        <form
          onSubmit={handleRegister}
          className="space-y-5 border border-white/10 bg-[#202326]/90 p-6 shadow-2xl sm:p-9"
        >
          <div>
            <label className="mb-2 block text-[10px] tracking-[0.2em] text-white/55">
              FULL NAME
            </label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              autoComplete="name"
              placeholder="Your full name"
              className="w-full border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none transition focus:border-[#D7B76A]"
            />
          </div>

          <div>
            <label className="mb-2 block text-[10px] tracking-[0.2em] text-white/55">
              EMAIL ADDRESS
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="name@example.com"
              className="w-full border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none transition focus:border-[#D7B76A]"
            />
          </div>

          <div>
            <label className="mb-2 block text-[10px] tracking-[0.2em] text-white/55">
              PHONE NUMBER
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel"
              placeholder="Your phone number"
              className="w-full border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none transition focus:border-[#D7B76A]"
            />
          </div>

          <div>
            <label className="mb-2 block text-[10px] tracking-[0.2em] text-white/55">
              PASSWORD
            </label>
            <input
              required
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="Minimum 8 characters"
              className="w-full border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none transition focus:border-[#D7B76A]"
            />
          </div>

          <div>
            <label className="mb-2 block text-[10px] tracking-[0.2em] text-white/55">
              CONFIRM PASSWORD
            </label>
            <input
              required
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="Repeat your password"
              className="w-full border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none transition focus:border-[#D7B76A]"
            />
          </div>

          {error && (
            <div className="border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-300">
              {error}
            </div>
          )}

          {success && (
            <div className="border border-[#D7B76A]/20 bg-[#D7B76A]/10 p-3 text-xs leading-6 text-[#D7B76A]">
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#D7B76A] px-5 py-4 text-xs font-semibold tracking-[0.22em] text-[#151719] transition hover:bg-[#E8D09A] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "CREATING ACCOUNT..." : "CREATE ACCOUNT"}
          </button>

          <p className="text-center text-xs text-white/45">
            Already have an account?{" "}
            <Link
              href="/account/login"
              className="text-[#D7B76A] hover:text-white"
            >
              Sign in
            </Link>
          </p>
        </form>

        <p className="mt-7 text-center text-[9px] tracking-[0.2em] text-white/25">
          PRESTIGE CROWN · DRIVE YOUR PRESTIGE
        </p>
      </div>
    </main>
  );
}
