"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Settlement = {
  id: string;
  auction_id: string;
  amount: number;
  status: string;
  admin_note: string | null;
  created_at: string;
  customers?: { auction_display_name?: string | null } | { auction_display_name?: string | null }[] | null;
  auctions?: {
    vehicles?: { name?: string; brand?: string; year?: number } | { name?: string; brand?: string; year?: number }[] | null;
  } | {
    vehicles?: { name?: string; brand?: string; year?: number } | { name?: string; brand?: string; year?: number }[] | null;
  }[] | null;
};

function relation<T>(value: T | T[] | null | undefined): T | null {
  return Array.isArray(value) ? value[0] ?? null : (value as T | null | undefined) ?? null;
}

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

export default function SettlementManagementClient() {
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async (silent = false) => {
    if (silent) {
      await Promise.resolve();
      setRefreshing(true);
    }
    try {
      const response = await fetch("/api/admin/auction-settlements", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal memuat riwayat lelang.");
      }
      setSettlements(result.settlements ?? []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- settlement state is updated after the asynchronous request.
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return settlements.filter((item) => {
      const customer = relation(item.customers);
      const auction = relation(item.auctions);
      const vehicle = relation(auction?.vehicles);
      const searchable = [
        customer?.auction_display_name,
        vehicle?.name,
        vehicle?.brand,
        item.auction_id,
      ].filter(Boolean).join(" ").toLowerCase();
      return searchable.includes(query);
    });
  }, [settlements, search]);

  return (
    <div className="space-y-7">
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "TOTAL CATATAN", value: settlements.length },
          { label: "HASIL DITAMPILKAN", value: settlements.length },
          { label: "MODE", value: "READ ONLY" },
        ].map((item) => (
          <div key={item.label} className="border border-white/10 bg-[#111] p-5">
            <p className="text-[9px] tracking-[0.18em] text-white/40">{item.label}</p>
            <p className="mt-3 text-2xl font-light text-[#d5b77f]">{item.value}</p>
          </div>
        ))}
      </section>

      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="text-[10px] tracking-[0.3em] text-[#c5a46d]">AUCTION RECORDS</p>
            <h2 className="mt-2 text-xl font-semibold">Auction History</h2>
            <p className="mt-1 text-xs text-white/40">
              Catatan hasil lelang lama. Tidak ada penagihan atau transaksi finansial.
            </p>
          </div>
          <button type="button" onClick={() => void load(true)} disabled={refreshing}
            className="border border-white/15 px-5 py-3 text-[10px] font-semibold tracking-[0.18em] transition hover:border-[#c5a46d] hover:text-[#c5a46d] disabled:opacity-40">
            {refreshing ? "MEMUAT..." : "REFRESH DATA"}
          </button>
        </div>

        <input value={search} onChange={(event) => setSearch(event.target.value)}
          placeholder="Cari nama peserta atau kendaraan..."
          className="w-full border border-white/10 bg-[#111] px-4 py-3 text-sm text-white outline-none placeholder:text-white/25 focus:border-[#c5a46d]" />

        {error && <p className="border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300">{error}</p>}

        {loading ? (
          <div className="animate-pulse space-y-4">
            {[1, 2, 3].map((item) => <div key={item} className="h-36 border border-white/10 bg-[#111]" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="border border-white/10 bg-[#111] px-5 py-16 text-center text-sm text-white/50">
            Tidak ada catatan lelang ditemukan.
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((item) => {
              const customer = relation(item.customers);
              const auction = relation(item.auctions);
              const vehicle = relation(auction?.vehicles);
              return (
                <article key={item.id} className="border border-white/10 bg-[#111] p-5 md:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
                    <div>
                      <span className="border border-[#c5a46d]/25 bg-[#c5a46d]/10 px-3 py-2 text-[9px] tracking-wider text-[#d5b77f]">READ ONLY · SIMULATION</span>
                      <h3 className="mt-5 text-lg font-semibold">{vehicle?.name ?? "Kendaraan tidak ditemukan"}</h3>
                      <p className="mt-1 text-xs text-white/40">{[vehicle?.brand, vehicle?.year].filter(Boolean).join(" · ")}</p>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="text-[9px] tracking-[0.2em] text-white/35">NILAI BID TERCATAT</p>
                      <p className="mt-2 text-xl font-semibold text-[#d5b77f]">{formatRupiah(Number(item.amount) || 0)}</p>
                    </div>
                  </div>
                  <div className="grid gap-5 py-5 sm:grid-cols-2">
                    <div>
                      <p className="text-[9px] tracking-[0.18em] text-white/35">NAMA TAMPILAN PESERTA</p>
                      <p className="mt-2 text-sm">{customer?.auction_display_name || "Peserta"}</p>
                    </div>
                    <div>
                      <p className="text-[9px] tracking-[0.18em] text-white/35">WAKTU CATATAN</p>
                      <p className="mt-2 text-sm">{formatDate(item.created_at)}</p>
                    </div>
                  </div>
                  {item.admin_note && (
                    <div className="border-t border-white/10 pt-4">
                      <p className="text-[9px] tracking-[0.18em] text-white/35">CATATAN ADMIN</p>
                      <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-white/55">{item.admin_note}</p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
        <p className="text-[10px] leading-relaxed text-white/30">
          Riwayat ini merupakan catatan administrasi penawaran. Nilai penawaran bukan tagihan; penyelesaian transaksi hanya mengikuti konfirmasi dan dokumen resmi penyelenggara.
        </p>
      </section>
    </div>
  );
}
