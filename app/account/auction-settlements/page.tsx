
"use client";

import { useCallback, useEffect, useState } from "react";

type Settlement = {
  id: string;
  auction_id: string;
  amount: number;
  status:
    | "pending"
    | "payment_submitted"
    | "paid"
    | "overdue"
    | "defaulted"
    | "cancelled";
  due_at: string;
  payment_reference: string | null;
  payment_note: string | null;
  payment_submitted_at: string | null;
  verified_at: string | null;
  admin_note: string | null;
  created_at: string;
};

const statusLabels: Record<Settlement["status"], string> = {
  pending: "MENUNGGU PEMBAYARAN",
  payment_submitted: "MENUNGGU VERIFIKASI",
  paid: "PEMBAYARAN LUNAS",
  overdue: "PEMBAYARAN TERLAMBAT",
  defaulted: "SETTLEMENT DEFAULTED",
  cancelled: "DIBATALKAN",
};

const statusColors: Record<Settlement["status"], string> = {
  pending: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  payment_submitted:
    "border-blue-400/30 bg-blue-400/10 text-blue-300",
  paid: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  overdue: "border-red-400/30 bg-red-400/10 text-red-300",
  defaulted: "border-red-500/30 bg-red-500/10 text-red-300",
  cancelled: "border-white/10 bg-white/5 text-white/40",
};

function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

function getRemainingTime(value: string) {
  const remaining = new Date(value).getTime() - Date.now();

  if (remaining <= 0) return "Waktu pembayaran telah berakhir";

  const hours = Math.floor(remaining / 3600000);
  const minutes = Math.floor((remaining % 3600000) / 60000);

  return `${hours} jam ${minutes} menit tersisa`;
}

