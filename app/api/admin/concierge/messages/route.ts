
import { NextResponse } from "next/server";
import { createSupabaseServer } from "../../../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../../../lib/supabase/auth-server";

async function verifyAdmin() {
  const authSupabase = await createSupabaseAuthServer();

  const {
    data: { user },
    error,
  } = await authSupabase.auth.getUser();

  if (error || !user) {
    return {
      authorized: false,
      status: 401,
      message: "Unauthorized. Silakan login.",
    };
  }

  const adminEmails = (process.env.ADMIN_EMAIL || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  const isAdmin =
    !!user.email &&
    adminEmails.includes(user.email.toLowerCase());

  if (!isAdmin) {
    return {
      authorized: false,
      status: 403,
      message: "Forbidden. Akses khusus admin.",
    };
  }

  return {
    authorized: true,
    status: 200,
    message: "Authorized",
  };
}

export async function GET(request: Request) {
  try {
    // 1. Verifikasi Admin.
    const auth = await verifyAdmin();

    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      );
    }

    // 2. Validasi conversation ID.
    const { searchParams } = new URL(request.url);
    const conversationId = searchParams.get("conversation_id");

    if (
      !conversationId ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        conversationId
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Valid conversation ID is required.",
        },
        { status: 400 }
      );
    }

    const supabase = createSupabaseServer();

    // 3. Ambil riwayat pesan.
    const { data, error } = await supabase
      .from("messages")
      .select(
        "id, conversation_id, sender_type, message, created_at, read_at"
      )
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("LOAD CONCIERGE MESSAGES ERROR:", error);

      return NextResponse.json(
        {
          success: false,
          message: "Unable to load messages.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      messages: data,
    });
  } catch (error) {
    console.error("CONCIERGE MESSAGE GET ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load messages.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    // 1. Verifikasi Admin.
    const auth = await verifyAdmin();

    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      );
    }

    // 2. Validasi data pesan.
    const body = await request.json();

    const conversationId = body.conversation_id;
    const message =
      typeof body.message === "string"
        ? body.message.trim()
        : "";

    if (
      typeof conversationId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        conversationId
      ) ||
      !message ||
      message.length > 5000
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Valid conversation ID and message are required. Maximum message length is 5000 characters.",
        },
        { status: 400 }
      );
    }

    const supabase = createSupabaseServer();

    // 3. Cari percakapan.
    const { data: conversation, error: conversationError } =
      await supabase
        .from("conversations")
        .select("id, status, request_id, request_category")
        .eq("id", conversationId)
        .maybeSingle();

    if (conversationError) {
      console.error(
        "FIND CONVERSATION ERROR:",
        conversationError
      );

      return NextResponse.json(
        {
          success: false,
          message: "Unable to find conversation.",
        },
        { status: 500 }
      );
    }

    if (!conversation) {
      return NextResponse.json(
        {
          success: false,
          message: "Conversation not found.",
        },
        { status: 404 }
      );
    }

    if (conversation.status === "closed") {
      return NextResponse.json(
        {
          success: false,
          message: "This conversation is closed.",
        },
        { status: 409 }
      );
    }

    // 4. Simpan balasan Admin.
    const { data, error } = await supabase
      .from("messages")
      .insert({
        conversation_id: conversationId,
        sender_type: "admin",
        message,
      })
      .select(
        "id, conversation_id, sender_type, message, created_at"
      )
      .single();

    if (error) {
      console.error("SAVE ADMIN MESSAGE ERROR:", error);

      return NextResponse.json(
        {
          success: false,
          message: "Unable to save admin reply.",
        },
        { status: 500 }
      );
    }

    // 5. Perbarui status permintaan pelanggan.
    let requestStatusUpdated = false;

    const requestTable =
      conversation.request_category === "configuration"
        ? "configuration_requests"
        : conversation.request_category === "enquiry"
          ? "vehicle_enquiries"
          : null;

    if (conversation.request_id && requestTable) {
      const { data: currentRequest, error: requestError } =
        await supabase
          .from(requestTable)
          .select("id, status")
          .eq("id", conversation.request_id)
          .maybeSingle();

      if (requestError) {
        console.error("FIND LINKED REQUEST ERROR:", requestError);
      } else if (
        currentRequest &&
        !["completed", "cancelled"].includes(
          currentRequest.status
        )
      ) {
        const { error: updateError } = await supabase
          .from(requestTable)
          .update({ status: "replied" })
          .eq("id", conversation.request_id);

        requestStatusUpdated = !updateError;

        if (updateError) {
          console.error(
            "UPDATE REQUEST STATUS ERROR:",
            updateError
          );
        }
      }
    }

    // 6. Tandai percakapan menunggu balasan pelanggan.
    const { error: conversationUpdateError } = await supabase
      .from("conversations")
      .update({ status: "waiting" })
      .eq("id", conversationId);

    if (conversationUpdateError) {
      console.error(
        "UPDATE CONVERSATION STATUS ERROR:",
        conversationUpdateError
      );
    }

    return NextResponse.json({
      success: true,
      message: "Reply sent successfully.",
      data,
      request_status_updated: requestStatusUpdated,
      conversation_status_updated: !conversationUpdateError,
    });
  } catch (error) {
    console.error("CONCIERGE MESSAGE API ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to send reply.",
      },
      { status: 500 }
    );
  }
}
