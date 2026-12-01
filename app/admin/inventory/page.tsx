import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../lib/supabase/server";
import AdminShell from "../components/AdminShell";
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
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(price || 0));
}

function getStatusStyle(status: string) {
  switch (status) {
    case "published":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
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
    <AdminShell
      activeHref="/admin/inventory"
      eyebrow="WORKSPACE"
      title="Vehicle Inventory"
      description="Kelola kendaraan pre-owned, pantau status publikasi, dan perbarui koleksi showroom."
    >
      <div className="mb-8 flex flex-col justify-between gap-5 border-b border-[#D9D5CA] pb-7 sm:flex-row sm:items-end">
        <div>
          <p className="text-[9px] font-semibold tracking-[.22em] text-[#9A8050]">
            YOUR VEHICLE COLLECTION
          </p>
          <h2 className="mt-3 text-3xl font-light tracking-[-.045em] text-[#202527] sm:text-4xl">
            Inventory Overview
          </h2>
          <p className="mt-3 max-w-xl text-xs leading-6 text-[#73766F]">
            Seluruh kendaraan pre-owned yang dikelola melalui ruang administrasi Prestige Crown.
          </p>
        </div>

        <Link
          href="/admin/inventory/new"
          className="group inline-flex min-h-12 items-center justify-center gap-3 bg-[#101416] px-6 text-[9px] font-semibold tracking-[.16em] text-white transition duration-300 hover:-translate-y-0.5 hover:bg-[#8C7040] hover:shadow-lg"
        >
          <span className="text-base text-[#C5A66A] transition-transform duration-300 group-hover:rotate-90">
            +
          </span>
          ADD VEHICLE
        </Link>
      </div>

      <section aria-label="Inventory statistics" className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {statusOptions.filter((item) => item.value !== "all").map((item, index) => {
          const active = activeStatus === item.value;

          return (
            <Link
              key={item.value}
              href={`/admin/inventory?status=${item.value}`}
              aria-current={active ? "page" : undefined}
              className={`group relative min-h-28 overflow-hidden border p-4 transition duration-300 hover:-translate-y-1 hover:shadow-md ${
                active
                  ? "border-[#C5A66A] bg-[#F8F5EC]"
                  : "border-[#E1DED5] bg-[#FCFAF5] hover:border-[#C5A66A]/70"
              }`}
            >
              <span className="absolute right-3 top-3 text-[9px] text-[#B7AA8D]">
                0{index + 1}
              </span>
              <p className="text-[8px] font-semibold tracking-[.12em] text-[#73766F]">
                {item.label.toUpperCase()}
              </p>
              <p className="mt-4 text-3xl font-light tabular-nums text-[#202527]">
                {String(getCount(item.value)).padStart(2, "0")}
              </p>
              <span className="absolute bottom-0 left-0 h-[2px] w-0 bg-[#C5A66A] transition-all duration-500 group-hover:w-full" />
            </Link>
          );
        })}
      </section>

      <section className="overflow-hidden border border-[#E1DED5] bg-[#FCFAF5] shadow-[0_8px_30px_rgba(25,30,30,0.025)]">
        <div className="border-b border-[#E1DED5] px-5 py-5 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-[9px] font-semibold tracking-[.18em] text-[#9A8050]">
                INVENTORY MANAGEMENT
              </p>
              <h3 className="mt-2 text-lg font-medium tracking-[-.025em]">
                Vehicle Records
              </h3>
              <p className="mt-1 text-[11px] text-[#73766F]">
                {filteredVehicles.length} vehicle(s) found
              </p>
            </div>
            <div className="flex items-center gap-2 text-[9px] tracking-[.1em] text-[#73766F]">
              <span className="h-2 w-2 rounded-full bg-[#9B9D87]" />
              INVENTORY DATA
            </div>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto border-b border-[#E1DED5] px-5 py-4 sm:px-6">
          {statusOptions.map((item) => {
            const active = activeStatus === item.value;
            const count =
              item.value === "all" ? totalVehicles : getCount(item.value);

            return (
              <Link
                key={item.value}
                href={
                  item.value === "all"
                    ? "/admin/inventory"
                    : `/admin/inventory?status=${item.value}`
                }
                aria-current={active ? "page" : undefined}
                className={`inline-flex shrink-0 items-center gap-2 border px-3 py-2.5 text-[8px] font-semibold tracking-[.1em] transition duration-200 ${
                  active
                    ? "border-[#101416] bg-[#101416] text-white"
                    : "border-[#E1DED5] bg-white text-[#73766F] hover:border-[#C5A66A] hover:text-[#202527]"
                }`}
              >
                {item.label.toUpperCase()}
                <span className={active ? "text-[#C5A66A]" : "opacity-60"}>
                  {count}
                </span>
              </Link>
            );
          })}
        </div>

        {inventoryError ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-semibold text-red-700">
              Failed to load inventory.
            </p>
            <p className="mt-2 text-xs text-[#73766F]">
              {inventoryError.message}
            </p>
          </div>
        ) : filteredVehicles.length === 0 ? (
          <div className="px-6 py-20 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center border border-[#D9D5CA] text-2xl text-[#A58B57]">
              ◇
            </div>
            <h3 className="mt-5 text-base font-medium">No vehicles found</h3>
            <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-[#73766F]">
              Belum ada kendaraan pada kategori ini. Tambahkan kendaraan atau pilih kategori lainnya.
            </p>
            <Link
              href="/admin/inventory/new"
              className="mt-6 inline-flex min-h-11 items-center bg-[#101416] px-5 text-[9px] font-semibold tracking-[.15em] text-white transition hover:bg-[#8C7040]"
            >
              + ADD VEHICLE
            </Link>
          </div>
        ) : (
          <>
            <div className="hidden grid-cols-[minmax(200px,1.5fr)_1fr_65px_100px_120px_130px_210px] gap-3 border-b border-[#E1DED5] bg-[#F3F0E8] px-5 py-4 text-[8px] font-semibold tracking-[.14em] text-[#73766F] xl:grid">
              <span>VEHICLE</span>
              <span>BRAND</span>
              <span>YEAR</span>
              <span>CONDITION</span>
              <span>STATUS</span>
              <span className="text-right">PRICE</span>
              <span className="text-center">ACTIONS</span>
            </div>

            {filteredVehicles.map((car) => (
              <article
                key={car.id}
                className="group grid gap-4 border-b border-[#EAE7DF] px-4 py-5 transition-colors duration-300 last:border-0 hover:bg-[#F6F4ED] xl:grid-cols-[minmax(200px,1.5fr)_1fr_65px_100px_120px_130px_210px] xl:items-center xl:gap-3 xl:px-5"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <div className="h-[68px] w-[100px] shrink-0 overflow-hidden bg-[#EAE7DF]">
                    {car.image ? (
                      // Vehicle images are managed through the admin inventory.
                      <img
                        src={car.image}
                        alt={car.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[8px] tracking-wider text-[#73766F]">
                        NO IMAGE
                      </div>
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold tracking-[.02em] text-[#202527]">
                      {car.name}
                    </p>
                    <p className="mt-1 text-[9px] text-[#73766F]">
                      {car.category || "Uncategorized"}
                    </p>
                    <p className="mt-1 truncate text-[8px] text-[#A8A99F]">
                      {car.slug}
                    </p>
                  </div>
                </div>

                <p className="text-[10px] text-[#626B70]">
                  <span className="mr-2 text-[8px] text-[#A8A99F] xl:hidden">BRAND</span>
                  {car.brand}
                </p>

                <p className="text-[10px] text-[#626B70]">
                  <span className="mr-2 text-[8px] text-[#A8A99F] xl:hidden">YEAR</span>
                  {car.year}
                </p>

                <p className="text-[10px] text-[#626B70]">
                  <span className="mr-2 text-[8px] text-[#A8A99F] xl:hidden">CONDITION</span>
                  {car.condition}
                </p>

                <div>
                  <span className="mr-2 text-[8px] text-[#A8A99F] xl:hidden">STATUS</span>
                  <span className={`inline-flex border px-2 py-1 text-[8px] tracking-[.06em] ${getStatusStyle(car.status)}`}>
                    {getStatusLabel(car.status)}
                  </span>
                  {car.model_3d_url && (
                    <span className="mt-1 inline-flex border border-[#C5A66A]/50 bg-[#C5A66A]/10 px-2 py-1 text-[8px] font-semibold tracking-[.06em] text-[#8C7040]">
                      3D MODEL
                    </span>
                  )}
                </div>

                <p className="text-left text-[10px] tabular-nums text-[#4D575B] xl:text-right">
                  <span className="mr-2 text-[8px] text-[#A8A99F] xl:hidden">PRICE</span>
                  {formatPrice(car.price)}
                </p>

                <div className="border-t border-[#EAE7DF] pt-3 xl:border-0 xl:pt-0">
                  <p className="mb-2 text-[8px] font-semibold tracking-[.13em] text-[#73766F] xl:hidden">
                    VEHICLE ACTIONS
                  </p>
                  <VehicleActions vehicleId={car.id} vehicleName={car.name} />
                </div>
              </article>
            ))}
          </>
        )}
      </section>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-[9px] tracking-[.08em] text-[#92938A]">
        <span>PRESTIGE CROWN · INVENTORY MANAGEMENT</span>
        <span>{totalVehicles} TOTAL VEHICLES</span>
      </div>
    </AdminShell>
  );
}

function InventoryLoading() {
  return (
    <AdminShell
      activeHref="/admin/inventory"
      eyebrow="WORKSPACE"
      title="Vehicle Inventory"
      description="Loading inventory records..."
    >
      <div className="animate-pulse space-y-7">
        <div className="h-10 w-64 bg-[#E1DED5]" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-28 border border-[#E1DED5] bg-white" />
          ))}
        </div>
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="h-24 border border-[#E1DED5] bg-white" />
          ))}
        </div>
      </div>
    </AdminShell>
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
