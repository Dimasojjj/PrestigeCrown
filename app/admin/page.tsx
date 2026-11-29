
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { createSupabaseServer } from "../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../lib/supabase/auth-server";
import AdminLogoutButton from "./components/AdminLogoutButton";

const nav = [
  { label: "OVERVIEW", href: "/admin", mark: "◫", active: true },
  { label: "CONCIERGE INBOX", href: "/admin/concierge", mark: "✉" },
  { label: "INVENTORY", href: "/admin/inventory", mark: "◇" },
  { label: "ADD VEHICLE", href: "/admin/inventory/new", mark: "+" },
  { label: "AUCTION", href: "/admin/auctions", mark: "♛" },
  { label: "BID MONITORING", href: "/admin/auctions/bids", mark: "↗" },
  { label: "PARTICIPANT MANAGEMENT", href: "/admin/auction-approval", mark: "✓" },
  { label: "PARTICIPANT HISTORY", href: "/admin/auction-deposits", mark: "◈" },
];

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

function formatPrice(price: number | string) {
  const value = Number(price);

  if (!Number.isFinite(value) || value <= 0) {
    return "Price on request";
  }

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

async function getConciergeStats() {
  try {
    const supabase = createSupabaseServer();

    const [
      configurationResult,
      enquiryResult,
      pendingConfigurationResult,
      pendingEnquiryResult,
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
    ]);

    const hasError =
      configurationResult.error ||
      enquiryResult.error ||
      pendingConfigurationResult.error ||
      pendingEnquiryResult.error;

    if (hasError) {
      return {
        connected: false,
        configurations: 0,
        enquiries: 0,
        pending: 0,
      };
    }

    return {
      connected: true,
      configurations: configurationResult.count ?? 0,
      enquiries: enquiryResult.count ?? 0,
      pending:
        (pendingConfigurationResult.count ?? 0) +
        (pendingEnquiryResult.count ?? 0),
    };
  } catch {
    return {
      connected: false,
      configurations: 0,
      enquiries: 0,
      pending: 0,
    };
  }
}

