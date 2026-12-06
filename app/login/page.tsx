"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseAuthBrowser } from "@/lib/supabase/auth-browser";
import { CrownMark } from "../components/SiteHeader";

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
            "Your email address is not verified yet. Please check your inbox or spam folder for the confirmation link."
          );
        }
        throw new Error("Invalid email or password. Please check your credentials and try again.");
      }

      const response = await fetch("/api/auth/redirect", {
        method: "GET",
        cache: "no-store",
      });

      const result = await response.json();
      if (!response.ok || !result.destination) {
        await supabase.auth.signOut();
        throw new Error(
          result.error || "Unable to determine account access. Please try again."
        );
      }

      router.replace(result.destination);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "An error occurred. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col justify-center bg-[#F4F3EE] px-4 py-12 text-[#111519]">
      <div className="mx-auto w-full max-w-[440px]">
        <Link
          href="/"
          className="mb-8 inline-flex min-h-11 items-center gap-3 text-sm font-semibold text-[#1C3D6E] hover:text-[#B92B27]"
        >
          ← Back to showroom
        </Link>

        <div className="overflow-hidden rounded-[6px] border border-[#111519]/15 bg-[#FFFFFF] shadow-[0_16px_36px_rgb(17_22_28/8%)]">
          <div className="flex items-center gap-3 bg-[#11161C] px-6 py-5 text-[#F7F7F4]">
            <span className="flex h-10 w-10 items-center justify-center rounded-[2px] bg-[#1C3D6E] border border-[#82AEEB]/40">
              <CrownMark size={20} />
            </span>
            <div>
              <h1 className="pc-display text-lg font-bold tracking-[0.04em]">Sign in</h1>
              <p className="text-xs text-[#B5BEC7]">Prestige Crown Client &amp; Admin Portal</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-5 p-6 sm:p-8">
            <label className="block">
              <span className="text-xs font-semibold text-[#111519]">Email address</span>
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
                className="mt-1.5 min-h-11 w-full rounded-[2px] border border-[#111519]/25 bg-[#FAF9F6] px-3.5 text-sm text-[#111519] focus:border-[#1C3D6E]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#111519]">Password</span>
              <input
                required
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                className="mt-1.5 min-h-11 w-full rounded-[2px] border border-[#111519]/25 bg-[#FAF9F6] px-3.5 text-sm text-[#111519] focus:border-[#1C3D6E]"
              />
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-[2px] border border-[#B42824]/30 bg-[#B42824]/10 px-4 py-3 text-sm text-[#B42824]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="pc-btn pc-btn-signal w-full disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#111519]/12 pt-4 text-xs text-[#4E565E]">
              <span>New to Prestige Crown?</span>
              <Link href="/account/register" className="font-semibold text-[#1C3D6E] hover:underline">
                Create an account
              </Link>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
