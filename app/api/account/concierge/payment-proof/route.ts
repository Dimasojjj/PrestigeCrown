import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createSupabaseAuthServer } from "@/lib/supabase/auth-server";
import { createSupabaseServer } from "@/lib/supabase/server";

export const runtime = "nodejs";

const BUCKET = "vehicle-enquiry-payment-proofs";
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

function matchesFileSignature(type: string, bytes: Uint8Array) {
  if (type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/png") return bytes.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value);
  if (type === "image/webp") return bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  if (type === "application/pdf") return bytes.length >= 5 && String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-";
  return false;
}

export async function POST(request: Request) {
  try {
    const auth = await createSupabaseAuthServer();
    const { data: { user }, error: authError } = await auth.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ success: false, message: "Please sign in first." }, { status: 401 });
    }

    const form = await request.formData();
    const enquiryId = form.get("enquiry_id");
    const paymentType = form.get("payment_type");
    const file = form.get("file");

    if (
      typeof enquiryId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(enquiryId) ||
      (paymentType !== "inspection_fee" && paymentType !== "down_payment") ||
      !(file instanceof File)
    ) {
      return NextResponse.json({ success: false, message: "Invalid upload details." }, { status: 400 });
    }

    const extension = MIME_EXTENSIONS[file.type];
    if (!extension || file.size < 1 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ success: false, message: "Upload a JPG, PNG, WEBP, or PDF file up to 5 MB." }, { status: 400 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!matchesFileSignature(file.type, bytes)) {
      return NextResponse.json({ success: false, message: "The file content does not match its file type." }, { status: 400 });
    }

    const supabase = createSupabaseServer();
    const { data: customer, error: customerError } = await supabase
      .from("customers")
      .select("id")
      .eq("auth_user_id", user.id)
      .maybeSingle();
    if (customerError) throw customerError;
    if (!customer) return NextResponse.json({ success: false, message: "Customer profile not found." }, { status: 404 });

    const { data: enquiry, error: enquiryError } = await supabase
      .from("vehicle_enquiries")
      .select("id, customer_id, enquiry_type, approval_status, inspection_fee_amount, inspection_payment_status, dp_amount, dp_payment_status")
      .eq("id", enquiryId)
      .eq("customer_id", customer.id)
      .maybeSingle();
    if (enquiryError) throw enquiryError;
    if (!enquiry) return NextResponse.json({ success: false, message: "Request not found." }, { status: 404 });

    const isInspection = paymentType === "inspection_fee";
    const validRequestType = isInspection
      ? ["vehicle_inspection", "purchase_intention"].includes(enquiry.enquiry_type)
      : enquiry.enquiry_type === "purchase_intention";
    const amount = isInspection ? enquiry.inspection_fee_amount : enquiry.dp_amount;
    const currentStatus = isInspection ? enquiry.inspection_payment_status : enquiry.dp_payment_status;

    if (!validRequestType || enquiry.approval_status !== "approved" || !Number.isSafeInteger(Number(amount)) || Number(amount) <= 0) {
      return NextResponse.json({ success: false, message: "This payment request is not ready for proof submission." }, { status: 409 });
    }
    if (!["pending", "rejected"].includes(currentStatus)) {
      return NextResponse.json({ success: false, message: "A proof has already been submitted or verified for this payment." }, { status: 409 });
    }

    const safeOriginalName = file.name.replace(/[\\/\\u0000-\\u001f]/g, "_").slice(0, 120) || `payment-proof.${extension}`;
    const storagePath = `${customer.id}/${enquiry.id}/${paymentType}/${randomUUID()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(storagePath, file, {
        contentType: file.type,
        cacheControl: "3600",
        upsert: false,
      });
    if (uploadError) throw uploadError;

    const { data: proof, error: proofError } = await supabase
      .from("vehicle_enquiry_payment_proofs")
      .insert({
        enquiry_id: enquiry.id,
        payment_type: paymentType,
        storage_path: storagePath,
        original_filename: safeOriginalName,
        mime_type: file.type,
        file_size: file.size,
        status: "submitted",
      })
      .select("id, payment_type, status, original_filename, submitted_at")
      .single();

    if (proofError) {
      await supabase.storage.from(BUCKET).remove([storagePath]);
      throw proofError;
    }

    const statusColumn = isInspection ? "inspection_payment_status" : "dp_payment_status";
    const pathColumn = isInspection ? "inspection_payment_proof_path" : "dp_payment_proof_path";
    const { data: updatedEnquiry, error: updateError } = await supabase
      .from("vehicle_enquiries")
      .update({
        [statusColumn]: "submitted",
        [pathColumn]: storagePath,
        updated_at: new Date().toISOString(),
      })
      .eq("id", enquiry.id)
      .eq("customer_id", customer.id)
      .eq(statusColumn, currentStatus)
      .select("id")
      .maybeSingle();

    if (updateError || !updatedEnquiry) {
      await supabase.from("vehicle_enquiry_payment_proofs").delete().eq("id", proof.id);
      await supabase.storage.from(BUCKET).remove([storagePath]);
      if (updateError) throw updateError;
      return NextResponse.json({ success: false, message: "Another proof was submitted at the same time. Refresh the page and try again." }, { status: 409 });
    }

    await supabase.from("vehicle_enquiry_status_history").insert({
      enquiry_id: enquiry.id,
      changed_by: "customer",
      field_name: statusColumn,
      old_value: currentStatus,
      new_value: "submitted",
      note: "Customer submitted payment proof.",
    });

    return NextResponse.json({ success: true, message: "Payment proof submitted for review.", data: proof });
  } catch (error) {
    console.error("CONCIERGE PAYMENT PROOF UPLOAD ERROR:", error);
    return NextResponse.json({ success: false, message: error instanceof Error ? error.message : "Unable to upload payment proof." }, { status: 500 });
  }
}
