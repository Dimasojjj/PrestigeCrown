
import { NextResponse } from "next/server";
import { createSupabaseAuthServer } from "@/lib/supabase/auth-server";
import { createSupabaseServer } from "@/lib/supabase/server";

export async function GET() {
  try {
    const authSupabase = await createSupabaseAuthServer();

    const {
      data: { user },
      error: authError,
    } = await authSupabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          code: "UNAUTHORIZED",
          message: "Please login first.",
        },
        { status: 401 }
      );
    }

    const supabase = createSupabaseServer();

    const { data: customer, error: customerError } = await supabase
      .from("customers")
      .select("id")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (customerError) throw customerError;

    if (!customer) {
      return NextResponse.json(
        {
          success: false,
          code: "CUSTOMER_NOT_LINKED",
          message: "Your customer profile is not linked to this account.",
        },
        { status: 404 }
      );
    }

    const [
      { data: configurations, error: configurationError },
      { data: enquiries, error: enquiryError },
      { data: conversations, error: conversationError },
    ] = await Promise.all([
      supabase
        .from("configuration_requests")
        .select("*")
        .eq("customer_id", customer.id)
        .order("created_at", { ascending: false }),

      supabase
        .from("vehicle_enquiries")
        .select("id, vehicle_slug, vehicle_name, enquiry_type, message, status, created_at, updated_at, approval_status, scheduled_at, inspection_fee_amount, inspection_payment_status, dp_amount, dp_payment_status, final_payment_amount, final_payment_status, final_payment_due_at, handover_scheduled_at, handover_location, handover_status, handover_completed_at, handover_note")
        .eq("customer_id", customer.id)
        .order("created_at", { ascending: false }),

      supabase
        .from("conversations")
        .select("*")
        .eq("customer_id", customer.id)
        .order("created_at", { ascending: false }),
    ]);

    if (configurationError) throw configurationError;
    if (enquiryError) throw enquiryError;
    if (conversationError) throw conversationError;

    const enquiryIds = (enquiries || []).map((item) => item.id);
    const { data: paymentProofs, error: paymentProofError } = enquiryIds.length
      ? await supabase
          .from("vehicle_enquiry_payment_proofs")
          .select("id, enquiry_id, payment_type, original_filename, status, review_note, submitted_at, reviewed_at")
          .in("enquiry_id", enquiryIds)
          .order("submitted_at", { ascending: false })
      : { data: [], error: null };
    if (paymentProofError) throw paymentProofError;

    const { data: statusHistory, error: statusHistoryError } = enquiryIds.length
      ? await supabase
          .from("vehicle_enquiry_status_history")
          .select("id, enquiry_id, field_name, old_value, new_value, created_at")
          .in("enquiry_id", enquiryIds)
          .in("field_name", ["approval_status", "inspection_payment_status", "dp_payment_status", "final_payment_status", "handover_status", "scheduled_at", "final_payment_due_at", "handover_scheduled_at"])
          .order("created_at", { ascending: true })
      : { data: [], error: null };
    if (statusHistoryError) throw statusHistoryError;

    const latestProofByPayment = new Map<string, { enquiry_id: string; payment_type: string; review_note: string | null }>();
    for (const proof of paymentProofs || []) {
      const key = `${proof.enquiry_id}:${proof.payment_type}`;
      if (!latestProofByPayment.has(key)) latestProofByPayment.set(key, proof);
    }

    const enquiriesWithProofStatus = (enquiries || []).map((item) => ({
      ...item,
      inspection_payment_review_note:
        latestProofByPayment.get(`${item.id}:inspection_fee`)?.review_note ?? null,
      dp_payment_review_note:
        latestProofByPayment.get(`${item.id}:down_payment`)?.review_note ?? null,
      final_payment_review_note:
        latestProofByPayment.get(`${item.id}:final_payment`)?.review_note ?? null,
      status_history: (statusHistory || []).filter((entry) => entry.enquiry_id === item.id),
    }));

    const conversationIds = (conversations || []).map(
      (conversation) => conversation.id
    );

    let messages: Array<{ conversation_id: string; [key: string]: unknown }> = [];

    if (conversationIds.length > 0) {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .in("conversation_id", conversationIds)
        .order("created_at", { ascending: true });

      if (error) throw error;

      messages = data || [];
    }

    const conversationsWithMessages = (conversations || []).map(
      (conversation) => ({
        ...conversation,
        messages: messages.filter(
          (message) => message.conversation_id === conversation.id
        ),
      })
    );

    return NextResponse.json({
      success: true,
      data: {
        configurations: configurations || [],
        enquiries: enquiriesWithProofStatus,
        conversations: conversationsWithMessages,
        messages,
      },
    });
  } catch (error) {
    console.error("ACCOUNT CONCIERGE GET ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to load Concierge data.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // HANDLE CUSTOMER CHAT MESSAGE
    if (body.conversationId) {
      const { conversationId, message } = body;

      if (
        typeof conversationId !== "string" ||
        !conversationId.trim() ||
        typeof message !== "string" ||
        !message.trim()
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "Please enter a valid message.",
          },
          { status: 400 }
        );
      }

      if (message.trim().length > 3000) {
        return NextResponse.json(
          {
            success: false,
            message: "Message cannot exceed 3000 characters.",
          },
          { status: 400 }
        );
      }

      const authSupabase = await createSupabaseAuthServer();

      const {
        data: { user },
        error: authError,
      } = await authSupabase.auth.getUser();

      if (authError || !user) {
        return NextResponse.json(
          {
            success: false,
            message: "Please login first.",
          },
          { status: 401 }
        );
      }

      const supabase = createSupabaseServer();

      const { data: customer, error: customerError } = await supabase
        .from("customers")
        .select("id")
        .eq("auth_user_id", user.id)
        .maybeSingle();

      if (customerError) throw customerError;

      if (!customer) {
        return NextResponse.json(
          {
            success: false,
            message: "Customer profile not found.",
          },
          { status: 404 }
        );
      }

      // Verify conversation ownership.
      const { data: conversation, error: conversationError } =
        await supabase
          .from("conversations")
          .select("id")
          .eq("id", conversationId)
          .eq("customer_id", customer.id)
          .maybeSingle();

      if (conversationError) throw conversationError;

      if (!conversation) {
        return NextResponse.json(
          {
            success: false,
            message: "Conversation not found.",
          },
          { status: 404 }
        );
      }

      // Save customer message.
      const { data: savedMessage, error: messageError } = await supabase
        .from("messages")
        .insert({
          conversation_id: conversationId,
          sender_type: "customer",
          message: message.trim(),
        })
        .select("*")
        .single();

      if (messageError) throw messageError;

      await supabase
        .from("conversations")
        .update({ status: "open" })
        .eq("id", conversationId)
        .eq("customer_id", customer.id);

      return NextResponse.json({
        success: true,
        message: "Message sent successfully.",
        data: savedMessage,
      });
    }

    // SUPPORT CONVERSATIONS (not linked to a vehicle request).
    const supportCategories = [
      "auction_support",
      "account_support",
      "general_support",
    ] as const;

    if (supportCategories.includes(body.category)) {
      const supportMessage =
        typeof body.message === "string" ? body.message.trim() : "";

      if (!supportMessage || supportMessage.length > 3000) {
        return NextResponse.json(
          { success: false, message: "Please enter a message up to 3000 characters." },
          { status: 400 }
        );
      }

      const authSupabase = await createSupabaseAuthServer();
      const {
        data: { user },
        error: authError,
      } = await authSupabase.auth.getUser();

      if (authError || !user) {
        return NextResponse.json(
          { success: false, message: "Please login to contact Concierge." },
          { status: 401 }
        );
      }

      const supabase = createSupabaseServer();
      const { data: customer, error: customerError } = await supabase
        .from("customers")
        .select("id")
        .eq("auth_user_id", user.id)
        .maybeSingle();

      if (customerError) throw customerError;

      if (!customer) {
        return NextResponse.json(
          { success: false, message: "Customer profile not found." },
          { status: 404 }
        );
      }

      const categoryLabels: Record<(typeof supportCategories)[number], string> = {
        auction_support: "Auction Support",
        account_support: "Account Support",
        general_support: "General Support",
      };
      const category = body.category as (typeof supportCategories)[number];

      const { data: conversation, error: conversationError } = await supabase
        .from("conversations")
        .insert({
          customer_id: customer.id,
          conversation_type: "live_chat",
          subject: categoryLabels[category],
          status: "open",
          request_id: null,
          request_category: category,
        })
        .select("id")
        .single();

      if (conversationError) throw conversationError;

      const { error: messageError } = await supabase
        .from("messages")
        .insert({
          conversation_id: conversation.id,
          sender_type: "customer",
          message: supportMessage,
        });

      if (messageError) {
        await supabase.from("conversations").delete().eq("id", conversation.id);
        throw messageError;
      }

      return NextResponse.json({
        success: true,
        message: "Your Concierge message has been submitted.",
        data: { conversation_id: conversation.id, category },
      });
    }

    // EXISTING VEHICLE REQUEST HANDLER CONTINUES BELOW
    const {
      type,
      full_name,
      email,
      phone,
      vehicle_name,
      vehicle_slug,
      paint,
      wheel,
      interior,
      enquiry_type,
      driver_eligibility_confirmed,
      driver_license_confirmed,
      note,
    } = body;

    if (
      !["configuration", "enquiry"].includes(type) ||
      typeof full_name !== "string" ||
      !full_name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof phone !== "string" ||
      !phone.trim() ||
      typeof vehicle_name !== "string" ||
      !vehicle_name.trim() ||
      typeof vehicle_slug !== "string" ||
      !vehicle_slug.trim()
    ) {
      return NextResponse.json(
        { success: false, message: "Please complete the required fields." },
        { status: 400 }
      );
    }

    if (
      type === "enquiry" &&
      ![
        "availability",
        "pricing",
        "specifications",
        "test_drive",
        "financing",
        "vehicle_inspection",
        "purchase_intention",
        "other",
      ].includes(enquiry_type)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid enquiry type." },
        { status: 400 }
      );
    }

    if (type === "enquiry" && enquiry_type === "test_drive" && (driver_eligibility_confirmed !== true || driver_license_confirmed !== true)) return NextResponse.json({ success: false, message: "Test drives require a legally eligible adult driver with a valid driving licence." }, { status: 400 });

    if (
      type === "configuration" &&
      (
        typeof paint !== "string" ||
        !paint.trim() ||
        typeof wheel !== "string" ||
        !wheel.trim() ||
        typeof interior !== "string" ||
        !interior.trim()
      )
    ) {
      return NextResponse.json(
        { success: false, message: "Please complete the vehicle configuration." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseServer();

    // Identify the currently logged-in user, if any.
    const authSupabase = await createSupabaseAuthServer();
    const {
      data: { user },
      error: authError,
    } = await authSupabase.auth.getUser();

    if (authError) {
      console.error("CONCIERGE AUTH ERROR:", authError);
    }

    let customerId: string;

    if (user) {
      // Reuse the customer already linked to this account.
      const { data: existingCustomer, error: lookupError } = await supabase
        .from("customers")
        .select("id")
        .eq("auth_user_id", user.id)
        .maybeSingle();

      if (lookupError) throw lookupError;

      if (existingCustomer) {
        customerId = existingCustomer.id;

        const { error: updateError } = await supabase
          .from("customers")
          .update({
            full_name: full_name.trim(),
            email: email.trim().toLowerCase(),
            phone: phone.trim(),
          })
          .eq("id", customerId);

        if (updateError) throw updateError;
      } else {
        // Create a customer linked to the authenticated account.
        const { data: newCustomer, error: createError } = await supabase
          .from("customers")
          .insert({
            auth_user_id: user.id,
            full_name: full_name.trim(),
            email: email.trim().toLowerCase(),
            phone: phone.trim(),
          })
          .select("id")
          .single();

        if (createError) throw createError;

        customerId = newCustomer.id;
      }
    } else {
      // Preserve guest submissions.
      const { data: guestCustomer, error: guestError } = await supabase
        .from("customers")
        .insert({
          full_name: full_name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
        })
        .select("id")
        .single();

      if (guestError) throw guestError;

      customerId = guestCustomer.id;
    }

    // Create the request.
    let requestId: string;

    if (type === "configuration") {
      const { data, error } = await supabase
        .from("configuration_requests")
        .insert({
          customer_id: customerId,
          vehicle_slug: vehicle_slug.trim(),
          vehicle_name: vehicle_name.trim(),
          paint: paint.trim(),
          wheel: wheel.trim(),
          interior: interior.trim(),
          note: typeof note === "string" ? note.trim() : "",
          status: "pending",
        })
        .select("id")
        .single();

      if (error) throw error;

      requestId = data.id;
    } else {
      const { data, error } = await supabase
        .from("vehicle_enquiries")
        .insert({
          customer_id: customerId,
          vehicle_slug: vehicle_slug.trim(),
          vehicle_name: vehicle_name.trim(),
          enquiry_type,
          message: typeof note === "string" ? note.trim() : "",
          status: "pending",
          ...(enquiry_type === "test_drive" ? { driver_eligibility_confirmed: true, driver_license_confirmed: true } : {}),
        })
        .select("id")
        .single();

      if (error) throw error;

      requestId = data.id;
    }

    // Create the conversation.
    const { data: conversation, error: conversationError } =
      await supabase
        .from("conversations")
        .insert({
          customer_id: customerId,
          conversation_type: type,
          subject: `${vehicle_name.trim()} - ${
            type === "configuration"
              ? "Configuration Request"
              : "Vehicle Enquiry"
          }`,
          status: "open",
          request_id: requestId,
          request_category: type,
        })
        .select("id")
        .single();

    if (conversationError) throw conversationError;

    // Save the initial customer message.
    const initialMessage =
      (typeof note === "string" && note.trim()) ||
      (type === "configuration"
        ? `Configuration request for ${vehicle_name}. Paint: ${paint}, Wheels: ${wheel}, Interior: ${interior}.`
        : `Enquiry about ${vehicle_name}: ${enquiry_type}.`);

    const { error: messageError } = await supabase
      .from("messages")
      .insert({
        conversation_id: conversation.id,
        sender_type: "customer",
        message: initialMessage,
      });

    if (messageError) throw messageError;

    return NextResponse.json({
      success: true,
      message: "Your request has been submitted successfully.",
      category: type,
      request_id: requestId,
      conversation_id: conversation.id,
    });
  } catch (error) {
    console.error("CONCIERGE API ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Something went wrong.",
      },
      { status: 500 }
    );
  }
}
