
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { createSupabaseServer } from "../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import ConciergeBoard from "./ConciergeBoard";
import SupportInbox from "./SupportInbox";

const nav = [
  { label: "OVERVIEW", href: "/admin", mark: "◫" },
  { label: "CONCIERGE INBOX", href: "/admin/concierge", mark: "✉", active: true },
  { label: "INVENTORY", href: "/admin/inventory", mark: "◇" },
  { label: "ADD VEHICLE", href: "/admin/inventory/new", mark: "+" },
  { label: "AUCTION", href: "/admin/auctions", mark: "♛" },
  { label: "BID MONITORING", href: "/admin/auctions/bids", mark: "↗" },
  { label: "PARTICIPANT APPROVAL", href: "/admin/auction-approval", mark: "✓" },
  { label: "DEPOSIT VERIFICATION", href: "/admin/auction-deposits", mark: "◈" },
];

function AdminSidebar() {
  return (
    <aside className="flex flex-col bg-[#17191b] text-white lg:sticky lg:top-0 lg:h-screen">
      <div className="border-b border-white/10 px-6 py-7">
        <p className="text-[9px] font-semibold tracking-[.28em] text-[#d7b76a]">
          PRESTIGE CROWN
        </p>
        <p className="mt-2 text-[9px] tracking-[.2em] text-white/45">
          ADMINISTRATION
        </p>
      </div>

      <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-col lg:gap-1 lg:overflow-visible lg:p-4">
        {nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 px-4 py-3 text-[9px] font-semibold tracking-[.13em] transition duration-300 ${
              item.active
                ? "bg-[#d7b76a] text-[#17191b]"
                : "text-white/60 hover:bg-white/5 hover:text-[#d7b76a]"
            }`}
          >
            <span className="text-base">{item.mark}</span>
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="mt-auto border-t border-white/10 p-5">
        <p className="text-[8px] tracking-[.18em] text-white/35">
          STORE STATUS
        </p>
        <p className="mt-2 flex items-center gap-2 text-xs text-white/75">
          <span className="h-1.5 w-1.5 rounded-full bg-[#9eae83]" />
          Preview environment
        </p>

        <Link
          href="/"
          className="mt-6 block text-[9px] tracking-[.15em] text-[#d7b76a] transition hover:text-white"
        >
          ← BACK TO WEBSITE
        </Link>

        <Link
          href="/admin"
          className="mt-5 block text-[9px] tracking-[.15em] text-white/50 transition hover:text-white"
        >
          ← BACK TO OVERVIEW
        </Link>
      </div>
    </aside>
  );
}

async function ConciergeInboxContent() {
  await connection();

  const authSupabase = await createSupabaseAuthServer();

  const {
    data: { user },
    error: authError,
  } = await authSupabase.auth.getUser();

  if (authError || !user) {
    redirect("/admin/login");
  }

  const adminEmails = (process.env.ADMIN_EMAIL || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  const isAdmin =
    !!user.email &&
    adminEmails.includes(user.email.toLowerCase());

  if (!isAdmin) {
    redirect("/admin/login?error=unauthorized");
  }

  const supabase = createSupabaseServer();

  const [
    { data: configurations, error: configurationError },
    { data: enquiries, error: enquiryError },
    { data: conversations, error: conversationError },
    { data: supportConversations, error: supportError },
    { data: inventoryVehicles, error: inventoryError },
  ] = await Promise.all([
    supabase
      .from("configuration_requests")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200),

    supabase
      .from("vehicle_enquiries")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200),

    supabase
      .from("conversations")
      .select("id, request_id, request_category")
      .in("request_category", ["configuration", "enquiry"]),

    supabase
      .from("conversations")
      .select("id, customer_id, request_category, subject, status, created_at")
      .in("request_category", ["auction_support", "account_support", "general_support"])
      .order("created_at", { ascending: false })
      .limit(300),

    supabase
      .from("vehicles")
      .select("id, name, brand")
      .order("name", { ascending: true }),
  ]);

  const configurationList = configurations ?? [];
  const enquiryList = enquiries ?? [];
  const conversationList = conversations ?? [];

  const customerIds = [
    ...new Set(
      [
        ...configurationList.map((item) => item.customer_id),
        ...enquiryList.map((item) => item.customer_id),
        ...(supportConversations ?? []).map((item) => item.customer_id),
      ].filter(Boolean)
    ),
  ];

  const { data: customers, error: customerError } =
    customerIds.length > 0
      ? await supabase
          .from("customers")
          .select("id, full_name, email, phone")
          .in("id", customerIds)
      : { data: [], error: null };

  const customerMap = new Map(
    (customers ?? []).map((customer) => [
      customer.id,
      customer,
    ])
  );

  const conversationMap = new Map(
    conversationList
      .filter(
        (conversation) =>
          conversation.request_id &&
          conversation.request_category
      )
      .map((conversation) => [
        `${conversation.request_category}:${conversation.request_id}`,
        conversation.id,
      ])
  );

  const configurationRequests = configurationList.map((item) => {
    const customer = customerMap.get(item.customer_id);

    return {
      id: item.id,
      category: "configuration" as const,
      vehicleName: item.vehicle_name,
      status: item.status,
      createdAt: item.created_at,
      conversationId: conversationMap.get(
        `configuration:${item.id}`
      ),
      customerName: customer?.full_name ?? undefined,
      customerEmail: customer?.email ?? undefined,
      customerPhone: customer?.phone ?? undefined,
      paint: item.paint ?? undefined,
      wheel: item.wheel ?? undefined,
      interior: item.interior ?? undefined,
      note: item.note ?? undefined,
    };
  });

  const enquiryRequests = enquiryList.map((item) => {
    const customer = customerMap.get(item.customer_id);

    return {
      id: item.id,
      category: "enquiry" as const,
      vehicleName: item.vehicle_name,
      status: item.status,
      createdAt: item.created_at,
      conversationId: conversationMap.get(
        `enquiry:${item.id}`
      ),
      customerName: customer?.full_name ?? undefined,
      customerEmail: customer?.email ?? undefined,
      customerPhone: customer?.phone ?? undefined,
      enquiryType: item.enquiry_type ?? undefined,
      note: item.message ?? undefined,
    };
  });

  const supportInboxItems = (supportConversations ?? []).map((item) => {
    const customer = item.customer_id ? customerMap.get(item.customer_id) : undefined;
    return {
      id: item.id,
      category: item.request_category as "auction_support" | "account_support" | "general_support",
      subject: item.subject ?? "Concierge Support",
      status: item.status,
      createdAt: item.created_at,
      customerName: customer?.full_name ?? undefined,
      customerEmail: customer?.email ?? undefined,
    };
  });

  const allRequests = [
    ...configurationRequests,
    ...enquiryRequests,
  ].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() -
      new Date(a.createdAt).getTime()
  );

  return (
    <main className="min-h-screen bg-[#f4f3ef] text-[#1b1d1d] lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <AdminSidebar />

      <section className="min-w-0">
        <header className="border-b border-[#deddd7] bg-white px-5 py-5 md:px-10">
          <p className="text-[9px] tracking-[.2em] text-[#9b8252]">
            PRESTIGE CROWN / CUSTOMER RELATIONS
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-xl font-light tracking-[-.03em]">
              Concierge Inbox
            </h1>
            <span className="text-[9px] tracking-[.15em] text-[#92928c]">
              {allRequests.length} TOTAL REQUESTS
            </span>
          </div>
        </header>

        <div className="mx-auto max-w-6xl px-5 py-8 md:px-10 md:py-10">
          <div className="mb-8">
            <p className="mb-2 text-[9px] font-semibold tracking-[.22em] text-[#9b8252]">
              CUSTOMER EXPERIENCE
            </p>
            <h2 className="text-3xl font-light tracking-[-.04em]">
              Manage customer requests.
            </h2>
            <p className="mt-3 max-w-2xl text-xs leading-6 text-[#777873]">
              Kelola permintaan konfigurasi kendaraan, vehicle enquiries,
              dan riwayat percakapan pelanggan melalui satu dashboard.
            </p>
          </div>

          {(configurationError ||
            enquiryError ||
            conversationError ||
            supportError ||
            inventoryError ||
            customerError) && (
            <div className="mb-6 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-700">
              <p className="font-semibold">
                Failed to load some Concierge data.
              </p>
              <div className="mt-2 space-y-1 text-xs">
                {configurationError && (
                  <p>Configuration: {configurationError.message}</p>
                )}
                {enquiryError && (
                  <p>Enquiry: {enquiryError.message}</p>
                )}
                {conversationError && (
                  <p>Conversation: {conversationError.message}</p>
                )}
                {supportError && (
                  <p>Support: {supportError.message}</p>
                )}
                {inventoryError && (
                  <p>Inventory: {inventoryError.message}</p>
                )}
                {customerError && (
                  <p>Customer: {customerError.message}</p>
                )}
              </div>
            </div>
          )}

          <ConciergeBoard
            requests={allRequests}
            vehicleOptions={(inventoryVehicles ?? []).map((vehicle) => ({
              id: vehicle.id,
              name: vehicle.name,
              brand: vehicle.brand,
            }))}
          />
          <SupportInbox conversations={supportInboxItems} />
        </div>
      </section>
    </main>
  );
}

function ConciergeLoading() {
  return (
    <main className="min-h-screen bg-[#f4f3ef] lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="hidden bg-[#17191b] lg:block">
        <div className="border-b border-white/10 px-6 py-7">
          <div className="h-3 w-32 animate-pulse rounded bg-white/10" />
          <div className="mt-3 h-2 w-24 animate-pulse rounded bg-white/10" />
        </div>
      </aside>

      <section className="min-w-0">
        <header className="border-b border-[#deddd7] bg-white px-5 py-6 md:px-10">
          <div className="h-2 w-48 animate-pulse rounded bg-[#e5e3dc]" />
          <div className="mt-4 h-6 w-44 animate-pulse rounded bg-[#e5e3dc]" />
        </header>

        <div className="mx-auto max-w-6xl space-y-8 px-5 py-10 md:px-10">
          <div>
            <div className="h-2 w-36 animate-pulse rounded bg-[#dfdcd3]" />
            <div className="mt-4 h-9 w-72 max-w-full animate-pulse rounded bg-[#dfdcd3]" />
            <div className="mt-4 h-3 w-full max-w-md animate-pulse rounded bg-[#e5e3dc]" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[1, 2].map((item) => (
              <div
                key={item}
                className="h-28 animate-pulse rounded-xl border border-[#e5e2da] bg-white"
              />
            ))}
          </div>

          <div className="space-y-3">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-24 animate-pulse rounded-xl border border-[#e5e2da] bg-white"
              />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

export default function ConciergeInboxPage() {
  return (
    <Suspense fallback={<ConciergeLoading />}>
      <ConciergeInboxContent />
    </Suspense>
  );
}
