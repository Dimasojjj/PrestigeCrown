
import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServer } from "../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import ConciergeBoard from "./ConciergeBoard";

export const instant = false;

export default async function ConciergeInboxPage() {
  // 1. Verifikasi sesi pengguna.
  const authSupabase = await createSupabaseAuthServer();

  const {
    data: { user },
    error: authError,
  } = await authSupabase.auth.getUser();

  if (authError || !user) {
    redirect("/admin/login");
  }

  // 2. Pastikan pengguna merupakan Admin.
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

  // 3. Gunakan Service Role setelah Admin terverifikasi.
  const supabase = createSupabaseServer();

  const [
    { data: configurations, error: configurationError },
    { data: enquiries, error: enquiryError },
    { data: conversations, error: conversationError },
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
  ]);

  const configurationList = configurations ?? [];
  const enquiryList = enquiries ?? [];
  const conversationList = conversations ?? [];

  // 4. Ambil data pelanggan yang terkait dengan permintaan.
  const customerIds = [
    ...new Set(
      [
        ...configurationList.map((item) => item.customer_id),
        ...enquiryList.map((item) => item.customer_id),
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

  // 5. Hubungkan permintaan dengan percakapannya.
  const conversationMap = new Map(
    conversationList
      .filter(
        (conversation) =>
          conversation.request_id && conversation.request_category
      )
      .map((conversation) => [
        `${conversation.request_category}:${conversation.request_id}`,
        conversation.id,
      ])
  );

  // 6. Susun permintaan konfigurasi.
  const configurationRequests = configurationList.map((item) => {
    const customer = customerMap.get(item.customer_id);

    return {
      id: item.id,
      category: "configuration" as const,
      vehicleName: item.vehicle_name,
      status: item.status,
      createdAt: item.created_at,
      conversationId: conversationMap.get(`configuration:${item.id}`),
      customerName: customer?.full_name ?? undefined,
      customerEmail: customer?.email ?? undefined,
      customerPhone: customer?.phone ?? undefined,
      paint: item.paint ?? undefined,
      wheel: item.wheel ?? undefined,
      interior: item.interior ?? undefined,
      note: item.note ?? undefined,
    };
  });

  // 7. Susun permintaan enquiry.
  const enquiryRequests = enquiryList.map((item) => {
    const customer = customerMap.get(item.customer_id);

    return {
      id: item.id,
      category: "enquiry" as const,
      vehicleName: item.vehicle_name,
      status: item.status,
      createdAt: item.created_at,
      conversationId: conversationMap.get(`enquiry:${item.id}`),
      customerName: customer?.full_name ?? undefined,
      customerEmail: customer?.email ?? undefined,
      customerPhone: customer?.phone ?? undefined,
      enquiryType: item.enquiry_type ?? undefined,
      note: item.message ?? undefined,
    };
  });

  // 8. Gabungkan dan urutkan berdasarkan waktu terbaru.
  const allRequests = [
    ...configurationRequests,
    ...enquiryRequests,
  ].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() -
      new Date(a.createdAt).getTime()
  );

  return (
    <main className="min-h-screen bg-[#151719] p-6 text-white md:p-10">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/admin"
          className="mb-8 inline-block text-sm text-[#D7B76A] transition hover:text-white"
        >
          ← Back to Dashboard
        </Link>

        <div className="mb-8">
          <p className="mb-2 text-xs tracking-[0.3em] text-[#D7B76A]">
            PRESTIGE CROWN
          </p>

          <h1 className="text-3xl font-semibold">
            Concierge Inbox
          </h1>

          <p className="mt-2 text-sm text-white/50">
            Manage customer requests and conversation history.
          </p>
        </div>

        {(configurationError ||
          enquiryError ||
          conversationError ||
          customerError) && (
          <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            Failed to load some Concierge data.

            <div className="mt-2 space-y-1">
              {configurationError && (
                <p>Configuration: {configurationError.message}</p>
              )}
              {enquiryError && (
                <p>Enquiry: {enquiryError.message}</p>
              )}
              {conversationError && (
                <p>Conversation: {conversationError.message}</p>
              )}
              {customerError && (
                <p>Customer: {customerError.message}</p>
              )}
            </div>
          </div>
        )}

        <ConciergeBoard requests={allRequests} />
      </div>
    </main>
  );
}
