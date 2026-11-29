
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServer } from "../../../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../../../lib/supabase/auth-server";

export async function POST(request: NextRequest) {
  try {
    const authSupabase = await createSupabaseAuthServer();
    const {
      data: { user },
      error: authError,
    } = await authSupabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Data registrasi tidak valid." },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Data registrasi tidak valid." },
        { status: 400 }
      );
    }

    const displayName = (
      (body as Record<string, unknown>).auction_display_name
    );

    if (
      typeof displayName !== "string" ||
      displayName.trim().length < 2 ||
      displayName.trim().length > 40
    ) {
      return NextResponse.json(
        { error: "Nama peserta harus terdiri dari 2–40 karakter." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseServer();

    const { data: customer, error: customerError } = await supabase
      .from("customers")
      .select("id, auction_access_status")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (customerError) {
      console.error("Auction registration customer error:", customerError);
      throw customerError;
    }

    if (!customer) {
      return NextResponse.json(
        { error: "Data pelanggan tidak ditemukan. Hubungi administrator." },
        { status: 404 }
      );
    }

    if (customer.auction_access_status === "suspended") {
      return NextResponse.json(
        { error: "Akses lelang akun ini sedang ditangguhkan. Silakan hubungi Concierge." },
        { status: 403 }
      );
    }

    if (customer.auction_access_status === "approved") {
      return NextResponse.json({
        success: true,
        status: "approved",
        message: "Akun Anda sudah disetujui sebagai peserta lelang.",
      });
    }

    const { error: updateError } = await supabase
      .from("customers")
      .update({
        auction_display_name: displayName.trim(),
        auction_access_status: "pending",
        auction_verified: false,
      })
      .eq("id", customer.id);

    if (updateError) {
      console.error("Auction registration update error:", updateError);
      throw updateError;
    }

    return NextResponse.json({
      success: true,
      status: "pending",
      message: "Registrasi berhasil dikirim dan menunggu persetujuan admin.",
    });
  } catch (error) {
    console.error("Auction registration error:", error);

    return NextResponse.json(
      { error: "Registrasi peserta lelang gagal diproses." },
      { status: 500 }
    );
  }
}
