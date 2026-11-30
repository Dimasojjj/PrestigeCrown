"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseAuthBrowser } from "@/lib/supabase/auth-browser";

export default function LoginPage() {
  const router = useRouter();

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
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#101315] px-5 py-12 text-[#F4F2EC] sm:py-16">
      <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-[#D7B76A]/10 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-[#D7B76A]/10 blur-[120px]" />

      <div className="relative z-10 w-full max-w-[430px]">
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

          <h1 className="text-3xl font-light tracking-[0.16em]">
            WELCOME BACK
          </h1>

          <p className="mt-4 text-sm text-white/45">
            Sign in to access your prestige experience.
          </p>
        </div>

        <form
          onSubmit={handleLogin}
          className="space-y-6 border border-white/10 bg-[#202326]/90 p-7 shadow-2xl sm:p-9"
        >
          <div>
            <label className="mb-2 block text-[10px] tracking-[0.2em] text-white/55">
              EMAIL ADDRESS
            </label>

            <input
              required
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              placeholder="name@example.com"
              className="w-full border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none transition focus:border-[#D7B76A]"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="block text-[10px] tracking-[0.2em] text-white/55">
                PASSWORD
              </label>

              <Link
                href="/account/forgot-password"
                className="text-[10px] text-[#D7B76A] transition hover:text-white"
              >
                Forgot Password?
              </Link>
            </div>

            <input
              required
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder="Your password"
              className="w-full border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none transition focus:border-[#D7B76A]"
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
            className="w-full bg-[#D7B76A] px-5 py-4 text-xs font-semibold tracking-[0.22em] text-[#151719] transition hover:bg-[#E8D09A] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "SIGNING IN..." : "SIGN IN"}
          </button>

          <p className="text-center text-xs text-white/45">
            New to PRESTIGE CROWN?{" "}
            <Link
              href="/account/register"
              className="text-[#D7B76A] hover:text-white"
            >
              Create an account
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