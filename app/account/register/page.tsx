"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { createSupabaseAuthBrowser } from "@/lib/supabase/auth-browser";
import { CrownMark } from "../../components/SiteHeader";

export default function CustomerRegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccessMessage("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseAuthBrowser();
      const { error: signUpError } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
          },
        },
      });

      if (signUpError) {
        throw new Error(signUpError.message || "Unable to create account.");
      }

      setSuccessMessage(
        "Account created. Please check your email inbox to verify your address before signing in."
      );
      setFullName("");
      setEmail("");
      setPhone("");
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col justify-center bg-[#F4F3EE] px-4 py-12 text-[#111519]">
      <div className="mx-auto w-full max-w-[480px]">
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
              <h1 className="pc-display text-lg font-bold tracking-[0.04em]">Create Account</h1>
              <p className="text-xs text-[#B5BEC7]">Prestige Crown Client Portal</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 p-6 sm:p-8">
            <label className="block">
              <span className="text-xs font-semibold text-[#111519]">Full name *</span>
              <input
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className="mt-1.5 min-h-11 w-full rounded-[2px] border border-[#111519]/25 bg-[#FAF9F6] px-3.5 text-sm text-[#111519] focus:border-[#1C3D6E]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#111519]">Email address *</span>
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="mt-1.5 min-h-11 w-full rounded-[2px] border border-[#111519]/25 bg-[#FAF9F6] px-3.5 text-sm text-[#111519] focus:border-[#1C3D6E]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#111519]">Phone number</span>
              <input
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Optional phone number"
                className="mt-1.5 min-h-11 w-full rounded-[2px] border border-[#111519]/25 bg-[#FAF9F6] px-3.5 text-sm text-[#111519] focus:border-[#1C3D6E]"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-semibold text-[#111519]">Password *</span>
                <input
                  required
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  className="mt-1.5 min-h-11 w-full rounded-[2px] border border-[#111519]/25 bg-[#FAF9F6] px-3.5 text-sm text-[#111519] focus:border-[#1C3D6E]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[#111519]">Confirm password *</span>
                <input
                  required
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="mt-1.5 min-h-11 w-full rounded-[2px] border border-[#111519]/25 bg-[#FAF9F6] px-3.5 text-sm text-[#111519] focus:border-[#1C3D6E]"
                />
              </label>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-[2px] border border-[#B42824]/30 bg-[#B42824]/10 px-4 py-3 text-sm text-[#B42824]"
              >
                {error}
              </p>
            )}

            {successMessage && (
              <p
                role="status"
                className="rounded-[2px] border border-[#1E6B4B]/30 bg-[#1E6B4B]/10 px-4 py-3 text-sm text-[#1E6B4B]"
              >
                {successMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="pc-btn pc-btn-signal w-full disabled:opacity-60"
            >
              {loading ? "Creating account..." : "Create account"}
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#111519]/12 pt-4 text-xs text-[#4E565E]">
              <span>Already have an account?</span>
              <Link href="/login" className="font-semibold text-[#1C3D6E] hover:underline">
                Sign in
              </Link>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
