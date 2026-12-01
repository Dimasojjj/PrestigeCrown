import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import AdminShell from "../components/AdminShell";
import PostSaleClient from "./PostSaleClient";

async function Content() {
  await connection();

  const auth = await createSupabaseAuthServer();
  const {
    data: { user },
    error,
  } = await auth.auth.getUser();

  const allowed = (process.env.ADMIN_EMAIL ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (error || !user?.email || !allowed.includes(user.email.toLowerCase())) {
    redirect("/admin/login");
  }

  return (
    <AdminShell
      activeHref="/admin/post-sale"
      eyebrow="AUCTION MANAGEMENT"
      title="Post-Sale Operations"
      description="Kelola tindak lanjut peserta dan kendaraan setelah sesi lelang berakhir."
    >
      <PostSaleClient />
    </AdminShell>
  );
}

function Loading() {
  return (
    <main className="min-h-screen animate-pulse bg-[#F3F0E8] p-8">
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="h-10 w-64 bg-black/10" />
        <div className="h-72 bg-white" />
      </div>
    </main>
  );
}

export default function PostSalePage() {
  return (
    <Suspense fallback={<Loading />}>
      <Content />
    </Suspense>
  );
}
