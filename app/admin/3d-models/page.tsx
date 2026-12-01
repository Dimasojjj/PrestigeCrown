import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../lib/supabase/server";
import AdminVehiclePreview from "./AdminVehiclePreview";
import AdminShell from "../components/AdminShell";

// Authentication and the model-library query are request-time operations.
// This protected admin route intentionally opts out of instant prerendering.
export const instant = false;

type ModelRecord = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  model_3d_url: string;
  model_3d_file_name: string | null;
  image: string | null;
  status: string;
  updated_at: string;
};

export default async function Admin3DModelLibraryPage() {
  await connection();

  const authSupabase = await createSupabaseAuthServer();
  const { data: { user } } = await authSupabase.auth.getUser();
  const allowedAdmins = (process.env.ADMIN_EMAIL || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!user?.email || !allowedAdmins.includes(user.email.toLowerCase())) {
    redirect("/admin/login");
  }

  const supabase = createSupabaseServer();
  const { data, error } = await supabase
    .from("vehicles")
    .select("id, slug, name, brand, model_3d_url, model_3d_file_name, image, status, updated_at")
    .not("model_3d_url", "is", null)
    .order("updated_at", { ascending: false });

  const models = (data || []) as ModelRecord[];

  return (
    <AdminShell
      activeHref="/admin/3d-models"
      title="3D Model Library"
      eyebrow="INVENTORY MANAGEMENT"
      description="Kelola dan tinjau aset kendaraan 3D yang terhubung dengan Inventory."
    >
      <div className="mx-auto max-w-[1500px]">
          <div className="flex flex-col justify-between gap-5 border-b border-[#D9D5CA] pb-7 sm:flex-row sm:items-center">
            <p className="max-w-3xl text-xs leading-6 text-[#626B70]">
              Preview model GLB yang terhubung dengan kendaraan. Unggah atau ganti model melalui Vehicle Editor. Kendaraan tanpa aset 3D tetap menggunakan galeri foto. Untuk konfigurasi warna, gunakan nama material yang sesuai pada file GLB. Ukuran unggahan dibatasi hingga 25 MB.
            </p>
            <Link href="/admin/inventory/new" className="pc-button-motion inline-flex min-h-11 shrink-0 items-center justify-center bg-[#101416] px-5 text-[9px] font-semibold tracking-[.15em] text-white transition hover:bg-[#C5A66A]">
              ADD VEHICLE + GLB
            </Link>
          </div>

          <div className="mt-8 flex items-center justify-between border border-[#D9D5CA] bg-white px-5 py-4">
            <span className="text-[9px] font-semibold tracking-[.18em] text-[#626B70]">ASSIGNED 3D ASSETS</span>
            <span className="text-2xl font-light tabular-nums">{models.length}</span>
          </div>

          {error ? (
            <div className="mt-8 border border-red-200 bg-red-50 p-5 text-sm text-red-700">
              Unable to load the model library: {error.message}
            </div>
          ) : models.length === 0 ? (
            <div className="mt-8 border border-dashed border-[#A8B0B2] bg-white px-6 py-16 text-center">
              <p className="text-[9px] tracking-[.2em] text-[#C5A66A]">NO 3D MODELS YET</p>
              <h2 className="mt-4 text-2xl font-light">Your 3D library starts here.</h2>
              <p className="mx-auto mt-3 max-w-lg text-xs leading-6 text-[#626B70]">
                Unggah model GLB saat menambah atau mengedit kendaraan. Aset tersebut akan tersedia di sini untuk ditinjau dan dikelola.
              </p>
              <Link href="/admin/inventory/new" className="pc-button-motion mt-7 inline-flex min-h-11 items-center bg-[#101416] px-5 text-[9px] font-semibold tracking-[.15em] text-white">ADD FIRST MODEL</Link>
            </div>
          ) : (
            <div className="mt-8 grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
              {models.map((model) => (
                <article key={model.id} className="pc-card-interactive overflow-hidden border border-[#D9D5CA] bg-white">
                  <AdminVehiclePreview
                    modelUrl={model.model_3d_url}
                    imageUrl={model.image || ""}
                    alt={`${model.brand} ${model.name} vehicle preview`}
                  />
                  <div className="p-5">
                    <p className="text-[8px] font-semibold tracking-[.18em] text-[#C5A66A]">{model.brand} / {model.status.toUpperCase()}</p>
                    <h2 className="mt-2 text-xl font-light">{model.name}</h2>
                    <p className="mt-2 truncate text-[10px] text-[#626B70]">{model.model_3d_file_name || "GLB model assigned"}</p>
                    <input
                      readOnly
                      aria-label={`GLB model URL for ${model.name}`}
                      value={model.model_3d_url}
                      className="mt-3 w-full border border-[#D9D5CA] bg-[#F3F0E8] px-3 py-2 text-[8px] text-[#626B70]"
                    />
                    <p className="mt-2 text-[8px] text-[#626B70]">Salin URL ini untuk menggunakan aset GLB yang sama pada kendaraan lain.</p>
                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#D9D5CA] pt-4">
                      <Link href={`/shop/${model.slug}`} className="text-[8px] font-semibold tracking-[.13em] text-[#C5A66A] hover:underline">CUSTOMER VIEW ↗</Link>
                      <Link href={`/admin/inventory/${model.id}/edit`} className="text-[8px] font-semibold tracking-[.13em] text-[#101416] hover:underline">EDIT VEHICLE ↗</Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
      </div>
    </AdminShell>
  );
}
