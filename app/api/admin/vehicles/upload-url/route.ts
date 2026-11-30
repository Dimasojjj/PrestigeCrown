import { NextResponse } from "next/server";
import { createSupabaseServer } from "../../../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../../../lib/supabase/auth-server";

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

export async function POST(request: Request) {
  const auth = await verifyAdmin();

  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, message: "Akses ditolak." },
      { status: auth.status }
    );
  }

  try {
    const body = await request.json();
    const kind = body.kind === "model" ? "model" : body.kind === "image" ? "image" : null;
    const fileName = typeof body.fileName === "string" ? body.fileName : "";
    const fileType = typeof body.fileType === "string" ? body.fileType : "";
    const fileSize = Number(body.fileSize);

    if (!kind || !fileName || !Number.isFinite(fileSize) || fileSize <= 0) {
      return NextResponse.json(
        { success: false, message: "Informasi file tidak valid." },
        { status: 400 }
      );
    }

    let bucket: "vehicle-images" | "vehicle-models";
    let extension: string;
    let contentType: string;

    if (kind === "image") {
      const imageTypes: Record<string, { extension: string; contentType: string }> = {
        "image/jpeg": { extension: "jpg", contentType: "image/jpeg" },
        "image/png": { extension: "png", contentType: "image/png" },
        "image/webp": { extension: "webp", contentType: "image/webp" },
      };
      const imageType = imageTypes[fileType];

      if (!imageType || fileSize > 5 * 1024 * 1024) {
        return NextResponse.json(
          { success: false, message: "Foto harus JPG, PNG, atau WEBP dan maksimal 5 MB." },
          { status: 400 }
        );
      }

      bucket = "vehicle-images";
      extension = imageType.extension;
      contentType = imageType.contentType;
    } else {
      const isGlb = fileName.toLowerCase().endsWith(".glb");
      const isSupportedType = !fileType ||
        ["model/gltf-binary", "application/octet-stream"].includes(fileType);

      if (!isGlb || !isSupportedType || fileSize > 25 * 1024 * 1024) {
        return NextResponse.json(
          { success: false, message: "Model harus berupa file GLB dengan ukuran maksimal 25 MB." },
          { status: 400 }
        );
      }

      bucket = "vehicle-models";
      extension = "glb";
      contentType = fileType || "model/gltf-binary";
    }

    const path = `admin-uploads/${auth.user.id}/${crypto.randomUUID()}.${extension}`;
    const supabase = createSupabaseServer();
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUploadUrl(path);

    if (error || !data?.token) {
      throw new Error(error?.message || "Gagal menyiapkan unggahan file.");
    }

    return NextResponse.json({
      success: true,
      bucket,
      path: data.path,
      token: data.token,
      contentType,
    });
  } catch (error) {
    console.error("Vehicle upload signing error:", error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : "Gagal menyiapkan unggahan file.",
      },
      { status: 500 }
    );
  }
}
