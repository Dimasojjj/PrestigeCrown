
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../lib/supabase/server";
import VehicleActions from "./VehicleActions";

const nav = [
  { label: "OVERVIEW", href: "/admin", mark: "◫" },
  { label: "CONCIERGE INBOX", href: "/admin/concierge", mark: "✉" },
  { label: "INVENTORY", href: "/admin/inventory", mark: "◇", active: true },
  { label: "3D MODEL LIBRARY", href: "/admin/3d-models", mark: "◈" },
  { label: "ADD VEHICLE", href: "/admin/inventory/new", mark: "+" },
  { label: "AUCTION", href: "/admin/auctions", mark: "♛" },
  { label: "BID MONITORING", href: "/admin/auctions/bids", mark: "↗" },
  { label: "PARTICIPANT APPROVAL", href: "/admin/auction-approval", mark: "✓" },
  { label: "PARTICIPANT HISTORY", href: "/admin/auction-deposits", mark: "◈" },
];

const statusOptions = [
  { value: "all", label: "All Vehicles" },
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "unpublished", label: "Unpublished" },
  { value: "reserved", label: "Reserved" },
  { value: "sold", label: "Sold" },
  { value: "coming_soon", label: "Coming Soon" },
] as const;

function formatPrice(price: number | string | null) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(price || 0));
}

function getStatusStyle(status: string) {
  switch (status) {
    case "published":
      return "border-green-200 bg-green-50 text-green-700";
    case "draft":
      return "border-amber-200 bg-amber-50 text-amber-700";
    case "unpublished":
      return "border-gray-200 bg-gray-100 text-gray-600";
    case "reserved":
      return "border-blue-200 bg-blue-50 text-blue-700";
    case "sold":
      return "border-red-200 bg-red-50 text-red-700";
    case "coming_soon":
      return "border-purple-200 bg-purple-50 text-purple-700";
    default:
      return "border-gray-200 bg-gray-100 text-gray-600";
  }
}

function getStatusLabel(status: string) {
  return statusOptions.find((item) => item.value === status)?.label ?? status;
}

