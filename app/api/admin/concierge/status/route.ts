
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
      if (input.admin_note !== undefined) {
        if (typeof input.admin_note !== "string" || input.admin_note.length > 2000) return NextResponse.json({ success: false, message: "Admin note must be 2000 characters or fewer." }, { status: 400 });
        updatePayload.admin_note = input.admin_note;
      }
      updatePayload.updated_at = new Date().toISOString();
    }
    const { data: previous, error: previousError } = await supabase.from(table).select("*").eq("id", id).maybeSingle();
    if (previousError) throw previousError;
    if (!previous) return NextResponse.json({ success: false, message: "Request not found." }, { status: 404 });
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
      if (previous.status !== status) changes.push(["status", status]);
      if (changes.length) {
        const rows = changes.map(([field, value]) => ({
          enquiry_id: id,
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
