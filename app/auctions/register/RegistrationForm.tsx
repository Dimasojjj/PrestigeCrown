
"use client";

import { useState } from "react";
import Link from "next/link";

type RegistrationFormProps = {
  initialName: string;
  initialStatus: string;
};

export default function RegistrationForm({
  initialName,
  initialStatus,
}: RegistrationFormProps) {
  const [displayName, setDisplayName] = useState(initialName);
  const [status, setStatus] = useState(initialStatus);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (displayName.trim().length < 2 || displayName.trim().length > 40) {
      setError("Nama peserta harus terdiri dari 2–40 karakter.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auctions/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          auction_display_name: displayName.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Registrasi gagal.");
      }

      setStatus(result.status);
      setSuccess(result.message);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat registrasi."
      );
    } finally {
      setLoading(false);
    }
  }

  const approved = status === "approved";
  const pending = status === "pending";

  return (
    <div className="mx-auto max-w-xl border border-[#dedbd3] bg-white p-7 shadow-sm sm:p-10">
      <p className="text-[9px] tracking-[0.3em] text-[#9b8252]">
        PRESTIGE CROWN / AUCTION
      </p>

      <h1 className="mt-5 text-3xl font-light">
        Participant Registration
      </h1>

      <p className="mt-3 text-xs leading-7 text-[#85867f]">
        Daftarkan nama peserta yang akan digunakan saat mengikuti proses
        penawaran lelang PRESTIGE CROWN.
      </p>

      {approved ? (
        <div className="mt-8 border border-green-200 bg-green-50 p-5">
          <p className="text-sm font-medium text-green-800">
            Registration Approved
          </p>
          <p className="mt-2 text-xs leading-6 text-green-700">
            Akun Anda sudah disetujui. Anda dapat mengikuti lelang yang sedang
            berlangsung setelah memenuhi persyaratan deposit.
          </p>
        </div>
      ) : (
        <>
          {pending && (
            <div className="mt-7 border border-[#e7d8b8] bg-[#faf7ef] p-4">
              <p className="text-xs font-medium text-[#806a3d]">
                Registration Pending
              </p>
              <p className="mt-2 text-xs leading-6 text-[#85867f]">
                Pendaftaran Anda masih menunggu pemeriksaan administrator.
                Anda dapat memperbarui nama peserta sebelum disetujui.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8">
            <label
              htmlFor="auctionDisplayName"
              className="text-[10px] tracking-[0.18em] text-black/65"
            >
              AUCTION DISPLAY NAME
            </label>

            <input
              id="auctionDisplayName"
              type="text"
              minLength={2}
              maxLength={40}
              required
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              placeholder="Enter your participant name"
              className="mt-3 w-full border border-black/15 bg-[#faf9f6] px-4 py-4 text-sm outline-none transition focus:border-[#a48754]"
            />

            <p className="mt-2 text-[10px] text-black/40">
              Nama ini akan terlihat pada riwayat penawaran lelang.
            </p>

            {error && (
              <div className="mt-5 border border-red-200 bg-red-50 p-4 text-xs text-red-700">
                {error}
              </div>
            )}

            {success && (
              <div className="mt-5 border border-green-200 bg-green-50 p-4 text-xs text-green-700">
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-7 flex w-full items-center justify-center bg-[#171817] px-5 py-4 text-[10px] font-semibold tracking-[0.2em] text-white transition hover:bg-[#806a3d] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? "SUBMITTING..."
                : pending
                  ? "UPDATE REGISTRATION"
                  : "REGISTER FOR AUCTION"}
            </button>
          </form>
        </>
      )}

      <Link
        href="/auctions"
        className="mt-7 block text-center text-[10px] tracking-[0.15em] text-[#806a3d] underline"
      >
        BACK TO AUCTION ROOM
      </Link>
    </div>
  );
}
