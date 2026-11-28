
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServer } from "../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import AuctionVerificationForm from "../../account/AuctionVerificationForm";
import { connection } from "next/server";

async function AuctionRegistrationContent() {
  await connection();

  const authSupabase = await createSupabaseAuthServer();

  const {
    data: { user },
    error,
  } = await authSupabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const supabase = createSupabaseServer();

  const { data: customer, error: customerError } = await supabase
    .from("customers")
    .select(
      "id, full_name, display_name, auction_display_name, auction_access_status, auction_verified"
    )
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (customerError) {
    console.error("Auction registration customer error:", customerError);
    throw new Error("Failed to load auction registration.");
  }

  if (!customer) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f4f2ed] px-5 py-16">
        <div className="max-w-md border border-[#dedbd3] bg-white p-8 text-center">
          <h1 className="text-xl font-light">
            Customer Profile Not Found
          </h1>

          <p className="mt-4 text-xs leading-6 text-[#85867f]">
            Data pelanggan belum terhubung dengan akun Anda. Silakan hubungi
            administrator.
          </p>

          <Link
            href="/auctions"
            className="mt-6 inline-block text-xs text-[#806a3d] underline"
          >
            Back to Auctions
          </Link>
        </div>
      </main>
    );
  }

  const { data: submission, error: submissionError } = await supabase
    .from("auction_verification_submissions")
    .select("status, admin_note, created_at")
    .eq("customer_id", customer.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (submissionError) {
    console.error("Auction registration submission error:", submissionError);
    throw new Error("Failed to load verification status.");
  }

  const accessApproved =
    customer.auction_verified === true ||
    customer.auction_access_status === "approved";

  const submissionStatus = submission?.status ?? "";

  const formMode =
    submissionStatus === "needs_revision"
      ? "revision"
      : submissionStatus === "rejected"
        ? "resubmission"
        : "initial";

  return (
    <main className="min-h-screen bg-[#f4f2ed] px-5 py-16">
      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-8 text-center">
          <Link
            href="/auctions"
            className="text-[10px] tracking-[0.25em] text-[#806a3d]"
          >
            PRESTIGE CROWN
          </Link>

          <h1 className="mt-5 text-3xl font-light tracking-wide text-[#25231f]">
            AUCTION PARTICIPANT
          </h1>

          <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-[#85867f]">
            Registrasi peserta dilakukan satu kali. Setelah identitas
            disetujui, Anda dapat mengikuti lelang berikutnya dengan
            memenuhi persyaratan deposit masing-masing lelang.
          </p>
        </div>

        {accessApproved ? (
          <section className="border border-[#d8d1c3] bg-white p-7 sm:p-10">
            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-green-200 bg-green-50 text-2xl text-green-700">
                ✓
              </div>

              <p className="mt-6 text-[10px] tracking-[0.25em] text-[#806a3d]">
                AUCTION MEMBERSHIP
              </p>

              <h2 className="mt-3 text-2xl font-light text-[#25231f]">
                Verification Approved
              </h2>

              <p className="mt-4 text-sm leading-6 text-[#85867f]">
                Identitas Anda telah disetujui. Anda tidak perlu melakukan
                registrasi ulang untuk mengikuti lelang berikutnya.
              </p>

              <div className="mt-7 border-y border-[#eeeae2] py-5 text-left">
                <p className="text-[10px] tracking-widest text-[#999184]">
                  PARTICIPANT NAME
                </p>

                <p className="mt-2 text-sm text-[#25231f]">
                  {customer.auction_display_name ||
                    customer.display_name ||
                    customer.full_name}
                </p>

                <p className="mt-5 text-[10px] tracking-widest text-[#999184]">
                  VERIFICATION STATUS
                </p>

                <p className="mt-2 text-sm font-medium text-green-700">
                  APPROVED
                </p>
              </div>

              <Link
                href="/auctions"
                className="mt-7 inline-flex w-full items-center justify-center bg-[#25231f] px-6 py-4 text-xs tracking-widest text-white transition hover:bg-[#806a3d]"
              >
                EXPLORE AUCTIONS
              </Link>
            </div>
          </section>
        ) : submissionStatus === "pending" ? (
          <section className="border border-[#d8d1c3] bg-white p-7 sm:p-10">
            <div className="text-center">
              <p className="text-[10px] tracking-[0.25em] text-[#806a3d]">
                REGISTRATION STATUS
              </p>

              <h2 className="mt-4 text-2xl font-light text-[#25231f]">
                Verification In Review
              </h2>

              <p className="mt-4 text-sm leading-6 text-[#85867f]">
                Pengajuan identitas Anda sudah diterima dan sedang diperiksa
                oleh administrator PRESTIGE CROWN.
              </p>

              <div className="mt-7 border border-[#eee5d5] bg-[#faf8f4] p-5">
                <p className="text-xs font-medium tracking-widest text-[#806a3d]">
                  PENDING REVIEW
                </p>

                <p className="mt-2 text-xs leading-5 text-[#85867f]">
                  Anda akan mendapatkan akses lelang setelah verifikasi
                  disetujui.
                </p>
              </div>

              <Link
                href="/auctions"
                className="mt-7 inline-flex text-xs tracking-widest text-[#806a3d] underline"
              >
                BACK TO AUCTIONS
              </Link>
            </div>
          </section>
        ) : submissionStatus === "suspended" ||
          customer.auction_access_status === "suspended" ? (
          <section className="border border-red-200 bg-white p-7 sm:p-10">
            <div className="text-center">
              <p className="text-[10px] tracking-[0.25em] text-red-700">
                AUCTION ACCESS
              </p>

              <h2 className="mt-4 text-2xl font-light text-[#25231f]">
                Access Suspended
              </h2>

              <p className="mt-4 text-sm leading-6 text-[#85867f]">
                Akses partisipasi lelang akun ini sedang ditangguhkan.
                Pengajuan verifikasi baru tidak dapat dilakukan saat ini.
              </p>

              <Link
                href="/account/concierge"
                className="mt-7 inline-flex w-full items-center justify-center bg-[#25231f] px-6 py-4 text-xs tracking-widest text-white transition hover:bg-[#806a3d]"
              >
                CONTACT CONCIERGE
              </Link>
            </div>
          </section>
        ) : submissionStatus === "needs_revision" ||
          submissionStatus === "rejected" ? (
          <section className="border border-[#d8d1c3] bg-white p-7 sm:p-10">
            <div className="text-center">
              <p className="text-[10px] tracking-[0.25em] text-[#806a3d]">
                REGISTRATION STATUS
              </p>

              <h2 className="mt-4 text-2xl font-light text-[#25231f]">
                {submissionStatus === "needs_revision"
                  ? "Revision Required"
                  : "Application Declined"}
              </h2>

              <p className="mt-4 text-sm leading-6 text-[#85867f]">
                {submissionStatus === "needs_revision"
                  ? "Pengajuan Anda memerlukan tindak lanjut administrator. Silakan hubungi administrator untuk mendapatkan arahan mengenai langkah berikutnya."
                  : "Pengajuan sebelumnya belum disetujui. Silakan hubungi administrator untuk memperoleh informasi lebih lanjut."}
              </p>

              {submission?.admin_note && (
                <div className="mt-7 border border-[#eee5d5] bg-[#faf8f4] p-5 text-left">
                  <p className="text-[10px] font-semibold tracking-widest text-[#806a3d]">
                    ADMINISTRATOR NOTE
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#5f574b]">
                    {submission.admin_note}
                  </p>
                </div>
              )}

              <Link
                href="/account/concierge"
                className="mt-7 inline-flex w-full items-center justify-center bg-[#25231f] px-6 py-4 text-xs tracking-widest text-white transition hover:bg-[#806a3d]"
              >
                CONTACT CONCIERGE
              </Link>
            </div>
          </section>
        ) : (
          <div>
              <div className="mb-6 border border-amber-200 bg-amber-50 p-5">
                <p className="text-xs font-semibold tracking-widest text-amber-800">
                  REVISION REQUIRED
                </p>

                <p className="mt-2 text-sm leading-6 text-amber-900">
                  Administrator meminta perbaikan pada pengajuan sebelumnya.
                  Perhatikan catatan administrator sebelum mengirim revisi.
                </p>

                {submission?.admin_note && (
                  <div className="mt-4 border-t border-amber-200 pt-4">
                    <p className="text-[10px] font-semibold tracking-widest text-amber-800">
                      ADMINISTRATOR NOTE
                    </p>

                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-amber-900">
                      {submission.admin_note}
                    </p>
                  </div>
                )}
              </div>
            )}

            {submissionStatus === "rejected" && (
              <div className="mb-6 border border-red-200 bg-red-50 p-5">
                <p className="text-xs font-semibold tracking-widest text-red-800">
                  PREVIOUS APPLICATION DECLINED
                </p>

                <p className="mt-2 text-sm leading-6 text-red-900">
                  Pengajuan sebelumnya telah ditolak. Jika pengajuan baru
          diperlukan, administrator harus memastikan akun memenuhi
          persyaratan untuk mengajukan kembali.
                </p>

                {submission?.admin_note && (
                  <div className="mt-4 border-t border-red-200 pt-4">
                    <p className="text-[10px] font-semibold tracking-widest text-red-800">
                      ADMINISTRATOR NOTE
                    </p>

                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-red-900">
                      {submission.admin_note}
                    </p>
                  </div>
                )}
              </div>
            )}

            <AuctionVerificationForm mode={formMode} />
          </div>
        )}

        <div className="mt-8 text-center">
          <Link
            href="/account"
            className="text-xs text-[#85867f] underline"
          >
            Return to My Account
          </Link>
        </div>
      </div>
    </main>
  );
}

function RegistrationLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f4f2ed] px-5 py-16">
      <div className="w-full max-w-md border border-[#dedbd3] bg-white p-8 text-center">
        <p className="text-[10px] tracking-[0.2em] text-[#806a3d]">
          PRESTIGE CROWN
        </p>

        <p className="mt-5 text-xs text-[#85867f]">
          Loading auction registration...
        </p>
      </div>
    </main>
  );
}

export default function AuctionRegistrationPage() {
  return (
    <Suspense fallback={<RegistrationLoading />}>
      <AuctionRegistrationContent />
    </Suspense>
  );
}
