import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { createSupabaseServer } from "../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import AdminShell from "../components/AdminShell";
import ConciergeBoard from "./ConciergeBoard";

type ConciergeSearchParams = Promise<{ type?: string | string[] }>;

async function ConciergeInboxContent({ searchParams }: { searchParams: ConciergeSearchParams }) {
  await connection();
  const params = await searchParams;
  const requestedType = typeof params.type === "string" ? params.type : undefined;
  const initialEnquiryType =
    requestedType === "test_drive" || requestedType === "purchase_intention"
      ? requestedType
      : undefined;
  const activeHref = initialEnquiryType
    ? `/admin/concierge?type=${initialEnquiryType}`
    : "/admin/concierge";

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
      driverEligibilityConfirmed: item.driver_eligibility_confirmed ?? null,
      driverLicenseConfirmed: item.driver_license_confirmed ?? null,
      note: item.message ?? undefined,
      scheduledAt: item.scheduled_at ?? null,
      approvalStatus: item.approval_status ?? "pending",
      inspectionFeeAmount: item.inspection_fee_amount ?? null,
      inspectionPaymentStatus: item.inspection_payment_status ?? "not_required",
      dpAmount: item.dp_amount ?? null,
      dpPaymentStatus: item.dp_payment_status ?? "not_required",
      finalPaymentAmount: item.final_payment_amount ?? null,
      finalPaymentStatus: item.final_payment_status ?? "not_required",
      finalPaymentDueAt: item.final_payment_due_at ?? null,
      handoverScheduledAt: item.handover_scheduled_at ?? null,
      handoverLocation: item.handover_location ?? null,
      handoverStatus: item.handover_status ?? "not_scheduled",
      handoverNote: item.handover_note ?? null,
      adminNote: item.admin_note ?? null,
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
    <AdminShell
      activeHref={activeHref}
      title={initialEnquiryType === "test_drive" ? "Test Drive Management" : initialEnquiryType === "purchase_intention" ? "Vehicle Purchase & DP" : "Vehicle Concierge"}
      eyebrow="CUSTOMER RELATIONS"
      description={initialEnquiryType === "test_drive" ? "Review test drive requests, confirm driver eligibility and manage appointment schedules." : initialEnquiryType === "purchase_intention" ? "Manage regular vehicle purchase requests, down payment proof and payment completion." : "Manage vehicle configuration requests and customer enquiries in one dedicated inbox."}
    >
      {(configurationError ||
        enquiryError ||
        conversationError ||
        inventoryError ||
        customerError) && (
        <div className="mb-6 border border-red-200 bg-red-50 p-4 text-sm text-red-700">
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
        initialEnquiryType={initialEnquiryType}
      />
    </AdminShell>
  );
}

function ConciergeLoading() {
  return (
    <AdminShell
      activeHref="/admin/concierge"
      title="Vehicle Concierge"
      eyebrow="CUSTOMER RELATIONS"
      description="Loading vehicle configuration requests and customer enquiries."
    >
      <div className="space-y-8 animate-pulse">
        <div>
          <div className="h-2 w-36 rounded bg-[#D9D5CA]" />
          <div className="mt-4 h-9 w-72 max-w-full rounded bg-[#D9D5CA]" />
          <div className="mt-4 h-3 w-full max-w-md rounded bg-[#D9D5CA]" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="h-28 border border-[#D9D5CA] bg-white"
            />
          ))}
        </div>

        <div className="space-y-3">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-24 border border-[#D9D5CA] bg-white"
            />
          ))}
        </div>
      </div>
    </AdminShell>
  );
}

export default function ConciergeInboxPage({ searchParams }: { searchParams: ConciergeSearchParams }) {
  return (
    <Suspense fallback={<ConciergeLoading />}>
      <ConciergeInboxContent searchParams={searchParams} />
    </Suspense>
  );
}
