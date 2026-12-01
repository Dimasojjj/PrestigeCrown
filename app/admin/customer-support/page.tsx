import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { createSupabaseServer } from "../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import SupportInbox from "../concierge/SupportInbox";

const nav = [
  { label: "OVERVIEW", href: "/admin", mark: "◫" },
  { label: "VEHICLE CONCIERGE", href: "/admin/concierge", mark: "✉" },
  { label: "CUSTOMER SUPPORT", href: "/admin/customer-support", mark: "◉", active: true },
  { label: "INVENTORY", href: "/admin/inventory", mark: "◇" },
  { label: "ADD VEHICLE", href: "/admin/inventory/new", mark: "+" },
  { label: "AUCTION", href: "/admin/auctions", mark: "♛" },
  { label: "BID MONITORING", href: "/admin/auctions/bids", mark: "↗" },
  { label: "PARTICIPANT APPROVAL", href: "/admin/auction-approval", mark: "✓" },
  { label: "PARTICIPANT HISTORY", href: "/admin/auction-deposits", mark: "◈" },
];

function AdminSidebar() {
  return (
    <aside className="flex flex-col bg-[#101416] text-white lg:sticky lg:top-0 lg:h-screen">
      <div className="border-b border-white/10 px-6 py-7">
        <p className="text-[9px] font-semibold tracking-[.28em] text-[#C5A66A]">PRESTIGE CROWN</p>
        <p className="mt-2 text-[9px] tracking-[.2em] text-white/45">ADMINISTRATION</p>
      </div>
      <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-col lg:gap-1 lg:overflow-visible lg:p-4">
        {nav.map((item) => (
          <Link key={item.href} href={item.href} aria-current={item.active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 px-4 py-3 text-[9px] font-semibold tracking-[.13em] transition duration-300 ${item.active ? "bg-[#C5A66A] text-[#101416]" : "text-white/60 hover:bg-white/5 hover:text-[#C5A66A]"}`}>
            <span className="text-base">{item.mark}</span>{item.label}
          </Link>
        ))}
      </nav>
      <div className="mt-auto border-t border-white/10 p-5">
        <p className="text-[8px] tracking-[.18em] text-white/35">STORE STATUS</p>
        <p className="mt-2 flex items-center gap-2 text-xs text-white/75"><span className="h-1.5 w-1.5 rounded-full bg-[#9eae83]" />Preview environment</p>
        <Link href="/" className="mt-6 block text-[9px] tracking-[.15em] text-[#C5A66A] transition hover:text-white">← BACK TO WEBSITE</Link>
        <Link href="/admin" className="mt-5 block text-[9px] tracking-[.15em] text-white/50 transition hover:text-white">← BACK TO OVERVIEW</Link>
      </div>
    </aside>
  );
}

async function CustomerSupportContent() {
  await connection();
  const authSupabase = await createSupabaseAuthServer();
  const { data: { user }, error: authError } = await authSupabase.auth.getUser();
  if (authError || !user) redirect("/admin/login");

  const adminEmails = (process.env.ADMIN_EMAIL || "").split(",").map((email) => email.trim().toLowerCase()).filter(Boolean);
  if (!user.email || !adminEmails.includes(user.email.toLowerCase())) {
    redirect("/admin/login?error=unauthorized");
  }

  const supabase = createSupabaseServer();
  const { data: supportConversations, error: supportError } = await supabase
    .from("conversations")
    .select("id, customer_id, request_category, subject, status, created_at")
    .in("request_category", ["auction_support", "account_support", "general_support"])
    .order("created_at", { ascending: false })
    .limit(300);

  const customerIds = [...new Set((supportConversations ?? []).map((item) => item.customer_id).filter(Boolean))];
  const { data: customers, error: customerError } = customerIds.length
    ? await supabase.from("customers").select("id, full_name, email").in("id", customerIds)
    : { data: [], error: null };

  const customerMap = new Map((customers ?? []).map((customer) => [customer.id, customer]));
  const supportItems = (supportConversations ?? []).map((item) => {
    const customer = item.customer_id ? customerMap.get(item.customer_id) : undefined;
    return {
      id: item.id,
      category: item.request_category as "auction_support" | "account_support" | "general_support",
      subject: item.subject ?? "Customer Support",
      status: item.status,
      createdAt: item.created_at,
      customerName: customer?.full_name ?? undefined,
      customerEmail: customer?.email ?? undefined,
    };
  });

  return (
    <main className="min-h-screen overflow-x-clip bg-[#F3F0E8] text-[#101416] lg:grid lg:grid-cols-[236px_minmax(0,1fr)]">
      <AdminSidebar />
      <section className="min-w-0">
        <header className="border-b border-[#D9D5CA] bg-white/90 px-5 py-5 md:px-10">
          <p className="text-[9px] tracking-[.2em] text-[#8C6D35]">PRESTIGE CROWN / CUSTOMER RELATIONS</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-[clamp(1.5rem,3vw,2.2rem)] font-light tracking-[-.045em]">Customer Support</h1>
            <span className="text-[9px] tracking-[.15em] text-[#626B70]">{supportItems.length} SUPPORT CONVERSATIONS</span>
          </div>
        </header>
        <div className="mx-auto max-w-6xl px-5 py-7 md:px-10 md:py-10">
          <div className="mb-8">
            <p className="mb-2 text-[9px] font-semibold tracking-[.22em] text-[#8C6D35]">CUSTOMER CARE</p>
            <h2 className="text-3xl font-light tracking-[-.04em]">Support customers across every service.</h2>
            <p className="mt-3 max-w-2xl text-xs leading-6 text-[#626B70]">Kelola pertanyaan dan bantuan terkait lelang, akun pelanggan, serta kebutuhan umum melalui inbox terpisah dari permintaan kendaraan.</p>
          </div>
          {(supportError || customerError) && (
            <div className="mb-6 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-700">
              <p className="font-semibold">Failed to load Customer Support data.</p>
              <div className="mt-2 space-y-1 text-xs">
                {supportError && <p>Support: {supportError.message}</p>}
                {customerError && <p>Customer: {customerError.message}</p>}
              </div>
            </div>
          )}
          <SupportInbox conversations={supportItems} />
        </div>
      </section>
    </main>
  );
}

function SupportLoading() {
  return (
    <main className="min-h-screen bg-[#FCFAF5] lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="hidden bg-[#101416] lg:block" />
      <section className="min-w-0">
        <header className="border-b border-[#D9D5CA] bg-white px-5 py-6 md:px-10">
          <div className="h-2 w-48 animate-pulse rounded bg-[#D9D5CA]" />
          <div className="mt-4 h-6 w-44 animate-pulse rounded bg-[#D9D5CA]" />
        </header>
        <div className="mx-auto max-w-6xl space-y-5 px-5 py-10 md:px-10">
          <div className="h-9 w-72 max-w-full animate-pulse rounded bg-[#D9D5CA]" />
          <div className="h-72 animate-pulse rounded-2xl border border-[#D9D5CA] bg-white" />
        </div>
      </section>
    </main>
  );
}

export default function CustomerSupportPage() {
  return <Suspense fallback={<SupportLoading />}><CustomerSupportContent /></Suspense>;
}
