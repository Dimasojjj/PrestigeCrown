
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Deposit = {
  id: string;
  auction_id: string;
  amount: number;
  status: string;
  payment_reference: string | null;
  submitted_at: string | null;
  created_at: string;
  customer: {
    full_name: string | null;
    auction_display_name: string | null;
  } | null;
  auction: {
    status: string;
    vehicle: {
      name: string;
      brand: string;
      year: number;
    } | null;
  } | null;
};

const formatRupiah = (amount: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);

const formatDate = (date: string | null) => {
  if (!date) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
};

const statusLabel: Record<string, string> = {
  pending: "MENUNGGU PEMBAYARAN",
  payment_submitted: "MENUNGGU VERIFIKASI",
  verified: "TERVERIFIKASI (DEMO)",
  refund_pending: "MENUNGGU REFUND",
  refunded: "SUDAH DIREFUND",
  forfeited: "DIBATALKAN",
};

function SkeletonRows() {
  return (
    <div className="animate-pulse space-y-4 p-5">
      {[1, 2, 3, 4].map((item) => (
        <div
          key={item}
          className="grid grid-cols-1 gap-4 border-b border-black/5 pb-5 md:grid-cols-5"
        >
          <div className="h-4 rounded bg-black/10" />
          <div className="h-4 rounded bg-black/10" />
          <div className="h-4 rounded bg-black/10" />
          <div className="h-4 rounded bg-black/10" />
          <div className="h-9 rounded bg-black/10" />
        </div>
      ))}
    </div>
  );
}

