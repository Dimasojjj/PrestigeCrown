
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { createSupabaseServer } from "../../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const IDENTITY_BUCKET = "auction-identity-documents";
const SELFIE_BUCKET = "auction-selfie-documents";

type UploadedPath = {
  bucket: string;
  path: string;
};

const allowedIdentityTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

const allowedSelfieTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

function validDateOfBirth(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);

  const birthDate = new Date(Date.UTC(year, month - 1, day));

  // Pastikan tanggal benar-benar valid.
  if (
    birthDate.getUTCFullYear() !== year ||
    birthDate.getUTCMonth() !== month - 1 ||
    birthDate.getUTCDate() !== day
  ) {
    return false;
  }

  // Gunakan tanggal UTC agar konsisten di server.
  const today = new Date();
  const currentYear = today.getUTCFullYear();
  const currentMonth = today.getUTCMonth() + 1;
  const currentDay = today.getUTCDate();

  let age = currentYear - year;

  if (
    currentMonth < month ||
    (currentMonth === month && currentDay < day)
  ) {
    age--;
  }

  return age >= 18;
}

function getExtension(type: string) {
  const extensions: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "application/pdf": "pdf",
  };

  return extensions[type] ?? "bin";
}

async function validateFileSignature(file: File) {
  const bytes = new Uint8Array(
    await file.slice(0, 12).arrayBuffer()
  );

  if (file.type === "image/jpeg") {
    return (
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff
    );
  }

  if (file.type === "image/png") {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }

  if (file.type === "image/webp") {
    return (
      bytes.length >= 12 &&
      String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
    );
  }

  if (file.type === "application/pdf") {
    return (
      bytes.length >= 5 &&
      String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-"
    );
  }

  return false;
}

async function removeUploadedFiles(
  supabase: ReturnType<typeof createSupabaseServer>,
  paths: UploadedPath[]
) {
  for (const item of paths) {
    try {
      await supabase.storage
        .from(item.bucket)
        .remove([item.path]);
    } catch {
      console.error("Auction verification file cleanup failed.");
    }
  }
}

export async function POST(request: NextRequest) {
  const uploadedPaths: UploadedPath[] = [];

  try {
    // Authenticate customer.
    const supabaseAuth = await createSupabaseAuthServer();

    const {
      data: { user },
      error: authError,
    } = await supabaseAuth.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: "Silakan masuk terlebih dahulu.",
        },
        { status: 401 }
      );
    }

    const supabase = createSupabaseServer();

    // Get customer profile.
    const { data: customer, error: customerError } = await supabase
      .from("customers")
      .select(
        "id, auth_user_id, auction_verified, auction_access_status"
      )
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (customerError || !customer) {
      return NextResponse.json(
        {
          success: false,
          error: "Profil peserta tidak ditemukan.",
        },
        { status: 404 }
      );
    }

    // Suspended participants cannot submit a new verification application.
    if (customer.auction_access_status === "suspended") {
      return NextResponse.json(
        {
          success: false,
          error: "Akses lelang akun Anda sedang ditangguhkan. Silakan hubungi Concierge.",
        },
        { status: 403 }
      );
    }

    // Already approved customers must not register again.
    if (
      customer.auction_verified === true ||
      customer.auction_access_status === "approved"
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Akun Anda sudah terverifikasi sebagai peserta lelang.",
        },
        { status: 409 }
      );
    }

    const formData = await request.formData();

    const legalName = String(
      formData.get("legalName") ?? ""
    ).trim();

    const dateOfBirth = String(
      formData.get("dateOfBirth") ?? ""
    );

    const address = String(
      formData.get("address") ?? ""
    ).trim();

    const identityNumber = String(
      formData.get("identityNumber") ?? ""
    ).replace(/\s/g, "");

    const consent = formData.get("consent") === "true";

    const identityFile = formData.get("identityDocument");
    const selfieFile = formData.get("selfieDocument");

  // Validate personal information.
if (legalName.length < 3 || legalName.length > 150) {
  return NextResponse.json(
    {
      success: false,
      error: "Nama lengkap harus terdiri dari 3–150 karakter.",
    },
    { status: 400 }
  );
}

if (address.length < 10 || address.length > 1000) {
  return NextResponse.json(
    {
      success: false,
      error: "Alamat harus terdiri dari 10–1000 karakter.",
    },
    { status: 400 }
  );
}

