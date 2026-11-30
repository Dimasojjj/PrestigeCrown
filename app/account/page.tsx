
"use client";

import AccountGuard from "./AccountGuard";
import ProfileEditor from "./ProfileEditor";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseAuthBrowser } from "@/lib/supabase/auth-browser";

type CustomerProfile = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  created_at: string;
};

type AccountData = {
  profile: CustomerProfile;
  emailVerified: boolean;
  joinedAt: string;
};

type AuctionStatus =
  | "not_registered"
  | "pending"
  | "needs_revision"
  | "approved"
  | "rejected"
  | "suspended";

export default function CustomerAccountPage() {
  const router = useRouter();

  const [account, setAccount] = useState<AccountData | null>(null);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [auctionStatus, setAuctionStatus] =
    useState<AuctionStatus>("not_registered");
  const [auctionAdminNote, setAuctionAdminNote] = useState("");

  const loadAccount = useCallback(async () => {
    // Initial loading state is provided by useState; avoid a synchronous effect update.
    

    try {
      const supabase = createSupabaseAuthBrowser();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/account/login");
        return;
      }

      const response = await fetch("/api/account/profile", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load customer profile."
        );
      }

      const profile = result.data as CustomerProfile;

      setAccount({
        profile,
        emailVerified: Boolean(user.email_confirmed_at),
        joinedAt: new Date(
          profile.created_at || user.created_at
        ).toLocaleDateString("en-US", {
          day: "2-digit",
          month: "long",
          year: "numeric",
        }),
      });

      // Status peserta lelang diambil dari API profil.
      // Jika API belum mengembalikan status, gunakan endpoint verifikasi
      // pada tahap integrasi berikutnya.
      const status = result.data.auction_access_status;
      const verificationNote =
        typeof result.data.auction_verification?.admin_note === "string"
          ? result.data.auction_verification.admin_note.trim()
          : "";
      setAuctionAdminNote(verificationNote);

      if (
        status === "pending" ||
        status === "needs_revision" ||
        status === "approved" ||
        status === "rejected" ||
        status === "suspended"
      ) {
        setAuctionStatus(status);
      } else {
        setAuctionStatus("not_registered");
        setAuctionAdminNote("");
      }
    } catch (error) {
      console.error("Account loading error:", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load your account."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  const updateWishlist = useCallback(() => {
    try {
      const saved = localStorage.getItem(
        "prestige-crown-wishlist"
      );

      const wishlist = saved ? JSON.parse(saved) : [];

      setWishlistCount(
        Array.isArray(wishlist) ? wishlist.length : 0
      );
    } catch {
      setWishlistCount(0);
    }
  }, []);

  useEffect(() => {
    const wishlistSync = window.setTimeout(updateWishlist, 0);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- account state is updated after the asynchronous profile request.
    void loadAccount();

    window.addEventListener("storage", updateWishlist);
    window.addEventListener(
      "prestige-crown-vehicles-updated",
      updateWishlist
    );

    return () => {
      window.clearTimeout(wishlistSync);
      window.removeEventListener("storage", updateWishlist);
      window.removeEventListener(
        "prestige-crown-vehicles-updated",
        updateWishlist
      );
    };
  }, [loadAccount, updateWishlist]);

  async function handleLogout() {
    setLoggingOut(true);

    try {
      const supabase = createSupabaseAuthBrowser();
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      router.replace("/account/login");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);
      setLoggingOut(false);
    }
  }

  if (loading) {
    return (
      <main aria-busy="true" aria-label="Loading customer account" className="min-h-screen bg-[#101315] px-5 py-10 text-[#F4F2EC] sm:px-8">
        <div className="mx-auto max-w-7xl animate-pulse">
          <div className="flex items-center justify-between border-b border-white/10 pb-6">
            <div className="space-y-2"><div className="h-3 w-36 rounded bg-white/10" /><div className="h-2 w-24 rounded bg-white/5" /></div>
            <div className="h-9 w-20 rounded border border-white/10 bg-white/5" />
          </div>
          <div className="mt-12 space-y-4"><div className="h-2 w-32 rounded bg-[#D7B76A]/20" /><div className="h-12 w-72 max-w-full rounded bg-white/10" /><div className="h-3 w-full max-w-lg rounded bg-white/5" /></div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3,4,5,6].map((item) => <div key={item} className="h-36 rounded-xl border border-white/10 bg-white/[0.025]" />)}</div>
        </div>
      </main>
    );
  }

  if (!account) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-[#151719] px-6 text-center text-[#F4F2EC]">
        <p className="text-sm tracking-[0.2em] text-[#D7B76A]">
          UNABLE TO LOAD YOUR ACCOUNT
        </p>

        <p className="max-w-md text-sm text-white/60">
          {errorMessage || "Your account information could not be retrieved."}
        </p>

        <button
          onClick={loadAccount}
          className="border border-[#D7B76A] px-6 py-3 text-xs tracking-widest text-[#D7B76A] transition hover:bg-[#D7B76A] hover:text-[#151719]"
        >
          TRY AGAIN
        </button>
      </main>
    );
  }

  const { profile } = account;

  const auctionStatusConfig = {
    not_registered: {
      title: "NOT REGISTERED",
      description: "You have not registered as an auction participant.",
      action: "REGISTER AS BIDDER",
      color: "text-white/70",
    },
    pending: {
      title: "PENDING REVIEW",
      description: "Your simulation participant registration is being reviewed by our administrator.",
      action: "VIEW REGISTRATION",
      color: "text-amber-400",
    },
    needs_revision: {
      title: "REVISION REQUIRED",
      description: "Your participant name or registration details need an update.",
      action: "COMPLETE VERIFICATION",
      color: "text-amber-400",
    },
    approved: {
      title: "APPROVED",
      description: "Your simulation participant access has been approved. You can explore the auction room.",
      action: "EXPLORE AUCTIONS",
      color: "text-[#D7B76A]",
    },
    rejected: {
      title: "APPLICATION REJECTED",
      description: "Your previous application was not approved. Please review the administrator's feedback.",
      action: "VIEW APPLICATION",
      color: "text-red-400",
    },
    suspended: {
      title: "ACCESS SUSPENDED",
      description: "Your auction participation access is currently suspended.",
      action: "CONTACT CONCIERGE",
      color: "text-red-400",
    },
  }[auctionStatus];

  const auctionActionHref =
    auctionStatus === "approved"
      ? "/auctions"
      : auctionStatus === "suspended"
        ? "/account/concierge"
        : "/auctions/register";

  return (
    <AccountGuard>
      <main className="min-h-screen overflow-x-clip bg-[#101315] text-[#F4F2EC]">
        <header className="border-b border-white/10 bg-[#1B1E20]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-6 sm:py-6">
            <Link href="/shop" className="block">
              <p className="text-sm font-semibold tracking-[0.3em]">
                PRESTIGE CROWN
              </p>
              <p className="mt-1 text-[8px] tracking-[0.35em] text-[#D7B76A]">
                DRIVE YOUR PRESTIGE
              </p>
            </Link>

            <div className="flex items-center gap-5">
              <Link
                href="/shop"
                className="hidden text-[10px] tracking-[0.2em] text-white/55 transition hover:text-[#D7B76A] sm:block"
              >
                SHOWROOM
              </Link>

              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="border border-white/15 px-4 py-2 text-[9px] tracking-[0.2em] text-white/70 transition hover:border-[#D7B76A] hover:text-[#D7B76A]"
              >
                {loggingOut ? "SIGNING OUT..." : "LOG OUT"}
              </button>
            </div>
          </div>
        </header>

        <section className="mx-auto max-w-7xl px-5 py-9 sm:px-6 sm:py-14 lg:py-16">
          <div className="mb-9 border-b border-white/10 pb-8 sm:mb-12 sm:pb-10">
            <p className="mb-4 text-[10px] tracking-[0.4em] text-[#D7B76A]">
              CUSTOMER PORTAL
            </p>

            <h1 className="text-[clamp(2rem,5vw,3.8rem)] font-light tracking-[-0.045em]">
              WELCOME BACK,
              <br />
              <span className="text-[#D7B76A]">
                {profile.full_name.toUpperCase()}
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-white/45">
              Manage your personal account, saved vehicles, and
              conversations with the PRESTIGE CROWN team.
            </p>
          </div>

          <div className="pc-bento-grid mb-12">
            <div className="pc-bento-card-dark pc-card-interactive col-span-12 p-7 md:col-span-4">
              <p className="text-[9px] tracking-[0.25em] text-white/40">
                ACCOUNT STATUS
              </p>
              <p
                className={`mt-5 text-2xl font-light ${
                  account.emailVerified
                    ? "text-[#D7B76A]"
                    : "text-amber-400"
                }`}
              >
                {account.emailVerified ? "VERIFIED" : "UNVERIFIED"}
              </p>
              <p className="mt-2 text-xs text-white/35">
                {account.emailVerified
                  ? "Email successfully verified"
                  : "Please verify your email address"}
              </p>
            </div>

            <div className="pc-bento-card-dark pc-card-interactive col-span-12 p-7 md:col-span-4">
              <p className="text-[9px] tracking-[0.25em] text-white/40">
                SAVED VEHICLES
              </p>
              <p className="mt-5 text-2xl font-light">
                {wishlistCount}
              </p>
              <p className="mt-2 text-xs text-white/35">
                Vehicles in your wishlist
              </p>
            </div>

            <div className="pc-bento-card-dark pc-card-interactive col-span-12 p-7 md:col-span-4">
              <p className="text-[9px] tracking-[0.25em] text-white/40">
                MEMBER SINCE
              </p>
              <p className="mt-5 text-lg font-light text-[#D7B76A]">
                {account.joinedAt}
              </p>
              <p className="mt-2 text-xs text-white/35">
                PRESTIGE CROWN member
              </p>
            </div>
          </div>

          <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
            <section className="border border-white/10 bg-[#202326] p-7 sm:p-9">
              <div className="mb-8 flex items-center justify-between">
                <div>
                  <p className="text-[9px] tracking-[0.3em] text-[#D7B76A]">
                    PERSONAL INFORMATION
                  </p>
                  <h2 className="mt-3 text-xl font-light tracking-wider">
                    Account Profile
                  </h2>
                </div>

                <div className="flex h-12 w-12 items-center justify-center border border-[#D7B76A]/30 text-xl text-[#D7B76A]">
                  ♛
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <p className="mb-2 text-[9px] tracking-[0.2em] text-white/35">
                    FULL NAME
                  </p>
                  <p className="text-sm">{profile.full_name}</p>
                </div>

                <div>
                  <p className="mb-2 text-[9px] tracking-[0.2em] text-white/35">
                    EMAIL ADDRESS
                  </p>
                  <p className="break-all text-sm">
                    {profile.email}
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-[9px] tracking-[0.2em] text-white/35">
                    PHONE NUMBER
                  </p>
                  <p className="text-sm">
                    {profile.phone || "Not provided"}
                  </p>
                </div>

                <div className="border-t border-white/10 pt-5">
                  <p className="text-[9px] tracking-[0.15em] text-white/25">
                    CUSTOMER ID
                  </p>
                  <p className="mt-2 break-all font-mono text-[10px] text-white/40">
                    {profile.id}
                  </p>
                </div>
              </div>
            </section>

            <section>
              <p className="mb-5 text-[9px] tracking-[0.3em] text-[#D7B76A]">
                YOUR EXPERIENCE
              </p>

              <div className="space-y-4">
                <Link
                  href="/wishlist"
                  className="group flex items-center justify-between border border-white/10 bg-[#202326] p-6 transition hover:border-[#D7B76A]/60"
                >
                  <div>
                    <p className="text-sm tracking-wider">My Wishlist</p>
                    <p className="mt-2 text-xs text-white/40">
                      View your saved vehicles
                    </p>
                  </div>
                  <span className="text-xl text-[#D7B76A] transition group-hover:translate-x-1">
                    →
                  </span>
                </Link>

                <Link
                  href="/shop"
                  className="group flex items-center justify-between border border-white/10 bg-[#202326] p-6 transition hover:border-[#D7B76A]/60"
                >
                  <div>
                    <p className="text-sm tracking-wider">
                      Explore Showroom
                    </p>
                    <p className="mt-2 text-xs text-white/40">
                      Discover available vehicles
                    </p>
                  </div>
                  <span className="text-xl text-[#D7B76A] transition group-hover:translate-x-1">
                    →
                  </span>
                </Link>

                <Link
                  href="/auctions/account"
                  className="group flex items-center justify-between border border-[#D7B76A]/30 bg-[#D7B76A]/[0.06] p-6 transition hover:border-[#D7B76A]/70"
                >
                  <div>
                    <p className="text-sm tracking-wider">Auction Center</p>
                    <p className="mt-2 text-xs text-white/40">
                      Semua aktivitas, riwayat, deposit, dan tindak lanjut lelang berada di pusat lelang.
                    </p>
                  </div>
                  <span className="text-xl text-[#D7B76A] transition group-hover:translate-x-1">→</span>
                </Link>

                <Link
                  href="/account/concierge"
                  className="group flex items-center justify-between border border-white/10 bg-[#202326] p-6 transition hover:border-[#D7B76A]/60"
                >
                  <div>
                    <p className="text-sm tracking-wider">Concierge</p>
                    <p className="mt-2 text-xs text-white/40">
                      Contact our automotive team
                    </p>
                  </div>
                  <span className="text-xl text-[#D7B76A] transition group-hover:translate-x-1">
                    →
                  </span>
                </Link>
              </div>
            </section>
          </div>

          <div className="mt-8">
            <ProfileEditor onProfileUpdated={loadAccount} />
          </div>

        </section>

        <footer className="border-t border-white/10 px-6 py-8 text-center">
          <p className="text-[9px] tracking-[0.3em] text-white/25">
            PRESTIGE CROWN · DRIVE YOUR PRESTIGE
          </p>
        </footer>
      </main>
    </AccountGuard>
  );
}
