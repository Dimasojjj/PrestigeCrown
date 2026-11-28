import { NextResponse } from "next/server";
import { createSupabaseAuthServer } from "@/lib/supabase/auth-server";

export async function GET() {
  try {
    const supabase = await createSupabaseAuthServer();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user?.email) {
      return NextResponse.json(
        { error: "Sesi login tidak ditemukan. Silakan login kembali." },
        { status: 401 }
      );
    }

    const adminEmails = (process.env.ADMIN_EMAIL || "")
      .split(",")
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean);

    if (adminEmails.length === 0) {
      return NextResponse.json(
        { error: "Konfigurasi ADMIN_EMAIL belum tersedia di server." },
        { status: 500 }
      );
    }

    const isAdmin = adminEmails.includes(user.email.toLowerCase());

    return NextResponse.json({
      destination: isAdmin ? "/admin" : "/account",
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memeriksa akses akun. Silakan coba kembali." },
      { status: 500 }
    );
  }
}