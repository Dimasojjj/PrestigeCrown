"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Settlement = {
  id: string;
  auction_id: string;
  amount: number;
  status: string;
  admin_note: string | null;
  created_at: string;
  customers?: {
    auction_display_name?: string | null;
  } | {
    auction_display_name?: string | null;
  }[] | null;
  auctions?: {
    vehicles?: {
      name?: string;
      brand?: string;
      year?: number;
    } | {
      name?: string;
      brand?: string;
      year?: number;
    }[] | null;
  } | {
    vehicles?: {
      name?: string;
      brand?: string;
      year?: number;
    } | {
      name?: string;
      brand?: string;
      year?: number;
    }[] | null;
  }[] | null;
};

function relation<T>(value: T | T[] | null | undefined): T | null {
  return Array.isArray(value)
    ? value[0] ?? null
    : (value as T | null | undefined) ?? null;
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
      setRefreshing(true);
    }

    try {
      const response = await fetch(
        "/api/admin/auction-settlements",
        { cache: "no-store" }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to load auction history."
        );
      }

      setSettlements(result.settlements ?? []);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state updates follow the asynchronous data request.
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
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(query);
    });
  }, [settlements, search]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/auctions"
          className="inline-flex items-center gap-2 text-[10px] font-semibold tracking-[0.16em] text-[#8B7448] transition hover:text-[#17191B]"
        >
          <span aria-hidden="true">←</span>
          BACK TO AUCTION MANAGEMENT
        </Link>

        <span className="border border-[#D9D2C3] bg-[#F8F6F1] px-3 py-2 text-[9px] font-semibold tracking-[0.16em] text-[#81765F]">
          READ ONLY
        </span>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="border border-[#E5E0D6] bg-white p-5">
          <p className="text-[9px] font-semibold tracking-[0.18em] text-[#898477]">
            TOTAL RECORDS
          </p>
          <p className="mt-3 text-3xl font-light tracking-tight text-[#17191B]">
            {settlements.length}
          </p>
          <p className="mt-2 text-xs text-[#898477]">
            Jumlah catatan hasil lelang tersimpan.
          </p>
        </div>

        <div className="border border-[#E5E0D6] bg-white p-5">
          <p className="text-[9px] font-semibold tracking-[0.18em] text-[#898477]">
            DISPLAYED RESULTS
          </p>
          <p className="mt-3 text-3xl font-light tracking-tight text-[#17191B]">
            {filtered.length}
          </p>
          <p className="mt-2 text-xs text-[#898477]">
            Jumlah catatan sesuai pencarian.
          </p>
        </div>

        <div className="border border-[#E5E0D6] bg-white p-5">
          <p className="text-[9px] font-semibold tracking-[0.18em] text-[#898477]">
            RECORD ACCESS
          </p>
          <p className="mt-3 text-xl font-medium tracking-wide text-[#A88B52]">
            READ ONLY
          </p>
          <p className="mt-2 text-xs text-[#898477]">
            Halaman ini tidak memproses transaksi.
          </p>
        </div>
      </section>

      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="text-[9px] font-semibold tracking-[0.24em] text-[#A88B52]">
              HISTORICAL RECORDS
            </p>
            <h2 className="mt-2 text-2xl font-medium tracking-tight text-[#17191B]">
              Auction History
            </h2>
            <p className="mt-2 max-w-2xl text-xs leading-6 text-[#858176]">
              Halaman ini menyajikan catatan hasil penawaran terdahulu.
              Tidak ada penagihan atau transaksi finansial yang diproses di sini.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void load(true)}
            disabled={refreshing}
            className="inline-flex min-h-11 items-center justify-center border border-[#D8D2C6] bg-white px-5 py-3 text-[9px] font-semibold tracking-[0.16em] text-[#39382F] transition hover:border-[#B99A5D] hover:bg-[#F8F6F1] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {refreshing ? "REFRESHING..." : "REFRESH DATA"}
          </button>
        </div>

        <div className="border border-[#E5E0D6] bg-white p-4">
          <label
            htmlFor="auction-history-search"
            className="mb-2 block text-[9px] font-semibold tracking-[0.16em] text-[#898477]"
          >
            SEARCH AUCTION RECORDS
          </label>

          <input
            id="auction-history-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search participant or vehicle..."
            className="w-full border border-[#E5E0D6] bg-[#FBFAF7] px-4 py-3 text-sm text-[#242522] outline-none transition placeholder:text-[#AAA69C] focus:border-[#B99A5D]"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="animate-pulse space-y-4">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-40 border border-[#E5E0D6] bg-white"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="border border-[#E5E0D6] bg-white px-5 py-16 text-center">
            <p className="text-sm font-medium text-[#39382F]">
              No auction records found
            </p>
            <p className="mt-2 text-xs text-[#898477]">
              {search
                ? "Coba gunakan kata kunci pencarian yang berbeda."
                : "Belum ada catatan hasil lelang yang tersedia."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((item) => {
              const customer = relation(item.customers);
              const auction = relation(item.auctions);
              const vehicle = relation(auction?.vehicles);

              return (
                <article
                  key={item.id}
                  className="border border-[#E5E0D6] bg-white p-5 transition hover:border-[#C9B88F] md:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-5 border-b border-[#EEEAE2] pb-5">
                    <div className="min-w-0">
                      <span className="inline-flex border border-[#DED4BC] bg-[#F8F5ED] px-3 py-2 text-[9px] font-semibold tracking-[0.14em] text-[#917849]">
                        HISTORICAL RECORD
                      </span>

                      <h3 className="mt-4 text-lg font-medium text-[#20211F]">
                        {vehicle?.name ?? "Vehicle not found"}
                      </h3>

                      <p className="mt-1 text-xs text-[#898477]">
                        {[vehicle?.brand, vehicle?.year]
                          .filter(Boolean)
                          .join(" · ") || "Informasi kendaraan tidak tersedia"}
                      </p>
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="text-[9px] font-semibold tracking-[0.16em] text-[#898477]">
                        RECORDED BID VALUE
                      </p>
                      <p className="mt-2 text-xl font-medium text-[#A4874D]">
                        {formatRupiah(Number(item.amount) || 0)}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-5 py-5 sm:grid-cols-2">
                    <div>
                      <p className="text-[9px] font-semibold tracking-[0.16em] text-[#898477]">
                        PARTICIPANT DISPLAY NAME
                      </p>
                      <p className="mt-2 text-sm text-[#34352F]">
                        {customer?.auction_display_name || "Participant"}
                      </p>
                    </div>

                    <div>
                      <p className="text-[9px] font-semibold tracking-[0.16em] text-[#898477]">
                        RECORD DATE
                      </p>
                      <p className="mt-2 text-sm text-[#34352F]">
                        {formatDate(item.created_at)}
                      </p>
                    </div>
                  </div>

                  {item.admin_note && (
                    <div className="border-t border-[#EEEAE2] pt-4">
                      <p className="text-[9px] font-semibold tracking-[0.16em] text-[#898477]">
                        ADMIN NOTE
                      </p>
                      <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-[#77746B]">
                        {item.admin_note}
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        <p className="text-[10px] leading-6 text-[#969186]">
          Riwayat ini merupakan catatan administrasi penawaran. Nilai
          penawaran bukan tagihan; penyelesaian transaksi tetap mengikuti
          konfirmasi dan dokumen resmi penyelenggara.
        </p>
      </section>
    </div>
  );
}
