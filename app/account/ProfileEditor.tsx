"use client";

import { useEffect, useState, type FormEvent } from "react";

type Profile = {
  full_name: string;
  email: string;
  phone: string | null;
  auction_display_name: string | null;
};

type ProfileEditorProps = {
  onProfileUpdated?: () => void | Promise<void>;
};

export default function ProfileEditor({
  onProfileUpdated,
}: ProfileEditorProps) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [auctionDisplayName, setAuctionDisplayName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadProfile() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/account/profile", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to load profile.");
      }

      setProfile(result.data);
      setFullName(result.data.full_name || "");
      setPhone(result.data.phone || "");
      setAuctionDisplayName(result.data.auction_display_name || "");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load profile."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- profile state is updated only after the asynchronous request resolves.
    loadProfile();
  }, []);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName,
          phone,
          auctionDisplayName,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to save profile.");
      }

      setProfile(result.data);
      setFullName(result.data.full_name || "");
      setPhone(result.data.phone || "");
      setAuctionDisplayName(result.data.auction_display_name || "");
      setMessage("Profile updated successfully.");

      await onProfileUpdated?.();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save profile."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="border border-white/10 bg-[#202326] p-8 text-xs tracking-[0.2em] text-[#D7B76A]">
        LOADING PROFILE...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="border border-red-400/20 bg-[#202326] p-8">
        <p className="text-sm text-red-300">
          {error || "Profile is unavailable."}
        </p>
        <button
          onClick={loadProfile}
          className="mt-5 text-xs tracking-widest text-[#D7B76A]"
        >
          TRY AGAIN →
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSave}
      className="space-y-6 border border-white/10 bg-[#202326] p-7 sm:p-9"
    >
      <div>
        <p className="text-[9px] tracking-[0.3em] text-[#D7B76A]">
          PERSONAL INFORMATION
        </p>
        <h2 className="mt-3 text-xl font-light tracking-wider">
          Edit Your Profile
        </h2>
      </div>

      <div>
        <label className="mb-2 block text-[9px] tracking-[0.2em] text-white/45">
          FULL NAME
        </label>
        <input
          required
          minLength={2}
          maxLength={100}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="w-full border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none focus:border-[#D7B76A]"
        />
      </div>

      <div>
        <label className="mb-2 block text-[9px] tracking-[0.2em] text-white/45">
          AUCTION DISPLAY NAME
        </label>
        <input
          required
          minLength={3}
          maxLength={30}
          value={auctionDisplayName}
          onChange={(e) => setAuctionDisplayName(e.target.value)}
          placeholder="Enter your auction display name"
          className="w-full border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none focus:border-[#D7B76A]"
        />
        <p className="mt-2 text-[10px] leading-5 text-white/35">
          The name that will be displayed to other participants during auctions.
          Use a display name that does not contain personal information.
        </p>
      </div>

      <div>
        <label className="mb-2 block text-[9px] tracking-[0.2em] text-white/45">
          EMAIL ADDRESS
        </label>
        <input
          disabled
          value={profile.email}
          className="w-full border border-white/10 bg-black/10 px-4 py-3 text-sm text-white/40 outline-none"
        />
        <p className="mt-2 text-[10px] text-white/30">
          Your email address cannot be changed through this form.
        </p>
      </div>

      <div>
        <label className="mb-2 block text-[9px] tracking-[0.2em] text-white/45">
          PHONE NUMBER
        </label>
        <input
          type="tel"
          maxLength={30}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Enter your phone number"
          className="w-full border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none focus:border-[#D7B76A]"
        />
      </div>

      {error && (
        <p className="border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-300">
          {error}
        </p>
      )}

      {message && (
        <p className="border border-[#D7B76A]/20 bg-[#D7B76A]/10 p-3 text-xs text-[#D7B76A]">
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="w-full bg-[#D7B76A] px-5 py-4 text-xs font-semibold tracking-[0.2em] text-[#151719] transition hover:bg-[#E8D09A] disabled:opacity-50"
      >
        {saving ? "SAVING CHANGES..." : "SAVE CHANGES"}
      </button>
    </form>
  );
}