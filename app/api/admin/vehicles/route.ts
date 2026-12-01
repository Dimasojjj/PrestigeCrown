
import { NextResponse } from "next/server";
import { createSupabaseServer } from "../../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";

const allowedStatuses = [
  "draft",
  "published",
  "unpublished",
  "reserved",
  "sold",
  "coming_soon",
] as const;

const allowedConditions = ["New", "Pre-Owned"] as const;

const allowedImageTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_MODEL_SIZE = 25 * 1024 * 1024;

const imageColumns = [
  "image",
  "image_2",
  "image_3",
  "image_4",
] as const;

type VehicleStatus = (typeof allowedStatuses)[number];

async function verifyAdmin() {
  const authSupabase = await createSupabaseAuthServer();

  const {
    data: { user },
    error,
  } = await authSupabase.auth.getUser();

  if (error || !user) {
    return { authorized: false as const, status: 401 };
  }

  const adminEmails = (process.env.ADMIN_EMAIL || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  const isAdmin =
    !!user.email &&
    adminEmails.includes(user.email.toLowerCase());

  if (!isAdmin) {
    return { authorized: false as const, status: 403 };
  }

  return { authorized: true as const, user };
}

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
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

function getExtension(file: File) {
  switch (file.type) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    default:
      return null;
  }
}

function isValidId(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    id
  );
}

function getStoragePath(url: string | null) {
  if (!url) return null;

  try {
    const parsed = new URL(url);
    const marker = "/storage/v1/object/public/vehicle-images/";

    if (!parsed.pathname.includes(marker)) {
      return null;
    }

    const path = parsed.pathname.split(marker)[1];

    return path ? decodeURIComponent(path) : null;
  } catch {
    return null;
  }
}

function validateImage(file: File) {
  if (!allowedImageTypes.includes(file.type)) {
    return "Format foto harus JPG, PNG, atau WEBP.";
  }

  if (file.size > MAX_IMAGE_SIZE) {
    return "Ukuran setiap foto maksimal 5 MB.";
  }

  return null;
}

function validateModel(file: File) {
  if (!file.name.toLowerCase().endsWith(".glb")) {
    return "Model kendaraan harus menggunakan format GLB.";
  }

  if (file.size > MAX_MODEL_SIZE) {
    return "Ukuran model 3D maksimal 25 MB.";
  }

  if (
    file.type &&
    !["model/gltf-binary", "application/octet-stream"].includes(file.type)
  ) {
    return "Tipe file model 3D tidak didukung.";
  }

  return null;
}

function getModelStoragePath(url: string | null) {
  if (!url) return null;

  try {
    const parsed = new URL(url);
    const marker = "/storage/v1/object/public/vehicle-models/";

    if (!parsed.pathname.includes(marker)) return null;

    const path = parsed.pathname.split(marker)[1];
    return path ? decodeURIComponent(path) : null;
  } catch {
    return null;
  }
}

function validateModelUrl(value: string) {
  if (!value) return null;

  try {
    const parsed = new URL(value);
    if (
      parsed.protocol !== "https:" ||
      !parsed.pathname.includes("/storage/v1/object/public/vehicle-models/") ||
      !parsed.pathname.toLowerCase().endsWith(".glb")
    ) {
      return "Pilih URL GLB dari 3D Model Library.";
    }
    return null;
  } catch {
    return "URL model 3D tidak valid.";
  }
}

function validateVehicleData(data: {
  name: string;
  brand: string;
  category: string;
  yearText: string;
  priceText: string;
  condition: string;
  status: string;
  description: string;
}) {
  const year = Number(data.yearText);
  const price = Number(data.priceText);

  if (
    !data.name ||
    !data.brand ||
    !data.category ||
    !data.yearText ||
    !data.priceText
  ) {
    return {
      error: "Lengkapi nama, brand, kategori, tahun, dan harga.",
    };
  }

  if (data.name.length > 120 || data.brand.length > 80) {
    return {
      error: "Nama atau brand terlalu panjang.",
    };
  }

  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    return { error: "Tahun kendaraan tidak valid." };
  }

  if (!Number.isSafeInteger(price) || price < 0) {
    return { error: "Harga kendaraan tidak valid." };
  }

  if (
    !allowedConditions.includes(
      data.condition as (typeof allowedConditions)[number]
    )
  ) {
    return { error: "Kondisi kendaraan tidak valid." };
  }

  if (
    !allowedStatuses.includes(
      data.status as (typeof allowedStatuses)[number]
    )
  ) {
    return { error: "Status kendaraan tidak valid." };
  }

  if (data.description.length > 5000) {
    return { error: "Deskripsi terlalu panjang." };
  }

  return {
    error: null,
    year,
    price,
  };
}

