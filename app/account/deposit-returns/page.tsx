"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Deposit = {
  id: string;
  auction_id: string;
  amount: number;
  status: string;
  created_at: string;
  payment_note: string | null;
  auction?: {
    status: string;
    result_status: string | null;
    customer_won: boolean;
    vehicle: { name: string; brand: string; year: number } | null;
  } | null;
};

function rupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function date(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

function returnState(deposit: Deposit) {
  if (deposit.status === "refunded") return { label: "STATUS TERCATAT SELESAI", detail: "Catatan pengembalian telah diperbarui oleh Admin.", tone: "text-emerald-300 border-emerald-300/25" };
  if (deposit.status === "refund_pending") return { label: "MENUNGGU PEMBARUAN ADMIN", detail: "Catatan pengembalian masih menunggu tindak lanjut Admin.", tone: "text-amber-200 border-amber-200/25" };
  const auction = deposit.auction;
  const finalResult = ["winner_selected", "reserve_not_met", "no_bids"].includes(auction?.result_status || "");
  if (auction?.status === "ended" && !auction.customer_won && finalResult) {
    return { label: "MENUNGGU TINDAK LANJUT", detail: "Hasil lelang sudah tersedia dan akun ini bukan pemenang. Status pengembalian belum diperbarui oleh Admin.", tone: "text-amber-200 border-amber-200/25" };
  }
  if (auction?.customer_won) return { label: "TIDAK TERMASUK PENGEMBALIAN", detail: "Akun ini tercatat sebagai pemenang. Lihat menu Data Pelunasan untuk tindak lanjut pemenang.", tone: "text-[#D7B76A] border-[#D7B76A]/25" };
  return { label: "BELUM ADA HASIL AKHIR", detail: "Status pengembalian akan ditampilkan setelah hasil lelang dan pemeriksaan Admin diperbarui.", tone: "text-white/55 border-white/15" };
}

export default function DepositReturnsPage() {
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    // Initial loading state is provided by useState; avoid a synchronous effect update.
    
    try {
      const response = await fetch("/api/auctions/deposits", { cache: "no-store" });
      const result = await response.json();
      if (response.status === 401) {
        window.location.href = "/account/login?next=/account/deposit-returns";
        return;
      }
      if (!response.ok || !result.success) throw new Error(result.message || "Gagal memuat catatan pengembalian.");
      setDeposits(result.deposits ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deposit history state is updated after the asynchronous request.
    void load();
  }, [load]);

  const returnItems = deposits.filter((item) =>
    item.status === "refunded" ||
    item.status === "refund_pending" ||
    (item.auction?.status === "ended" && !item.auction.customer_won &&
      ["winner_selected", "reserve_not_met", "no_bids"].includes(item.auction.result_status || ""))
  );

  return (
    <main className="min-h-screen overflow-x-clip bg-[#101315] px-5 py-8 text-[#F4F2EC] sm:px-7 sm:py-10 lg:px-10 lg:py-12">
      <div className="mx-auto max-w-6xl">
        <Link href="/auctions/account" className="text-[9px] tracking-[0.25em] text-[#D7B76A] hover:text-white">← MY ACCOUNT</Link>
        <header className="mb-10 mt-8">
          <p className="text-[10px] font-semibold tracking-[0.35em] text-[#D7B76A]">CUSTOMER AUCTION ACCOUNT</p>
          <h1 className="mt-4 text-[clamp(1.8rem,4vw,3rem)] font-light tracking-[-0.045em]">PENGEMBALIAN DEPOSIT</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/45">Pantau catatan status pengembalian deposit dari setiap lelang yang Anda ikuti.</p>
        </header>

        {error && <div className="mb-5 border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300">{error}</div>}

        {loading ? (
          <div className="animate-pulse space-y-4">{[1,2,3].map((n) => <div key={n} className="h-36 border border-white/10 bg-[#202326]" />)}</div>
        ) : returnItems.length === 0 ? (
          <div className="border border-white/10 bg-[#202326] px-6 py-16 text-center">
            <p className="text-lg font-light">Belum Ada Catatan Pengembalian</p>
            <p className="mt-3 text-sm text-white/40">Catatan akan muncul jika hasil lelang dan status deposit Anda memerlukan tindak lanjut pengembalian.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {returnItems.map((item) => {
              const state = returnState(item);
              return (
                <article key={item.id} className="border border-white/10 bg-[#202326] p-6 md:p-7">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-[9px] tracking-[0.2em] text-[#D7B76A]">DEPOSIT RETURN RECORD</p>
                      <h2 className="mt-3 text-lg font-light">{item.auction?.vehicle ? `${item.auction.vehicle.brand} ${item.auction.vehicle.name} ${item.auction.vehicle.year}` : `Auction ${item.auction_id.slice(0,8).toUpperCase()}`}</h2>
                      <p className="mt-2 text-[10px] text-white/35">ID: {item.id.slice(0,8).toUpperCase()} · {date(item.created_at)}</p>
                    </div>
                    <span className={`border px-3 py-2 text-[8px] tracking-wider ${state.tone}`}>{state.label}</span>
                  </div>
                  <div className="mt-5 border-t border-white/10 pt-5">
                    <p className="text-[9px] tracking-[0.18em] text-white/35">NOMINAL PADA CATATAN</p>
                    <p className="mt-2 text-xl font-light text-[#D7B76A]">{rupiah(item.amount)}</p>
                    <p className="mt-3 text-xs leading-6 text-white/55">{state.detail}</p>
                    {item.payment_note && <p className="mt-4 border-l border-[#D7B76A]/40 pl-3 text-xs leading-6 text-white/45">{item.payment_note}</p>}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/auctions/deposits" className="border border-[#D7B76A] px-5 py-3 text-[9px] tracking-[0.16em] text-[#D7B76A] hover:bg-[#D7B76A] hover:text-[#151719]">RIWAYAT DEPOSIT →</Link>
          <Link href="/account/auction-settlements" className="border border-white/15 px-5 py-3 text-[9px] tracking-[0.16em] text-white/65 hover:border-[#D7B76A] hover:text-[#D7B76A]">DATA PELUNASAN →</Link>
          <Link href="/account/concierge" className="border border-[#D7B76A] bg-[#D7B76A] px-5 py-3 text-[9px] tracking-[0.16em] text-[#151719] hover:bg-transparent hover:text-[#D7B76A]">CHAT DENGAN ADMIN →</Link>
        </div>
        <p className="mt-6 text-[9px] leading-5 text-white/30">Halaman ini menampilkan catatan status. Tidak ada transfer atau pengembalian dana yang diproses melalui halaman ini.</p>
      </div>
    </main>
  );
}