export default function DepositVerificationClient() {
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const loadDeposits = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const response = await fetch("/api/admin/auction-deposits", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Gagal memuat deposit.");
      }

      setDeposits(result.deposits ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadDeposits();
  }, [loadDeposits]);

  const filteredDeposits = useMemo(() => {
    const query = search.trim().toLowerCase();

    return deposits.filter((deposit) => {
      const matchesStatus =
        filter === "all" || deposit.status === filter;

      const vehicleName = [
        deposit.auction?.vehicle?.brand,
        deposit.auction?.vehicle?.name,
        deposit.auction?.vehicle?.year,
      ]
        .filter(Boolean)
        .join(" ");

      const customerName =
        deposit.customer?.auction_display_name ||
        deposit.customer?.full_name ||
        "";

      const matchesSearch =
        !query ||
        customerName.toLowerCase().includes(query) ||
        vehicleName.toLowerCase().includes(query) ||
        (deposit.payment_reference || "").toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [deposits, filter, search]);

  const pendingCount = deposits.filter(
    (item) => item.status === "payment_submitted"
  ).length;

  const verifiedCount = deposits.filter(
    (item) => item.status === "verified"
  ).length;

  async function verifyDeposit(depositId: string) {
    const confirmed = window.confirm(
      "Tandai referensi deposit ini sebagai terverifikasi dalam simulasi?"
    );

    if (!confirmed) return;

    setVerifyingId(depositId);
    setError("");

    try {
      const response = await fetch("/api/admin/auction-deposits", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ depositId }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Verifikasi gagal.");
      }

      await loadDeposits(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setVerifyingId(null);
    }
  }

  return (
    <div>
      <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="border border-black/5 bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg">
          <p className="text-[9px] tracking-[0.2em] text-black/40">
            TOTAL DEPOSIT
          </p>
          <p className="mt-3 text-3xl font-light">{deposits.length}</p>
        </div>

        <div className="border border-[#c5a46d]/30 bg-[#c5a46d]/10 p-6 transition hover:-translate-y-1">
          <p className="text-[9px] tracking-[0.2em] text-[#8d7044]">
            MENUNGGU VERIFIKASI
          </p>
          <p className="mt-3 text-3xl font-light">{pendingCount}</p>
        </div>

        <div className="border border-black/5 bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg">
          <p className="text-[9px] tracking-[0.2em] text-black/40">
            VERIFIED (DEMO)
          </p>
          <p className="mt-3 text-3xl font-light">{verifiedCount}</p>
        </div>
      </div>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search participant, vehicle, or reference..."
          className="min-w-0 flex-1 border border-black/10 bg-white px-4 py-3 text-xs outline-none transition focus:border-[#b49768]"
        />

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="border border-black/10 bg-white px-4 py-3 text-xs outline-none focus:border-[#b49768]"
        >
          <option value="all">All Status</option>
          <option value="pending">Pending Payment</option>
          <option value="payment_submitted">Awaiting Verification</option>
          <option value="verified">Verified (Demo)</option>
          <option value="refund_pending">Refund Pending</option>
          <option value="refunded">Refunded</option>
          <option value="forfeited">Forfeited</option>
        </select>

        <button
          onClick={() => loadDeposits(true)}
          disabled={refreshing}
          className="border border-[#171817] bg-[#171817] px-5 py-3 text-[9px] tracking-[0.15em] text-white transition hover:bg-[#b49768] hover:border-[#b49768] disabled:opacity-50"
        >
          {refreshing ? "REFRESHING..." : "REFRESH"}
        </button>
      </div>

      {error && (
        <div className="mb-5 border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden border border-black/5 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 px-5 py-5">
          <div>
            <p className="text-[10px] tracking-[0.2em]">
              DEPOSIT SUBMISSIONS
            </p>
            <p className="mt-1 text-[10px] text-black/40">
              Review participant references and demo verification status.
            </p>
          </div>

          <span className="text-[10px] text-black/40">
            {filteredDeposits.length} RECORDS
          </span>
        </div>

        {loading ? (
          <SkeletonRows />
        ) : filteredDeposits.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <p className="text-sm font-light">No deposit records found.</p>
            <p className="mt-2 text-[10px] text-black/40">
              Deposit submissions will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-black/5">
            {filteredDeposits.map((deposit) => {
              const customerName =
                deposit.customer?.auction_display_name ||
                deposit.customer?.full_name ||
                "Unknown participant";

              const vehicle = deposit.auction?.vehicle;
              const canVerify = deposit.status === "payment_submitted";

              return (
                <article
                  key={deposit.id}
                  className="grid gap-5 p-5 transition-colors hover:bg-[#faf9f6] lg:grid-cols-[1.2fr_1.3fr_1fr_1fr_auto] lg:items-center"
                >
                  <div>
                    <p className="text-[9px] tracking-[0.15em] text-black/35">
                      PARTICIPANT
                    </p>
                    <p className="mt-2 text-sm">{customerName}</p>
                    <p className="mt-1 text-[9px] text-black/40">
                      {deposit.id.slice(0, 8).toUpperCase()}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] tracking-[0.15em] text-black/35">
                      VEHICLE
                    </p>
                    <p className="mt-2 text-xs">
                      {vehicle
                        ? `${vehicle.brand} ${vehicle.name} ${vehicle.year}`
                        : "Vehicle unavailable"}
                    </p>
                    <p className="mt-1 text-[9px] text-black/40">
                      Auction: {deposit.auction?.status || "Unknown"}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] tracking-[0.15em] text-black/35">
                      DEPOSIT AMOUNT
                    </p>
                    <p className="mt-2 text-sm">
                      {formatRupiah(Number(deposit.amount))}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] tracking-[0.15em] text-black/35">
                      PAYMENT REFERENCE
                    </p>
                    <p className="mt-2 break-all text-xs">
                      {deposit.payment_reference || "Not submitted"}
                    </p>
                    <p className="mt-1 text-[9px] text-black/40">
                      {formatDate(deposit.submitted_at)}
                    </p>
                  </div>

                  <div className="flex flex-col items-start gap-3 lg:items-end">
                    <span className="border border-black/10 px-3 py-2 text-[8px] tracking-[0.1em] text-black/60">
                      {statusLabel[deposit.status] || deposit.status}
                    </span>

                    {canVerify && (
                      <button
                        onClick={() => verifyDeposit(deposit.id)}
                        disabled={verifyingId !== null}
                        className="min-w-[130px] bg-[#171817] px-4 py-3 text-[9px] tracking-[0.12em] text-white transition hover:bg-[#b49768] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {verifyingId === deposit.id
                          ? "VERIFYING..."
                          : "VERIFY DEMO"}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <p className="mt-4 text-[10px] leading-5 text-black/40">
        Demo notice: verification only changes the application status. It
        does not confirm receipt of funds or connect to a bank or payment
        provider.
      </p>
    </div>
  );
}
