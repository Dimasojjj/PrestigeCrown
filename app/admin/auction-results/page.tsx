import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import AdminLogoutButton from "../components/AdminLogoutButton";
import AuctionResultsClient from "./AuctionResultsClient";

export const metadata = {
  title: "Auction Results | PRESTIGE CROWN",
};

async function AuctionResultsContent() {
  await connection();
  const auth = await createSupabaseAuthServer();
  const { data: { user }, error } = await auth.auth.getUser();

  if (error || !user?.email) redirect("/admin/login");

  const allowed = (process.env.ADMIN_EMAIL ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  if (!allowed.includes(user.email.toLowerCase())) redirect("/admin/login");

  return (
    <main className="min-h-screen overflow-x-clip bg-[#f4f2ed] text-[#20201e]">
      <header className="border-b border-[#dedbd3] bg-white/90">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-5 py-6 md:px-10">
          <div>
            <Link href="/admin/auctions" className="text-[9px] tracking-[0.2em] text-[#9b8252] hover:text-[#806a3d]">← AUCTION MANAGEMENT</Link>
            <p className="mt-4 text-[9px] tracking-[0.3em] text-[#9b8252]">PRESTIGE CROWN / AUCTION CENTER</p>
            <h1 className="mt-2 text-[clamp(1.8rem,4vw,3.1rem)] font-light tracking-[-0.045em]">AUCTION RESULTS</h1>
            <p className="mt-2 text-xs text-[#85867f]">Pemantauan peserta yang menang, tidak menang, dan lelang tanpa pemenang.</p>
          </div>
          <AdminLogoutButton />
        </div>
      </header>
      <div className="mx-auto max-w-[1500px] px-5 py-7 md:px-10 md:py-10">
        <AuctionResultsClient />
      </div>
    </main>
  );
}

function Loading() {
  return <main className="min-h-screen animate-pulse bg-[#f4f2ed] p-8"><div className="mx-auto max-w-6xl space-y-5"><div className="h-10 w-64 bg-black/10" /><div className="grid gap-4 md:grid-cols-3"><div className="h-28 bg-white" /><div className="h-28 bg-white" /><div className="h-28 bg-white" /></div><div className="h-72 bg-white" /></div></main>;
}

export default function AdminAuctionResultsPage() {
  return <Suspense fallback={<Loading />}><AuctionResultsContent /></Suspense>;
}
