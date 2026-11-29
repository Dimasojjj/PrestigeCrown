import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createSupabaseServer } from "../../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";

const UUID_DATE = /^\d{4}-\d{2}-\d{2}$/;
const SIXTEEN_DIGITS = /^\d{16}$/;
const BUCKET = "auction-participant-documents";
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ID_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
const PROFILE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function textValue(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function validParticipantFile(file: FormDataEntryValue | null, allowed: Set<string>): file is File {
  return (
    typeof File !== "undefined" &&
    file instanceof File &&
    file.size > 0 &&
    file.size <= MAX_FILE_SIZE &&
    allowed.has(file.type) &&
    file.name.toLowerCase().startsWith("participant-")
  );
}

export async function POST(request: NextRequest) {
  let uploadedPaths: string[] = [];

  try {
    const authSupabase = await createSupabaseAuthServer();
    const { data: { user }, error: authError } = await authSupabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ success: false, error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }

    const form = await request.formData();
    const displayName = textValue(form.get("displayName"));
    const legalName = textValue(form.get("legalName"));
    const dateOfBirth = textValue(form.get("dateOfBirth"));
    const address = textValue(form.get("address"));
    const identityReference = textValue(form.get("identityReference"));
    const consent = textValue(form.get("consent")) === "true";
    const identityDocument = form.get("identityDocument");
    const profileDocument = form.get("profileDocument");

    if (displayName.length < 2 || displayName.length > 40) {
      return NextResponse.json({ success: false, error: "Nama tampilan harus terdiri dari 2–40 karakter." }, { status: 400 });
    }
    if (legalName.length < 2 || legalName.length > 80) {
      return NextResponse.json({ success: false, error: "Nama peserta harus terdiri dari 2–80 karakter." }, { status: 400 });
    }
    if (!UUID_DATE.test(dateOfBirth) || Number.isNaN(Date.parse(dateOfBirth))) {
      return NextResponse.json({ success: false, error: "Tanggal lahir tidak valid." }, { status: 400 });
    }
    if (address.length < 5 || address.length > 200) {
      return NextResponse.json({ success: false, error: "Alamat harus terdiri dari 5–200 karakter." }, { status: 400 });
    }
    if (!SIXTEEN_DIGITS.test(identityReference)) {
      return NextResponse.json({ success: false, error: "Nomor referensi peserta harus tepat 16 digit." }, { status: 400 });
    }
    if (!consent) {
      return NextResponse.json({ success: false, error: "Persetujuan wajib diberikan." }, { status: 400 });
    }
    if (!validParticipantFile(identityDocument, ID_TYPES) || !validParticipantFile(profileDocument, PROFILE_TYPES)) {
      return NextResponse.json({ success: false, error: "Unggah dua berkas dengan nama diawali participant-, format yang didukung, dan ukuran maksimal 5 MB." }, { status: 400 });
    }

    const db = createSupabaseServer();
    const folder = user.id;
    const submissionKey = randomUUID();
    const identityExt = identityDocument.name.split(".").pop()?.toLowerCase() || "bin";
    const profileExt = profileDocument.name.split(".").pop()?.toLowerCase() || "bin";
    const identityPath = `${folder}/${submissionKey}/identity.${identityExt}`;
    const profilePath = `${folder}/${submissionKey}/profile.${profileExt}`;

    const identityUpload = await db.storage.from(BUCKET).upload(identityPath, identityDocument, {
      contentType: identityDocument.type,
      upsert: false,
    });
    if (identityUpload.error) throw new Error("Dokumen identitas gagal diunggah. Periksa konfigurasi penyimpanan.");
    uploadedPaths.push(identityPath);

    const profileUpload = await db.storage.from(BUCKET).upload(profilePath, profileDocument, {
      contentType: profileDocument.type,
      upsert: false,
    });
    if (profileUpload.error) throw new Error("Foto profil gagal diunggah. Silakan coba kembali.");
    uploadedPaths.push(profilePath);

    const { data: submissionId, error } = await db.rpc("submit_auction_participant_registration_v2", {
      p_auth_user_id: user.id,
      p_display_name: displayName,
      p_legal_name: legalName,
      p_date_of_birth: dateOfBirth,
      p_address: address,
      p_identity_number_reference: identityReference,
      p_identity_document_path: identityPath,
      p_profile_document_path: profilePath,
      p_consent: true,
    });

    if (error) {
      console.error("Auction participant registration RPC:", error);
      await db.storage.from(BUCKET).remove(uploadedPaths);
      uploadedPaths = [];
      if (error.code === "P0002") return NextResponse.json({ success: false, error: "Profil peserta tidak ditemukan." }, { status: 404 });
      if (error.code === "55000") return NextResponse.json({ success: false, error: "Pengajuan sedang diperiksa, akses ditangguhkan, atau akun sudah disetujui. Muat ulang halaman untuk melihat status terbaru." }, { status: 409 });
      if (error.code === "22023" || error.code === "23514") return NextResponse.json({ success: false, error: "Data pendaftaran tidak valid." }, { status: 400 });
      throw new Error("Pengajuan gagal diproses. Silakan coba kembali.");
    }

    uploadedPaths = [];
    return NextResponse.json(
      { success: true, message: "Pendaftaran dan dokumen berhasil dikirim untuk pemeriksaan Admin.", submissionId },
      { headers: { "Cache-Control": "private, no-store, max-age=0" } }
    );
  } catch (error) {
    if (uploadedPaths.length > 0) {
      const db = createSupabaseServer();
      await db.storage.from(BUCKET).remove(uploadedPaths);
    }
    console.error("Auction verification submission error:", error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Pengajuan gagal diproses. Silakan coba kembali." },
      { status: 500 }
    );
  }
}
