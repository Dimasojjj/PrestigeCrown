
import { NextResponse } from "next/server";
import { createSupabaseServer } from "../../../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../../../lib/supabase/auth-server";

const allowedStatuses = [
  "pending",
  "processing",
  "replied",
  "completed",
  "cancelled",
] as const;

const allowedCategories = [
  "configuration",
  "enquiry",
] as const;

const allowedEnquiryTypes = [
  "availability", "pricing", "specifications", "financing", "other",
  "vehicle_inspection", "test_drive", "purchase_intention",
] as const;

export async function PATCH(request: Request) {
  try {
    // 1. Verifikasi sesi pengguna melalui Supabase Auth.
    const authSupabase = await createSupabaseAuthServer();

    const {
      data: { user },
      error: authError,
    } = await authSupabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized. Silakan login.",
        },
        { status: 401 }
      );
    }

    // 2. Pastikan email pengguna terdaftar sebagai admin.
    const adminEmails = (process.env.ADMIN_EMAIL || "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean);

    const isAdmin =
      !!user.email &&
      adminEmails.includes(user.email.toLowerCase());

    if (!isAdmin) {
      return NextResponse.json(
        {
          success: false,
          message: "Forbidden. Akses khusus admin.",
        },
        { status: 403 }
      );
    }

    // 3. Validasi data permintaan.
    const body = await request.json();

if (!body || typeof body !== "object" || Array.isArray(body)) {
  return NextResponse.json(
    {
      success: false,
      message: "Invalid request body.",
    },
    { status: 400 }
  );
}

const { id, category, status, workflow } = body;

    if (
      typeof id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ||
      typeof category !== "string" ||
      !allowedCategories.includes(
        category as (typeof allowedCategories)[number]
      ) ||
      typeof status !== "string" ||
      !allowedStatuses.includes(
        status as (typeof allowedStatuses)[number]
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid request data.",
        },
        { status: 400 }
      );
    }

    // 4. Gunakan Service Role hanya setelah admin terverifikasi.
    const supabase = createSupabaseServer();

    const table =
      category === "configuration"
        ? "configuration_requests"
        : "vehicle_enquiries";

    const updatePayload: Record<string, unknown> = { status };
    if (category === "enquiry" && workflow && typeof workflow === "object" && !Array.isArray(workflow)) {
      const input = workflow as Record<string, unknown>;
      if (input.enquiry_type !== undefined) {
        if (typeof input.enquiry_type !== "string" || !allowedEnquiryTypes.includes(input.enquiry_type as (typeof allowedEnquiryTypes)[number])) {
          return NextResponse.json({ success: false, message: "Invalid Concierge destination." }, { status: 400 });
        }
        updatePayload.enquiry_type = input.enquiry_type;
      }
      for (const field of ["driver_eligibility_confirmed", "driver_license_confirmed"] as const) {
        if (input[field] !== undefined) {
          if (typeof input[field] !== "boolean") return NextResponse.json({ success: false, message: "Driver confirmations must be true or false." }, { status: 400 });
          updatePayload[field] = input[field];
        }
      }
      if (input.approval_status !== undefined) {
        if (!["pending", "approved", "rejected", "schedule_requested"].includes(String(input.approval_status))) return NextResponse.json({ success: false, message: "Invalid approval status." }, { status: 400 });
        updatePayload.approval_status = input.approval_status;
      }
      if (input.scheduled_at !== undefined) {
        if (input.scheduled_at !== null && (typeof input.scheduled_at !== "string" || Number.isNaN(Date.parse(input.scheduled_at)))) return NextResponse.json({ success: false, message: "Invalid appointment date." }, { status: 400 });
        updatePayload.scheduled_at = input.scheduled_at;
      }
      for (const field of ["inspection_fee_amount", "dp_amount"] as const) {
        if (input[field] !== undefined) {
          const amount = input[field];
          if (amount !== null && (!Number.isSafeInteger(amount) || Number(amount) < 0)) return NextResponse.json({ success: false, message: "Amounts must be non-negative whole numbers." }, { status: 400 });
          updatePayload[field] = amount;
        }
      }
      for (const field of ["inspection_payment_status", "dp_payment_status"] as const) {
        if (input[field] !== undefined) {
          const paymentStatus = String(input[field]);
          if (!["not_required", "pending", "submitted", "verified", "rejected"].includes(paymentStatus)) {
            return NextResponse.json({ success: false, message: "Invalid payment status." }, { status: 400 });
          }
          // Submitted / verified / rejected states are controlled by the proof-review endpoint.
          if (["submitted", "verified", "rejected"].includes(paymentStatus)) continue;
          updatePayload[field] = paymentStatus;
        }
      }
      if (input.final_payment_amount !== undefined) {
        const amount = input.final_payment_amount;
        if (amount !== null && (!Number.isSafeInteger(amount) || Number(amount) < 0)) return NextResponse.json({ success: false, message: "Final payment must be a non-negative whole number." }, { status: 400 });
        updatePayload.final_payment_amount = amount;
      }
      if (input.final_payment_due_at !== undefined) {
        if (input.final_payment_due_at !== null && (typeof input.final_payment_due_at !== "string" || Number.isNaN(Date.parse(input.final_payment_due_at)))) return NextResponse.json({ success: false, message: "Invalid final payment due date." }, { status: 400 });
        updatePayload.final_payment_due_at = input.final_payment_due_at;
      }
      if (input.handover_scheduled_at !== undefined) {
        if (input.handover_scheduled_at !== null && (typeof input.handover_scheduled_at !== "string" || Number.isNaN(Date.parse(input.handover_scheduled_at)))) return NextResponse.json({ success: false, message: "Invalid handover date." }, { status: 400 });
        updatePayload.handover_scheduled_at = input.handover_scheduled_at;
      }
      if (input.handover_location !== undefined) {
        if (typeof input.handover_location !== "string" || input.handover_location.length > 250) return NextResponse.json({ success: false, message: "Handover location must be 250 characters or fewer." }, { status: 400 });
        updatePayload.handover_location = input.handover_location.trim() || null;
      }
      if (input.handover_status !== undefined) {
        if (!["not_scheduled", "scheduled", "completed", "cancelled"].includes(String(input.handover_status))) return NextResponse.json({ success: false, message: "Invalid handover status." }, { status: 400 });
        updatePayload.handover_status = input.handover_status;
      }
      if (input.handover_note !== undefined) {
        if (typeof input.handover_note !== "string" || input.handover_note.length > 1000) return NextResponse.json({ success: false, message: "Handover note must be 1000 characters or fewer." }, { status: 400 });
        updatePayload.handover_note = input.handover_note.trim() || null;
      }
      if (input.admin_note !== undefined) {
        if (typeof input.admin_note !== "string" || input.admin_note.length > 2000) return NextResponse.json({ success: false, message: "Admin note must be 2000 characters or fewer." }, { status: 400 });
        updatePayload.admin_note = input.admin_note;
      }
      updatePayload.updated_at = new Date().toISOString();
    }
    const { data: previous, error: previousError } = await supabase.from(table).select("*").eq("id", id).maybeSingle();
    if (previousError) throw previousError;
    if (!previous) return NextResponse.json({ success: false, message: "Request not found." }, { status: 404 });
    const nextEnquiryType = String(updatePayload.enquiry_type ?? previous.enquiry_type ?? "");
    if (
      category === "enquiry" &&
      ["test_drive", "purchase_intention"].includes(String(previous.enquiry_type)) &&
      nextEnquiryType !== previous.enquiry_type
    ) {
      return NextResponse.json(
        { success: false, message: "A request already in a dedicated workflow cannot be moved to another workflow." },
        { status: 409 }
      );
    }

    if (category === "enquiry" && nextEnquiryType === "test_drive") {
      const nextApprovalStatus = String(updatePayload.approval_status ?? previous.approval_status ?? "pending");
      const nextAppointment = updatePayload.scheduled_at === undefined
        ? previous.scheduled_at
        : updatePayload.scheduled_at;
      const ageConfirmed = updatePayload.driver_eligibility_confirmed ?? previous.driver_eligibility_confirmed;
      const licenceConfirmed = updatePayload.driver_license_confirmed ?? previous.driver_license_confirmed;
      if (ageConfirmed !== true || licenceConfirmed !== true) {
        return NextResponse.json(
          { success: false, message: "Confirm the customer's legal driving eligibility and valid licence before moving this conversation to Test Drive." },
          { status: 409 }
        );
      }
      if (!nextAppointment) {
        return NextResponse.json(
          { success: false, message: "Set the proposed Test Drive date and time before moving this conversation." },
          { status: 400 }
        );
      }
      if (nextApprovalStatus === "approved" && !nextAppointment) {
        return NextResponse.json(
          { success: false, message: "Set the Test Drive date and time before approving this request." },
          { status: 400 }
        );
      }
    }

    if (category === "enquiry" && nextEnquiryType === "purchase_intention" && previous.enquiry_type !== "purchase_intention") {
      const nextApprovalStatus = String(updatePayload.approval_status ?? previous.approval_status ?? "pending");
      const nextDpAmount = updatePayload.dp_amount === undefined ? previous.dp_amount : updatePayload.dp_amount;
      if (nextApprovalStatus !== "approved" || !Number.isSafeInteger(Number(nextDpAmount)) || Number(nextDpAmount) <= 0) {
        return NextResponse.json(
          { success: false, message: "Approve the agreed purchase and set a valid down payment amount before moving this conversation to Vehicle Purchase & DP." },
          { status: 400 }
        );
      }
      if (updatePayload.dp_payment_status === undefined || updatePayload.dp_payment_status === "not_required") {
        updatePayload.dp_payment_status = "pending";
      }
    }
    if (
      category === "enquiry" &&
      previous.enquiry_type === "purchase_intention" &&
      status === "completed" &&
      String(updatePayload.handover_status ?? previous.handover_status) !== "completed"
    ) {
      return NextResponse.json({ success: false, message: "Complete the verified vehicle handover before closing this purchase request." }, { status: 409 });
    }

    if (category === "enquiry" && workflow && typeof workflow === "object" && !Array.isArray(workflow)) {
      const input = workflow as Record<string, unknown>;
      const effectiveDpStatus = String(updatePayload.dp_payment_status ?? previous.dp_payment_status);
      const effectiveFinalAmount = updatePayload.final_payment_amount === undefined
        ? previous.final_payment_amount
        : updatePayload.final_payment_amount;
      const finalAmountChanged = updatePayload.final_payment_amount !== undefined &&
        String(updatePayload.final_payment_amount ?? "") !== String(previous.final_payment_amount ?? "");
      if (finalAmountChanged && ["submitted", "verified"].includes(String(previous.final_payment_status))) {
        return NextResponse.json({ success: false, message: "Final payment amount cannot be changed after proof submission or verification." }, { status: 409 });
      }
      if (finalAmountChanged) {
        updatePayload.final_payment_status =
          Number(effectiveFinalAmount) > 0 && effectiveDpStatus === "verified" ? "pending" : "not_required";
      }
      const effectiveFinalStatus = String(updatePayload.final_payment_status ?? previous.final_payment_status);
      const effectiveHandoverStatus = String(updatePayload.handover_status ?? previous.handover_status);
      const effectiveHandoverAt = updatePayload.handover_scheduled_at === undefined
        ? previous.handover_scheduled_at
        : updatePayload.handover_scheduled_at;
      const effectiveHandoverLocation = updatePayload.handover_location === undefined
        ? previous.handover_location
        : updatePayload.handover_location;

      if (effectiveHandoverStatus === "scheduled" || effectiveHandoverStatus === "completed") {
        if (effectiveFinalStatus !== "verified") return NextResponse.json({ success: false, message: "The final payment must be verified before handover can be scheduled or completed." }, { status: 409 });
        if (!effectiveHandoverAt || !effectiveHandoverLocation) return NextResponse.json({ success: false, message: "Set the handover date, time, and location first." }, { status: 400 });
      }
      if (previous.handover_status === "completed" && effectiveHandoverStatus !== "completed") {
        return NextResponse.json({ success: false, message: "A completed handover cannot be reopened or cancelled." }, { status: 409 });
      }
      if (effectiveHandoverStatus === "completed") {
        if (previous.handover_status !== "scheduled" && previous.handover_status !== "completed" && updatePayload.handover_status !== "scheduled") return NextResponse.json({ success: false, message: "Only a scheduled handover can be marked as completed." }, { status: 409 });
        if (previous.handover_status !== "completed") updatePayload.handover_completed_at = new Date().toISOString();
      } else if (updatePayload.handover_status !== undefined) {
        updatePayload.handover_completed_at = null;
      }
    }

    const { data, error } = await supabase.from(table).update(updatePayload).eq("id", id).select("id").maybeSingle();

    if (error) {
      console.error("Concierge status update error:", error);

      return NextResponse.json(
        {
          success: false,
          message: "Failed to update request status.",
        },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        {
          success: false,
          message: "Request not found.",
        },
        { status: 404 }
      );
    }

    if (category === "enquiry" && workflow && typeof workflow === "object" && !Array.isArray(workflow)) {
      const changes = Object.entries(updatePayload).filter(([key, value]) => key !== "updated_at" && String((previous as Record<string, unknown>)[key] ?? "") !== String(value ?? ""));
      if (previous.status !== status && !changes.some(([field]) => field === "status")) changes.push(["status", status]);
      if (changes.length) {
        const rows = changes.map(([field, value]) => ({
          enquiry_id: id,
          changed_by: user.id,
          field_name: field,
          old_value: (previous as Record<string, unknown>)[field] == null ? null : String((previous as Record<string, unknown>)[field]),
          new_value: value == null ? null : String(value),
          note: typeof (workflow as Record<string, unknown>).admin_note === "string" ? (workflow as Record<string, unknown>).admin_note : null,
        }));
        const { error: historyError } = await supabase.from("vehicle_enquiry_status_history").insert(rows);
        if (historyError) console.error("Concierge history insert error:", historyError);
      }
    }

    return NextResponse.json({
      success: true,
      message: "Request status updated successfully.",
    });
  } catch (error) {
    console.error("Admin status API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong.",
      },
      { status: 500 }
    );
  }
}
