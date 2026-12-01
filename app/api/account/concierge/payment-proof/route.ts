import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createSupabaseAuthServer } from "@/lib/supabase/auth-server";
import { createSupabaseServer } from "@/lib/supabase/server";

const BUCKET = "vehicle-enquiry-payment-proofs";
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export async function POST(request: Request) {
  try {
    const auth = await createSupabaseAuthServer();
    const { data: { user }, error: authError } = await auth.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ success: false, message: "Please sign in first." }, { status: 401 });
    }

    const body = await request.json();
    const enquiryId = body?.enquiry_id;
    const paymentType = body?.payment_type;
    const fileName = typeof body?.file_name === "string" ? body.file_name : "";
    const fileType = typeof body?.file_type === "string" ? body.file_type : "";
    const fileSize = Number(body?.file_size);
    const extension = MIME_EXTENSIONS[fileType];

    if (
      typeof enquiryId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(enquiryId) ||
      !["inspection_fee", "down_payment", "final_payment"].includes(String(paymentType)) ||
      !fileName.trim() ||
      !extension ||
      !Number.isSafeInteger(fileSize) ||
      fileSize < 1 ||
      fileSize > MAX_FILE_SIZE
    ) {
      return NextResponse.json({ success: false, message: "Invalid upload details. Use JPG, PNG, WEBP, or PDF up to 5 MB." }, { status: 400 });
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
      return NextResponse.json({ success: false, message: "Final payment can only be submitted after the down payment is verified." }, { status: 409 });
    }
    if (!validRequestType || enquiry.approval_status !== "approved" || !Number.isSafeInteger(Number(amount)) || Number(amount) <= 0) {
      return NextResponse.json({ success: false, message: "This payment request is not ready for proof submission." }, { status: 409 });
    }
    if (!["pending", "rejected"].includes(currentStatus)) {
      return NextResponse.json({ success: false, message: "A proof has already been submitted or verified for this payment." }, { status: 409 });
    }

    const safeOriginalName = fileName.replace(/[\\/\\u0000-\\u001f]/g, "_").slice(0, 120) || `payment-proof.${extension}`;
    const storagePath = `${customer.id}/${enquiry.id}/${paymentType}/${randomUUID()}.${extension}`;
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(storagePath);
    if (error || !data?.token) throw new Error(error?.message || "Unable to prepare a secure upload.");

    return NextResponse.json({
      success: true,
      bucket: BUCKET,
      path: data.path,
      token: data.token,
      original_filename: safeOriginalName,
      expected_file_size: fileSize,
      payment_type: paymentType,
    });
  } catch (error) {
    console.error("CONCIERGE PAYMENT PROOF SIGNING ERROR:", error);
    return NextResponse.json({ success: false, message: error instanceof Error ? error.message : "Unable to prepare payment proof upload." }, { status: 500 });
  }
}
