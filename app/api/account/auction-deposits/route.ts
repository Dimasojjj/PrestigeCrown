import { NextResponse } from "next/server";

function simulationOnlyResponse() {
  return NextResponse.json(
    {
      success: false,
      code: "SIMULATION_ONLY",
      message:
        "Fitur deposit dan pengiriman referensi pembayaran dinonaktifkan. PRESTIGE CROWN saat ini hanya menyediakan simulasi tanpa pembayaran atau transaksi finansial.",
    },
    {
      status: 410,
      headers: { "Cache-Control": "no-store" },
    }
  );
}

export async function POST() {
  return simulationOnlyResponse();
}

export async function PATCH() {
  return simulationOnlyResponse();
}
