import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      success: false,
      code: "SIMULATION_ONLY",
      message:
        "Penawaran langsung dinonaktifkan. PRESTIGE CROWN saat ini hanya menyediakan simulasi lelang tanpa transaksi atau komitmen finansial.",
    },
    {
      status: 410,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