// =====================================================
// CREATE VEHICLE
// =====================================================

export async function POST(request: Request) {
  const auth = await verifyAdmin();

  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, message: "Akses ditolak." },
      { status: auth.status }
    );
  }

  const uploadedPaths: string[] = [];
  const uploadedModelPaths: string[] = [];

  try {
    const formData = await request.formData();

    const name = getText(formData, "name");
    const brand = getText(formData, "brand");
    const category = getText(formData, "category");
    const yearText = getText(formData, "year");
    const priceText = getText(formData, "price");
    const power = getText(formData, "power");
    const condition = getText(formData, "condition");
    const mileage = getText(formData, "mileage");
    const transmission = getText(formData, "transmission");
    const exteriorColor = getText(formData, "exterior_color");
    const wheelDesign = getText(formData, "wheel_design");
    const interiorTrim = getText(formData, "interior_trim");
    const description = getText(formData, "description");
    const status = getText(formData, "status");
    const isSelected = formData.get("is_selected") === "true";
    const modelFileValue = formData.get("model_3d");
    const modelFile =
      modelFileValue instanceof File && modelFileValue.size > 0
        ? modelFileValue
        : null;
    const modelUrlText = getText(formData, "model_3d_url");

    const validation = validateVehicleData({
      name,
      brand,
      category,
      yearText,
      priceText,
      condition,
      status,
      description,
    });

    if (validation.error) {
      return NextResponse.json(
        { success: false, message: validation.error },
        { status: 400 }
      );
    }

    const imageFiles: (File | null)[] = [1, 2, 3, 4].map(
      (number) => {
        const value = formData.get(`image_${number}`);

        return value instanceof File && value.size > 0
          ? value
          : null;
      }
    );

    if (status !== "draft" && !imageFiles[0]) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Foto utama wajib diunggah sebelum kendaraan dipublikasikan.",
        },
        { status: 400 }
      );
    }

    for (const file of imageFiles) {
      if (!file) continue;

      const error = validateImage(file);

      if (error) {
        return NextResponse.json(
          { success: false, message: error },
          { status: 400 }
        );
      }
    }

    if (modelFile) {
      const modelError = validateModel(modelFile);
      if (modelError) {
        return NextResponse.json(
          { success: false, message: modelError },
          { status: 400 }
        );
      }
    }

    const modelUrlError = modelFile ? null : validateModelUrl(modelUrlText);
    if (modelUrlError) {
      return NextResponse.json(
        { success: false, message: modelUrlError },
        { status: 400 }
      );
    }

    const supabase = createSupabaseServer();
    const slug = createSlug(name);

    let model3dUrl: string | null = modelUrlText || null;
    let model3dFileName: string | null = modelUrlText ? "Linked GLB model" : null;

    if (modelFile) {
      const modelPath = `${slug}/model-${crypto.randomUUID()}.glb`;
      const { error: modelUploadError } = await supabase.storage
        .from("vehicle-models")
        .upload(modelPath, modelFile, {
          contentType: "model/gltf-binary",
          upsert: false,
        });

      if (modelUploadError) {
        throw new Error(`Gagal mengunggah model 3D: ${modelUploadError.message}`);
      }

      uploadedModelPaths.push(modelPath);
      model3dUrl = supabase.storage
        .from("vehicle-models")
        .getPublicUrl(modelPath).data.publicUrl;
      model3dFileName = modelFile.name;
    }

    const imageUrls: (string | null)[] = [
      null,
      null,
      null,
      null,
    ];

    for (let index = 0; index < imageFiles.length; index++) {
      const file = imageFiles[index];

      if (!file) continue;

      const extension = getExtension(file);

      if (!extension) {
        throw new Error("Format foto tidak didukung.");
      }

      const path = `${slug}/${index + 1}-${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("vehicle-images")
        .upload(path, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        throw new Error(
          `Gagal mengunggah foto ${index + 1}: ${uploadError.message}`
        );
      }

      uploadedPaths.push(path);

      const { data } = supabase.storage
        .from("vehicle-images")
        .getPublicUrl(path);

      imageUrls[index] = data.publicUrl;
    }

    const { data: vehicle, error: insertError } = await supabase
      .from("vehicles")
      .insert({
        slug,
        name,
        brand,
        category,
        year: validation.year,
        price: validation.price,
        power: power || null,
        condition,
        mileage: mileage || null,
        transmission: transmission || null,
        exterior_color: exteriorColor || null,
        wheel_design: wheelDesign || null,
        interior_trim: interiorTrim || null,
        model_3d_url: model3dUrl,
        model_3d_file_name: model3dFileName,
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

    if (insertError) {
      throw new Error(
        `Gagal menyimpan kendaraan: ${insertError.message}`
      );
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
      await supabase
        .from("vehicles")
        .delete()
        .eq("id", vehicle.id);

      throw new Error(
        `Riwayat status gagal dicatat: ${historyError.message}`
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Kendaraan berhasil ditambahkan ke Inventory.",
        data: vehicle,
      },
      { status: 201 }
    );
  } catch (error) {
    if (uploadedPaths.length > 0) {
      try {
        const supabase = createSupabaseServer();

        await supabase.storage
          .from("vehicle-images")
          .remove(uploadedPaths);
      } catch {
        // Pertahankan error utama.
      }
    }

    if (uploadedModelPaths.length > 0) {
      try {
        const supabase = createSupabaseServer();
        await supabase.storage.from("vehicle-models").remove(uploadedModelPaths);
      } catch {
        // Pertahankan error utama.
      }
    }

    console.error("Create vehicle error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat menyimpan kendaraan.",
      },
      { status: 500 }
    );
  }
}

// =====================================================
// UPDATE VEHICLE
// =====================================================

export async function PATCH(request: Request) {
  const auth = await verifyAdmin();

  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, message: "Akses ditolak." },
      { status: auth.status }
    );
  }

  const uploadedPaths: string[] = [];
  const uploadedModelPaths: string[] = [];

  try {
    const formData = await request.formData();

    const id = getText(formData, "id");

    if (!isValidId(id)) {
      return NextResponse.json(
        { success: false, message: "ID kendaraan tidak valid." },
        { status: 400 }
      );
    }

    const name = getText(formData, "name");
    const brand = getText(formData, "brand");
    const category = getText(formData, "category");
    const yearText = getText(formData, "year");
    const priceText = getText(formData, "price");
    const power = getText(formData, "power");
    const condition = getText(formData, "condition");
    const mileage = getText(formData, "mileage");
    const transmission = getText(formData, "transmission");
    const exteriorColor = getText(formData, "exterior_color");
    const wheelDesign = getText(formData, "wheel_design");
    const interiorTrim = getText(formData, "interior_trim");
    const description = getText(formData, "description");
    const status = getText(formData, "status");
    const isSelected = formData.get("is_selected") === "true";
    const modelFileValue = formData.get("model_3d");
    const modelFile =
      modelFileValue instanceof File && modelFileValue.size > 0
        ? modelFileValue
        : null;
    const modelUrlText = getText(formData, "model_3d_url");

    const validation = validateVehicleData({
      name,
      brand,
      category,
      yearText,
      priceText,
      condition,
      status,
      description,
    });

    if (validation.error) {
      return NextResponse.json(
        { success: false, message: validation.error },
        { status: 400 }
      );
    }

    const supabase = createSupabaseServer();

    const { data: existing, error: fetchError } = await supabase
      .from("vehicles")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (fetchError) {
      throw new Error(
        `Gagal mengambil data kendaraan: ${fetchError.message}`
      );
    }

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Kendaraan tidak ditemukan." },
        { status: 404 }
      );
    }

    const oldModelUrl =
      typeof existing.model_3d_url === "string" ? existing.model_3d_url : null;
    let model3dUrl = modelUrlText || oldModelUrl;
    let model3dFileName =
      modelUrlText && modelUrlText !== oldModelUrl
        ? "Linked GLB model"
        : typeof existing.model_3d_file_name === "string"
          ? existing.model_3d_file_name
          : null;
    const replacedModelUrls: string[] = [];



    const oldImages = imageColumns.map(
      (column) => existing[column] as string | null
    );

    const newImages = [...oldImages];
    const replacedOldPaths: string[] = [];

    const imageFiles: (File | null)[] = [1, 2, 3, 4].map(
      (number) => {
        const value = formData.get(`image_${number}`);

        return value instanceof File && value.size > 0
          ? value
          : null;
      }
    );

    for (const file of imageFiles) {
      if (!file) continue;

      const error = validateImage(file);

      if (error) {
        return NextResponse.json(
          { success: false, message: error },
          { status: 400 }
        );
      }
    }

    if (modelFile) {
      const modelError = validateModel(modelFile);
      if (modelError) {
        return NextResponse.json(
          { success: false, message: modelError },
          { status: 400 }
        );
      }
    }

    const modelUrlError = modelFile ? null : validateModelUrl(modelUrlText);
    if (modelUrlError) {
      return NextResponse.json(
        { success: false, message: modelUrlError },
        { status: 400 }
      );
    }

    if (modelFile) {
      const modelPath = `${existing.slug}/model-${crypto.randomUUID()}.glb`;
      const { error: modelUploadError } = await supabase.storage
        .from("vehicle-models")
        .upload(modelPath, modelFile, {
          contentType: "model/gltf-binary",
          upsert: false,
        });

      if (modelUploadError) {
        throw new Error(`Gagal mengunggah model 3D: ${modelUploadError.message}`);
      }

      uploadedModelPaths.push(modelPath);
      model3dUrl = supabase.storage
        .from("vehicle-models")
        .getPublicUrl(modelPath).data.publicUrl;
      model3dFileName = modelFile.name;

      if (oldModelUrl) replacedModelUrls.push(oldModelUrl);
    }

    if (!modelFile && modelUrlText && modelUrlText !== oldModelUrl && oldModelUrl) {
      replacedModelUrls.push(oldModelUrl);
    }



    for (let index = 0; index < imageFiles.length; index++) {
      const file = imageFiles[index];

      if (!file) continue;

      const extension = getExtension(file);

      if (!extension) {
        throw new Error("Format foto tidak didukung.");
      }

      const path = `${existing.slug}/${index + 1}-${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("vehicle-images")
        .upload(path, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        throw new Error(
          `Gagal mengganti foto ${index + 1}: ${uploadError.message}`
        );
      }

      uploadedPaths.push(path);

      const { data } = supabase.storage
        .from("vehicle-images")
        .getPublicUrl(path);

      newImages[index] = data.publicUrl;

      const oldPath = getStoragePath(oldImages[index]);

      if (oldPath) {
        replacedOldPaths.push(oldPath);
      }
    }

    if (status !== "draft" && !newImages[0]) {
      throw new Error(
        "Foto utama wajib tersedia untuk status selain Draft."
      );
    }

    const updateData = {
      name,
      brand,
      category,
      year: validation.year,
      price: validation.price,
      power: power || null,
      condition,
      mileage: mileage || null,
      transmission: transmission || null,
      exterior_color: exteriorColor || null,
      wheel_design: wheelDesign || null,
      interior_trim: interiorTrim || null,
      model_3d_url: model3dUrl,
      model_3d_file_name: model3dFileName,
      description: description || null,
      status,
      is_selected: isSelected,
      image: newImages[0],
      image_2: newImages[1],
      image_3: newImages[2],
      image_4: newImages[3],
      updated_at: new Date().toISOString(),
    };

    const { data: updated, error: updateError } = await supabase
      .from("vehicles")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (updateError) {
      throw new Error(
        `Gagal memperbarui kendaraan: ${updateError.message}`
      );
    }

    const oldStatus = existing.status as VehicleStatus;
    const newStatus = status as VehicleStatus;

    if (oldStatus !== newStatus) {
      const { error: historyError } = await supabase
        .from("vehicle_status_history")
        .insert({
          vehicle_id: id,
          old_status: oldStatus,
          new_status: newStatus,
          changed_by: auth.user.id,
          note: "Status kendaraan diperbarui melalui Inventory.",
        });

      if (historyError) {
        // Kembalikan data kendaraan jika riwayat gagal dicatat.
        const { error: rollbackError } = await supabase
          .from("vehicles")
          .update({
            name: existing.name,
            brand: existing.brand,
            category: existing.category,
            year: existing.year,
            price: existing.price,
            power: existing.power,
            condition: existing.condition,
            mileage: existing.mileage,
            transmission: existing.transmission,
            exterior_color: existing.exterior_color,
            wheel_design: existing.wheel_design,
            interior_trim: existing.interior_trim,
            model_3d_url: existing.model_3d_url,
            model_3d_file_name: existing.model_3d_file_name,
            description: existing.description,
            status: existing.status,
            is_selected: existing.is_selected,
            image: existing.image,
            image_2: existing.image_2,
            image_3: existing.image_3,
            image_4: existing.image_4,
            updated_at: existing.updated_at,
          })
          .eq("id", id);

        if (rollbackError) {
          console.error("Vehicle rollback error:", rollbackError);
        }

        throw new Error(
          `Riwayat perubahan status gagal dicatat: ${historyError.message}`
        );
      }
    }

    // Hapus foto lama hanya setelah data baru berhasil disimpan.
    if (replacedOldPaths.length > 0) {
      const { error: cleanupError } = await supabase.storage
        .from("vehicle-images")
        .remove(replacedOldPaths);

      if (cleanupError) {
        console.error("Old vehicle image cleanup error:", cleanupError);
      }
    }

    for (const oldModelUrl of new Set(replacedModelUrls)) {
      const { count: remainingModelReferences, error: referenceError } = await supabase
        .from("vehicles")
        .select("id", { count: "exact", head: true })
        .eq("model_3d_url", oldModelUrl);

      if (referenceError) {
        console.error("Model reference check error:", referenceError);
        continue;
      }

      const oldModelPath = getModelStoragePath(oldModelUrl);
      if (remainingModelReferences === 0 && oldModelPath) {
        const { error: modelCleanupError } = await supabase.storage
          .from("vehicle-models")
          .remove([oldModelPath]);

        if (modelCleanupError) {
          console.error("Old vehicle model cleanup error:", modelCleanupError);
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: "Kendaraan berhasil diperbarui.",
      data: updated,
    });
  } catch (error) {
    if (uploadedPaths.length > 0) {
      try {
        const supabase = createSupabaseServer();

        await supabase.storage
          .from("vehicle-images")
          .remove(uploadedPaths);
      } catch {
        // Pertahankan error utama.
      }
    }

    if (uploadedModelPaths.length > 0) {
      try {
        const supabase = createSupabaseServer();
        await supabase.storage.from("vehicle-models").remove(uploadedModelPaths);
      } catch {
        // Pertahankan error utama.
      }
    }

    console.error("Update vehicle error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat memperbarui kendaraan.",
      },
      { status: 500 }
    );
  }
}

