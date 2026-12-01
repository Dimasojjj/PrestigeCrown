
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { createSupabaseServer } from "../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../lib/supabase/auth-server";
import AdminCommandCenter from "./components/AdminCommandCenter";

type DashboardVehicle = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  year: number;
  condition: string;
  price: number | string;
  image: string | null;
  status: string;
};

type RecentConciergeRequest = {
  id: string;
  category: "Configuration" | "Enquiry";
  vehicleName: string | null;
  status: string;
  createdAt: string;
};

async function getConciergeStats() {
  try {
    const supabase = createSupabaseServer();

    const [
      configurationResult,
      enquiryResult,
      pendingConfigurationResult,
      pendingEnquiryResult,
      openConversationResult,
      customerResult,
      recentConfigurationResult,
      recentEnquiryResult,
    ] = await Promise.all([
      supabase
        .from("configuration_requests")
        .select("*", { count: "exact", head: true }),

      supabase
        .from("vehicle_enquiries")
        .select("*", { count: "exact", head: true }),

      supabase
        .from("configuration_requests")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending"),

      supabase
        .from("vehicle_enquiries")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending"),

      supabase
        .from("conversations")
        .select("*", { count: "exact", head: true })
        .neq("status", "closed"),

      supabase
        .from("customers")
        .select("*", { count: "exact", head: true }),

      supabase
        .from("configuration_requests")
        .select("id, vehicle_name, status, created_at")
        .order("created_at", { ascending: false })
        .limit(4),

      supabase
        .from("vehicle_enquiries")
        .select("id, vehicle_name, status, created_at")
        .order("created_at", { ascending: false })
        .limit(4),
    ]);

    const hasError =
      configurationResult.error ||
      enquiryResult.error ||
      pendingConfigurationResult.error ||
      pendingEnquiryResult.error ||
      openConversationResult.error ||
      customerResult.error ||
      recentConfigurationResult.error ||
      recentEnquiryResult.error;

    if (hasError) {
      return {
        connected: false,
        configurations: 0,
        enquiries: 0,
        pending: 0,
        openConversations: 0,
        customers: 0,
        recentRequests: [] as RecentConciergeRequest[],
      };
    }

    const recentRequests: RecentConciergeRequest[] = [
      ...(recentConfigurationResult.data ?? []).map((item) => ({
        id: item.id,
        category: "Configuration" as const,
        vehicleName: item.vehicle_name,
        status: item.status,
        createdAt: item.created_at,
      })),
      ...(recentEnquiryResult.data ?? []).map((item) => ({
        id: item.id,
        category: "Enquiry" as const,
        vehicleName: item.vehicle_name,
        status: item.status,
        createdAt: item.created_at,
      })),
    ]
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, 4);

    return {
      connected: true,
      configurations: configurationResult.count ?? 0,
      enquiries: enquiryResult.count ?? 0,
      pending:
        (pendingConfigurationResult.count ?? 0) +
        (pendingEnquiryResult.count ?? 0),
      openConversations: openConversationResult.count ?? 0,
      customers: customerResult.count ?? 0,
      recentRequests,
    };
  } catch {
    return {
      connected: false,
      configurations: 0,
      enquiries: 0,
      pending: 0,
      openConversations: 0,
      customers: 0,
      recentRequests: [] as RecentConciergeRequest[],
    };
  }
}

