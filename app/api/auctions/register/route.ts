import { NextResponse } from "next/server";

// Retired legacy endpoint. Participant applications must use the
// reviewed simulation registration flow at /api/account/auction-verification.
export async function POST() {
  return NextResponse.json(
    {
      success: false,
      error: "Endpoint registrasi lama sudah dinonaktifkan. Gunakan halaman registrasi peserta simulasi.",
    },
    { status: 410 }
  );
}
