
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type SettlementStatus =
  | "pending"
  | "payment_submitted"
  | "paid"
  | "overdue"
  | "defaulted"
  | "cancelled";

type Settlement = {
  id: string;
  auction_id: string;
  winning_bid_id: string;
  customer_id: string;
  amount: number;
  status: SettlementStatus;
  due_at: string;
  payment_reference: string | null;
  payment_note: string | null;
  payment_submitted_at: string | null;
  verified_at: string | null;
  admin_note: string | null;
  created_at: string;
  customers?: {
    full_name?: string;
    email?: string | null;
    phone?: string | null;
    auction_display_name?: string | null;
  } | null;
  auctions?: {
    vehicle_id?: string;
    start_at?: string;
    end_at?: string;
    result_status?: string | null;
    vehicles?: {
      name?: string;
      brand?: string;
      year?: number;
      image?: string | null;
    } | null;
  } | null;
};

const STATUS_LABELS: Record<SettlementStatus, string> = {
  pending: "MENUNGGU PEMBAYARAN",
  payment_submitted: "MENUNGGU VERIFIKASI",
  paid: "LUNAS",
  overdue: "TERLAMBAT",
  defaulted: "DEFAULTED",
  cancelled: "DIBATALKAN",
};

const STATUS_STYLES: Record<SettlementStatus, string> = {
  pending: "border-white/15 bg-white/5 text-white/60",
  payment_submitted: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  paid: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  overdue: "border-red-400/30 bg-red-400/10 text-red-300",
  defaulted: "border-red-500/30 bg-red-500/10 text-red-300",
  cancelled: "border-white/10 bg-white/5 text-white/35",
};

const formatRupiah = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

const formatDate = (value: string | null) => {
  if (!value) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
};

const getRelation = <T,>(value: T | T[] | null | undefined): T | null => {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
};