if (!/^\d{16}$/.test(identityNumber)) {
  return NextResponse.json(
    {
      success: false,
      error: "Nomor identitas harus terdiri dari tepat 16 digit angka.",
    },
    { status: 400 }
  );
}

    if (!validDateOfBirth(dateOfBirth)) {
      return NextResponse.json(
        {
          success: false,
          error: "Peserta harus berusia minimal 18 tahun.",
        },
        { status: 400 }
      );
    }

    if (!consent) {
      return NextResponse.json(
        {
          success: false,
          error: "Persetujuan pemrosesan data wajib diberikan.",
        },
        { status: 400 }
      );
    }

    // Validate uploaded files.
    if (
      !(identityFile instanceof File) ||
      !(selfieFile instanceof File)
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Dokumen identitas dan swafoto wajib disertakan.",
        },
        { status: 400 }
      );
    }

    if (
      identityFile.size <= 0 ||
      identityFile.size > MAX_FILE_SIZE ||
      !allowedIdentityTypes.includes(identityFile.type)
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Dokumen identitas harus JPG, PNG, WEBP, atau PDF maksimal 5 MB.",
        },
        { status: 400 }
      );
    }

    if (
      selfieFile.size <= 0 ||
      selfieFile.size > MAX_FILE_SIZE ||
      !allowedSelfieTypes.includes(selfieFile.type)
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Swafoto harus JPG, PNG, atau WEBP maksimal 5 MB.",
        },
        { status: 400 }
      );
    }

    const identitySignatureValid =
      await validateFileSignature(identityFile);

    const selfieSignatureValid =
      await validateFileSignature(selfieFile);

    if (!identitySignatureValid || !selfieSignatureValid) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Isi file tidak sesuai dengan format dokumen yang dipilih.",
        },
        { status: 400 }
      );
    }

    // Find an existing application.
    const { data: existing, error: existingError } = await supabase
      .from("auction_verification_submissions")
      .select(
        "id, status, identity_document_path, selfie_document_path"
      )
      .eq("customer_id", customer.id)
      .in("status", ["pending", "needs_revision"])
      .maybeSingle();

    if (existingError) {
      throw existingError;
    }

    // A pending application cannot be submitted again.
    if (existing?.status === "pending") {
      return NextResponse.json(
        {
          success: false,
          error:
            "Pengajuan Anda sedang diperiksa oleh administrator.",
        },
        { status: 409 }
      );
    }

    // Reuse the existing submission when admin requests revision.
    const submissionId = existing?.id ?? randomUUID();

    // Use unique paths so old files remain available until
    // the replacement has been saved successfully.
    const uploadVersion = randomUUID();

    const identityPath =
      `${customer.id}/${submissionId}/${uploadVersion}/identity.${getExtension(identityFile.type)}`;

    const selfiePath =
      `${customer.id}/${submissionId}/${uploadVersion}/selfie.${getExtension(selfieFile.type)}`;

    // Upload identity document.
    const { error: identityUploadError } = await supabase.storage
      .from(IDENTITY_BUCKET)
      .upload(identityPath, identityFile, {
        contentType: identityFile.type,
        upsert: false,
      });

    if (identityUploadError) {
      throw identityUploadError;
    }

    uploadedPaths.push({
      bucket: IDENTITY_BUCKET,
      path: identityPath,
    });

    // Upload selfie.
    const { error: selfieUploadError } = await supabase.storage
      .from(SELFIE_BUCKET)
      .upload(selfiePath, selfieFile, {
        contentType: selfieFile.type,
        upsert: false,
      });

    if (selfieUploadError) {
      throw selfieUploadError;
    }

    uploadedPaths.push({
      bucket: SELFIE_BUCKET,
      path: selfiePath,
    });

    const now = new Date().toISOString();

    const submissionData = {
      customer_id: customer.id,
      legal_name: legalName,
      date_of_birth: dateOfBirth,
      address,
      identity_number_last4: identityNumber.slice(-4),
      identity_document_path: identityPath,
      selfie_document_path: selfiePath,
      consent_given: true,
      consent_at: now,
      status: "pending",
      admin_note: null,
      reviewed_by: null,
      reviewed_at: null,
      updated_at: now,
    };

    let databaseError;

    if (existing?.status === "needs_revision") {
      const { error } = await supabase
        .from("auction_verification_submissions")
        .update(submissionData)
        .eq("id", existing.id)
        .eq("customer_id", customer.id)
        .eq("status", "needs_revision");

      databaseError = error;
    } else {
      const { error } = await supabase
        .from("auction_verification_submissions")
        .insert({
          id: submissionId,
          ...submissionData,
        });

      databaseError = error;
    }

    if (databaseError) {
      throw databaseError;
    }

    // The new submission is saved. Old documents can now be removed.
    if (existing?.status === "needs_revision") {
      const oldPaths: UploadedPath[] = [
        {
          bucket: IDENTITY_BUCKET,
          path: existing.identity_document_path,
        },
        {
          bucket: SELFIE_BUCKET,
          path: existing.selfie_document_path,
        },
      ];

      await removeUploadedFiles(supabase, oldPaths);
    }

    return NextResponse.json({
      success: true,
      message: existing
        ? "Dokumen revisi berhasil dikirim. Pengajuan Anda sedang diperiksa kembali."
        : "Pengajuan verifikasi berhasil dikirim.",
      submissionId,
    });
  } catch (error) {
    const supabase = createSupabaseServer();

    if (uploadedPaths.length > 0) {
      await removeUploadedFiles(supabase, uploadedPaths);
    }

    console.error(
      "Auction verification submission error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error:
          "Pengajuan verifikasi gagal diproses. Silakan coba kembali.",
      },
      { status: 500 }
    );
  }
}
