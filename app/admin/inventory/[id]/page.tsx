
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../../lib/supabase/server";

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
    <main className="min-h-screen bg-[#f4f3ef] text-[#1b1d1d]">
      <header className="border-b border-[#deddd7] bg-white px-5 py-6 md:px-10">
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
            className="border border-[#deddd7] px-5 py-3 text-[9px] font-semibold tracking-[.13em] transition hover:border-[#b49a62]"
          >
            ← BACK TO INVENTORY
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-[1400px] px-5 py-9 md:px-10 md:py-12">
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
              className="bg-[#17191b] px-5 py-3 text-[9px] font-semibold tracking-[.13em] text-white transition hover:bg-[#806a3d]"
            >
              EDIT VEHICLE
            </Link>
          </div>
        </div>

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
                  className={`overflow-hidden bg-[#e9e8e2] ${
                    index === 0 ? "sm:col-span-2" : ""
                  }`}
                >
                  <img
                    src={image}
                    alt={`${vehicle.name} - Image ${index + 1}`}
                    className={`w-full object-cover ${
                      index === 0
                        ? "aspect-[16/9] max-h-[620px]"
                        : "aspect-[16/10]"
                    }`}
                  />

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

        <div className="grid gap-8 lg:grid-cols-[1.3fr_.7fr]">
          <section className="border border-[#deddd7] bg-white">
            <div className="border-b border-[#e8e7e2] px-6 py-5">
              <p className="text-[10px] font-bold tracking-[.16em]">
                GENERAL INFORMATION
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2">
              {[
                ["Vehicle Name", vehicle.name],
                ["Brand", vehicle.brand],
                ["Category", vehicle.category],
                ["Year", vehicle.year],
                ["Condition", vehicle.condition],
                ["Mileage", vehicle.mileage || "Not specified"],
                ["Transmission", vehicle.transmission || "Not specified"],
                ["Power", vehicle.power || "Not specified"],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="border-b border-[#eeede8] px-6 py-5"
                >
                  <p className="text-[8px] font-semibold tracking-[.15em] text-[#92938d]">
                    {label.toUpperCase()}
                  </p>
                  <p className="mt-2 text-sm">{String(value)}</p>
                </div>
              ))}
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
            <div className="border border-[#deddd7] bg-white p-6">
              <p className="text-[9px] font-semibold tracking-[.16em] text-[#92938d]">
                VEHICLE PRICE
              </p>

              <p className="mt-4 text-2xl font-light tracking-[-.04em]">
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

            <div className="border border-[#deddd7] bg-white p-6">
              <p className="text-[9px] font-semibold tracking-[.16em]">
                DATABASE INFORMATION
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <p className="text-[8px] tracking-[.12em] text-[#92938d]">
                    VEHICLE ID
                  </p>
                  <p className="mt-1 break-all text-[10px]">{vehicle.id}</p>
                </div>

                <div>
                  <p className="text-[8px] tracking-[.12em] text-[#92938d]">
                    SLUG
                  </p>
                  <p className="mt-1 break-all text-[10px]">{vehicle.slug}</p>
                </div>

                <div>
                  <p className="text-[8px] tracking-[.12em] text-[#92938d]">
                    CREATED AT
                  </p>
                  <p className="mt-1 text-[10px]">
                    {new Date(vehicle.created_at).toLocaleString("id-ID")}
                  </p>
                </div>

                <div>
                  <p className="text-[8px] tracking-[.12em] text-[#92938d]">
                    LAST UPDATED
                  </p>
                  <p className="mt-1 text-[10px]">
                    {new Date(vehicle.updated_at).toLocaleString("id-ID")}
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>

        <div className="mt-8 border-l-2 border-[#b49a62] bg-[#f8f6f0] px-5 py-4">
          <p className="text-[9px] font-bold tracking-[.14em] text-[#806a3d]">
            INVENTORY MANAGEMENT
          </p>
          <p className="mt-2 text-xs leading-6 text-[#65665f]">
            Halaman ini menampilkan informasi kendaraan yang tersimpan
            di database PRESTIGE CROWN. Gunakan Edit Vehicle untuk
            memperbarui informasi dan foto kendaraan.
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

export default function AdminVehicleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#151719] text-[#D7B76A]">
          Loading Vehicle Details...
        </div>
      }
    >
      <AdminVehicleDetailContent params={params} />
    </Suspense>
  );
}
