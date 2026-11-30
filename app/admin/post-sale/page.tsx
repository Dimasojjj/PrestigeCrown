import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import AdminLogoutButton from "../components/AdminLogoutButton";
import Link from "next/link";
import PostSaleClient from "./PostSaleClient";

async function Content() {
  await connection();
  const auth = await createSupabaseAuthServer();
  const { data: { user }, error } = await auth.auth.getUser();
  const allowed = (process.env.ADMIN_EMAIL ?? "").split(",").map((v) => v.trim().toLowerCase()).filter(Boolean);
  if (error || !user?.email || !allowed.includes(user.email.toLowerCase())) redirect("/admin/login");
  return <main className="min-h-screen bg-[#f3f0e9] text-[#20201e]">
    <header className="flex items-center justify-between border-b border-black/10 bg-[#171817] px-5 py-6 text-white md:px-10">
      <div><Link href="/admin/auctions" className="mb-3 inline-flex text-[9px] tracking-[0.18em] text-[#d7b76a] transition hover:text-white">← AUCTION CENTER</Link><p className="text-[9px] tracking-[0.3em] text-[#d7b76a]">PRESTIGE CROWN / AUCTION OPERATIONS</p><h1 className="mt-2 text-2xl font-light">POST-SALE OPERATIONS</h1><p className="mt-2 text-xs text-white/45">Pengelolaan tindak lanjut setiap peserta setelah lelang berakhir.</p></div>
      <AdminLogoutButton />
    </header>
    <div className="mx-auto max-w-[1500px] px-5 py-8 md:px-10"><PostSaleClient /></div>
  </main>;
}

export default function PostSalePage() {
  return <Suspense fallback={<main className="min-h-screen animate-pulse bg-[#f3f0e9] p-10"><div className="h-40 bg-white" /></main>}><Content /></Suspense>;
}
