import { NextResponse } from "next/server";
import { createSupabaseServer } from "../../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";

async function verifyAdmin() {
  const authSupabase = await createSupabaseAuthServer();
  const { data: { user }, error } = await authSupabase.auth.getUser();
  if (error || !user) return { authorized: false as const, status: 401 };
  const allowed = (process.env.ADMIN_EMAIL || "").split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);
  if (!user.email || !allowed.includes(user.email.toLowerCase())) return { authorized: false as const, status: 403 };
  return { authorized: true as const };
}

export async function GET() {
  const auth = await verifyAdmin();
  if (!auth.authorized) return NextResponse.json({ success: false, message: "Akses ditolak." }, { status: auth.status });

  const supabase = createSupabaseServer();
  const [{ data: selected, error: selectedError }, { data: available, error: availableError }] = await Promise.all([
    supabase.from("selected_collection_vehicles")
      .select("id, vehicle_id, display_order, presentation_mode, vehicles!inner(id, slug, name, brand, year, image, model_3d_url, status)")
      .order("display_order", { ascending: true }),
    supabase.from("vehicles")
      .select("id, slug, name, brand, year, image, model_3d_url, status")
      .eq("status", "published")
      .order("created_at", { ascending: false }),
  ]);

  if (selectedError || availableError) {
    return NextResponse.json({ success: false, message: selectedError?.message || availableError?.message || "Gagal memuat koleksi." }, { status: 500 });
  }

  const selectedIds = new Set((selected || []).map((item) => item.vehicle_id));
  return NextResponse.json({
    success: true,
    data: {
      selected: selected || [],
      available: (available || []).filter((vehicle) => !selectedIds.has(vehicle.id)),
    },
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const auth = await verifyAdmin();
  if (!auth.authorized) return NextResponse.json({ success: false, message: "Akses ditolak." }, { status: auth.status });

  try {
    const body = await request.json();
    const vehicleId = typeof body.vehicleId === "string" ? body.vehicleId : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(vehicleId)) {
      return NextResponse.json({ success: false, message: "Kendaraan tidak valid." }, { status: 400 });
    }

    const supabase = createSupabaseServer();
    const { data: vehicle, error: vehicleError } = await supabase.from("vehicles").select("id, status").eq("id", vehicleId).maybeSingle();
    if (vehicleError || !vehicle || vehicle.status !== "published") {
      return NextResponse.json({ success: false, message: "Hanya kendaraan Published yang dapat dimasukkan." }, { status: 400 });
    }

    const { data: last } = await supabase.from("selected_collection_vehicles").select("display_order").order("display_order", { ascending: false }).limit(1).maybeSingle();
    const { error } = await supabase.from("selected_collection_vehicles").insert({
      vehicle_id: vehicleId,
      display_order: (last?.display_order ?? 0) + 1,
      presentation_mode: "photo",
    });
    if (error) return NextResponse.json({ success: false, message: error.message }, { status: 400 });
    return NextResponse.json({ success: true, message: "Kendaraan ditambahkan ke Selected Collection." });
  } catch {
    return NextResponse.json({ success: false, message: "Permintaan tidak valid." }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const auth = await verifyAdmin();
  if (!auth.authorized) return NextResponse.json({ success: false, message: "Akses ditolak." }, { status: auth.status });

  try {
    const body = await request.json();
    const id = typeof body.id === "string" ? body.id : "";
    const supabase = createSupabaseServer();

    if (body.action === "presentation") {
      const mode = body.presentationMode;
      if (!["photo", "3d"].includes(mode)) return NextResponse.json({ success: false, message: "Mode presentasi tidak valid." }, { status: 400 });
      const { data: item, error: lookupError } = await supabase.from("selected_collection_vehicles").select("id, vehicle_id, vehicles!inner(model_3d_url)").eq("id", id).maybeSingle();
      if (lookupError || !item) return NextResponse.json({ success: false, message: "Item koleksi tidak ditemukan." }, { status: 404 });
      const linkedVehicle = Array.isArray(item.vehicles) ? item.vehicles[0] : item.vehicles;
      if (mode === "3d" && !linkedVehicle?.model_3d_url) return NextResponse.json({ success: false, message: "Kendaraan ini belum memiliki model 3D." }, { status: 400 });
      const { error } = await supabase.from("selected_collection_vehicles").update({ presentation_mode: mode, updated_at: new Date().toISOString() }).eq("id", id);
      if (error) return NextResponse.json({ success: false, message: error.message }, { status: 500 });
      return NextResponse.json({ success: true });
    }

    if (body.action === "move" && ["up", "down"].includes(body.direction)) {
      const { data: items, error } = await supabase.from("selected_collection_vehicles").select("id, display_order").order("display_order", { ascending: true });
      if (error) throw error;
      const index = (items || []).findIndex((item) => item.id === id);
      const targetIndex = body.direction === "up" ? index - 1 : index + 1;
      if (index < 0 || targetIndex < 0 || targetIndex >= (items || []).length) return NextResponse.json({ success: true });
      const current = items![index];
      const target = items![targetIndex];
      const now = new Date().toISOString();
      const first = await supabase.from("selected_collection_vehicles").update({ display_order: target.display_order, updated_at: now }).eq("id", current.id);
      const second = await supabase.from("selected_collection_vehicles").update({ display_order: current.display_order, updated_at: now }).eq("id", target.id);
      if (first.error || second.error) throw first.error || second.error;
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, message: "Aksi tidak dikenali." }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ success: false, message: error instanceof Error ? error.message : "Gagal memperbarui koleksi." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await verifyAdmin();
  if (!auth.authorized) return NextResponse.json({ success: false, message: "Akses ditolak." }, { status: auth.status });
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ success: false, message: "Item koleksi tidak valid." }, { status: 400 });
  }
  const supabase = createSupabaseServer();
  const { error } = await supabase.from("selected_collection_vehicles").delete().eq("id", id);
  if (error) return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  return NextResponse.json({ success: true, message: "Kendaraan dihapus dari Selected Collection. Inventory tetap aman." });
}
