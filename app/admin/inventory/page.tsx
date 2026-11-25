
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../lib/supabase/server";
import VehicleActions from "./VehicleActions";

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
  const value = Number(price || 0);

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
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

async function AdminInventoryContent({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await connection();

  // Verifikasi sesi Admin.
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

  // Ambil kendaraan langsung dari Supabase.
  const supabase = createSupabaseServer();

  const {
    data: vehicles,
    error: inventoryError,
  } = await supabase
    .from("vehicles")
    .select("*")
    .order("created_at", { ascending: false });

  const vehicleList = vehicles ?? [];

  const params = await searchParams;
  const requestedStatus = params.status || "all";

  const activeStatus = statusOptions.some(
    (item) => item.value === requestedStatus
  )
    ? requestedStatus
    : "all";

  const filteredVehicles =
    activeStatus === "all"
      ? vehicleList
      : vehicleList.filter(
          (vehicle) => vehicle.status === activeStatus
        );

  const totalVehicles = vehicleList.length;

  const getCount = (status: string) =>
    vehicleList.filter((vehicle) => vehicle.status === status).length;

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

        <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-col lg:p-4">
          <Link
            href="/admin"
            className="flex shrink-0 items-center gap-3 px-4 py-3 text-[9px] font-semibold tracking-[.13em] text-white/60 transition hover:bg-white/5 hover:text-white"
          >
            <span className="text-base">◫</span>
            OVERVIEW
          </Link>

          <Link
            href="/admin/inventory"
            className="flex shrink-0 items-center gap-3 bg-[#d7b76a] px-4 py-3 text-[9px] font-semibold tracking-[.13em] text-[#17191b]"
          >
            <span className="text-base">◇</span>
            INVENTORY
          </Link>

          <Link
            href="/admin/inventory/new"
            className="flex shrink-0 items-center gap-3 px-4 py-3 text-[9px] font-semibold tracking-[.13em] text-white/60 transition hover:bg-white/5 hover:text-white"
          >
            <span className="text-base">＋</span>
            ADD VEHICLE
          </Link>
        </nav>

        <div className="mt-auto hidden border-t border-white/10 p-5 lg:block">
          <p className="text-[8px] tracking-[.18em] text-white/35">
            STORE STATUS
          </p>
          <p className="mt-2 text-xs text-white/75">
            Preview environment
          </p>
          <Link
            href="/"
            className="mt-6 block text-[9px] tracking-[.15em] text-[#d7b76a] hover:text-white"
          >
            ← BACK TO WEBSITE
          </Link>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <section className="min-w-0">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#deddd7] bg-white px-5 py-5 md:px-10">
          <div>
            <p className="text-[9px] tracking-[.2em] text-[#9b8252]">
              PRESTIGE CROWN / MANAGEMENT
            </p>
            <h1 className="mt-2 text-xl font-light">
              Vehicle Inventory
            </h1>
          </div>

          <Link
            href="/admin/inventory/new"
            className="bg-[#17191b] px-5 py-4 text-[9px] font-semibold tracking-[.15em] text-white transition hover:bg-[#806a3d]"
          >
            ＋ ADD VEHICLE
          </Link>
        </header>

        <div className="mx-auto max-w-[1500px] px-5 py-8 md:px-10 md:py-10">

          {/* PAGE INTRO */}
          <div className="mb-7 flex flex-col justify-between gap-4 border-b border-[#d9d8d1] pb-7 sm:flex-row sm:items-end">
            <div>
              <Link
                href="/admin"
                className="text-[9px] font-semibold tracking-[.14em] text-[#8b713e]"
              >
                ← BACK TO OVERVIEW
              </Link>

              <p className="mt-4 text-[9px] font-semibold tracking-[.22em] text-[#9b8252]">
                YOUR VEHICLE COLLECTION
              </p>

              <h2 className="mt-2 text-3xl font-light tracking-[-.045em] md:text-4xl">
                Inventory
              </h2>

              <p className="mt-3 text-xs text-[#777873]">
                Manage and monitor your entire vehicle collection.
              </p>
            </div>

            <div className="border border-[#deddd7] bg-white px-5 py-4">
              <p className="text-[8px] tracking-[.16em] text-[#8a8b85]">
                TOTAL VEHICLES
              </p>
              <p className="mt-1 text-3xl font-light">
                {String(totalVehicles).padStart(2, "0")}
              </p>
            </div>
          </div>

          {/* STATUS SUMMARY */}
          <div className="mb-7 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {statusOptions
              .filter((item) => item.value !== "all")
              .map((item) => (
                <Link
                  key={item.value}
                  href={`/admin/inventory?status=${item.value}`}
                  className={`border p-4 transition hover:border-[#b49a62] ${
                    activeStatus === item.value
                      ? "border-[#b49a62] bg-[#f8f6f0]"
                      : "border-[#deddd7] bg-white"
                  }`}
                >
                  <p className="text-[8px] font-semibold tracking-[.12em] text-[#85867f]">
                    {item.label.toUpperCase()}
                  </p>
                  <p className="mt-2 text-2xl font-light">
                    {String(getCount(item.value)).padStart(2, "0")}
                  </p>
                </Link>
              ))}
          </div>

          {/* FILTER TABS */}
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
                  className={`shrink-0 border px-4 py-3 text-[8px] font-semibold tracking-[.12em] transition ${
                    isActive
                      ? "border-[#17191b] bg-[#17191b] text-white"
                      : "border-[#deddd7] bg-white text-[#777873] hover:border-[#b49a62]"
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

          {/* INVENTORY TABLE */}
          <div className="overflow-hidden border border-[#deddd7] bg-white">

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e8e7e2] bg-[#fafaf8] px-5 py-4">
              <div>
                <p className="text-[9px] font-bold tracking-[.16em]">
                  {activeStatus === "all"
                    ? "ALL VEHICLES"
                    : getStatusLabel(activeStatus).toUpperCase()}
                </p>
                <p className="mt-1 text-[10px] text-[#92938d]">
                  {filteredVehicles.length} vehicle(s) found
                </p>
              </div>
            </div>

            {inventoryError ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm font-semibold text-red-700">
                  Gagal mengambil data Inventory.
                </p>
                <p className="mt-2 text-xs text-[#777873]">
                  {inventoryError.message}
                </p>
              </div>
            ) : filteredVehicles.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <p className="text-3xl text-[#b49a62]">◇</p>
                <p className="mt-4 text-sm font-medium">
                  No vehicles found
                </p>
                <p className="mt-2 text-xs text-[#92938d]">
                  Belum ada kendaraan pada kategori ini.
                </p>
                <Link
                  href="/admin/inventory/new"
                  className="mt-5 inline-block bg-[#17191b] px-5 py-4 text-[9px] font-semibold tracking-[.15em] text-white hover:bg-[#806a3d]"
                >
                  ＋ ADD VEHICLE
                </Link>
              </div>
            ) : (
              <>
                {/* TABLE HEADER */}
                <div className="hidden grid-cols-[minmax(200px,1.5fr)_1fr_65px_100px_105px_125px_210px] gap-3 border-b border-[#e8e7e2] bg-[#fafaf8] px-5 py-4 text-[8px] font-semibold tracking-[.14em] text-[#85867f] xl:grid">
                  <span>VEHICLE</span>
                  <span>BRAND</span>
                  <span>YEAR</span>
                  <span>CONDITION</span>
                  <span>STATUS</span>
                  <span className="text-right">PRICE</span>
                  <span className="text-center">ACTIONS</span>
                </div>

                {/* VEHICLE ROWS */}
                {filteredVehicles.map((car) => (
                  <div
                    key={car.id}
                    className="grid gap-4 border-b border-[#eeede8] px-4 py-5 last:border-0 xl:grid-cols-[minmax(200px,1.5fr)_1fr_65px_100px_105px_125px_210px] xl:items-center xl:gap-3 xl:px-5"
                  >
                    {/* VEHICLE */}
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="h-16 w-24 shrink-0 overflow-hidden bg-[#efefeb]">
                        {car.image ? (
                          <img
                            src={car.image}
                            alt={car.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-[8px] tracking-wider text-[#999]">
                            NO IMAGE
                          </div>
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold tracking-[.04em]">
                          {car.name}
                        </p>
                        <p className="mt-1 text-[9px] text-[#92938d]">
                          {car.category || "Uncategorized"}
                        </p>
                        <p className="mt-1 text-[8px] text-[#aaa]">
                          {car.slug}
                        </p>
                      </div>
                    </div>

                    {/* BRAND */}
                    <p className="text-[10px] text-[#686a63]">
                      <span className="mr-2 text-[8px] text-[#a0a198] xl:hidden">
                        BRAND
                      </span>
                      {car.brand}
                    </p>

                    {/* YEAR */}
                    <p className="text-[10px] text-[#686a63]">
                      <span className="mr-2 text-[8px] text-[#a0a198] xl:hidden">
                        YEAR
                      </span>
                      {car.year}
                    </p>

                    {/* CONDITION */}
                    <p className="text-[10px] text-[#686a63]">
                      <span className="mr-2 text-[8px] text-[#a0a198] xl:hidden">
                        CONDITION
                      </span>
                      {car.condition}
                    </p>

                    {/* STATUS */}
                    <p>
                      <span className="mr-2 text-[8px] text-[#a0a198] xl:hidden">
                        STATUS
                      </span>
                      <span
                        className={`inline-flex border px-2 py-1 text-[8px] tracking-[.08em] ${getStatusStyle(car.status)}`}
                      >
                        {getStatusLabel(car.status)}
                      </span>
                    </p>

                    {/* PRICE */}
                    <p className="text-left text-[10px] text-[#555750] xl:text-right">
                      <span className="mr-2 text-[8px] text-[#a0a198] xl:hidden">
                        PRICE
                      </span>
                      {formatPrice(car.price)}
                    </p>

                    {/* ACTIONS */}
                    <div className="border-t border-[#eeede8] pt-3 xl:border-0 xl:pt-0">
                      <p className="mb-2 text-[8px] font-semibold tracking-[.13em] text-[#92938d] xl:hidden">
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

          {/* INFORMATION */}
          <div className="mt-5 border-l-2 border-[#b49a62] bg-[#f8f6f0] px-4 py-3">
            <p className="text-[9px] font-bold tracking-[.13em] text-[#806a3d]">
              LIVE DATABASE
            </p>
            <p className="mt-1 text-xs leading-5 text-[#65665f]">
              Inventory sekarang mengambil data langsung dari tabel vehicles
              di Supabase. Kendaraan yang berhasil disimpan melalui Add Vehicle
              akan muncul di halaman ini.
            </p>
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
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f4f3ef] text-xs tracking-[.15em] text-[#806a3d]">
          LOADING INVENTORY...
        </div>
      }
    >
      <AdminInventoryContent searchParams={searchParams} />
    </Suspense>
  );
}
