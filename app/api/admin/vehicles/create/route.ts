import { NextResponse } from "next/server";
import { createSupabaseServer } from "../../../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../../../lib/supabase/auth-server";

const allowedStatuses = ["draft", "published", "unpublished", "reserved", "sold", "coming_soon"] as const;
type VehicleStatus = (typeof allowedStatuses)[number];

async function verifyAdmin() {
  const authSupabase = await createSupabaseAuthServer();
  const { data: { user }, error } = await authSupabase.auth.getUser();

  if (error || !user) return { authorized: false as const, status: 401 };

  const adminEmails = (process.env.ADMIN_EMAIL || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!user.email || !adminEmails.includes(user.email.toLowerCase())) {
    return { authorized: false as const, status: 403 };
  }

  return { authorized: true as const, user };
}

function createSlug(value: string) {
  const base = value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);

  return `${base || "vehicle"}-${crypto.randomUUID().slice(0, 8)}`;
}

function validUploadPath(value: unknown, userId: string, kind: "image" | "model") {
  if (typeof value !== "string" || !value.startsWith(`admin-uploads/${userId}/`)) return false;
  if (kind === "model") return /^[a-zA-Z0-9/_-]+\.glb$/.test(value);
  return /^[a-zA-Z0-9/_-]+\.(jpg|png|webp)$/.test(value);
}

export async function POST(request: Request) {
  const auth = await verifyAdmin();

  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, message: "Akses ditolak." },
      { status: auth.status }
    );
  }

  const supabase = createSupabaseServer();
  const uploadedImagePaths: string[] = [];
  let uploadedModelPath: string | null = null;

  try {
    const body = await request.json();

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const brand = typeof body.brand === "string" ? body.brand.trim() : "";
    const category = typeof body.category === "string" ? body.category.trim() : "";
    const year = Number(body.year);
    const price = Number(body.price);
    const status = typeof body.status === "string" ? body.status : "";
    const allowedConditions = ["New", "Pre-Owned"];
    const condition = typeof body.condition === "string" ? body.condition : "Pre-Owned";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const power = typeof body.power === "string" ? body.power.trim() : "";
    const mileage = typeof body.mileage === "string" ? body.mileage.trim() : "";
    const transmission = typeof body.transmission === "string" ? body.transmission.trim() : "";
    const exteriorColor = typeof body.exteriorColor === "string" ? body.exteriorColor.trim() : "";
    const wheelDesign = typeof body.wheelDesign === "string" ? body.wheelDesign.trim() : "";
    const interiorTrim = typeof body.interiorTrim === "string" ? body.interiorTrim.trim() : "";
    const modelFileName = typeof body.modelFileName === "string" ? body.modelFileName : null;
    const isSelected = body.isSelected === true;
    const imagePaths = Array.isArray(body.imagePaths) ? body.imagePaths : [];
    const modelPath = body.modelPath ?? null;

    if (!name || !brand || !category || !Number.isInteger(year) || year < 1900 || year > 2100 ||
      !Number.isSafeInteger(price) || price < 0 || name.length > 120 || brand.length > 80 ||
      description.length > 5000 || !allowedConditions.includes(condition) || !allowedStatuses.includes(status as VehicleStatus)) {
      return NextResponse.json(
        { success: false, message: "Data kendaraan tidak lengkap atau tidak valid." },
        { status: 400 }
      );
    }

    if (imagePaths.length !== 4) {
      return NextResponse.json(
        { success: false, message: "Data galeri foto tidak valid." },
        { status: 400 }
      );
    }

    for (const path of imagePaths) {
      if (path === null) continue;
      if (!validUploadPath(path, auth.user.id, "image")) {
        return NextResponse.json(
          { success: false, message: "Path foto tidak valid." },
          { status: 400 }
        );
      }
      uploadedImagePaths.push(path);
    }

    if (modelPath !== null) {
      if (!validUploadPath(modelPath, auth.user.id, "model")) {
        return NextResponse.json(
          { success: false, message: "Path model 3D tidak valid." },
          { status: 400 }
        );
      }
      uploadedModelPath = modelPath;
    }

    if (status !== "draft" && !imagePaths[0]) {
      return NextResponse.json(
        { success: false, message: "Foto utama wajib tersedia sebelum kendaraan dipublikasikan." },
        { status: 400 }
      );
    }

    const imageUrls: (string | null)[] = imagePaths.map((path: string | null) =>
      path ? supabase.storage.from("vehicle-images").getPublicUrl(path).data.publicUrl : null
    );
    const modelUrl = uploadedModelPath
      ? supabase.storage.from("vehicle-models").getPublicUrl(uploadedModelPath).data.publicUrl
      : null;

    const slug = createSlug(name);
    const { data: vehicle, error: insertError } = await supabase
      .from("vehicles")
      .insert({
        slug,
        name,
        brand,
        category,
        year,
        price,
        power: power || null,
        condition,
        mileage: mileage || null,
        transmission: transmission || null,
        exterior_color: exteriorColor || null,
        wheel_design: wheelDesign || null,
        interior_trim: interiorTrim || null,
        model_3d_url: modelUrl,
        model_3d_file_name: uploadedModelPath ? modelFileName : null,
        description: description || null,
        status,
        is_selected: isSelected,
        image: imageUrls[0],
        image_2: imageUrls[1],
        image_3: imageUrls[2],
        image_4: imageUrls[3],
      })
      .select()
      .single();

    if (insertError || !vehicle) {
      throw new Error(`Gagal menyimpan kendaraan: ${insertError?.message || "Data kendaraan tidak ditemukan setelah disimpan."}`);
    }

    const { error: historyError } = await supabase
      .from("vehicle_status_history")
      .insert({
        vehicle_id: vehicle.id,
        old_status: null,
        new_status: status,
        changed_by: auth.user.id,
        note: "Kendaraan ditambahkan ke Inventory.",
      });

    if (historyError) {
      await supabase.from("vehicles").delete().eq("id", vehicle.id);
      throw new Error(`Riwayat status gagal dicatat: ${historyError.message}`);
    }

    return NextResponse.json({
      success: true,
      message: "Kendaraan berhasil ditambahkan ke Inventory.",
      data: vehicle,
    }, { status: 201 });
  } catch (error) {
    if (uploadedImagePaths.length > 0) {
      await supabase.storage.from("vehicle-images").remove(uploadedImagePaths);
    }
    if (uploadedModelPath) {
      await supabase.storage.from("vehicle-models").remove([uploadedModelPath]);
    }

    console.error("Create vehicle JSON error:", error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : "Terjadi kesalahan saat menyimpan kendaraan.",
      },
      { status: 500 }
    );
  }
}