export default function AuctionSettlementsPage() {
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [references, setReferences] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadSettlements = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/account/auction-settlements", {
        method: "GET",
        cache: "no-store",
      });

      const result = await response.json();

      if (response.status === 401) {
        window.location.href = "/login?next=/account/auction-settlements";
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Gagal mengambil data settlement."
        );
      }

      setSettlements(result.settlements ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengambil data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettlements();
  }, [loadSettlements]);

  async function submitPayment(settlementId: string) {
    const paymentReference = references[settlementId]?.trim() ?? "";
    const paymentNote = notes[settlementId]?.trim() ?? "";

    if (paymentReference.length < 3) {
      setError("Masukkan referensi pembayaran yang valid.");
      return;
    }

    setSubmittingId(settlementId);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/account/auction-settlements", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          settlementId,
          paymentReference,
          paymentNote,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Gagal mengirim informasi pembayaran."
        );
      }

      setSuccess(result.message);
      await loadSettlements();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengirim pembayaran."
      );
    } finally {
      setSubmittingId(null);
    }
  }

  return (
    <main className="min-h-screen bg-[#090909] px-5 py-10 text-white md:px-10 md:py-14">
      <div className="mx-auto max-w-5xl">
        <div className="mb-10">
          <p className="text-[10px] font-semibold tracking-[0.35em] text-[#c5a46d]">
            PRESTIGE CROWN
          </p>

          <h1 className="mt-4 text-2xl font-semibold tracking-wide md:text-4xl">
            AUCTION SETTLEMENTS
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-7 text-white/45">
            Pantau kewajiban pembayaran atas kendaraan yang berhasil
            Anda menangkan dalam proses lelang.
          </p>
        </div>

        {error && (
          <div className="mb-5 border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm text-emerald-300">
            {success}
          </div>
        )}

        {loading ? (
          <div className="border border-white/10 bg-[#111] p-12 text-center text-sm text-white/40">
            Memuat settlement...
          </div>
        ) : settlements.length === 0 ? (
          <div className="border border-white/10 bg-[#111] px-6 py-16 text-center">
            <p className="text-lg font-medium">
              Belum Ada Settlement
            </p>
            <p className="mt-3 text-sm text-white/40">
              Settlement akan muncul di sini apabila Anda terpilih
              sebagai pemenang lelang.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {settlements.map((item) => {
              const expired = new Date(item.due_at).getTime() <= Date.now();

              const canSubmit =
                item.status === "pending" && !expired;

              return (
                <article
                  key={item.id}
                  className="border border-white/10 bg-[#111] p-5 md:p-8"
                >
                  <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-start">
                    <div>
                      <p className="text-[9px] tracking-[0.25em] text-white/35">
                        SETTLEMENT REFERENCE
                      </p>

                      <p className="mt-2 text-xs text-white/60">
                        {item.id.toUpperCase()}
                      </p>
                    </div>

                    <span
                      className={`w-fit border px-3 py-2 text-[9px] font-semibold tracking-wider ${
                        statusColors[item.status]
                      }`}
                    >
                      {statusLabels[item.status]}
                    </span>
                  </div>

                  <div className="grid gap-7 py-7 sm:grid-cols-2">
                    <div>
                      <p className="text-[9px] tracking-[0.2em] text-white/35">
                        TOTAL PEMBAYARAN
                      </p>

                      <p className="mt-3 text-2xl font-semibold text-[#d5b77f] md:text-3xl">
                        {formatRupiah(item.amount)}
                      </p>

                      <p className="mt-2 text-[10px] text-white/35">
                        Berdasarkan nilai penawaran pemenang.
                      </p>
                    </div>

                    <div>
                      <p className="text-[9px] tracking-[0.2em] text-white/35">
                        BATAS PEMBAYARAN
                      </p>

                      <p className="mt-3 text-sm font-medium">
                        {formatDate(item.due_at)}
                      </p>

                      <p
                        className={`mt-2 text-xs ${
                          expired && item.status === "pending"
                            ? "text-red-300"
                            : "text-white/40"
                        }`}
                      >
                        {getRemainingTime(item.due_at)}
                      </p>
                    </div>
                  </div>

                  {canSubmit && (
                    <div className="border-t border-white/10 pt-6">
                      <h2 className="text-sm font-semibold">
                        KONFIRMASI PEMBAYARAN
                      </h2>

                      <p className="mt-2 text-xs leading-6 text-white/40">
                        Masukkan nomor referensi transaksi atau
                        identitas pembayaran yang dapat diperiksa
                        oleh admin.
                      </p>

                      <div className="mt-5 space-y-4">
                        <div>
                          <label
                            htmlFor={`reference-${item.id}`}
                            className="mb-2 block text-[10px] tracking-wider text-white/50"
                          >
                            REFERENSI PEMBAYARAN
                          </label>

                          <input
                            id={`reference-${item.id}`}
                            value={references[item.id] ?? ""}
                            onChange={(event) =>
                              setReferences((previous) => ({
                                ...previous,
                                [item.id]: event.target.value,
                              }))
                            }
                            maxLength={120}
                            placeholder="Masukkan nomor referensi transaksi"
                            className="w-full border border-white/10 bg-black px-4 py-3 text-sm outline-none transition placeholder:text-white/20 focus:border-[#c5a46d]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`note-${item.id}`}
                            className="mb-2 block text-[10px] tracking-wider text-white/50"
                          >
                            KETERANGAN TAMBAHAN
                          </label>

                          <textarea
                            id={`note-${item.id}`}
                            value={notes[item.id] ?? ""}
                            onChange={(event) =>
                              setNotes((previous) => ({
                                ...previous,
                                [item.id]: event.target.value,
                              }))
                            }
                            maxLength={500}
                            rows={3}
                            placeholder="Keterangan pembayaran (opsional)"
                            className="w-full resize-y border border-white/10 bg-black px-4 py-3 text-sm outline-none transition placeholder:text-white/20 focus:border-[#c5a46d]"
                          />
                        </div>

                        <button
                          type="button"
                          disabled={submittingId === item.id}
                          onClick={() => void submitPayment(item.id)}
                          className="w-full bg-[#c5a46d] px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-black transition hover:bg-[#dec18e] disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
                        >
                          {submittingId === item.id
                            ? "MENGIRIM..."
                            : "KIRIM KONFIRMASI PEMBAYARAN"}
                        </button>
                      </div>
                    </div>
                  )}

                  {item.status === "payment_submitted" && (
                    <div className="border-t border-white/10 pt-6">
                      <p className="text-sm font-medium text-blue-300">
                        Pembayaran Menunggu Verifikasi
                      </p>

                      <p className="mt-2 text-xs text-white/45">
                        Referensi: {item.payment_reference || "-"}
                      </p>

                      <p className="mt-2 text-xs text-white/35">
                        Dikirim:{" "}
                        {item.payment_submitted_at
                          ? formatDate(item.payment_submitted_at)
                          : "-"}
                      </p>

                      <p className="mt-3 text-xs leading-6 text-white/35">
                        Admin akan memeriksa informasi pembayaran
                        Anda. Status lunas hanya diberikan setelah
                        pembayaran benar-benar terverifikasi.
                      </p>
                    </div>
                  )}

                  {item.status === "paid" && (
                    <div className="border-t border-white/10 pt-6">
                      <p className="text-sm font-semibold text-emerald-300">
                        PEMBAYARAN BERHASIL DIVERIFIKASI
                      </p>

                      <p className="mt-2 text-xs text-white/40">
                        Terverifikasi:{" "}
                        {item.verified_at
                          ? formatDate(item.verified_at)
                          : "-"}
                      </p>
                    </div>
                  )}

                  {(item.status === "overdue" ||
                    item.status === "defaulted" ||
                    item.status === "cancelled") && (
                    <div className="border-t border-white/10 pt-6">
                      <p className="text-sm text-white/65">
                        {item.status === "overdue"
                          ? "Batas pembayaran telah berakhir. Hubungi admin untuk informasi lebih lanjut."
                          : item.status === "defaulted"
                            ? "Settlement telah ditetapkan default oleh admin."
                            : "Settlement ini telah dibatalkan."}
                      </p>

                      {item.admin_note && (
                        <p className="mt-3 text-xs leading-6 text-white/40">
                          Catatan admin: {item.admin_note}
                        </p>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        <p className="mt-10 text-[10px] leading-6 text-white/30">
          Pengiriman referensi pembayaran bukan bukti bahwa dana
          telah diterima. Pembayaran baru dianggap lunas setelah
          diverifikasi oleh PRESTIGE CROWN.
        </p>
      </div>
    </main>
  );
}
