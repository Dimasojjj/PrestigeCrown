import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import AdminShell from "../components/AdminShell";
import SettlementManagementClient from "./SettlementManagementClient";

export const metadata = {
  title: "Auction History | PRESTIGE CROWN",
};

function SettlementLoading() {
  return (
    <AdminShell
      activeHref="/admin/auction-settlements"
      title="Auction History"
      eyebrow="AUCTION MANAGEMENT"
      description="Riwayat hasil lelang untuk kebutuhan administrasi."
    >
      <div className="animate-pulse space-y-4">
        <div className="h-28 rounded-sm bg-[#E8E4DA]" />
        <div className="h-64 rounded-sm bg-[#E8E4DA]" />
      </div>
    </AdminShell>
  );
}

async function AuctionSettlementsContent() {
  await connection();

  const supabase = await createSupabaseAuthServer();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user?.email) {
    redirect("/admin/login");
  }

  const allowedEmails = (process.env.ADMIN_EMAIL ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!allowedEmails.includes(user.email.toLowerCase())) {
    redirect("/admin/login");
  }

  return (
    <AdminShell
      activeHref="/admin/auction-settlements"
      title="Auction History"
      eyebrow="AUCTION MANAGEMENT"
      description="Riwayat hasil lelang yang tersimpan sebagai catatan administrasi."
    >
      <SettlementManagementClient />
    </AdminShell>
  );
}

export default function AuctionSettlementsPage() {
  return (
    <Suspense fallback={<SettlementLoading />}>
      <AuctionSettlementsContent />
    </Suspense>
  );
}