function AdminSidebar() {
  return (
    <aside className="flex flex-col bg-[#101416] text-white lg:sticky lg:top-0 lg:h-screen">
      <div className="border-b border-white/10 px-6 py-7">
        <p className="text-[9px] font-semibold tracking-[.28em] text-[#C5A66A]">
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
                ? "bg-[#C5A66A] text-[#101416]"
                : "text-white/60 hover:bg-white/5 hover:text-[#C5A66A]"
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
          <span className="h-1.5 w-1.5 rounded-full bg-[#A8B0B2]" />
          Preview environment
        </p>
        <Link
          href="/"
          className="mt-6 block text-[9px] tracking-[.15em] text-[#C5A66A] transition hover:text-white"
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

async function AdminInventoryContent({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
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
    { data: vehicles, error: inventoryError },
    params,
  ] = await Promise.all([
    supabase
      .from("vehicles")
      .select("*")
      .eq("condition", "Pre-Owned")
      .order("created_at", { ascending: false }),
    searchParams,
  ]);

  const vehicleList = vehicles ?? [];
  const requestedStatus = params.status || "all";

  const activeStatus = statusOptions.some(
    (item) => item.value === requestedStatus
  )
    ? requestedStatus
    : "all";

  const filteredVehicles =
    activeStatus === "all"
      ? vehicleList
      : vehicleList.filter((vehicle) => vehicle.status === activeStatus);

  const totalVehicles = vehicleList.length;

  const getCount = (status: string) =>
    vehicleList.filter((vehicle) => vehicle.status === status).length;

  return (
    <main className="min-h-screen overflow-x-clip bg-[#E7E3D9] text-[#101416] lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <AdminSidebar />

      <section className="min-w-0">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#C9C5BA] bg-white/90 px-5 py-5 sm:px-8 lg:px-10">
          <div>
            <p className="text-[9px] tracking-[.2em] text-[#C5A66A]">
              PRESTIGE CROWN / MANAGEMENT
            </p>
            <h1 className="mt-2 text-xl font-light tracking-[-.03em]">
              Vehicle Inventory
            </h1>
          </div>

          <Link
            href="/admin/inventory/new"
            className="bg-[#101416] px-5 py-4 text-[9px] font-semibold tracking-[.15em] text-white transition duration-300 hover:bg-[#C5A66A]"
          >
            + ADD VEHICLE
          </Link>
        </header>

        <div className="mx-auto max-w-[1600px] px-5 py-7 sm:px-8 sm:py-9 lg:px-10 lg:py-10">
          <div className="mb-7 flex flex-col justify-between gap-4 border-b border-[#C9C5BA] pb-7 sm:flex-row sm:items-end">
            <div>
              <Link
                href="/admin"
                className="text-[9px] font-semibold tracking-[.14em] text-[#C5A66A] transition hover:text-[#101416]"
              >
                ← BACK TO OVERVIEW
              </Link>

              <p className="mt-4 text-[9px] font-semibold tracking-[.22em] text-[#C5A66A]">
                YOUR VEHICLE COLLECTION
              </p>

              <h2 className="mt-2 text-[clamp(1.9rem,4vw,3rem)] font-light leading-tight tracking-[-.05em]">
                Inventory
              </h2>

              <p className="mt-3 text-xs text-[#626B70]">
                Manage and monitor your entire vehicle collection.
              </p>
            </div>

            <div className="border border-[#C9C5BA] bg-white px-5 py-4">
              <p className="text-[8px] tracking-[.16em] text-[#626B70]">
                TOTAL VEHICLES
              </p>
              <p className="mt-1 text-3xl font-light tabular-nums">
                {String(totalVehicles).padStart(2, "0")}
              </p>
            </div>
          </div>

          <div className="mb-7 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 xl:grid-cols-6">
            {statusOptions
              .filter((item) => item.value !== "all")
              .map((item) => (
                <Link
                  key={item.value}
                  href={`/admin/inventory?status=${item.value}`}
                  className={`border p-4 transition duration-300 hover:-translate-y-0.5 hover:border-[#C5A66A] ${
                    activeStatus === item.value
                      ? "border-[#C5A66A] bg-[#F5F2E9]"
                      : "border-[#C9C5BA] bg-white"
                  }`}
                >
                  <p className="text-[8px] font-semibold tracking-[.12em] text-[#626B70]">
                    {item.label.toUpperCase()}
                  </p>
                  <p className="mt-2 text-2xl font-light tabular-nums">
                    {String(getCount(item.value)).padStart(2, "0")}
                  </p>
                </Link>
              ))}
          </div>

          <div className="mb-5 flex gap-2 overflow-x-auto pb-2">
            {statusOptions.map((item) => {
              const isActive = activeStatus === item.value;

              return (
                <Link
                  key={item.value}
                  href={
                    item.value === "all"
                      ? "/admin/inventory"
                      : `/admin/inventory?status=${item.value}`
                  }
                  aria-current={isActive ? "page" : undefined}
                  className={`shrink-0 border px-4 py-3 text-[8px] font-semibold tracking-[.12em] transition duration-300 ${
                    isActive
                      ? "border-[#101416] bg-[#101416] text-white"
                      : "border-[#C9C5BA] bg-white text-[#626B70] hover:border-[#C5A66A] hover:text-[#101416]"
                  }`}
                >
                  {item.label.toUpperCase()}
                  <span className="ml-2 opacity-60">
                    {item.value === "all"
                      ? totalVehicles
                      : getCount(item.value)}
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="overflow-hidden border border-[#C9C5BA] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C9C5BA] bg-[#F5F2E9] px-5 py-4">
              <div>
                <p className="text-[9px] font-bold tracking-[.16em]">
                  {activeStatus === "all"
                    ? "ALL VEHICLES"
                    : getStatusLabel(activeStatus).toUpperCase()}
                </p>
                <p className="mt-1 text-[10px] text-[#626B70]">
                  {filteredVehicles.length} vehicle(s) found
                </p>
              </div>
            </div>

            {inventoryError ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm font-semibold text-red-700">
                  Gagal mengambil data Inventory.
                </p>
                <p className="mt-2 text-xs text-[#626B70]">
                  {inventoryError.message}
                </p>
              </div>
            ) : filteredVehicles.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <p className="text-3xl text-[#C5A66A]">◇</p>
                <p className="mt-4 text-sm font-medium">
                  No vehicles found
                </p>
                <p className="mt-2 text-xs text-[#626B70]">
                  Belum ada kendaraan pada kategori ini.
                </p>
                <Link
                  href="/admin/inventory/new"
                  className="mt-5 inline-block bg-[#101416] px-5 py-4 text-[9px] font-semibold tracking-[.15em] text-white transition hover:bg-[#C5A66A]"
                >
                  + ADD VEHICLE
                </Link>
              </div>
            ) : (
              <>
                <div className="hidden grid-cols-[minmax(200px,1.5fr)_1fr_65px_100px_105px_125px_210px] gap-3 border-b border-[#C9C5BA] bg-[#F5F2E9] px-5 py-4 text-[8px] font-semibold tracking-[.14em] text-[#626B70] xl:grid">
                  <span>VEHICLE</span>
                  <span>BRAND</span>
                  <span>YEAR</span>
                  <span>CONDITION</span>
                  <span>STATUS</span>
                  <span className="text-right">PRICE</span>
                  <span className="text-center">ACTIONS</span>
                </div>

                {filteredVehicles.map((car) => (
                  <div
                    key={car.id}
                    className="grid gap-4 border-b border-[#E7E3D9] px-4 py-5 transition-colors duration-300 last:border-0 hover:bg-[#F5F2E9] xl:grid-cols-[minmax(200px,1.5fr)_1fr_65px_100px_105px_125px_210px] xl:items-center xl:gap-3 xl:px-5"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="h-16 w-24 shrink-0 overflow-hidden bg-[#F5F2E9]">
                        {car.image ? (
                          <img
                            src={car.image}
                            alt={car.name}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-500 hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-[8px] tracking-wider text-[#626B70]">
                            NO IMAGE
                          </div>
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold tracking-[.04em]">
                          {car.name}
                        </p>
                        <p className="mt-1 text-[9px] text-[#626B70]">
                          {car.category || "Uncategorized"}
                        </p>
                        <p className="mt-1 truncate text-[8px] text-[#A8B0B2]">
                          {car.slug}
                        </p>
                      </div>
                    </div>

                    <p className="text-[10px] text-[#626B70]">
                      <span className="mr-2 text-[8px] text-[#A8B0B2] xl:hidden">
                        BRAND
                      </span>
                      {car.brand}
                    </p>

                    <p className="text-[10px] text-[#626B70]">
                      <span className="mr-2 text-[8px] text-[#A8B0B2] xl:hidden">
                        YEAR
                      </span>
                      {car.year}
                    </p>

                    <p className="text-[10px] text-[#626B70]">
                      <span className="mr-2 text-[8px] text-[#A8B0B2] xl:hidden">
                        CONDITION
                      </span>
                      {car.condition}
                    </p>

                    <p>
                      <span className="mr-2 text-[8px] text-[#A8B0B2] xl:hidden">
                        STATUS
                      </span>
                      <span
                        className={`inline-flex border px-2 py-1 text-[8px] tracking-[.08em] ${getStatusStyle(car.status)}`}
                      >
                        {getStatusLabel(car.status)}
                      </span>
                      {car.is_selected && (
                        <span className="ml-2 inline-flex border border-[#C5A66A]/50 bg-[#F5F2E9] px-2 py-1 text-[8px] font-semibold tracking-[.08em] text-[#C5A66A]">
                          SELECTED
                        </span>
                      )}
                      {car.model_3d_url && (
                        <span className="ml-2 inline-flex border border-[#C5A66A]/50 bg-[#C5A66A]/10 px-2 py-1 text-[8px] font-semibold tracking-[.08em] text-[#C5A66A]">
                          3D MODEL
                        </span>
                      )}
                    </p>

                    <p className="text-left text-[10px] text-[#424A45] xl:text-right">
                      <span className="mr-2 text-[8px] text-[#A8B0B2] xl:hidden">
                        PRICE
                      </span>
                      {formatPrice(car.price)}
                    </p>

                    <div className="border-t border-[#E7E3D9] pt-3 xl:border-0 xl:pt-0">
                      <p className="mb-2 text-[8px] font-semibold tracking-[.13em] text-[#626B70] xl:hidden">
                        VEHICLE ACTIONS
                      </p>
                      <VehicleActions
                        vehicleId={car.id}
                        vehicleName={car.name}
                      />
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>

          <div className="mt-5 border-l-2 border-[#C5A66A] bg-[#F5F2E9] px-4 py-3">
            <p className="text-[9px] font-bold tracking-[.13em] text-[#C5A66A]">
              LIVE DATABASE
            </p>
            <p className="mt-1 text-xs leading-5 text-[#626B70]">
              Inventory mengambil data langsung dari tabel vehicles di
              Supabase. Kendaraan yang berhasil disimpan melalui Add Vehicle
              akan muncul di halaman ini.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

function InventoryLoading() {
  return (
    <main className="min-h-screen bg-[#F5F2E9] lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="hidden bg-[#101416] lg:block">
        <div className="border-b border-white/10 px-6 py-7">
          <div className="h-3 w-32 animate-pulse rounded bg-white/10" />
          <div className="mt-3 h-2 w-24 animate-pulse rounded bg-white/10" />
        </div>
      </aside>

      <section className="min-w-0">
        <header className="border-b border-[#C9C5BA] bg-white px-5 py-6 md:px-10">
          <div className="h-2 w-48 animate-pulse rounded bg-[#C9C5BA]" />
          <div className="mt-4 h-6 w-44 animate-pulse rounded bg-[#C9C5BA]" />
        </header>

        <div className="space-y-7 px-5 py-10 md:px-10">
          <div>
            <div className="h-2 w-36 animate-pulse rounded bg-[#C9C5BA]" />
            <div className="mt-4 h-9 w-64 animate-pulse rounded bg-[#C9C5BA]" />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-24 animate-pulse border border-[#C9C5BA] bg-white"
              />
            ))}
          </div>

          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="h-24 animate-pulse border border-[#C9C5BA] bg-white"
              />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

export default function AdminInventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  return (
    <Suspense fallback={<InventoryLoading />}>
      <AdminInventoryContent searchParams={searchParams} />
    </Suspense>
  );
}
