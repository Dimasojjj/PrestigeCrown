import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { createSupabaseServer } from "../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import AdminShell from "../components/AdminShell";
import SupportInbox from "../concierge/SupportInbox";

async function CustomerSupportContent() {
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

  if (!user.email || !adminEmails.includes(user.email.toLowerCase())) {
    redirect("/admin/login?error=unauthorized");
  }

  const supabase = createSupabaseServer();

  const {
    data: supportConversations,
    error: supportError,
  } = await supabase
    .from("conversations")
    .select("id, customer_id, request_category, subject, status, created_at")
    .in("request_category", [
      "auction_support",
      "account_support",
      "general_support",
    ])
    .order("created_at", { ascending: false })
    .limit(300);

  const customerIds = [
    ...new Set(
      (supportConversations ?? [])
        .map((item) => item.customer_id)
        .filter(Boolean)
    ),
  ];

  const { data: customers, error: customerError } =
    customerIds.length
      ? await supabase
          .from("customers")
          .select("id, full_name, email")
          .in("id", customerIds)
      : { data: [], error: null };

  const customerMap = new Map(
    (customers ?? []).map((customer) => [
      customer.id,
      customer,
    ])
  );

  const supportItems = (supportConversations ?? []).map((item) => {
    const customer = item.customer_id
      ? customerMap.get(item.customer_id)
      : undefined;

    return {
      id: item.id,
      category: item.request_category as
        | "auction_support"
        | "account_support"
        | "general_support",
      subject: item.subject ?? "Customer Support",
      status: item.status,
      createdAt: item.created_at,
      customerName: customer?.full_name ?? undefined,
      customerEmail: customer?.email ?? undefined,
    };
  });

  return (
    <AdminShell
      activeHref="/admin/customer-support"
      title="Customer Support"
      eyebrow="CUSTOMER RELATIONS"
      description="Kelola pertanyaan dan bantuan terkait lelang, akun pelanggan, serta kebutuhan umum melalui inbox terpisah."
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[9px] font-semibold tracking-[0.2em] text-[#A88B52]">
            CUSTOMER CARE
          </p>
          <p className="mt-2 text-sm text-[#77746B]">
            Menangani kebutuhan pelanggan di luar permintaan kendaraan.
          </p>
        </div>

        <span className="border border-[#E5E0D6] bg-white px-4 py-3 text-[9px] font-semibold tracking-[0.15em] text-[#77746B]">
          {supportItems.length} SUPPORT CONVERSATIONS
        </span>
      </div>

      {(supportError || customerError) && (
        <div className="mb-6 border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p className="font-semibold">
            Failed to load Customer Support data.
          </p>

          <div className="mt-2 space-y-1 text-xs">
            {supportError && (
              <p>Support: {supportError.message}</p>
            )}
            {customerError && (
              <p>Customer: {customerError.message}</p>
            )}
          </div>
        </div>
      )}

      <SupportInbox conversations={supportItems} />
    </AdminShell>
  );
}

function SupportLoading() {
  return (
    <AdminShell
      activeHref="/admin/customer-support"
      title="Customer Support"
      eyebrow="CUSTOMER RELATIONS"
      description="Memuat percakapan dan permintaan bantuan pelanggan."
    >
      <div className="animate-pulse space-y-5">
        <div className="h-9 w-72 max-w-full bg-[#D9D5CA]" />
        <div className="h-72 border border-[#D9D5CA] bg-white" />
      </div>
    </AdminShell>
  );
}

export default function CustomerSupportPage() {
  return (
    <Suspense fallback={<SupportLoading />}>
      <CustomerSupportContent />
    </Suspense>
  );
}
