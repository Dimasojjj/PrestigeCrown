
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
      <main aria-busy="true" aria-label="Loading customer account" className="pc-customer-workspace min-h-screen bg-[#F4F6FA] px-5 py-10 text-[#172033] sm:px-8">
        <div className="mx-auto max-w-7xl animate-pulse">
          <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-6">
            <div className="space-y-2"><div className="h-3 w-36 rounded bg-[#E8EDF5]" /><div className="h-2 w-24 rounded bg-[#EDF1F7]" /></div>
            <div className="h-9 w-20 rounded border border-[#E3E8F0] bg-[#EDF1F7]" />
          </div>
          <div className="mt-12 space-y-4"><div className="h-2 w-32 rounded bg-[#C5A66A]/20" /><div className="h-12 w-72 max-w-full rounded bg-[#E8EDF5]" /><div className="h-3 w-full max-w-lg rounded bg-[#EDF1F7]" /></div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3,4,5,6].map((item) => <div key={item} className="h-36 rounded-xl border border-[#E3E8F0] bg-white" />)}</div>
        </div>
      </main>
    );
  }

  if (!account) {
    return (
      <main className="pc-customer-workspace flex min-h-screen flex-col items-center justify-center gap-5 bg-white px-6 text-center text-[#172033]">
        <p className="text-sm tracking-[0.2em] text-[#A77B2E]">
          UNABLE TO LOAD YOUR ACCOUNT
        </p>

        <p className="max-w-md text-sm text-[#657087]">
          {errorMessage || "Your account information could not be retrieved."}
        </p>

        <button
          onClick={loadAccount}
          className="border border-[#F1E8D7] px-6 py-3 text-xs tracking-widest text-[#8B6828] transition hover:bg-[#8B6828] hover:text-white"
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
      color: "text-[#526078]",
    },
    pending: {
      title: "PENDING REVIEW",
      description: "Your participant registration is being reviewed by our administrator.",
      action: "VIEW REGISTRATION",
      color: "text-[#946200]",
    },
    needs_revision: {
      title: "REVISION REQUIRED",
      description: "Your participant name or registration details need an update.",
      action: "COMPLETE VERIFICATION",
      color : "text-[#946200]",
    },
    approved: {
      title: "APPROVED",
      description: "Your participant access has been approved. You can explore the auction room.",
      action: "EXPLORE AUCTIONS",
      color: "text-[#A77B2E]",
    },
    rejected: {
      title: "APPLICATION REJECTED",
      description: "Your previous application was not approved. Please review the administrator's feedback.",
      action: "VIEW APPLICATION",
      color: "text-[#B42318]",
    },
    suspended: {
      title: "ACCESS SUSPENDED",
      description: "Your auction participation access is currently suspended.",
      action: "CONTACT CONCIERGE",
      color: "text-[#B42318]",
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
      <main className="pc-customer-workspace min-h-screen overflow-x-clip bg-[#F4F6FA] text-[#172033]">
        <header className="border-b border-[#E6EAF1] bg-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-6 sm:py-6">
            <Link href="/shop" className="block">
              <p className="text-sm font-bold tracking-[0.3em] text-[#172033]">
                PRESTIGE CROWN
              </p>
              <p className="mt-1 text-[8px] tracking-[0.35em] text-[#A77B2E]">
                A CURATED AUTOMOTIVE EXPERIENCE.
              </p>
            </Link>

            <div className="flex items-center gap-5">
              <Link
                href="/shop"
                className="hidden text-[10px] tracking-[0.2em] text-[#657087] transition hover:text-[#8B6828] sm:block"
              >
                SHOWROOM
              </Link>

              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="border border-[#DCE2EC] px-4 py-2 text-[9px] tracking-[0.2em] text-[#526078] transition hover:border-[#8B6828] hover:text-[#8B6828]"
              >
                {loggingOut ? "SIGNING OUT..." : "SIGN OUT"}
              </button>
            </div>
          </div>
        </header>

        <section className="mx-auto max-w-7xl px-5 py-9 sm:px-6 sm:py-14 lg:py-16">
          <div className="mb-9 border-b border-[#E3E8F0] pb-8 sm:mb-12 sm:pb-10">
            <p className="mb-4 text-[10px] tracking-[0.4em] text-[#A77B2E]">
              CUSTOMER PORTAL
            </p>

            <h1 className="text-[clamp(2rem,5vw,3.8rem)] font-light tracking-[-0.045em]">
              WELCOME,
              <br />
              <span className="text-[#A77B2E]">
                {profile.full_name.toUpperCase()}
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-[#778399]">
              Manage your profile, saved vehicles, and conversations with the PRESTIGE CROWN team.
            </p>
          </div>

          <div className="pc-bento-grid mb-12">
            <div className="pc-bento-card-dark pc-card-interactive border border-[#E3E8F0] bg-white text-[#172033] shadow-sm col-span-12 p-7 md:col-span-4">
              <p className="text-[9px] tracking-[0.25em] text-[#778399]">
                ACCOUNT STATUS
              </p>
              <p
                className={`mt-5 text-2xl font-light ${
                  account.emailVerified
                    ? "text-[#A77B2E]"
                     : "text-[#946200]"
                }`}
              >
                {account.emailVerified ? "VERIFIED" : "UNVERIFIED"}
              </p>
              <p className="mt-2 text-xs text-[#8A94A7]">
                {account.emailVerified
                  ? "Email telah diverifikasi"
                  : "Please verify your email address"}
              </p>
            </div>

            <div className="pc-bento-card-dark pc-card-interactive border border-[#E3E8F0] bg-white text-[#172033] shadow-sm col-span-12 p-7 md:col-span-4">
              <p className="text-[9px] tracking-[0.25em] text-[#778399]">
                SAVED VEHICLES
              </p>
              <p className="mt-5 text-2xl font-light">
                {wishlistCount}
              </p>
              <p className="mt-2 text-xs text-[#8A94A7]">
                Vehicles in your wishlist
              </p>
            </div>

            <div className="pc-bento-card-dark pc-card-interactive border border-[#E3E8F0] bg-white text-[#172033] shadow-sm col-span-12 p-7 md:col-span-4">
              <p className="text-[9px] tracking-[0.25em] text-[#778399]">
                MEMBER SINCE
              </p>
              <p className="mt-5 text-lg font-light text-[#A77B2E]">
                {account.joinedAt}
              </p>
              <p className="mt-2 text-xs text-[#8A94A7]">
                Prestige Crown customer
              </p>
            </div>
          </div>

          <section className="mb-8 border border-[#E3D5B7] bg-[#FBF8F0] p-6 sm:p-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-[9px] font-semibold tracking-[0.3em] text-[#A77B2E]">AUCTION PARTICIPANT ACCESS</p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <h2 className="text-xl font-light tracking-wide">Participant verification</h2>
                  <span className={`text-[9px] font-semibold tracking-[0.16em] ${auctionStatusConfig.color}`}>{auctionStatusConfig.title}</span>
                </div>
                <p className="mt-3 max-w-2xl text-xs leading-6 text-[#657087]">{auctionStatusConfig.description}</p>
                {auctionAdminNote && (
                  <div className="mt-4 border-l-2 border-[#C5A66A] pl-4">
                    <p className="text-[9px] font-semibold tracking-[0.18em] text-[#946B24]">ADMINISTRATOR FEEDBACK</p>
                    <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-[#657087]">{auctionAdminNote}</p>
                  </div>
                )}
              </div>
              <Link href={auctionActionHref} className="inline-flex min-h-11 shrink-0 items-center justify-center border border-[#A77B2E] px-5 py-3 text-[9px] font-semibold tracking-[0.18em] text-[#8B6828] transition hover:bg-[#8B6828] hover:text-white">
                {auctionStatusConfig.action}<span className="ml-4 text-base" aria-hidden="true">→</span>
              </Link>
            </div>
          </section>
          <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
            <section className="border border-[#E3E8F0] bg-white p-7 sm:p-9">
              <div className="mb-8 flex items-center justify-between">
                <div>
                  <p className="text-[9px] tracking-[0.3em] text-[#A77B2E]">
                    PERSONAL INFORMATION
                  </p>
                  <h2 className="mt-3 text-xl font-light tracking-wider">
                    Account Profile
                  </h2>
                </div>

                <div className="flex h-12 w-12 items-center justify-center border border-[#C5A66A]/30 text-xl text-[#A77B2E]">
                  ♛
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <p className="mb-2 text-[9px] tracking-[0.2em] text-[#8A94A7]">
                    FULL NAME
                  </p>
                  <p className="text-sm">{profile.full_name}</p>
                </div>

                <div>
                  <p className="mb-2 text-[9px] tracking-[0.2em] text-[#8A94A7]">
                    EMAIL ADDRESS
                  </p>
                  <p className="break-all text-sm">
                    {profile.email}
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-[9px] tracking-[0.2em] text-[#8A94A7]">
                    PHONE NUMBER
                  </p>
                  <p className="text-sm">
                    {profile.phone || "Not provided"}
                  </p>
                </div>

                <div className="border-t border-[#E3E8F0] pt-5">
                  <p className="text-[9px] tracking-[0.15em] text-[#9AA4B5]">
                    CUSTOMER ID
                  </p>
                  <p className="mt-2 break-all font-mono text-[10px] text-[#778399]">
                    {profile.id}
                  </p>
                </div>
              </div>
            </section>

            <section>
              <p className="mb-5 text-[9px] tracking-[0.3em] text-[#A77B2E]">
                CUSTOMER SERVICES
              </p>

              <div className="space-y-4">
                <Link
                  href="/wishlist"
                  className="group flex items-center justify-between border border-[#E3E8F0] bg-white p-6 transition hover:border-[#8B6828]/60"
                >
                  <div>
                    <p className="text-sm tracking-wider">Wishlist</p>
                    <p className="mt-2 text-xs text-[#778399]">
                      View your saved vehicles
                    </p>
                  </div>
                  <span className="text-xl text-[#A77B2E] transition group-hover:translate-x-1">
                    →
                  </span>
                </Link>

                <Link
                  href="/shop"
                  className="group flex items-center justify-between border border-[#E3E8F0] bg-white p-6 transition hover:border-[#8B6828]/60"
                >
                  <div>
                    <p className="text-sm tracking-wider">
                      Explore Showroom
                    </p>
                    <p className="mt-2 text-xs text-[#778399]">
                      Browse available vehicles
                    </p>
                  </div>
                  <span className="text-xl text-[#A77B2E] transition group-hover:translate-x-1">
                    →
                  </span>
                </Link>

                <Link
                  href="/auctions/account"
                  className="group flex items-center justify-between border border-[#E3D5B7] bg-[#FBF8F0] p-6 transition hover:border-[#8B6828]/70"
                >
                  <div>
                    <p className="text-sm tracking-wider">Auction Center</p>
                    <p className="mt-2 text-xs text-[#778399]">
                      Access auction events, deposits, activity, results and follow-up.
                    </p>
                  </div>
                  <span className="text-xl text-[#A77B2E] transition group-hover:translate-x-1">→</span>
                </Link>

                <Link
                  href="/account/auction-activity"
                  className="group flex items-center justify-between border border-[#E3E8F0] bg-white p-6 transition hover:border-[#8B6828]/60"
                >
                  <div>
                    <p className="text-sm tracking-wider">Auction Activity</p>
                    <p className="mt-2 text-xs text-[#778399]">
                      Track your bids and the latest status of each lot.
                    </p>
                  </div>
                  <span className="text-xl text-[#A77B2E] transition group-hover:translate-x-1">→</span>
                </Link>

                <Link
                  href="/account/concierge?type=test_drive"
                  className="group flex items-center justify-between border border-[#E3E8F0] bg-white p-6 transition hover:border-[#8B6828]/60"
                >
                  <div>
                    <p className="text-sm tracking-wider">Test Drive</p>
                    <p className="mt-2 text-xs text-[#778399]">
                      Review your requests, approvals, and test drive appointments.
                    </p>
                  </div>
                  <span className="text-xl text-[#A77B2E] transition group-hover:translate-x-1">→</span>
                </Link>

                <Link
                  href="/account/concierge?type=purchase_intention"
                  className="group flex items-center justify-between border border-[#E3D5B7] bg-[#FBF8F0] p-6 transition hover:border-[#8B6828]/70"
                >
                  <div>
                    <p className="text-sm tracking-wider">Vehicle Purchase & DP</p>
                    <p className="mt-2 text-xs text-[#778399]">
                      Track your down payment, payment proof, and vehicle purchase progress.
                    </p>
                  </div>
                  <span className="text-xl text-[#A77B2E] transition group-hover:translate-x-1">→</span>
                </Link>

                <Link
                  href="/account/concierge"
                  className="group flex items-center justify-between border border-[#E3E8F0] bg-white p-6 transition hover:border-[#8B6828]/60"
                >
                  <div>
                    <p className="text-sm tracking-wider">Concierge & Support</p>
                    <p className="mt-2 text-xs text-[#778399]">
                      Contact the Prestige Crown team for assistance and enquiries.
                    </p>
                  </div>
                  <span className="text-xl text-[#A77B2E] transition group-hover:translate-x-1">→</span>
                </Link>
              </div>
            </section>
          </div>

          <div className="mt-8">
            <ProfileEditor onProfileUpdated={loadAccount} />
          </div>

        </section>

        <footer className="border-t border-[#E3E8F0] px-6 py-8 text-center">
          <p className="text-[9px] tracking-[0.3em] text-[#9AA4B5]">
            PRESTIGE CROWN · A CURATED AUTOMOTIVE EXPERIENCE.
          </p>
        </footer>
      </main>
    </AccountGuard>
  );
}
