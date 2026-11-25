
import { NextResponse } from "next/server";
import { createSupabaseServer } from "../../../lib/supabase/server";


export async function POST(request: Request) {
  try {
    const body = await request.json();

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
        "other",
      ].includes(enquiry_type)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid enquiry type." },
        { status: 400 }
      );
    }

    if (
      type === "configuration" &&
      (!paint?.trim() || !wheel?.trim() || !interior?.trim())
    ) {
      return NextResponse.json(
        { success: false, message: "Please complete the vehicle configuration." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseServer();

    // 1. Create customer
    const { data: customer, error: customerError } = await supabase
      .from("customers")
      .insert({
        full_name: full_name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
      })
      .select("id")
      .single();

    if (customerError) throw customerError;

    // 2. Create request first
    let requestId: string;

    if (type === "configuration") {
      const { data, error } = await supabase
        .from("configuration_requests")
        .insert({
          customer_id: customer.id,
          vehicle_slug: vehicle_slug.trim(),
          vehicle_name: vehicle_name.trim(),
          paint: paint.trim(),
          wheel: wheel.trim(),
          interior: interior.trim(),
          note: note?.trim() || "",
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
          customer_id: customer.id,
          vehicle_slug: vehicle_slug.trim(),
          vehicle_name: vehicle_name.trim(),
          enquiry_type,
          message: note?.trim() || "",
          status: "pending",
        })
        .select("id")
        .single();

      if (error) throw error;
      requestId = data.id;
    }

    // 3. Create conversation linked to request
    const conversationType =
      type === "configuration" ? "configuration" : "enquiry";

    const { data: conversation, error: conversationError } =
      await supabase
        .from("conversations")
        .insert({
          customer_id: customer.id,
          conversation_type: conversationType,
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

    // 4. Save initial customer message
    const initialMessage =
      note?.trim() ||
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