async function getInventoryStats() {
  try {
    const supabase = createSupabaseServer();

    const [
      totalResult,
      preOwnedResult,
      newVehicleResult,
      publishedResult,
      draftResult,
      unpublishedResult,
      comingSoonResult,
      reservedResult,
      soldResult,
      recentResult,
    ] = await Promise.all([
      supabase
        .from("vehicles")
        .select("*", { count: "exact", head: true }),

      supabase
        .from("vehicles")
        .select("*", { count: "exact", head: true })
        .eq("condition", "Pre-Owned"),

      supabase
        .from("vehicles")
        .select("*", { count: "exact", head: true })
        .eq("condition", "New"),

      supabase
        .from("vehicles")
        .select("*", { count: "exact", head: true })
        .eq("status", "published"),

      supabase
        .from("vehicles")
        .select("*", { count: "exact", head: true })
        .eq("status", "draft"),

      supabase
        .from("vehicles")
        .select("*", { count: "exact", head: true })
        .eq("status", "unpublished"),

      supabase
        .from("vehicles")
        .select("*", { count: "exact", head: true })
        .eq("status", "coming_soon"),

      supabase
        .from("vehicles")
        .select("*", { count: "exact", head: true })
        .eq("status", "reserved"),

      supabase
        .from("vehicles")
        .select("*", { count: "exact", head: true })
        .eq("status", "sold"),

      supabase
        .from("vehicles")
        .select(
          "id, slug, name, brand, year, condition, price, image, status"
        )
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

    const hasError =
      totalResult.error ||
      preOwnedResult.error ||
      newVehicleResult.error ||
      publishedResult.error ||
      draftResult.error ||
      unpublishedResult.error ||
      comingSoonResult.error ||
      reservedResult.error ||
      soldResult.error ||
      recentResult.error;

    if (hasError) {
      console.error("Admin inventory dashboard error:", {
        total: totalResult.error,
        preOwned: preOwnedResult.error,
        published: publishedResult.error,
        recent: recentResult.error,
      });

      return {
        connected: false,
        total: 0,
        preOwned: 0,
        newVehicles: 0,
        published: 0,
        draft: 0,
        unpublished: 0,
        comingSoon: 0,
        reserved: 0,
        sold: 0,
        recentVehicles: [] as DashboardVehicle[],
      };
    }

    return {
      connected: true,
      total: totalResult.count ?? 0,
      preOwned: preOwnedResult.count ?? 0,
      newVehicles: newVehicleResult.count ?? 0,
      published: publishedResult.count ?? 0,
      draft: draftResult.count ?? 0,
      unpublished: unpublishedResult.count ?? 0,
      comingSoon: comingSoonResult.count ?? 0,
      reserved: reservedResult.count ?? 0,
      sold: soldResult.count ?? 0,
      recentVehicles: (recentResult.data ?? []) as DashboardVehicle[],
    };
  } catch (error) {
    console.error("Admin inventory dashboard error:", error);

    return {
      connected: false,
      total: 0,
      preOwned: 0,
      newVehicles: 0,
      published: 0,
      draft: 0,
      unpublished: 0,
      comingSoon: 0,
      reserved: 0,
      sold: 0,
      recentVehicles: [] as DashboardVehicle[],
    };
  }
}

async function getOperationsStats() {
  try {
    const supabase = createSupabaseServer();
    const [inventoryValueResult, liveAuctionsResult, bidsResult, testDriveResult, soldVehiclesResult] =
      await Promise.all([
        supabase
          .from("vehicles")
          .select("price")
          .neq("status", "sold"),
        supabase
          .from("auctions")
          .select("*", { count: "exact", head: true })
          .eq("status", "live"),
        supabase
          .from("auction_bids")
          .select("*", { count: "exact", head: true }),
        supabase
          .from("vehicle_enquiries")
          .select("*", { count: "exact", head: true })
          .eq("enquiry_type", "test_drive")
          .eq("status", "pending"),
        supabase
          .from("vehicles")
          .select("*", { count: "exact", head: true })
          .eq("status", "sold"),
      ]);

    const hasError =
      inventoryValueResult.error ||
      liveAuctionsResult.error ||
      bidsResult.error ||
      testDriveResult.error ||
      soldVehiclesResult.error;

    if (hasError) {
      console.error("Admin operations dashboard error:", hasError);
      return {
        connected: false,
        inventoryValue: 0,
        liveAuctions: 0,
        totalBids: 0,
        testDrives: 0,
        soldVehicles: 0,
      };
    }

    const inventoryValue = (inventoryValueResult.data ?? []).reduce(
      (total, vehicle) => total + Math.max(0, Number(vehicle.price) || 0),
      0
    );

    return {
      connected: true,
      inventoryValue,
      liveAuctions: liveAuctionsResult.count ?? 0,
      totalBids: bidsResult.count ?? 0,
      testDrives: testDriveResult.count ?? 0,
      soldVehicles: soldVehiclesResult.count ?? 0,
    };
  } catch (error) {
    console.error("Admin operations dashboard error:", error);
    return {
      connected: false,
      inventoryValue: 0,
      liveAuctions: 0,
      totalBids: 0,
      testDrives: 0,
      soldVehicles: 0,
    };
  }
}

async function AdminDashboardContent() {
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
    !!user.email && adminEmails.includes(user.email.toLowerCase());

  if (!isAdmin) {
    redirect("/admin/login?error=unauthorized");
  }

  const [inventory, concierge, operations] = await Promise.all([
    getInventoryStats(),
    getConciergeStats(),
    getOperationsStats(),
  ]);

  return (
    <AdminCommandCenter
      inventory={inventory}
      concierge={concierge}
      operations={operations}
    />
  );
}

function DashboardLoading() {
  return (
    <main className="min-h-screen bg-[#F3F0E8] lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="hidden bg-[#101416] p-6 lg:block">
        <div className="pc-skeleton h-8 w-36" />
        <div className="mt-12 space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="pc-skeleton h-10" />
          ))}
        </div>
      </aside>

      <section className="p-5 md:p-10">
        <div className="pc-skeleton pc-skeleton--light h-16" />
        <div className="pc-skeleton pc-skeleton--light mt-10 h-28" />

        <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="pc-skeleton pc-skeleton--light h-36" />
          ))}
        </div>

        <div className="pc-skeleton pc-skeleton--light mt-8 h-80" />
      </section>
    </main>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <AdminDashboardContent />
    </Suspense>
  );
}
