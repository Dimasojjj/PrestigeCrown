"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Settlement = {
  id: string;
  auction_id: string;
  amount: number;
  status: string;
  admin_note: string | null;
  created_at: string;
  is_winner?: boolean;
  vehicle?: { name: string; brand: string; year: number; image: string | null } | null;
};

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

export default function AuctionSettlementsPage() {
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSettlements = useCallback(async () => {
    // Initial loading state is provided by useState; avoid a synchronous effect update.
    

    try {
      const response = await fetch("/api/account/auction-settlements", {
        cache: "no-store",
      });
      const result = await response.json();

      if (response.status === 401) {
        window.location.href = "/login?next=/account/auction-settlements";
        return;
      }
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal mengambil riwayat lelang.");
      }
      setSettlements(result.settlements ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state updates occur after the asynchronous settlements request.
    void loadSettlements();
  }, [loadSettlements]);

  return (
    <main className="min-h-screen overflow-x-clip bg-[#101315] px-5 py-8 text-white sm:px-7 sm:py-10 lg:px-10 lg:py-12">
      <div className="mx-auto max-w-6xl">
        <Link href="/auctions/account" className="mb-8 inline-flex text-[9px] tracking-[0.2em] text-[#c5a46d] transition hover:text-white">← MY ACCOUNT</Link>
        <header className="mb-10">
          <p className="text-[10px] font-semibold tracking-[0.35em] text-[#c5a46d]">
            PRESTIGE CROWN
          </p>
          <h1 className="mt-4 text-[clamp(1.8rem,4vw,3rem)] font-semibold tracking-[-0.045em]">
            WINNER SETTLEMENT
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-white/45">
            Pusat status tindak lanjut untuk lelang yang dimenangkan oleh akun Anda.
          </p>
        </header>

        <div className="mb-6 border border-[#c5a46d]/20 bg-[#c5a46d]/[0.06] p-5">
          <p className="text-[10px] font-semibold tracking-[0.2em] text-[#d5b77f]">
            INFORMASI STATUS
          </p>
          <p className="mt-2 text-xs leading-6 text-white/55">
            Halaman ini menampilkan hasil pemenang dan catatan status tindak lanjut. Tidak ada pembayaran atau transaksi finansial yang diproses di sini.
          </p>
        </div>

        {error && (
          <div className="mb-5 border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="animate-pulse space-y-4">
            {[1, 2, 3].map((item) => (
              <div key={item} className="h-36 border border-white/10 bg-[#111]" />
            ))}
          </div>
        ) : settlements.length === 0 ? (
          <div className="border border-white/10 bg-[#111] px-6 py-16 text-center">
            <p className="text-lg font-medium">Belum Ada Hasil Kemenangan</p>
            <p className="mt-3 text-sm text-white/40">
              Jika akun Anda memenangkan lelang yang telah berakhir, detail kendaraan dan status tindak lanjut akan muncul di halaman ini.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {settlements.map((item) => (
              <article key={item.id} className="border border-white/10 bg-[#111] p-5 md:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <div>
                    <p className="text-[9px] tracking-[0.2em] text-white/35">
                      CATATAN LELANG
                    </p>
                    <p className="mt-2 text-xs text-white/60">
                      {item.vehicle ? `${item.vehicle.brand} ${item.vehicle.name} ${item.vehicle.year}` : `Auction ${item.auction_id.slice(0, 8).toUpperCase()}`}
                    </p>
                    <p className="mt-1 text-[9px] text-white/30">{item.auction_id}</p>
                  </div>
                  <span className="border border-[#c5a46d]/25 bg-[#c5a46d]/10 px-3 py-2 text-[9px] tracking-wider text-[#d5b77f]">
                    {item.status === "awaiting_admin_record" ? "AWAITING ADMIN" : item.status.toUpperCase()}
                  </span>
                </div>

                <div className="grid gap-5 py-5 sm:grid-cols-2">
                  <div>
                    <p className="text-[9px] tracking-[0.2em] text-white/35">
                      NILAI PENAWARAN PEMENANG
                    </p>
                    <p className="mt-2 text-2xl font-light text-[#d5b77f]">
                      {formatRupiah(Number(item.amount) || 0)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] tracking-[0.2em] text-white/35">
                      WAKTU HASIL
                    </p>
                    <p className="mt-2 text-sm">{formatDate(item.created_at)}</p>
                  </div>
                </div>

                {item.status === "awaiting_admin_record" && (
                  <div className="border-t border-white/10 pt-4">
                    <p className="text-[9px] tracking-[0.18em] text-[#d5b77f]">TAHAP SELANJUTNYA</p>
                    <p className="mt-2 text-xs leading-6 text-white/55">Hasil kemenangan telah tercatat. Menunggu pembaruan status tindak lanjut dari Admin pada pusat ini.</p>
                  </div>
                )}
                {item.admin_note && (
                  <div className="border-t border-white/10 pt-4">
                    <p className="text-[9px] tracking-[0.18em] text-white/35">
                      CATATAN ADMIN
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-white/55">
                      {item.admin_note}
                    </p>
                  </div>
                )}

                <div className="mt-5 flex flex-wrap gap-3 border-t border-white/10 pt-5">
                  <Link
                    href="/auctions/follow-up"
                    className="inline-flex items-center justify-center border border-[#c5a46d] bg-[#c5a46d] px-5 py-3 text-[9px] font-semibold tracking-[0.16em] text-[#090909] transition hover:bg-transparent hover:text-[#d5b77f]"
                  >
                    LIHAT PROGRES PELUNASAN →
                  </Link>
                  <Link
                    href="/account/concierge"
                    className="inline-flex items-center justify-center border border-white/20 px-5 py-3 text-[9px] tracking-[0.16em] text-white/75 transition hover:border-[#c5a46d] hover:text-[#d5b77f]"
                  >
                    CHAT DENGAN ADMIN
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
