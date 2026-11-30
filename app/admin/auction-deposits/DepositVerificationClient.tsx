"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Deposit = {
  id: string;
  auction_id: string;
  amount: number;
  status: string;
  payment_note: string | null;
  sender_name: string | null;
  sender_account_number: string | null;
  payment_proof_path: string | null;
  proof_url: string | null;
  submitted_at: string | null;
  created_at: string;
  customer: { auction_display_name: string | null } | null;
  auction: {
    status: string;
    vehicle: { name: string; brand: string; year: number } | null;
  } | null;
};

const formatDate = (value: string | null) => {
  if (!value) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
};

const formatRupiah = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

function SkeletonRows() {
  return (
    <div className="animate-pulse space-y-4 p-5">
      {[1, 2, 3, 4].map((item) => (
        <div key={item} className="grid grid-cols-1 gap-4 border-b border-black/5 pb-5 md:grid-cols-5">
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
  const [workingId, setWorkingId] = useState("");
  const [activeTab, setActiveTab] = useState<"pending" | "approved">("pending");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadDeposits = useCallback(async (silent = false) => {
    // Initial skeleton state is owned by useState; refresh state is updated after the request.
    
    try {
      const response = await fetch("/api/admin/auction-deposits", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Gagal memuat deposit.");
      setDeposits(result.deposits ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deposit review state is updated after the asynchronous request.
    void loadDeposits();
  }, [loadDeposits]);

  const review = async (depositId: string, decision: "approve" | "reject") => {
    let note = "";
    if (decision === "reject") {
      const entered = window.prompt("Masukkan catatan perbaikan untuk peserta:");
      if (entered === null) return;
      note = entered.trim();
      if (note.length < 3) {
        setError("Catatan penolakan minimal 3 karakter.");
        return;
      }
    }
    setWorkingId(depositId);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/auction-deposits", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ depositId, decision, note }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Gagal memperbarui deposit.");
      setNotice(result.message || "Status deposit diperbarui.");
      await loadDeposits(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setWorkingId("");
    }
  };

  const filteredDeposits = useMemo(() => {
    const query = search.trim().toLowerCase();
    return deposits.filter((deposit) => {
      const matchesStatus = activeTab === "pending" ? deposit.status === "payment_submitted" || deposit.status === "pending" : deposit.status === "verified";
      const vehicleName = [
        deposit.auction?.vehicle?.brand,
        deposit.auction?.vehicle?.name,
        deposit.auction?.vehicle?.year,
      ].filter(Boolean).join(" ");
      const participant = deposit.customer?.auction_display_name || "";
      return matchesStatus && (!query ||
        participant.toLowerCase().includes(query) ||
        vehicleName.toLowerCase().includes(query));
    });
  }, [deposits, activeTab, search]);

  const submittedCount = deposits.filter((item) => item.status === "payment_submitted").length;
  const verifiedCount = deposits.filter((item) => item.status === "verified").length;
  const pendingCount = deposits.filter((item) => item.status === "pending").length;

  return (
    <div>
      <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          ["MENUNGGU PEMERIKSAAN", submittedCount],
          ["DISETUJUI", verifiedCount],
          ["PERLU PENGAJUAN ULANG", pendingCount],
        ].map(([label, value]) => (
          <div key={String(label)} className="border border-black/5 bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg">
            <p className="text-[9px] tracking-[0.2em] text-black/40">{label}</p>
            <p className="mt-3 text-3xl font-light">{value}</p>
          </div>
        ))}
      </div>

      <div className="mb-5 grid grid-cols-2 border-b border-black/10">
        <button type="button" onClick={() => setActiveTab("pending")}
          className={`relative px-4 py-4 text-[9px] font-semibold tracking-[0.15em] transition ${activeTab === "pending" ? "text-[#806a3d]" : "text-black/40 hover:text-black"}`}>
          MENUNGGU PERSETUJUAN <span className="ml-2 tabular-nums">({submittedCount + pendingCount})</span>
          {activeTab === "pending" && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#a78b55]" />}
        </button>
        <button type="button" onClick={() => setActiveTab("approved")}
          className={`relative px-4 py-4 text-[9px] font-semibold tracking-[0.15em] transition ${activeTab === "approved" ? "text-[#806a3d]" : "text-black/40 hover:text-black"}`}>
          SUDAH DISETUJUI <span className="ml-2 tabular-nums">({verifiedCount})</span>
          {activeTab === "approved" && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#a78b55]" />}
        </button>
      </div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <input value={search} onChange={(event) => setSearch(event.target.value)}
          placeholder="Cari peserta atau kendaraan..."
          className="min-w-0 flex-1 border border-black/10 bg-white px-4 py-3 text-xs outline-none focus:border-[#b49768]" />
        <button onClick={() => loadDeposits(true)} disabled={refreshing}
          className="border border-[#171817] bg-[#171817] px-5 py-3 text-[9px] tracking-[0.15em] text-white transition hover:border-[#b49768] hover:bg-[#b49768] disabled:opacity-50">
          {refreshing ? "MEMUAT..." : "REFRESH"}
        </button>
      </div>

      {error && <div className="mb-5 border border-red-200 bg-red-50 p-4 text-xs text-red-700">{error}</div>}
      {notice && <div className="mb-5 border border-green-200 bg-green-50 p-4 text-xs text-green-800">{notice}</div>}

      <div className="overflow-hidden border border-black/5 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 px-5 py-5">
          <div>
            <p className="text-[10px] tracking-[0.2em]">AUCTION DEPOSIT REVIEW</p>
            <p className="mt-1 text-[10px] text-black/40">Periksa file contoh fiktif. Jangan gunakan halaman ini untuk memverifikasi transfer atau dokumen keuangan sungguhan.</p>
          </div>
          <span className="text-[10px] text-black/40">{filteredDeposits.length} RECORDS</span>
        </div>

        {loading ? <SkeletonRows /> : filteredDeposits.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <p className="text-sm font-light">{activeTab === "pending" ? "Tidak ada pengajuan yang menunggu persetujuan." : "Belum ada pengajuan yang disetujui."}</p>
            <p className="mt-2 text-[10px] text-black/40">{activeTab === "pending" ? "Pengajuan baru akan muncul pada tab ini." : "Pengajuan yang telah disetujui akan tersimpan di sini."}</p>
          </div>
        ) : (
          <div className="divide-y divide-black/5">
            {filteredDeposits.map((deposit) => {
              const vehicle = deposit.auction?.vehicle;
              const waiting = deposit.status === "payment_submitted";
              const statusText = deposit.status === "verified"
                ? "DISETUJUI"
                : waiting ? "MENUNGGU PEMERIKSAAN"
                : deposit.status === "pending" ? "PERLU PENGAJUAN ULANG"
                : deposit.status.toUpperCase();

              return (
                <article key={deposit.id} className="grid gap-5 p-5 lg:grid-cols-[1fr_1.2fr_1fr_1fr] lg:items-center">
                  <div>
                    <p className="text-[9px] tracking-[0.15em] text-black/35">PESERTA</p>
                    <p className="mt-2 text-sm">{deposit.customer?.auction_display_name || "Unknown participant"}</p>
                    <p className="mt-1 text-[9px] text-black/40">{deposit.id.slice(0, 8).toUpperCase()}</p>
                  </div>
                  <div>
                    <p className="text-[9px] tracking-[0.15em] text-black/35">KENDARAAN & NOMINAL</p>
                    <p className="mt-2 text-xs">{vehicle ? `${vehicle.brand} ${vehicle.name} ${vehicle.year}` : "Vehicle unavailable"}</p>
                    <p className="mt-1 text-xs text-[#927648]">{formatRupiah(deposit.amount)}</p>
                  </div>
                  <div>
                    <p className="text-[9px] tracking-[0.15em] text-black/35">DATA PENGIRIM (DUMMY)</p>
                    <p className="mt-2 text-xs">{deposit.sender_name || "Pengirim Dummy"}</p>
                    <p className="mt-1 text-xs tracking-wider text-black/55">{deposit.sender_account_number || "000000000000"}</p>
                  </div>
                  <div>
                    <p className="text-[9px] tracking-[0.15em] text-black/35">PENGAJUAN</p>
                    <p className="mt-2 text-xs">{formatDate(deposit.submitted_at)}</p>
                    <span className="mt-2 inline-flex border border-black/10 px-3 py-2 text-[8px] tracking-[0.1em]">{statusText}</span>
                    {deposit.payment_note && <p className="mt-2 max-w-sm text-[10px] leading-5 text-black/45">{deposit.payment_note}</p>}
                  </div>
                  <div className="flex flex-wrap gap-2 lg:justify-end">
                    {deposit.proof_url ? (
                      <a href={deposit.proof_url} target="_blank" rel="noreferrer"
                        className="border border-black/15 px-4 py-3 text-[9px] tracking-wider transition hover:border-[#b49768] hover:bg-[#b49768] hover:text-white">
                        LIHAT FILE CONTOH
                      </a>
                    ) : <span className="self-center text-[9px] text-black/35">TIDAK ADA LAMPIRAN</span>}
                    {waiting && (
                      <>
                        <button onClick={() => review(deposit.id, "approve")} disabled={workingId === deposit.id}
                          className="border border-[#9a8050] bg-[#9a8050] px-4 py-3 text-[9px] tracking-wider text-white transition hover:bg-[#75613d] disabled:opacity-50">
                          {workingId === deposit.id ? "MEMPROSES..." : "SETUJUI"}
                        </button>
                        <button onClick={() => review(deposit.id, "reject")} disabled={workingId === deposit.id}
                          className="border border-red-200 px-4 py-3 text-[9px] tracking-wider text-red-700 transition hover:bg-red-50 disabled:opacity-50">
                          TOLAK
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
