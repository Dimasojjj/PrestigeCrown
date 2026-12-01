import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createSupabaseAuthServer } from "../../../lib/supabase/auth-server";
import { createSupabaseServer } from "../../../lib/supabase/server";
import AdminVehiclePreview from "./AdminVehiclePreview";
import AdminLogoutButton from "../components/AdminLogoutButton";

// Authentication and the model-library query are request-time operations.
// This protected admin route intentionally opts out of instant prerendering.
export const instant = false;

const nav = [
  { label: "OVERVIEW", href: "/admin", mark: "◫" },
  { label: "CONCIERGE INBOX", href: "/admin/concierge", mark: "✉" },
  { label: "INVENTORY", href: "/admin/inventory", mark: "◇" },
  { label: "3D MODEL LIBRARY", href: "/admin/3d-models", mark: "◈", active: true },
  { label: "ADD VEHICLE", href: "/admin/inventory/new", mark: "+" },
  { label: "AUCTION", href: "/admin/auctions", mark: "♛" },
  { label: "BID MONITORING", href: "/admin/auctions/bids", mark: "↗" },
  { label: "PARTICIPANT APPROVAL", href: "/admin/auction-approval", mark: "✓" },
  { label: "PARTICIPANT HISTORY", href: "/admin/auction-deposits", mark: "◈" },
];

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

function AdminSidebar() {
  return (
    <aside className="flex flex-col bg-[#101416] text-white lg:sticky lg:top-0 lg:h-screen">
      <div className="border-b border-white/10 px-6 py-7">
        <p className="text-[9px] font-semibold tracking-[.28em] text-[#C5A66A]">PRESTIGE CROWN</p>
        <p className="mt-2 text-[9px] tracking-[.2em] text-white/45">ADMINISTRATION</p>
      </div>
      <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-col lg:gap-1 lg:overflow-visible lg:p-4">
        {nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 px-4 py-3 text-[9px] font-semibold tracking-[.13em] transition duration-300 ${
              item.active ? "bg-[#C5A66A] text-[#101416]" : "text-white/60 hover:bg-white/5 hover:text-[#C5A66A]"
            }`}
          >
            <span className="text-base">{item.mark}</span>
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="mt-auto border-t border-white/10 p-5">
        <Link href="/" className="mb-4 block text-[8px] tracking-[.16em] text-white/40 hover:text-[#C5A66A]">VIEW WEBSITE ↗</Link>
        <AdminLogoutButton />
      </div>
    </aside>
  );
}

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
    <main className="min-h-screen overflow-x-clip bg-[#E7E3D9] text-[#101416] lg:grid lg:grid-cols-[236px_minmax(0,1fr)]">
      <AdminSidebar />
      <section className="min-w-0 px-5 py-7 sm:px-8 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-[1500px]">
          <div className="flex flex-col justify-between gap-6 border-b border-[#D9D5CA] pb-8 md:flex-row md:items-end">
            <div>
              <p className="text-[9px] font-semibold tracking-[.24em] text-[#C5A66A]">PRESTIGE CROWN / INVENTORY ASSETS</p>
              <h1 className="mt-3 text-[clamp(1.8rem,4vw,3.1rem)] font-light tracking-[-.05em]">3D Model Library</h1>
              <p className="mt-3 max-w-2xl text-xs leading-6 text-[#626B70]">
                Preview the GLB models linked to your vehicle inventory. Upload or replace a model from the vehicle editor. Vehicles without a 3D asset continue to use their photo gallery. For live configuration previews, name GLB materials clearly: Body/Paint/Exterior, Wheel/Rim, and Interior/Seat/Dashboard/Trim. The configurator recolours matching materials; it does not replace wheel geometry. GLB uploads are limited to 25 MB.
              </p>
            </div>
            <Link href="/admin/inventory/new" className="pc-button-motion inline-flex min-h-11 items-center justify-center bg-[#101416] px-5 text-[9px] font-semibold tracking-[.15em] text-white transition hover:bg-[#C5A66A]">
              ADD VEHICLE + GLB
            </Link>
          </div>

          <div className="mt-8 flex items-center justify-between border border-[#D9D5CA] bg-white px-5 py-4">
            <span className="text-[9px] font-semibold tracking-[.18em] text-[#626B70]">ASSIGNED 3D MODELS</span>
            <span className="text-2xl font-light tabular-nums">{models.length}</span>
          </div>

          {error ? (
            <div className="mt-8 border border-red-200 bg-red-50 p-5 text-sm text-red-700">
              Unable to load the model library: {error.message}
            </div>
          ) : models.length === 0 ? (
            <div className="mt-8 border border-dashed border-[#A8B0B2] bg-white px-6 py-16 text-center">
              <p className="text-[9px] tracking-[.2em] text-[#C5A66A]">NO GLB MODELS YET</p>
              <h2 className="mt-4 text-2xl font-light">Your 3D collection starts here.</h2>
              <p className="mx-auto mt-3 max-w-lg text-xs leading-6 text-[#626B70]">
                Upload an optional GLB model when adding or editing a vehicle. It will appear here for preview and management.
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
                    <p className="mt-2 text-[8px] text-[#626B70]">Copy this URL to reuse the same GLB on another vehicle.</p>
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
      </section>
    </main>
  );
}