export default function SettlementManagementClient() {
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loadSettlements = useCallback(async (silent = false) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setErrorMessage("");

    try {
      const response = await fetch("/api/admin/auction-settlements", {
        method: "GET",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Gagal mengambil data settlement."
        );
      }

      setSettlements(result.settlements ?? []);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat mengambil data."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadSettlements();
  }, [loadSettlements]);

  const filteredSettlements = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return settlements.filter((item) => {
      const customer = getRelation(item.customers);
      const auction = getRelation(item.auctions);
      const vehicle = getRelation(auction?.vehicles);

      const matchesFilter =
        filter === "all" || item.status === filter;

      const searchable = [
        customer?.full_name,
        customer?.email,
        customer?.auction_display_name,
        vehicle?.name,
        vehicle?.brand,
        item.payment_reference,
        item.auction_id,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesFilter && searchable.includes(keyword);
    });
  }, [settlements, filter, search]);

  const statistics = useMemo(() => {
    return {
      total: settlements.length,
      submitted: settlements.filter(
        (item) => item.status === "payment_submitted"
      ).length,
      pending: settlements.filter(
        (item) => item.status === "pending"
      ).length,
      overdue: settlements.filter(
        (item) => item.status === "overdue"
      ).length,
      paid: settlements.filter(
        (item) => item.status === "paid"
      ).length,
      defaulted: settlements.filter(
        (item) => item.status === "defaulted"
      ).length,
      cancelled: settlements.filter(
        (item) => item.status === "cancelled"
      ).length,
    };
  }, [settlements]);

  async function processSettlement(
    settlement: Settlement,
    action: "paid" | "defaulted"
  ) {
    const customer = getRelation(settlement.customers);
    const auction = getRelation(settlement.auctions);
    const vehicle = getRelation(auction?.vehicles);

    if (action === "paid") {
      const confirmed = window.confirm(
        [
          "KONFIRMASI PEMBAYARAN",
          "",
          `Peserta: ${customer?.full_name ?? "-"}`,
          `Kendaraan: ${vehicle?.name ?? "-"}`,
          `Nominal: ${formatRupiah(settlement.amount)}`,
          "",
          "Pastikan dana benar-benar sudah diterima dan cocok dengan referensi pembayaran.",
          "Setelah dikonfirmasi, kendaraan akan ditandai SOLD.",
        ].join("\n")
      );

      if (!confirmed) return;
    }

    let adminNote: string | null = null;

    if (action === "defaulted") {
      adminNote = window.prompt(
        "Masukkan alasan peserta ditetapkan default:"
      )?.trim() ?? null;

      if (!adminNote) {
        setErrorMessage("Alasan default wajib diisi.");
        return;
      }
    }

    setProcessingId(settlement.id);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const response = await fetch("/api/admin/auction-settlements", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          settlementId: settlement.id,
          action,
          adminNote,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Gagal memproses settlement."
        );
      }

      setSuccessMessage(result.message);
      await loadSettlements(true);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat memproses settlement."
      );
    } finally {
      setProcessingId(null);
    }
  }

  const filterOptions = [
    { value: "all", label: "SEMUA" },
    { value: "payment_submitted", label: "MENUNGGU VERIFIKASI" },
    { value: "pending", label: "PENDING" },
    { value: "overdue", label: "OVERDUE" },
    { value: "paid", label: "LUNAS" },
    { value: "defaulted", label: "DEFAULTED" },
    { value: "cancelled", label: "DIBATALKAN" },
  ];

  return (
    <div className="space-y-8">
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        {[
          { label: "TOTAL SETTLEMENT", value: statistics.total },
          { label: "MENUNGGU VERIFIKASI", value: statistics.submitted },
          { label: "MENUNGGU BAYAR", value: statistics.pending },
          { label: "TERLAMBAT", value: statistics.overdue },
          { label: "LUNAS", value: statistics.paid },
          { label: "DEFAULTED", value: statistics.defaulted },
          { label: "DIBATALKAN", value: statistics.cancelled },
        ].map((item) => (
          <div
            key={item.label}
            className="border border-white/10 bg-[#111] p-4 md:p-5"
          >
            <p className="text-[9px] font-semibold tracking-[0.18em] text-white/40">
              {item.label}
            </p>
            <p className="mt-3 text-2xl font-semibold tracking-tight">
              {item.value}
            </p>
          </div>
        ))}
      </section>

      {errorMessage && (
        <div className="border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-300">
          {successMessage}
        </div>
      )}

      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="text-[10px] tracking-[0.3em] text-[#c5a46d]">
              FINANCIAL CONTROL
            </p>
            <h2 className="mt-2 text-xl font-semibold">
              Settlement Registry
            </h2>
            <p className="mt-1 text-xs text-white/40">
              Kelola kewajiban pembayaran pemenang lelang.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadSettlements(true)}
            disabled={refreshing}
            className="border border-white/15 px-5 py-3 text-[10px] font-semibold tracking-[0.18em] transition hover:border-[#c5a46d] hover:text-[#c5a46d] disabled:opacity-40"
          >
            {refreshing ? "MEMUAT..." : "↻ REFRESH DATA"}
          </button>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari peserta, kendaraan, email, atau referensi..."
            className="min-w-0 flex-1 border border-white/10 bg-[#111] px-4 py-3 text-sm text-white outline-none placeholder:text-white/25 focus:border-[#c5a46d]"
          />

          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className="border border-white/10 bg-[#111] px-4 py-3 text-xs text-white outline-none focus:border-[#c5a46d]"
          >
            {filterOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="border border-white/10 bg-[#111] px-5 py-16 text-center text-sm text-white/40">
            Memuat data settlement...
          </div>
        ) : filteredSettlements.length === 0 ? (
          <div className="border border-white/10 bg-[#111] px-5 py-16 text-center">
            <p className="text-sm text-white/60">
              Tidak ada settlement ditemukan.
            </p>
            <p className="mt-2 text-xs text-white/30">
              Coba ubah filter atau kata kunci pencarian.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredSettlements.map((item) => {
              const customer = getRelation(item.customers);
              const auction = getRelation(item.auctions);
              const vehicle = getRelation(auction?.vehicles);

              const isProcessing = processingId === item.id;

              return (
                <article
                  key={item.id}
                  className="border border-white/10 bg-[#111] p-5 md:p-6"
                >
                  <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 md:flex-row md:items-start">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`border px-2.5 py-1 text-[9px] font-semibold tracking-wider ${
                            STATUS_STYLES[item.status]
                          }`}
                        >
                          {STATUS_LABELS[item.status]}
                        </span>

                        <span className="text-[10px] text-white/30">
                          ID: {item.id.slice(0, 8).toUpperCase()}
                        </span>
                      </div>

                      <h3 className="mt-4 text-lg font-semibold">
                        {vehicle?.name ?? "Kendaraan tidak ditemukan"}
                      </h3>

                      <p className="mt-1 text-xs text-white/40">
                        {[vehicle?.brand, vehicle?.year]
                          .filter(Boolean)
                          .join(" · ") || "PRESTIGE CROWN AUCTION"}
                      </p>
                    </div>

                    <div className="md:text-right">
                      <p className="text-[9px] tracking-[0.2em] text-white/35">
                        WINNING BID AMOUNT
                      </p>
                      <p className="mt-2 text-xl font-semibold text-[#d5b77f]">
                        {formatRupiah(item.amount)}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-6 py-5 md:grid-cols-2 xl:grid-cols-4">
                    <div>
                      <p className="text-[9px] tracking-[0.18em] text-white/35">
                        PEMENANG
                      </p>
                      <p className="mt-2 text-sm font-medium">
                        {customer?.full_name ?? "-"}
                      </p>
                      <p className="mt-1 break-all text-xs text-white/40">
                        {customer?.email ?? "-"}
                      </p>
                      <p className="mt-1 text-xs text-white/40">
                        {customer?.phone ?? "-"}
                      </p>
                      {customer?.auction_display_name && (
                        <p className="mt-2 text-[10px] text-[#c5a46d]">
                          Alias: {customer.auction_display_name}
                        </p>
                      )}
                    </div>

                    <div>
                      <p className="text-[9px] tracking-[0.18em] text-white/35">
                        BATAS PEMBAYARAN
                      </p>
                      <p className="mt-2 text-sm">
                        {formatDate(item.due_at)}
                      </p>
                      <p className="mt-1 text-[10px] text-white/35">
                        Zona waktu WIB
                      </p>
                    </div>

                    <div>
                      <p className="text-[9px] tracking-[0.18em] text-white/35">
                        REFERENSI PEMBAYARAN
                      </p>
                      <p className="mt-2 break-all text-sm text-white/80">
                        {item.payment_reference || "Belum dikirim"}
                      </p>
                      <p className="mt-1 text-xs text-white/35">
                        {item.payment_submitted_at
                          ? formatDate(item.payment_submitted_at)
                          : "Belum ada pengajuan"}
                      </p>
                    </div>

                    <div>
                      <p className="text-[9px] tracking-[0.18em] text-white/35">
                        KETERANGAN PESERTA
                      </p>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-white/65">
                        {item.payment_note || "-"}
                      </p>
                    </div>
                  </div>

                  {item.admin_note && (
                    <div className="mb-5 border-l-2 border-[#c5a46d] bg-white/[0.03] px-4 py-3">
                      <p className="text-[9px] tracking-[0.15em] text-white/35">
                        CATATAN ADMIN
                      </p>
                      <p className="mt-1 text-xs text-white/65">
                        {item.admin_note}
                      </p>
                    </div>
                  )}

                  <div className="flex flex-col justify-between gap-4 border-t border-white/10 pt-5 sm:flex-row sm:items-center">
                    <p className="text-[10px] text-white/30">
                      Dibuat: {formatDate(item.created_at)}
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {item.status === "payment_submitted" && (
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() =>
                            void processSettlement(item, "paid")
                          }
                          className="bg-[#c5a46d] px-5 py-3 text-[10px] font-bold tracking-[0.14em] text-black transition hover:bg-[#dec18e] disabled:opacity-40"
                        >
                          {isProcessing
                            ? "MEMPROSES..."
                            : "VERIFIKASI PEMBAYARAN"}
                        </button>
                      )}

                      {(item.status === "overdue" ||
                        (item.status === "pending" &&
                          new Date(item.due_at).getTime() <= Date.now())) && (
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() =>
                            void processSettlement(item, "defaulted")
                          }
                          className="border border-red-400/30 px-5 py-3 text-[10px] font-semibold tracking-[0.14em] text-red-300 transition hover:bg-red-400/10 disabled:opacity-40"
                        >
                          TETAPKAN DEFAULT
                        </button>
                      )}

                      {item.status === "pending" && (
                        <span className="self-center text-[10px] text-white/30">
                          Menunggu pembayaran peserta
                        </span>
                      )}

                      {item.status === "paid" && (
                        <span className="self-center text-[10px] font-semibold tracking-wider text-emerald-300">
                          PEMBAYARAN TERVERIFIKASI
                        </span>
                      )}

                      {item.status === "defaulted" && (
                        <span className="self-center text-[10px] font-semibold tracking-wider text-red-300">
                          DEFAULT DITETAPKAN
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <p className="text-[10px] leading-relaxed text-white/30">
          Catatan: Verifikasi pembayaran hanya dilakukan setelah admin
          memastikan dana benar-benar diterima. Pengiriman referensi
          pembayaran oleh peserta bukan bukti bahwa dana telah masuk.
          Sistem saat ini belum terhubung ke payment gateway.
        </p>
      </section>
    </div>
  );
}