async function getInventoryStats() {
  try {
    const supabase = createSupabaseServer();

    const [
      totalResult,
      newResult,
      preOwnedResult,
      publishedResult,
      recentResult,
    ] = await Promise.all([
      supabase
        .from("vehicles")
        .select("*", { count: "exact", head: true }),

      supabase
        .from("vehicles")
        .select("*", { count: "exact", head: true })
        .eq("condition", "New"),

      supabase
        .from("vehicles")
        .select("*", { count: "exact", head: true })
        .eq("condition", "Pre-Owned"),

      supabase
        .from("vehicles")
        .select("*", { count: "exact", head: true })
        .eq("status", "published"),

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
      newResult.error ||
      preOwnedResult.error ||
      publishedResult.error ||
      recentResult.error;

    if (hasError) {
      console.error("Admin inventory dashboard error:", {
        total: totalResult.error,
        new: newResult.error,
        preOwned: preOwnedResult.error,
        published: publishedResult.error,
        recent: recentResult.error,
      });

      return {
        connected: false,
        total: 0,
        newVehicles: 0,
        preOwned: 0,
        published: 0,
        recentVehicles: [] as DashboardVehicle[],
      };
    }

    return {
      connected: true,
      total: totalResult.count ?? 0,
      newVehicles: newResult.count ?? 0,
      preOwned: preOwnedResult.count ?? 0,
      published: publishedResult.count ?? 0,
      recentVehicles: (recentResult.data ?? []) as DashboardVehicle[],
    };
  } catch (error) {
    console.error("Admin inventory dashboard error:", error);

    return {
      connected: false,
      total: 0,
      newVehicles: 0,
      preOwned: 0,
      published: 0,
      recentVehicles: [] as DashboardVehicle[],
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

  const [inventory, concierge] = await Promise.all([
    getInventoryStats(),
    getConciergeStats(),
  ]);

  const stats = [
    {
      label: "TOTAL VEHICLES",
      value: inventory.connected
        ? String(inventory.total).padStart(2, "0")
        : "—",
      note: "Total vehicles in inventory",
    },
    {
      label: "NEW VEHICLES",
      value: inventory.connected
        ? String(inventory.newVehicles).padStart(2, "0")
        : "—",
      note: "Listed as new",
    },
    {
      label: "PRE-OWNED",
      value: inventory.connected
        ? String(inventory.preOwned).padStart(2, "0")
        : "—",
      note: "Listed as pre-owned",
    },
    {
      label: "PUBLISHED",
      value: inventory.connected
        ? String(inventory.published).padStart(2, "0")
        : "—",
      note: "Currently visible in Shop",
    },
    {
      label: "CONFIGURATION REQUESTS",
      value: concierge.connected
        ? String(concierge.configurations).padStart(2, "0")
        : "—",
      note: "Customer configuration submissions",
    },
    {
      label: "VEHICLE ENQUIRIES",
      value: concierge.connected
        ? String(concierge.enquiries).padStart(2, "0")
        : "—",
      note: "Customer vehicle enquiries",
    },
    {
      label: "PENDING REQUESTS",
      value: concierge.connected
        ? String(concierge.pending).padStart(2, "0")
        : "—",
      note: "Waiting for administrator",
    },
  ];

  return (
    <main className="min-h-screen bg-[#f4f3ef] text-[#1b1d1d] lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      {/* SIDEBAR */}
      <aside className="flex flex-col bg-[#17191b] text-white lg:sticky lg:top-0 lg:h-screen">
        <div className="border-b border-white/10 px-6 py-7">
          <p className="text-[9px] font-semibold tracking-[.28em] text-[#d7b76a]">
            PRESTIGE CROWN
          </p>
          <p className="mt-2 text-[9px] tracking-[.2em] text-white/45">
            ADMINISTRATION
          </p>
        </div>

        <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-col lg:gap-1 lg:overflow-y-auto lg:p-4">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`flex shrink-0 items-center gap-3 px-4 py-3 text-[9px] font-semibold tracking-[.13em] transition duration-300 ${
                item.active
                  ? "bg-[#d7b76a] text-[#17191b]"
                  : "text-white/60 hover:bg-white/5 hover:text-white"
              }`}
            >
              <span className="text-base">{item.mark}</span>
              {item.label}

              {item.label === "CONCIERGE INBOX" &&
                concierge.connected &&
                concierge.pending > 0 && (
                  <span className="ml-auto rounded-full bg-[#d7b76a] px-2 py-1 text-[8px] text-[#17191b]">
                    {concierge.pending}
                  </span>
                )}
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

          <AdminLogoutButton />
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <section className="min-w-0">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#deddd7] bg-white px-5 py-5 md:px-10">
          <div>
            <p className="text-[9px] tracking-[.2em] text-[#9b8252]">
              PRESTIGE CROWN / CONTROL CENTER
            </p>
            <h1 className="mt-2 text-xl font-light tracking-[-.03em]">
              Overview
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-[9px] tracking-[.12em] text-[#777873] sm:inline">
              ADMIN WORKSPACE
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#deddd7] text-xs">
              PC
            </span>
          </div>
        </header>

        <div className="mx-auto max-w-[1500px] px-5 py-8 md:px-10 md:py-10">
          {/* INTRO */}
          <div className="flex flex-col justify-between gap-5 border-b border-[#d9d8d1] pb-7 sm:flex-row sm:items-end">
            <div>
              <p className="text-[9px] font-semibold tracking-[.22em] text-[#9b8252]">
                GOOD DAY, ADMINISTRATOR
              </p>

              <h2 className="mt-3 text-3xl font-light tracking-[-.045em] md:text-4xl">
                Your showroom, <span className="italic">at a glance.</span>
              </h2>

              <p className="mt-3 max-w-xl text-xs leading-6 text-[#777873]">
                Kelola inventaris kendaraan, pantau permintaan pelanggan, dan
                persiapkan koleksi pilihan untuk ditampilkan kepada pelanggan.
              </p>
            </div>

            <Link
              href="/admin/inventory/new"
              className="inline-flex w-fit items-center gap-3 bg-[#17191b] px-5 py-4 text-[9px] font-semibold tracking-[.15em] text-white transition duration-300 hover:bg-[#806a3d] hover:shadow-lg"
            >
              ＋ ADD NEW VEHICLE
            </Link>
          </div>

          {/* STATISTICS */}
          <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((item) => (
              <div
                key={item.label}
                className="border border-[#deddd7] bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-[#b3975c] hover:shadow-md md:p-6"
              >
                <p className="text-[8px] font-semibold tracking-[.18em] text-[#85867f]">
                  {item.label}
                </p>

                <p className="mt-5 text-4xl font-light tracking-[-.05em]">
                  {item.value}
                </p>

                <p className="mt-2 text-[10px] text-[#999a94]">
                  {item.note}
                </p>
              </div>
            ))}
          </div>

          {/* DASHBOARD CONTENT */}
          <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,.8fr)]">
            {/* RECENT VEHICLES */}
            <div className="border border-[#deddd7] bg-white">
              <div className="flex items-center justify-between gap-3 border-b border-[#e8e7e2] px-5 py-5 md:px-7">
                <div>
                  <p className="text-[8px] font-semibold tracking-[.2em] text-[#9b8252]">
                    SHOWROOM STOCK
                  </p>
                  <h3 className="mt-2 text-lg font-light">
                    Recently added vehicles
                  </h3>
                </div>

                <Link
                  href="/admin/inventory"
                  className="text-[8px] font-semibold tracking-[.14em] text-[#806a3d] transition hover:underline"
                >
                  VIEW INVENTORY ↗
                </Link>
              </div>

              <div className="divide-y divide-[#eeede8]">
                {inventory.recentVehicles.length > 0 ? (
                  inventory.recentVehicles.map((car) => (
                    <Link
                      key={car.id}
                      href={`/admin/inventory/${car.id}`}
                      className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-[#faf9f6] md:px-7"
                    >
                      <div className="h-14 w-20 shrink-0 overflow-hidden bg-[#efefeb]">
                        {car.image ? (
                          <img
                            src={car.image}
                            alt={car.name}
                            className="h-full w-full object-cover transition duration-500 hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-[8px] tracking-widest text-[#999]">
                            NO IMAGE
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-[8px] tracking-[.16em] text-[#9b8252]">
                          {car.brand}
                        </p>
                        <p className="mt-1 truncate text-xs font-medium tracking-[.04em]">
                          {car.name}
                        </p>
                        <p className="mt-1 text-[9px] text-[#8a8b85]">
                          {car.year} · {car.condition}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="hidden text-[10px] text-[#555750] sm:block">
                          {formatPrice(car.price)}
                        </p>
                        <p className="mt-1 text-[8px] tracking-wider text-[#9b8252]">
                          {car.status.replace("_", " ").toUpperCase()}
                        </p>
                      </div>
                    </Link>
                  ))
                ) : (
                  <div className="px-5 py-12 text-center md:px-7">
                    <p className="text-xs text-[#777873]">
                      {inventory.connected
                        ? "Belum ada kendaraan di inventory."
                        : "Data inventory belum berhasil dimuat."}
                    </p>
                    <Link
                      href="/admin/inventory/new"
                      className="mt-4 inline-block text-[9px] font-semibold tracking-wider text-[#806a3d] hover:underline"
                    >
                      ADD YOUR FIRST VEHICLE →
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* QUICK ACCESS */}
            <div className="space-y-4">
              <div className="border border-[#deddd7] bg-[#1b1d1f] p-6 text-white md:p-7">
                <p className="text-[8px] font-semibold tracking-[.2em] text-[#d7b76a]">
                  QUICK ACCESS
                </p>

                <h3 className="mt-3 text-2xl font-light">
                  Manage your collection.
                </h3>

                <p className="mt-3 text-xs leading-5 text-white/55">
                  Akses inventaris, tambahkan kendaraan, atau kelola komunikasi
                  dengan calon pelanggan.
                </p>

                <div className="mt-7 grid gap-2">
                  <Link
                    href="/admin/concierge"
                    className="flex items-center justify-between border border-[#d7b76a]/50 px-4 py-3 text-[9px] tracking-[.14em] text-[#d7b76a] transition hover:bg-[#d7b76a] hover:text-[#17191b]"
                  >
                    <span>OPEN CONCIERGE INBOX</span>
                    <span>↗</span>
                  </Link>

                  <Link
                    href="/admin/inventory"
                    className="flex items-center justify-between border border-white/20 px-4 py-3 text-[9px] tracking-[.14em] transition hover:border-[#d7b76a] hover:text-[#d7b76a]"
                  >
                    <span>MANAGE INVENTORY</span>
                    <span>↗</span>
                  </Link>

                  <Link
                    href="/admin/inventory/new"
                    className="flex items-center justify-between bg-[#d7b76a] px-4 py-3 text-[9px] font-semibold tracking-[.14em] text-[#17191b] transition hover:bg-white"
                  >
                    <span>ADD A VEHICLE</span>
                    <span>＋</span>
                  </Link>
                </div>
              </div>

              {/* AUCTION SHORTCUTS */}
              <div className="border border-[#deddd7] bg-white p-6">
                <p className="text-[8px] font-semibold tracking-[.18em] text-[#9b8252]">
                  AUCTION MANAGEMENT
                </p>

                <h3 className="mt-3 text-lg font-light">
                  Auction operations.
                </h3>

                <div className="mt-5 divide-y divide-[#eeede8]">
                  {[
                    {
                      label: "Auction Registry",
                      description: "Manage scheduled and live auctions",
                      href: "/admin/auctions",
                      mark: "♛",
                    },
                    {
                      label: "Bid Monitoring",
                      description: "Review bidding activity",
                      href: "/admin/auctions/bids",
                      mark: "↗",
                    },
                    {
                      label: "Participant Management",
                      description: "Manage participant verification and access status",
                      href: "/admin/auction-approval",
                      mark: "✓",
                    },
                    {
                      label: "Participant History",
                      description: "View legacy participant records (read-only)",
                      href: "/admin/auction-deposits",
                      mark: "◈",
                    },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="group flex items-center gap-3 py-4 transition hover:pl-2"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#deddd7] text-base text-[#9b8252] transition group-hover:border-[#b3975c] group-hover:bg-[#f8f6f0]">
                        {item.mark}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block text-[10px] font-medium">
                          {item.label}
                        </span>
                        <span className="mt-1 block text-[9px] text-[#999a94]">
                          {item.description}
                        </span>
                      </span>

                      <span className="text-xs text-[#9b8252] transition group-hover:translate-x-1">
                        →
                      </span>
                    </Link>
                  ))}
                </div>
              </div>

              {/* CONCIERGE STATUS */}
              <div className="border border-[#deddd7] bg-white p-6">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[8px] font-semibold tracking-[.18em] text-[#9b8252]">
                    CROWN CONCIERGE STATUS
                  </p>

                  <span
                    className={`h-2 w-2 rounded-full ${
                      concierge.connected ? "bg-[#849b70]" : "bg-[#bd9561]"
                    }`}
                  />
                </div>

                <p className="mt-3 text-xs leading-6 text-[#777873]">
                  {concierge.connected
                    ? "Supabase terhubung. Data Configuration Requests dan Vehicle Enquiries berhasil dibaca dari database."
                    : "Data Concierge belum berhasil dimuat. Periksa koneksi Supabase, environment variables, dan struktur tabel."}
                </p>

                <Link
                  href="/admin/concierge"
                  className="mt-4 inline-block text-[9px] font-semibold tracking-[.14em] text-[#806a3d] hover:underline"
                >
                  MANAGE CUSTOMER REQUESTS →
                </Link>
              </div>

              {/* SYSTEM NOTE */}
              <div className="border border-[#deddd7] bg-white p-6">
                <p className="text-[8px] font-semibold tracking-[.18em] text-[#9b8252]">
                  SYSTEM NOTE
                </p>
                <p className="mt-3 text-xs leading-6 text-[#777873]">
                  Dashboard mengambil statistik dan daftar kendaraan langsung
                  dari Supabase Inventory. Status kendaraan mengikuti data
                  publikasi yang tersimpan di database.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function DashboardLoading() {
  return (
    <main className="min-h-screen bg-[#f4f3ef] lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="hidden bg-[#17191b] p-6 lg:block">
        <div className="h-8 w-36 animate-pulse bg-white/10" />
        <div className="mt-12 space-y-3">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="h-10 animate-pulse bg-white/10"
            />
          ))}
        </div>
      </aside>

      <section className="p-5 md:p-10">
        <div className="h-16 animate-pulse bg-white" />
        <div className="mt-10 h-28 animate-pulse bg-white" />

        <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-36 animate-pulse border border-[#deddd7] bg-white"
            />
          ))}
        </div>

        <div className="mt-8 h-80 animate-pulse border border-[#deddd7] bg-white" />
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
