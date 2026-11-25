
import { NextResponse } from "next/server";
import { createSupabaseAuthServer } from "@/lib/supabase/auth-server";
import { createSupabaseServer } from "@/lib/supabase/server";

async function getCustomerContext() {
  const authSupabase = await createSupabaseAuthServer();

  const {
    data: { user },
    error: authError,
  } = await authSupabase.auth.getUser();

  if (authError || !user) {
    return { error: "UNAUTHORIZED" as const };
  }

  const supabase = createSupabaseServer();

  const { data: customer, error } = await supabase
    .from("customers")
    .select("id, full_name, email")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (error) throw error;

  if (!customer) {
    return { error: "CUSTOMER_NOT_LINKED" as const };
  }

  return { supabase, customer };
}

export async function GET() {
  try {
    const context = await getCustomerContext();

    if (context.error === "UNAUTHORIZED") {
      return NextResponse.json(
        { success: false, message: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    if (context.error === "CUSTOMER_NOT_LINKED") {
      return NextResponse.json(
        { success: false, message: "Akun pelanggan belum terhubung." },
        { status: 404 }
      );
    }

    const { supabase, customer } = context;

    const [
      { data: configurations, error: configurationError },
      { data: enquiries, error: enquiryError },
    ] = await Promise.all([
      supabase
        .from("configuration_requests")
        .select("*")
        .eq("customer_id", customer.id)
        .order("created_at", { ascending: false }),

      supabase
        .from("vehicle_enquiries")
        .select("*")
        .eq("customer_id", customer.id)
        .order("created_at", { ascending: false }),
    ]);

    if (configurationError) throw configurationError;
    if (enquiryError) throw enquiryError;

    const requestReferences = [
      ...(configurations ?? []).map((item) => ({
        id: item.id,
        category: "configuration",
      })),
      ...(enquiries ?? []).map((item) => ({
        id: item.id,
        category: "enquiry",
      })),
    ];

    if (requestReferences.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          configurations: configurations ?? [],
          enquiries: enquiries ?? [],
          conversations: [],
        },
      });
    }

    const { data: conversations, error: conversationError } =
      await supabase
        .from("conversations")
        .select("*")
        .in(
          "request_id",
          requestReferences.map((item) => item.id)
        );

    if (conversationError) throw conversationError;

    const ownedConversations = (conversations ?? []).filter((conversation) =>
      requestReferences.some(
        (request) =>
          request.id === conversation.request_id &&
          request.category === conversation.request_category
      )
    );

    const conversationIds = ownedConversations.map(
      (conversation) => conversation.id
    );

    let messages: {
      id: string;
      conversation_id: string;
      sender_type: string;
      message: string;
      created_at: string;
      read_at: string | null;
    }[] = [];

    if (conversationIds.length > 0) {
      const { data, error: messageError } = await supabase
        .from("messages")
        .select(
          "id, conversation_id, sender_type, message, created_at, read_at"
        )
        .in("conversation_id", conversationIds)
        .order("created_at", { ascending: true });

      if (messageError) throw messageError;
      messages = data ?? [];
    }

    return NextResponse.json({
      success: true,
      data: {
        configurations: configurations ?? [],
        enquiries: enquiries ?? [],
        conversations: ownedConversations.map((conversation) => ({
          ...conversation,
          messages: messages.filter(
            (message) => message.conversation_id === conversation.id
          ),
        })),
      },
    });
  } catch (error) {
    console.error("CUSTOMER CONCIERGE GET ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengambil data Concierge." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const context = await getCustomerContext();

    if (context.error === "UNAUTHORIZED") {
      return NextResponse.json(
        { success: false, message: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    if (context.error === "CUSTOMER_NOT_LINKED") {
      return NextResponse.json(
        { success: false, message: "Akun pelanggan belum terhubung." },
        { status: 404 }
      );
    }

    const { supabase, customer } = context;
    const body = await request.json();

    const conversationId =
      typeof body.conversationId === "string"
        ? body.conversationId.trim()
        : "";

    const message =
      typeof body.message === "string"
        ? body.message.trim()
        : "";

    if (!conversationId || !message) {
      return NextResponse.json(
        { success: false, message: "Percakapan dan pesan wajib diisi." },
        { status: 400 }
      );
    }

    if (message.length > 3000) {
      return NextResponse.json(
        { success: false, message: "Pesan maksimal 3000 karakter." },
        { status: 400 }
      );
    }

    const { data: conversation, error: conversationError } =
      await supabase
        .from("conversations")
        .select("id, request_id, request_category")
        .eq("id", conversationId)
        .maybeSingle();

    if (conversationError) throw conversationError;

    if (!conversation) {
      return NextResponse.json(
        { success: false, message: "Percakapan tidak ditemukan." },
        { status: 404 }
      );
    }

    let ownsRequest = false;

    if (conversation.request_category === "configuration") {
      const { data, error } = await supabase
        .from("configuration_requests")
        .select("id")
        .eq("id", conversation.request_id)
        .eq("customer_id", customer.id)
        .maybeSingle();

      if (error) throw error;
      ownsRequest = Boolean(data);
    }

    if (conversation.request_category === "enquiry") {
      const { data, error } = await supabase
        .from("vehicle_enquiries")
        .select("id")
        .eq("id", conversation.request_id)
        .eq("customer_id", customer.id)
        .maybeSingle();

      if (error) throw error;
      ownsRequest = Boolean(data);
    }

    if (!ownsRequest) {
      return NextResponse.json(
        { success: false, message: "Akses percakapan ditolak." },
        { status: 403 }
      );
    }

    const { data: savedMessage, error: insertError } = await supabase
      .from("messages")
      .insert({
        conversation_id: conversation.id,
        sender_type: "customer",
        message,
      })
      .select(
        "id, conversation_id, sender_type, message, created_at, read_at"
      )
      .single();

    if (insertError) throw insertError;

    return NextResponse.json({
      success: true,
      message: "Pesan berhasil dikirim.",
      data: savedMessage,
    });
  } catch (error) {
    console.error("CUSTOMER CONCIERGE POST ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengirim pesan." },
      { status: 500 }
    );
  }
}
