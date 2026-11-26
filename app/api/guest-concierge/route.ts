
import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { createSupabaseServer } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{
    token: string;
  }>;
};

function jsonResponse(
  body: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}

// Validate guest access token
async function validateGuestToken(token: string) {
  if (
    typeof token !== "string" ||
    !/^[A-Za-z0-9_-]{43}$/.test(token)
  ) {
    return null;
  }

  const tokenHash = createHash("sha256")
    .update(token)
    .digest("hex");

  const supabase = createSupabaseServer();

  const { data: access, error } = await supabase
    .from("guest_conversation_access")
    .select(
      "id, conversation_id, expires_at, revoked_at"
    )
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (error) {
    console.error("GUEST ACCESS LOOKUP ERROR:", error);
    throw error;
  }

  if (!access) return null;

  if (access.revoked_at) return null;

  if (new Date(access.expires_at).getTime() <= Date.now()) {
    return null;
  }

  // Update last access time
  await supabase
    .from("guest_conversation_access")
    .update({
      last_accessed_at: new Date().toISOString(),
    })
    .eq("id", access.id);

  return {
    supabase,
    conversationId: access.conversation_id,
  };
}

// GET: Load guest conversation and messages
export async function GET(
  request: Request,
  { params }: RouteContext
) {
  try {
    const { token } = await params;

    const access = await validateGuestToken(token);

    if (!access) {
      return jsonResponse(
        {
          success: false,
          message:
            "This Concierge link is invalid, expired, or revoked.",
        },
        403
      );
    }

    const { supabase, conversationId } = access;

    const { data: conversation, error: conversationError } =
      await supabase
        .from("conversations")
        .select(
          "id, subject, status, conversation_type, created_at, updated_at"
        )
        .eq("id", conversationId)
        .maybeSingle();

    if (conversationError) throw conversationError;

    if (!conversation) {
      return jsonResponse(
        {
          success: false,
          message: "Conversation not found.",
        },
        404
      );
    }

    const { data: messages, error: messagesError } =
      await supabase
        .from("messages")
        .select(
          "id, sender_type, message, created_at"
        )
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });

    if (messagesError) throw messagesError;

    return jsonResponse({
      success: true,
      conversation,
      messages: messages || [],
    });
  } catch (error) {
    console.error("GUEST CONCIERGE GET ERROR:", error);

    return jsonResponse(
      {
        success: false,
        message: "Unable to load Concierge conversation.",
      },
      500
    );
  }
}

// POST: Send guest message
export async function POST(
  request: Request,
  { params }: RouteContext
) {
  try {
    const { token } = await params;

    const access = await validateGuestToken(token);

    if (!access) {
      return jsonResponse(
        {
          success: false,
          message:
            "This Concierge link is invalid, expired, or revoked.",
        },
        403
      );
    }

    let body: { message?: unknown };

    try {
      body = await request.json();
    } catch {
      return jsonResponse(
        {
          success: false,
          message: "Invalid request body.",
        },
        400
      );
    }

    if (
      typeof body.message !== "string" ||
      !body.message.trim() ||
      body.message.trim().length > 3000
    ) {
      return jsonResponse(
        {
          success: false,
          message:
            "Message must contain 1 to 3000 characters.",
        },
        400
      );
    }

    const { supabase, conversationId } = access;

    // Check conversation is still open
    const { data: conversation, error: conversationError } =
      await supabase
        .from("conversations")
        .select("id, status")
        .eq("id", conversationId)
        .maybeSingle();

    if (conversationError) throw conversationError;

    if (!conversation) {
      return jsonResponse(
        {
          success: false,
          message: "Conversation not found.",
        },
        404
      );
    }

    if (conversation.status === "closed") {
      return jsonResponse(
        {
          success: false,
          message:
            "This conversation is closed and can no longer receive replies.",
        },
        403
      );
    }

    // Insert guest reply
    const { data: newMessage, error: insertError } =
      await supabase
        .from("messages")
        .insert({
          conversation_id: conversationId,
          sender_type: "customer",
          message: body.message.trim(),
        })
        .select(
          "id, sender_type, message, created_at"
        )
        .single();

    if (insertError) throw insertError;

    // Update conversation timestamp
    const { error: updateError } = await supabase
      .from("conversations")
      .update({
        updated_at: new Date().toISOString(),
      })
      .eq("id", conversationId);

    if (updateError) throw updateError;

    return jsonResponse({
      success: true,
      message: "Your message has been sent.",
      data: newMessage,
    });
  } catch (error) {
    console.error("GUEST CONCIERGE POST ERROR:", error);

    return jsonResponse(
      {
        success: false,
        message: "Unable to send your message.",
      },
      500
    );
  }
}
