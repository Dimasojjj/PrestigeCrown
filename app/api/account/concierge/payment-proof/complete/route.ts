import { NextResponse } from "next/server";
import { createSupabaseAuthServer } from "@/lib/supabase/auth-server";
import { createSupabaseServer } from "@/lib/supabase/server";

const BUCKET = "vehicle-enquiry-payment-proofs";
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

function detectMimeType(bytes: Uint8Array) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value)) return "image/png";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  if (bytes.length >= 5 && String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-") return "application/pdf";
  return null;
}

export async function POST(request: Request) {
  try {
    const auth = await createSupabaseAuthServer();
    const { data: { user }, error: authError } = await auth.auth.getUser();
    if (authError || !user) return NextResponse.json({ success: false, message: "Please sign in first." }, { status: 401 });

    const body = await request.json();
    const enquiryId = body?.enquiry_id;
    const paymentType = body?.payment_type;
    const storagePath = body?.path;
    const originalName = typeof body?.original_filename === "string" ? body.original_filename : "";
    const expectedSize = Number(body?.expected_file_size);

    if (
      typeof enquiryId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(enquiryId) ||
      !["inspection_fee", "down_payment", "final_payment"].includes(String(paymentType)) ||
      typeof storagePath !== "string" ||
      !Number.isSafeInteger(expectedSize) ||
      expectedSize < 1 ||
      expectedSize > MAX_FILE_SIZE
    ) {
      return NextResponse.json({ success: false, message: "Invalid upload completion details." }, { status: 400 });
    }

    const supabase = createSupabaseServer();
    const { data: customer, error: customerError } = await supabase
      .from("customers")
      .select("id")
      .eq("auth_user_id", user.id)
      .maybeSingle();
    if (customerError) throw customerError;
    if (!customer) return NextResponse.json({ success: false, message: "Customer profile not found." }, { status: 404 });

    const expectedPrefix = `${customer.id}/${enquiryId}/${paymentType}/`;
    if (!storagePath.startsWith(expectedPrefix) || storagePath.includes("..")) {
      return NextResponse.json({ success: false, message: "Invalid private file reference." }, { status: 400 });
    }

    const { data: enquiry, error: enquiryError } = await supabase
      .from("vehicle_enquiries")
      .select("id, enquiry_type, approval_status, inspection_fee_amount, inspection_payment_status, dp_amount, dp_payment_status, final_payment_amount, final_payment_status")
      .eq("id", enquiryId)
      .eq("customer_id", customer.id)
      .maybeSingle();
    if (enquiryError) throw enquiryError;
    if (!enquiry) return NextResponse.json({ success: false, message: "Request not found." }, { status: 404 });

    const isInspection = paymentType === "inspection_fee";
    const isDownPayment = paymentType === "down_payment";
    const isFinalPayment = paymentType === "final_payment";
    const validRequestType = isInspection
      ? ["vehicle_inspection", "purchase_intention"].includes(enquiry.enquiry_type)
      : enquiry.enquiry_type === "purchase_intention";
    const amount = isInspection
      ? enquiry.inspection_fee_amount
      : isDownPayment
        ? enquiry.dp_amount
        : enquiry.final_payment_amount;
    const currentStatus = isInspection
      ? enquiry.inspection_payment_status
      : isDownPayment
        ? enquiry.dp_payment_status
        : enquiry.final_payment_status;
    if (isFinalPayment && enquiry.dp_payment_status !== "verified") {
      await supabase.storage.from(BUCKET).remove([storagePath]);
      return NextResponse.json({ success: false, message: "Final payment can only be submitted after the down payment is verified." }, { status: 409 });
    }
    if (!validRequestType || enquiry.approval_status !== "approved" || !Number.isSafeInteger(Number(amount)) || Number(amount) <= 0 || !["pending", "rejected"].includes(currentStatus)) {
      await supabase.storage.from(BUCKET).remove([storagePath]);
      return NextResponse.json({ success: false, message: "This payment request is no longer ready for proof submission." }, { status: 409 });
    }

    const { data: file, error: downloadError } = await supabase.storage.from(BUCKET).download(storagePath);
    if (downloadError || !file) {
      return NextResponse.json({ success: false, message: "Uploaded file could not be found. Please try again." }, { status: 400 });
    }
    if (file.size !== expectedSize || file.size < 1 || file.size > MAX_FILE_SIZE) {
      await supabase.storage.from(BUCKET).remove([storagePath]);
      return NextResponse.json({ success: false, message: "Uploaded file size does not match the selected file." }, { status: 400 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const mimeType = detectMimeType(bytes);
    if (!mimeType || storagePath.split(".").pop()?.toLowerCase() !== EXTENSIONS[mimeType]) {
      await supabase.storage.from(BUCKET).remove([storagePath]);
      return NextResponse.json({ success: false, message: "The uploaded file is not a supported document." }, { status: 400 });
    }

    const safeOriginalName = originalName.replace(/[\\/\\u0000-\\u001f]/g, "_").slice(0, 120) || `payment-proof.${EXTENSIONS[mimeType]}`;
    const { data: proof, error: proofError } = await supabase
      .from("vehicle_enquiry_payment_proofs")
      .insert({
        enquiry_id: enquiry.id,
        payment_type: paymentType,
        storage_path: storagePath,
        original_filename: safeOriginalName,
        mime_type: mimeType,
        file_size: file.size,
        status: "submitted",
      })
      .select("id, payment_type, status, original_filename, submitted_at")
      .single();
    if (proofError) {
      await supabase.storage.from(BUCKET).remove([storagePath]);
      throw proofError;
    }

    const statusColumn = isInspection
      ? "inspection_payment_status"
      : isDownPayment
        ? "dp_payment_status"
        : "final_payment_status";
    const pathColumn = isInspection
      ? "inspection_payment_proof_path"
      : isDownPayment
        ? "dp_payment_proof_path"
        : "final_payment_proof_path";
    const { data: updatedEnquiry, error: updateError } = await supabase
      .from("vehicle_enquiries")
      .update({ [statusColumn]: "submitted", [pathColumn]: storagePath, updated_at: new Date().toISOString() })
      .eq("id", enquiry.id)
      .eq("customer_id", customer.id)
      .eq(statusColumn, currentStatus)
      .select("id")
      .maybeSingle();

    if (updateError || !updatedEnquiry) {
      await supabase.from("vehicle_enquiry_payment_proofs").delete().eq("id", proof.id);
      await supabase.storage.from(BUCKET).remove([storagePath]);
      if (updateError) throw updateError;
      return NextResponse.json({ success: false, message: "Another proof was submitted at the same time. Refresh and try again." }, { status: 409 });
    }

    const { error: historyError } = await supabase.from("vehicle_enquiry_status_history").insert({
      enquiry_id: enquiry.id,
      changed_by: "customer",
      field_name: statusColumn,
      old_value: currentStatus,
      new_value: "submitted",
      note: "Customer submitted payment proof.",
    });
    if (historyError) console.error("Concierge payment proof history error:", historyError);

    return NextResponse.json({ success: true, message: "Payment proof submitted for review.", data: proof });
  } catch (error) {
    console.error("CONCIERGE PAYMENT PROOF FINALIZE ERROR:", error);
    return NextResponse.json({ success: false, message: "Unable to complete payment proof upload." }, { status: 500 });
  }
}
