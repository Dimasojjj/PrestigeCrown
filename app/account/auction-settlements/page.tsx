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
        throw new Error(result.message || "Unable to load auction records.");
      }
      setSettlements(result.settlements ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state updates occur after the asynchronous settlements request.
    void loadSettlements();
  }, [loadSettlements]);

  return (
    <main className="min-h-screen overflow-x-clip bg-[#F4F6FA] px-5 py-8 text-[#172033] sm:px-7 sm:py-10 lg:px-10 lg:py-12">
      <div className="mx-auto max-w-6xl">
        <Link href="/auctions/account" className="mb-8 inline-flex text-[9px] tracking-[0.2em] text-[#946B24] transition hover:text-[#172033]">← MY ACCOUNT</Link>
        <header className="mb-10">
          <p className="text-[10px] font-semibold tracking-[0.35em] text-[#946B24]">
            PRESTIGE CROWN
          </p>
          <h1 className="mt-4 text-[clamp(1.8rem,4vw,3rem)] font-semibold tracking-[-0.045em]">
            WINNER SETTLEMENT
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-[#667085]">
            Track the next steps for auctions won by your account.
          </p>
        </header>

        <div className="mb-6 border border-[#8B6828]/20 bg-[#8B6828]/[0.06] p-5">
          <p className="text-[10px] font-semibold tracking-[0.2em] text-[#946B24]">
            INFORMASI STATUS
          </p>
          <p className="mt-2 text-xs leading-6 text-[#667085]">
            Halaman ini menampilkan hasil pemenang dan catatan status tindak lanjut. Tidak ada pembayaran atau transaksi finansial yang diproses di sini.
          </p>
        </div>

        {error && (
          <div className="mb-5 border border-[#FDA29B] bg-[#FEF3F2] p-4 text-sm text-[#B42318]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="animate-pulse space-y-4">
            {[1, 2, 3].map((item) => (
              <div key={item} className="h-36 border border-[#E5EAF1] bg-white" />
            ))}
          </div>
        ) : settlements.length === 0 ? (
          <div className="border border-[#E5EAF1] bg-white px-6 py-16 text-center">
            <p className="text-lg font-medium">No Winning Auctions Yet</p>
            <p className="mt-3 text-sm text-[#667085]">
              Jika akun You won this auction yang telah berakhir, detail kendaraan dan status tindak lanjut akan muncul di halaman ini.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {settlements.map((item) => (
              <article key={item.id} className="border border-[#E5EAF1] bg-white p-5 md:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EAF1] pb-4">
                  <div>
                    <p className="text-[9px] tracking-[0.2em] text-[#7A8496]">
                      CATATAN LELANG
                    </p>
                    <p className="mt-2 text-xs text-[#475467]">
                      {item.vehicle ? `${item.vehicle.brand} ${item.vehicle.name} ${item.vehicle.year}` : `Auction ${item.auction_id.slice(0, 8).toUpperCase()}`}
                    </p>
                    <p className="mt-1 text-[9px] text-[#7A8496]">{item.auction_id}</p>
                  </div>
                  <span className="border border-[#8B6828]/25 bg-[#8B6828]/10 px-3 py-2 text-[9px] tracking-wider text-[#946B24]">
                    {item.status === "awaiting_admin_record" ? "AWAITING ADMIN" : item.status.toUpperCase()}
                  </span>
                </div>

                <div className="grid gap-5 py-5 sm:grid-cols-2">
                  <div>
                    <p className="text-[9px] tracking-[0.2em] text-[#7A8496]">
                      NILAI PENAWARAN PEMENANG
                    </p>
                    <p className="mt-2 text-2xl font-light text-[#946B24]">
                      {formatRupiah(Number(item.amount) || 0)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] tracking-[0.2em] text-[#7A8496]">
                      WAKTU HASIL
                    </p>
                    <p className="mt-2 text-sm">{formatDate(item.created_at)}</p>
                  </div>
                </div>

                {item.status === "awaiting_admin_record" && (
                  <div className="border-t border-[#E5EAF1] pt-4">
                    <p className="text-[9px] tracking-[0.18em] text-[#946B24]">TAHAP SELANJUTNYA</p>
                    <p className="mt-2 text-xs leading-6 text-[#667085]">Hasil kemenangan telah tercatat. Awaiting update status tindak lanjut dari Admin pada pusat ini.</p>
                  </div>
                )}
                {item.admin_note && (
                  <div className="border-t border-[#E5EAF1] pt-4">
                    <p className="text-[9px] tracking-[0.18em] text-[#7A8496]">
                      TEAM NOTES
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-[#667085]">
                      {item.admin_note}
                    </p>
                  </div>
                )}

                <div className="mt-5 flex flex-wrap gap-3 border-t border-[#E5EAF1] pt-5">
                  <Link
                    href="/auctions/follow-up"
                    className="inline-flex items-center justify-center border border-[#8B6828] bg-[#8B6828] px-5 py-3 text-[9px] font-semibold tracking-[0.16em] text-white transition hover:bg-transparent hover:text-[#946B24]"
                  >
                    VIEW SETTLEMENT PROGRESS →
                  </Link>
                  <Link
                    href="/account/concierge"
                    className="inline-flex items-center justify-center border border-[#DCE2EC] px-5 py-3 text-[9px] tracking-[0.16em] text-[#344054] transition hover:border-[#8B6828] hover:text-[#946B24]"
                  >
                    CONTACT CONCIERGE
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
