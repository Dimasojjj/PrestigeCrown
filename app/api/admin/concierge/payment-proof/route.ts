import { NextResponse } from "next/server";
import { createSupabaseAuthServer } from "@/lib/supabase/auth-server";
import { createSupabaseServer } from "@/lib/supabase/server";

const BUCKET = "vehicle-enquiry-payment-proofs";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function requireAdmin() {
  const auth = await createSupabaseAuthServer();
  const { data: { user }, error } = await auth.auth.getUser();
  if (error || !user) return { user: null, response: NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 }) };

  const allowlist = (process.env.ADMIN_EMAIL || "").split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);
  if (!user.email || !allowlist.includes(user.email.toLowerCase())) {
    return { user: null, response: NextResponse.json({ success: false, message: "Forbidden." }, { status: 403 }) };
  }
  return { user, response: null };
}

export async function GET(request: Request) {
  try {
    const { response } = await requireAdmin();
    if (response) return response;

    const enquiryId = new URL(request.url).searchParams.get("enquiry_id");
    if (!enquiryId || !UUID.test(enquiryId)) return NextResponse.json({ success: false, message: "Invalid request reference." }, { status: 400 });

    const supabase = createSupabaseServer();
    const { data: proofs, error } = await supabase
      .from("vehicle_enquiry_payment_proofs")
      .select("id, enquiry_id, payment_type, original_filename, mime_type, file_size, status, review_note, submitted_at, reviewed_at, storage_path")
      .eq("enquiry_id", enquiryId)
      .order("submitted_at", { ascending: false });
    if (error) throw error;

    const results = await Promise.all((proofs || []).map(async (proof) => {
      const { data, error: signedError } = await supabase.storage.from(BUCKET).createSignedUrl(proof.storage_path, 300);
      if (signedError) {
        console.error("Concierge proof signed URL error:", signedError);
        return { ...proof, signed_url: null };
      }
      return { ...proof, signed_url: data.signedUrl };
    }));

    return NextResponse.json({ success: true, data: results });
  } catch (error) {
    console.error("ADMIN CONCIERGE PROOF GET ERROR:", error);
    return NextResponse.json({ success: false, message: "Unable to load payment proofs." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { user, response } = await requireAdmin();
    if (response) return response;
    if (!user) return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });

    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ success: false, message: "Invalid request body." }, { status: 400 });
    }

    const proofId = body.proof_id;
    const nextStatus = body.status;
    const reviewNote = typeof body.review_note === "string" ? body.review_note.trim() : "";
    if (typeof proofId !== "string" || !UUID.test(proofId) || !["verified", "rejected"].includes(nextStatus) || reviewNote.length > 1000) {
      return NextResponse.json({ success: false, message: "Invalid proof review details." }, { status: 400 });
    }

    const supabase = createSupabaseServer();
    const { data: proof, error: proofError } = await supabase
      .from("vehicle_enquiry_payment_proofs")
      .select("id, enquiry_id, payment_type, status")
      .eq("id", proofId)
      .maybeSingle();
    if (proofError) throw proofError;
    if (!proof) return NextResponse.json({ success: false, message: "Payment proof not found." }, { status: 404 });
    if (proof.status !== "submitted") return NextResponse.json({ success: false, message: "Only submitted proofs can be reviewed." }, { status: 409 });

    const { data: enquiry, error: enquiryError } = await supabase
      .from("vehicle_enquiries")
      .select("id, enquiry_type, inspection_payment_status, dp_payment_status, final_payment_status, final_payment_amount")
      .eq("id", proof.enquiry_id)
      .maybeSingle();
    if (enquiryError) throw enquiryError;
    if (!enquiry) return NextResponse.json({ success: false, message: "Vehicle request not found." }, { status: 404 });

    const paymentMatchesRequest = proof.payment_type === "inspection_fee"
      ? enquiry.enquiry_type === "vehicle_inspection"
      : enquiry.enquiry_type === "purchase_intention";
    if (!paymentMatchesRequest) {
      return NextResponse.json({ success: false, message: "This payment type does not belong to the selected vehicle request." }, { status: 409 });
    }

    const statusColumn = proof.payment_type === "inspection_fee"
      ? "inspection_payment_status"
      : proof.payment_type === "down_payment"
        ? "dp_payment_status"
        : "final_payment_status";
    if (proof.payment_type === "final_payment" && enquiry.dp_payment_status !== "verified") {
      return NextResponse.json({ success: false, message: "Final payment review requires a verified down payment." }, { status: 409 });
    }
    const previousStatus = enquiry[statusColumn];
    const reviewedAt = new Date().toISOString();

    const { data: updateProof, error: updateProofError } = await supabase
      .from("vehicle_enquiry_payment_proofs")
      .update({
        status: nextStatus,
        review_note: reviewNote || null,
        reviewed_at: reviewedAt,
        reviewed_by: user.id,
        updated_at: reviewedAt,
      })
      .eq("id", proof.id)
      .eq("status", "submitted")
      .select("id")
      .maybeSingle();
    if (updateProofError) throw updateProofError;
    if (!updateProof) return NextResponse.json({ success: false, message: "This proof has already been reviewed." }, { status: 409 });

    const enquiryUpdate: Record<string, unknown> = { [statusColumn]: nextStatus, updated_at: reviewedAt };
    if (
      proof.payment_type === "down_payment" &&
      nextStatus === "verified" &&
      Number(enquiry.final_payment_amount) > 0 &&
      !["submitted", "verified"].includes(String(enquiry.final_payment_status))
    ) {
      enquiryUpdate.final_payment_status = "pending";
    }
    const { error: updateEnquiryError } = await supabase
      .from("vehicle_enquiries")
      .update(enquiryUpdate)
      .eq("id", enquiry.id);
    if (updateEnquiryError) {
      await supabase.from("vehicle_enquiry_payment_proofs").update({ status: "submitted", review_note: null, reviewed_at: null, reviewed_by: null, updated_at: new Date().toISOString() }).eq("id", proof.id);
      throw updateEnquiryError;
    }

    const historyRows = [{
      enquiry_id: enquiry.id,
      changed_by: user.id,
      field_name: statusColumn,
      old_value: previousStatus,
      new_value: nextStatus,
      note: reviewNote || (nextStatus === "verified" ? "Payment proof verified by admin." : "Payment proof rejected by admin."),
    }];
    if (
      proof.payment_type === "down_payment" &&
      nextStatus === "verified" &&
      enquiryUpdate.final_payment_status === "pending"
    ) {
      historyRows.push({
        enquiry_id: enquiry.id,
        changed_by: user.id,
        field_name: "final_payment_status",
        old_value: enquiry.final_payment_status,
        new_value: "pending",
        note: "Final payment is now available after down payment verification.",
      });
    }
    const { error: historyError } = await supabase.from("vehicle_enquiry_status_history").insert(historyRows);
    if (historyError) console.error("Concierge proof history insert error:", historyError);

    return NextResponse.json({ success: true, message: nextStatus === "verified" ? "Payment proof verified." : "Payment proof rejected." });
  } catch (error) {
    console.error("ADMIN CONCIERGE PROOF REVIEW ERROR:", error);
    return NextResponse.json({ success: false, message: "Unable to review payment proof." }, { status: 500 });
  }
}