// =====================================================
// DELETE VEHICLE
// =====================================================

export async function DELETE(request: Request) {
  const auth = await verifyAdmin();

  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, message: "Akses ditolak." },
      { status: auth.status }
    );
  }

  try {
    const body = await request.json();
    const id = typeof body.id === "string" ? body.id.trim() : "";

    if (!isValidId(id)) {
      return NextResponse.json(
        { success: false, message: "ID kendaraan tidak valid." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseServer();

    const { data: existing, error: fetchError } = await supabase
      .from("vehicles")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (fetchError) {
      throw new Error(
        `Gagal mengambil data kendaraan: ${fetchError.message}`
      );
    }

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Kendaraan tidak ditemukan." },
        { status: 404 }
      );
    }

    const imagePaths = imageColumns
      .map((column) =>
        getStoragePath(existing[column] as string | null)
      )
      .filter((path): path is string => Boolean(path));
    const modelPath = getModelStoragePath(
      typeof existing.model_3d_url === "string" ? existing.model_3d_url : null
    );

    const { error: deleteError } = await supabase
      .from("vehicles")
      .delete()
      .eq("id", id);

    if (deleteError) {
      throw new Error(
        `Gagal menghapus kendaraan: ${deleteError.message}`
      );
    }

    if (imagePaths.length > 0) {
      const { error: storageError } = await supabase.storage
        .from("vehicle-images")
        .remove(imagePaths);

      if (storageError) {
        console.error(
          "Vehicle image cleanup error:",
          storageError
        );
      }
    }

    if (modelPath && typeof existing.model_3d_url === "string") {
      const { count: remainingModelReferences, error: referenceError } = await supabase
        .from("vehicles")
        .select("id", { count: "exact", head: true })
        .eq("model_3d_url", existing.model_3d_url);

      if (referenceError) {
        console.error("Model reference check error:", referenceError);
      } else if (remainingModelReferences === 0) {
        const { error: modelStorageError } = await supabase.storage
          .from("vehicle-models")
          .remove([modelPath]);

        if (modelStorageError) {
          console.error("Vehicle model cleanup error:", modelStorageError);
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: "Kendaraan berhasil dihapus dari Inventory.",
    });
  } catch (error) {
    console.error("Delete vehicle error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat menghapus kendaraan.",
      },
      { status: 500 }
    );
  }
}
