import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import AdminShell from "../components/AdminShell";
import AuctionResultsClient from "./AuctionResultsClient";

export const metadata = {
  title: "Auction Results | PRESTIGE CROWN",
};

async function AuctionResultsContent() {
  await connection();

  const auth = await createSupabaseAuthServer();
  const {
    data: { user },
    error,
  } = await auth.auth.getUser();

  if (error || !user?.email) redirect("/admin/login");

  const allowed = (process.env.ADMIN_EMAIL ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!allowed.includes(user.email.toLowerCase())) {
    redirect("/admin/login");
  }

  return (
    <AdminShell
      activeHref="/admin/auction-results"
      eyebrow="AUCTION MANAGEMENT"
      title="Auction Results"
      description="Pantau peserta yang memenangkan lelang, peserta lainnya, dan sesi tanpa pemenang."
    >
      <AuctionResultsClient />
    </AdminShell>
  );
}

function Loading() {
  return (
    <main className="min-h-screen animate-pulse bg-[#F3F0E8] p-8">
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="h-10 w-64 bg-black/10" />
        <div className="grid gap-4 md:grid-cols-3">
          <div className="h-28 bg-white" />
          <div className="h-28 bg-white" />
          <div className="h-28 bg-white" />
        </div>
        <div className="h-72 bg-white" />
      </div>
    </main>
  );
}

export default function AdminAuctionResultsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <AuctionResultsContent />
    </Suspense>
  );
}
