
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
      <main aria-busy="true" aria-label="Loading customer account" className="min-h-screen bg-[#171C19] px-5 py-10 text-[#E8E3D7] sm:px-8">
        <div className="mx-auto max-w-7xl animate-pulse">
          <div className="flex items-center justify-between border-b border-white/10 pb-6">
            <div className="space-y-2"><div className="h-3 w-36 rounded bg-white/10" /><div className="h-2 w-24 rounded bg-white/5" /></div>
            <div className="h-9 w-20 rounded border border-white/10 bg-white/5" />
          </div>
          <div className="mt-12 space-y-4"><div className="h-2 w-32 rounded bg-[#D18A75]/20" /><div className="h-12 w-72 max-w-full rounded bg-white/10" /><div className="h-3 w-full max-w-lg rounded bg-white/5" /></div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3,4,5,6].map((item) => <div key={item} className="h-36 rounded-xl border border-white/10 bg-white/[0.025]" />)}</div>
        </div>
      </main>
    );
  }

  if (!account) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-[#252D28] px-6 text-center text-[#E8E3D7]">
        <p className="text-sm tracking-[0.2em] text-[#D18A75]">
          UNABLE TO LOAD YOUR ACCOUNT
        </p>

        <p className="max-w-md text-sm text-white/60">
          {errorMessage || "Your account information could not be retrieved."}
        </p>

        <button
          onClick={loadAccount}
          className="border border-[#D18A75] px-6 py-3 text-xs tracking-widest text-[#D18A75] transition hover:bg-[#D18A75] hover:text-[#252D28]"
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
      color: "text-[#D18A75]",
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
      <main className="min-h-screen overflow-x-clip bg-[#171C19] text-[#E8E3D7]">
        <header className="border-b border-white/10 bg-[#263B32]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-6 sm:py-6">
            <Link href="/shop" className="block">
              <p className="text-sm font-semibold tracking-[0.3em]">
                PRESTIGE CROWN
              </p>
              <p className="mt-1 text-[8px] tracking-[0.35em] text-[#D18A75]">
                PILIHAN KENDARAAN PRESTIGE CROWN.
              </p>
            </Link>

            <div className="flex items-center gap-5">
              <Link
                href="/shop"
                className="hidden text-[10px] tracking-[0.2em] text-white/55 transition hover:text-[#D18A75] sm:block"
              >
                SHOWROOM
              </Link>

              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="border border-white/15 px-4 py-2 text-[9px] tracking-[0.2em] text-white/70 transition hover:border-[#D18A75] hover:text-[#D18A75]"
              >
                {loggingOut ? "KELUAR..." : "KELUAR"}
              </button>
            </div>
          </div>
        </header>

        <section className="mx-auto max-w-7xl px-5 py-9 sm:px-6 sm:py-14 lg:py-16">
          <div className="mb-9 border-b border-white/10 pb-8 sm:mb-12 sm:pb-10">
            <p className="mb-4 text-[10px] tracking-[0.4em] text-[#D18A75]">
              PORTAL PELANGGAN
            </p>

            <h1 className="text-[clamp(2rem,5vw,3.8rem)] font-light tracking-[-0.045em]">
              SELAMAT DATANG,
              <br />
              <span className="text-[#D18A75]">
                {profile.full_name.toUpperCase()}
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-white/45">
              Kelola profil, kendaraan tersimpan, dan percakapan Anda dengan tim PRESTIGE CROWN.
            </p>
          </div>

          <div className="pc-bento-grid mb-12">
            <div className="pc-bento-card-dark pc-card-interactive col-span-12 p-7 md:col-span-4">
              <p className="text-[9px] tracking-[0.25em] text-white/40">
                STATUS AKUN
              </p>
              <p
                className={`mt-5 text-2xl font-light ${
                  account.emailVerified
                    ? "text-[#D18A75]"
                    : "text-amber-400"
                }`}
              >
                {account.emailVerified ? "TERVERIFIKASI" : "UNTERVERIFIKASI"}
              </p>
              <p className="mt-2 text-xs text-white/35">
                {account.emailVerified
                  ? "Email telah diverifikasi"
                  : "Silakan verifikasi alamat email Anda"}
              </p>
            </div>

            <div className="pc-bento-card-dark pc-card-interactive col-span-12 p-7 md:col-span-4">
              <p className="text-[9px] tracking-[0.25em] text-white/40">
                KENDARAAN TERSIMPAN
              </p>
              <p className="mt-5 text-2xl font-light">
                {wishlistCount}
              </p>
              <p className="mt-2 text-xs text-white/35">
                Unit dalam daftar favorit
              </p>
            </div>

            <div className="pc-bento-card-dark pc-card-interactive col-span-12 p-7 md:col-span-4">
              <p className="text-[9px] tracking-[0.25em] text-white/40">
                ANGGOTA SEJAK
              </p>
              <p className="mt-5 text-lg font-light text-[#D18A75]">
                {account.joinedAt}
              </p>
              <p className="mt-2 text-xs text-white/35">
                Pelanggan Prestige Crown
              </p>
            </div>
          </div>

          <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
            <section className="border border-white/10 bg-[#263B32] p-7 sm:p-9">
              <div className="mb-8 flex items-center justify-between">
                <div>
                  <p className="text-[9px] tracking-[0.3em] text-[#D18A75]">
                    INFORMASI PRIBADI
                  </p>
                  <h2 className="mt-3 text-xl font-light tracking-wider">
                    Profil Akun
                  </h2>
                </div>

                <div className="flex h-12 w-12 items-center justify-center border border-[#D18A75]/30 text-xl text-[#D18A75]">
                  ♛
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <p className="mb-2 text-[9px] tracking-[0.2em] text-white/35">
                    NAMA LENGKAP
                  </p>
                  <p className="text-sm">{profile.full_name}</p>
                </div>

                <div>
                  <p className="mb-2 text-[9px] tracking-[0.2em] text-white/35">
                    ALAMAT EMAIL
                  </p>
                  <p className="break-all text-sm">
                    {profile.email}
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-[9px] tracking-[0.2em] text-white/35">
                    NOMOR TELEPON
                  </p>
                  <p className="text-sm">
                    {profile.phone || "Belum diisi"}
                  </p>
                </div>

                <div className="border-t border-white/10 pt-5">
                  <p className="text-[9px] tracking-[0.15em] text-white/25">
                    ID PELANGGAN
                  </p>
                  <p className="mt-2 break-all font-mono text-[10px] text-white/40">
                    {profile.id}
                  </p>
                </div>
              </div>
            </section>

            <section>
              <p className="mb-5 text-[9px] tracking-[0.3em] text-[#D18A75]">
                MENU PELANGGAN
              </p>

              <div className="space-y-4">
                <Link
                  href="/wishlist"
                  className="group flex items-center justify-between border border-white/10 bg-[#263B32] p-6 transition hover:border-[#D18A75]/60"
                >
                  <div>
                    <p className="text-sm tracking-wider">Daftar Favorit</p>
                    <p className="mt-2 text-xs text-white/40">
                      Lihat kendaraan yang disimpan
                    </p>
                  </div>
                  <span className="text-xl text-[#D18A75] transition group-hover:translate-x-1">
                    →
                  </span>
                </Link>

                <Link
                  href="/shop"
                  className="group flex items-center justify-between border border-white/10 bg-[#263B32] p-6 transition hover:border-[#D18A75]/60"
                >
                  <div>
                    <p className="text-sm tracking-wider">
                      Jelajahi Showroom
                    </p>
                    <p className="mt-2 text-xs text-white/40">
                      Lihat kendaraan yang tersedia
                    </p>
                  </div>
                  <span className="text-xl text-[#D18A75] transition group-hover:translate-x-1">
                    →
                  </span>
                </Link>

                <Link
                  href="/auctions/account"
                  className="group flex items-center justify-between border border-[#D18A75]/30 bg-[#D18A75]/[0.06] p-6 transition hover:border-[#D18A75]/70"
                >
                  <div>
                    <p className="text-sm tracking-wider">Pusat Lelang</p>
                    <p className="mt-2 text-xs text-white/40">
                      Semua aktivitas, riwayat, deposit, dan tindak lanjut lelang berada di pusat lelang.
                    </p>
                  </div>
                  <span className="text-xl text-[#D18A75] transition group-hover:translate-x-1">→</span>
                </Link>

                <Link
                  href="/account/auction-activity"
                  className="group flex items-center justify-between border border-white/10 bg-[#263B32] p-6 transition hover:border-[#D18A75]/60"
                >
                  <div>
                    <p className="text-sm tracking-wider">Riwayat Penawaran</p>
                    <p className="mt-2 text-xs text-white/40">
                      Tinjau catatan penawaran dan status setiap lot.
                    </p>
                  </div>
                  <span className="text-xl text-[#D18A75] transition group-hover:translate-x-1">→</span>
                </Link>

                <Link
                  href="/account/concierge?type=test_drive"
                  className="group flex items-center justify-between border border-white/10 bg-[#263B32] p-6 transition hover:border-[#D18A75]/60"
                >
                  <div>
                    <p className="text-sm tracking-wider">Test Drive</p>
                    <p className="mt-2 text-xs text-white/40">
                      Lihat permintaan, persetujuan, dan jadwal test drive.
                    </p>
                  </div>
                  <span className="text-xl text-[#D18A75] transition group-hover:translate-x-1">→</span>
                </Link>

                <Link
                  href="/account/concierge?type=purchase_intention"
                  className="group flex items-center justify-between border border-[#D18A75]/30 bg-[#D18A75]/[0.06] p-6 transition hover:border-[#D18A75]/70"
                >
                  <div>
                    <p className="text-sm tracking-wider">Vehicle Purchase & DP</p>
                    <p className="mt-2 text-xs text-white/40">
                      Pantau uang muka, bukti pembayaran, dan proses pembelian kendaraan.
                    </p>
                  </div>
                  <span className="text-xl text-[#D18A75] transition group-hover:translate-x-1">→</span>
                </Link>

                <Link
                  href="/account/concierge"
                  className="group flex items-center justify-between border border-white/10 bg-[#263B32] p-6 transition hover:border-[#D18A75]/60"
                >
                  <div>
                    <p className="text-sm tracking-wider">Concierge & Support</p>
                    <p className="mt-2 text-xs text-white/40">
                      Hubungi tim Prestige Crown untuk bantuan dan pertanyaan.
                    </p>
                  </div>
                  <span className="text-xl text-[#D18A75] transition group-hover:translate-x-1">→</span>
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
            PRESTIGE CROWN · PILIHAN KENDARAAN PRESTIGE CROWN.
          </p>
        </footer>
      </main>
    </AccountGuard>
  );
}
