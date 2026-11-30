
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../../lib/supabase/server";
import VehicleModelViewer from "../../../components/VehicleModelViewer";

const adminNav = [
  { label: "OVERVIEW", href: "/admin" },
  { label: "CONCIERGE INBOX", href: "/admin/concierge" },
  { label: "INVENTORY", href: "/admin/inventory" },
  { label: "ADD VEHICLE", href: "/admin/inventory/new" },
  { label: "AUCTION", href: "/admin/auctions" },
  { label: "BID MONITORING", href: "/admin/auctions/bids" },
  { label: "PARTICIPANT APPROVAL", href: "/admin/auction-approval" },
  { label: "PARTICIPANT HISTORY", href: "/admin/auction-deposits" },
];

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
  const labels: Record<string, string> = {
    draft: "Draft",
    published: "Published",
    unpublished: "Unpublished",
    reserved: "Reserved",
    sold: "Sold",
    coming_soon: "Coming Soon",
  };

  return labels[status] || status;
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: string | number | null;
}) {
  return (
    <div className="border-b border-[#eeede8] px-6 py-5 transition-colors hover:bg-[#faf9f6]">
      <p className="text-[8px] font-semibold tracking-[.15em] text-[#92938d]">
        {label.toUpperCase()}
      </p>
      <p className="mt-2 break-words text-sm text-[#292a27]">
        {value === null || value === "" ? "Not specified" : String(value)}
      </p>
    </div>
  );
}

async function VehicleDetailContent({ id }: { id: string }) {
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

  const { data: vehicle, error } = await supabase
    .from("vehicles")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`Gagal mengambil detail kendaraan: ${error.message}`);
  }

  if (!vehicle) {
    notFound();
  }

  const images = [
    vehicle.image,
    vehicle.image_2,
    vehicle.image_3,
    vehicle.image_4,
  ].filter(Boolean) as string[];

  return (
    <main className="min-h-screen overflow-x-clip bg-[#f4f2ed] text-[#1b1d1d]">
      <header className="border-b border-[#deddd7] bg-white/90 px-5 py-5 md:px-10">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[9px] font-semibold tracking-[.28em] text-[#9b8252]">
              PRESTIGE CROWN
            </p>
            <p className="mt-2 text-[9px] tracking-[.18em] text-[#92938d]">
              ADMINISTRATION / INVENTORY / VEHICLE DETAIL
            </p>
          </div>

          <Link
            href="/admin/inventory"
            className="border border-[#deddd7] px-5 py-3 text-[9px] font-semibold tracking-[.13em] transition duration-300 hover:border-[#b49a62] hover:bg-[#17191b] hover:text-white"
          >
            ← BACK TO INVENTORY
          </Link>
        </div>
      </header>

      {/* GLOBAL ADMIN NAVIGATION */}
      <nav className="sticky top-0 z-30 border-b border-[#dedbd3] bg-white/90 shadow-sm backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1400px] gap-1 overflow-x-auto px-5 scrollbar-none md:px-10">
          {adminNav.map((item) => {
            const active = item.href === "/admin/inventory";

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`shrink-0 border-b-2 px-4 py-4 text-[8px] font-semibold tracking-[.13em] transition duration-300 ${
                  active
                    ? "border-[#b49a62] text-[#8b713e]"
                    : "border-transparent text-[#777873] hover:border-[#b49a62] hover:text-[#8b713e]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="mx-auto max-w-[1400px] px-5 py-9 md:px-10 md:py-12">
        {/* PAGE HEADING */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5 border-b border-[#d9d8d1] pb-7">
          <div>
            <p className="text-[9px] font-semibold tracking-[.22em] text-[#9b8252]">
              VEHICLE INFORMATION
            </p>

            <h1 className="mt-3 text-3xl font-light tracking-[-.04em] md:text-5xl">
              {vehicle.name}
            </h1>

            <p className="mt-3 text-xs text-[#777873]">
              {vehicle.brand} / {vehicle.year} / {vehicle.category}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span
              className={`border px-4 py-3 text-[9px] font-semibold tracking-[.12em] ${getStatusStyle(vehicle.status)}`}
            >
              {getStatusLabel(vehicle.status).toUpperCase()}
            </span>

            <Link
              href={`/admin/inventory/${vehicle.id}/edit`}
              className="bg-[#17191b] px-5 py-3 text-[9px] font-semibold tracking-[.13em] text-white transition duration-300 hover:bg-[#806a3d] hover:shadow-lg"
            >
              EDIT VEHICLE
            </Link>
          </div>
        </div>

        {vehicle.model_3d_url && (
          <section className="mb-6 border border-[#deddd7] bg-white p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[8px] font-semibold tracking-[.18em] text-[#9b8252]">INTERACTIVE VEHICLE MODEL</p>
                <h2 className="mt-2 text-lg font-light">Assigned GLB Preview</h2>
              </div>
              <span className="border border-[#d7b76a]/50 bg-[#d7b76a]/10 px-3 py-2 text-[8px] font-semibold tracking-[.12em] text-[#806a3d]">3D MODEL</span>
            </div>
            <div className="aspect-[16/9] overflow-hidden bg-[#f1f0eb]">
              <VehicleModelViewer
                modelUrl={vehicle.model_3d_url}
                imageUrl={vehicle.image || ""}
                alt={`${vehicle.brand} ${vehicle.name} assigned 3D model`}
              />
            </div>
            <p className="mt-3 truncate text-[9px] text-[#858680]">{vehicle.model_3d_file_name || "GLB model assigned"}</p>
          </section>
        )}

        {/* VEHICLE GALLERY */}
        <section className="mb-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[10px] font-bold tracking-[.17em]">
              VEHICLE GALLERY
            </h2>
            <p className="text-[9px] text-[#92938d]">
              {images.length} IMAGE(S)
            </p>
          </div>

          {images.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {images.map((image, index) => (
                <div
                  key={`${image}-${index}`}
                  className={`group overflow-hidden bg-[#e9e8e2] ${
                    index === 0 ? "sm:col-span-2" : ""
                  }`}
                >
                  <div className="overflow-hidden">
                    <img
                      src={image}
                      alt={`${vehicle.name} - Image ${index + 1}`}
                      className={`w-full object-cover transition duration-700 group-hover:scale-[1.02] ${
                        index === 0
                          ? "aspect-[16/9] max-h-[620px]"
                          : "aspect-[16/10]"
                      }`}
                    />
                  </div>

                  <div className="border border-[#deddd7] bg-white px-4 py-3">
                    <p className="text-[9px] font-semibold tracking-[.13em]">
                      {index === 0
                        ? "IMAGE 01 / PRIMARY COVER"
                        : `IMAGE 0${index + 1}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex aspect-[16/7] items-center justify-center border border-[#deddd7] bg-white text-xs text-[#92938d]">
              NO VEHICLE IMAGES
            </div>
          )}
        </section>

        {/* INFORMATION */}
        <div className="grid gap-8 lg:grid-cols-[1.3fr_.7fr]">
          <section className="border border-[#deddd7] bg-white">
            <div className="border-b border-[#e8e7e2] px-6 py-5">
              <p className="text-[10px] font-bold tracking-[.16em]">
                GENERAL INFORMATION
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2">
              <DetailItem label="Vehicle Name" value={vehicle.name} />
              <DetailItem label="Brand" value={vehicle.brand} />
              <DetailItem label="Category" value={vehicle.category} />
              <DetailItem label="Year" value={vehicle.year} />
              <DetailItem label="Condition" value={vehicle.condition} />
              <DetailItem label="Mileage" value={vehicle.mileage} />
              <DetailItem label="Transmission" value={vehicle.transmission} />
              <DetailItem label="Power" value={vehicle.power} />
              <DetailItem label="Exterior Colour" value={vehicle.exterior_color} />
              <DetailItem label="Wheel Design" value={vehicle.wheel_design} />
              <DetailItem label="Interior Trim" value={vehicle.interior_trim} />
            </div>

            <div className="px-6 py-6">
              <p className="text-[8px] font-semibold tracking-[.15em] text-[#92938d]">
                DESCRIPTION
              </p>
              <p className="mt-3 whitespace-pre-wrap text-xs leading-7 text-[#66675f]">
                {vehicle.description || "No description available."}
              </p>
            </div>
          </section>

          <aside className="space-y-5">
            {/* PRICE */}
            <div className="border border-[#deddd7] bg-white p-6 transition duration-300 hover:shadow-md">
              <p className="text-[9px] font-semibold tracking-[.16em] text-[#92938d]">
                VEHICLE PRICE
              </p>

              <p className="mt-4 break-words text-2xl font-light tracking-[-.04em]">
                {formatPrice(vehicle.price)}
              </p>

              <div className="mt-6 border-t border-[#e8e7e2] pt-5">
                <p className="text-[8px] font-semibold tracking-[.15em] text-[#92938d]">
                  VEHICLE STATUS
                </p>
                <p className="mt-2 text-sm">
                  {getStatusLabel(vehicle.status)}
                </p>
              </div>
            </div>

            {/* DATABASE INFORMATION */}
            <div className="border border-[#deddd7] bg-white p-6">
              <p className="text-[9px] font-semibold tracking-[.16em]">
                DATABASE INFORMATION
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <p className="text-[8px] tracking-[.12em] text-[#92938d]">
                    VEHICLE ID
                  </p>
                  <p className="mt-1 break-all text-[10px]">
                    {vehicle.id}
                  </p>
                </div>

                <div>
                  <p className="text-[8px] tracking-[.12em] text-[#92938d]">
                    SLUG
                  </p>
                  <p className="mt-1 break-all text-[10px]">
                    {vehicle.slug}
                  </p>
                </div>

                <div>
                  <p className="text-[8px] tracking-[.12em] text-[#92938d]">
                    CREATED AT
                  </p>
                  <p className="mt-1 text-[10px]">
                    {vehicle.created_at
                      ? new Date(vehicle.created_at).toLocaleString("id-ID")
                      : "Not available"}
                  </p>
                </div>

                <div>
                  <p className="text-[8px] tracking-[.12em] text-[#92938d]">
                    LAST UPDATED
                  </p>
                  <p className="mt-1 text-[10px]">
                    {vehicle.updated_at
                      ? new Date(vehicle.updated_at).toLocaleString("id-ID")
                      : "Not available"}
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* MANAGEMENT NOTE */}
        <div className="mt-8 border-l-2 border-[#b49a62] bg-[#f8f6f0] px-5 py-4">
          <p className="text-[9px] font-bold tracking-[.14em] text-[#806a3d]">
            INVENTORY MANAGEMENT
          </p>
          <p className="mt-2 text-xs leading-6 text-[#65665f]">
            Halaman ini menampilkan informasi kendaraan yang tersimpan di
            database PRESTIGE CROWN. Gunakan Edit Vehicle untuk memperbarui
            informasi dan foto kendaraan.
          </p>
        </div>
      </div>
    </main>
  );
}

async function AdminVehicleDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const { id } = await params;

  return <VehicleDetailContent id={id} />;
}

function VehicleDetailSkeleton() {
  return (
    <main className="min-h-screen animate-pulse bg-[#f4f3ef] px-5 py-10 md:px-10">
      <div className="mx-auto max-w-[1400px]">
        <div className="h-5 w-48 bg-[#deddd7]" />
        <div className="mt-10 h-12 max-w-md bg-[#deddd7]" />
        <div className="mt-8 aspect-[16/7] w-full bg-[#e5e3dc]" />
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="h-72 bg-[#e5e3dc]" />
          <div className="h-72 bg-[#e5e3dc]" />
        </div>
      </div>
    </main>
  );
}

export default function AdminVehicleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<VehicleDetailSkeleton />}>
      <AdminVehicleDetailContent params={params} />
    </Suspense>
  );
}
