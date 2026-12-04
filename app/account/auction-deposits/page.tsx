"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type AuctionOption = {
  id: string;
  vehicle_id: string;
  deposit_amount: number;
  status: string;
  start_at: string;
  end_at: string;
  vehicle: { id: string; name: string; brand: string; year: number; image: string | null; slug: string } | null;
};

type Deposit = {
  id: string;
  auction_id: string;
  amount: number;
  status: string;
  payment_note: string | null;
  submitted_at: string | null;
  verified_at: string | null;
  sender_name: string | null;
  sender_account_number: string | null;
  created_at: string;
  auction?: { id: string; status: string; result_status: string | null; customer_won: boolean; start_at: string; end_at: string; vehicle: { name: string; brand: string; year: number } | null } | null;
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
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

const statusLabels: Record<string, string> = {
  pending: "PERLU PENGAJUAN",
  payment_submitted: "MENUNGGU PEMERIKSAAN",
  verified: "DISETUJUI",
  refund_pending: "REFUND TERTUNDA",
  refunded: "REFUNDED",
  forfeited: "DITUTUP",
};

export default function AuctionDepositsPage() {
  const [auctions, setAuctions] = useState<AuctionOption[]>([]);
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [canSubmit, setCanSubmit] = useState(false);
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [senderNames, setSenderNames] = useState<Record<string, string>>({});
  const [senderAccounts, setSenderAccounts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [uploadingId, setUploadingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    // Initial loading state is provided by useState; avoid a synchronous effect update.
    
    try {
      const response = await fetch("/api/account/auction-deposits", { cache: "no-store" });
      const result = await response.json();
      if (response.status === 401) {
        window.location.href = "/account/login?next=/auctions/deposits";
        return;
      }
      if (!response.ok || !result.success) throw new Error(result.message || "Unable to load deposit records.");
      setAuctions(result.auctions ?? []);
      setDeposits(result.deposits ?? []);
      setCanSubmit(Boolean(result.canSubmit));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deposit records are updated after the asynchronous request.
    void load();
  }, [load]);

  const submit = async (auctionId: string) => {
    const file = files[auctionId];
    const senderName = (senderNames[auctionId] || "").trim();
    const senderAccountNumber = (senderAccounts[auctionId] || "").trim();
    if (!senderName) {
      setError("Sender name is required.");
      return;
    }
    if (!/^000\d{9,13}$/.test(senderAccountNumber)) {
      setError("Kode referensi harus diawali 000 dan berisi 12–16 digit. Jangan masukkan nomor rekening asli.");
      return;
    }
    if (!file) {
      setError("Please select an attachment first.");
      return;
    }
    const form = new FormData();
    form.set("auctionId", auctionId);
    form.set("file", file);
    form.set("senderName", senderName);
    form.set("senderAccountNumber", senderAccountNumber);
    setUploadingId(auctionId);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/account/auction-deposits", {
        method: "POST",
        body: form,
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Lampiran gagal dikirim.");
      setNotice(result.message || "Lampiran berhasil dikirim.");
      setFiles((current) => ({ ...current, [auctionId]: null }));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setUploadingId("");
    }
  };

  const depositByAuction = new Map(deposits.map((deposit) => [deposit.auction_id, deposit]));

  return (
    <main className="min-h-screen overflow-x-clip bg-[#F4F6FA] px-5 py-8 text-[#172033] sm:px-7 sm:py-10 lg:px-10 lg:py-12">
      <div className="mx-auto max-w-6xl">
        <Link href="/auctions/account" className="text-[9px] tracking-[0.25em] text-[#946B24] transition hover:text-[#172033]">
          ← AUCTION CENTER
        </Link>

        <header className="mb-10 mt-8">
          <p className="text-[10px] font-semibold tracking-[0.35em] text-[#946B24]">PRESTIGE CROWN</p>
          <h1 className="mt-4 text-[clamp(1.8rem,4vw,3rem)] font-light tracking-[-0.045em]">AUCTION DEPOSIT</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[#667085]">
            Lengkapi informasi administrasi peserta dan lampiran pendukung untuk pemeriksaan pengajuan. Jangan masukkan nomor rekening, bukti transfer, atau dokumen identitas asli pada halaman ini.
          </p>
        </header>

        {error && <div className="mb-5 border border-[#FDA29B] bg-[#FEF3F2] p-4 text-sm text-[#B42318]">{error}</div>}
        {notice && <div className="mb-5 border border-[#8B6828]/25 bg-[#8B6828]/10 p-4 text-sm text-[#E6D2A7]">{notice}</div>}

        {loading ? (
          <div className="animate-pulse space-y-5">
            {[1, 2, 3].map((item) => <div key={item} className="h-56 border border-[#E5EAF1] bg-white" />)}
          </div>
        ) : auctions.length === 0 ? (
          <div className="border border-[#E5EAF1] bg-white px-6 py-16 text-center">
            <p className="text-lg font-light">Belum Ada Lelang Aktif</p>
            <p className="mt-3 text-sm text-[#667085]">Pengajuan deposit akan tersedia saat lelang dibuka.</p>
          </div>
        ) : (
          <div className="space-y-5">
            {auctions.map((auction) => {
              const deposit = depositByAuction.get(auction.id);
              const waiting = deposit?.status === "payment_submitted";
              const verified = deposit?.status === "verified";
              const needsFile = !deposit || deposit.status === "pending";
              return (
                <article key={auction.id} className="border border-[#E5EAF1] bg-white p-6 md:p-8">
                  <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0">
                      <p className="text-[9px] tracking-[0.22em] text-[#946B24]">AUCTION PARTICIPATION</p>
                      <h2 className="mt-3 text-xl font-light">{auction.vehicle ? `${auction.vehicle.brand} ${auction.vehicle.name} ${auction.vehicle.year}` : "Auction vehicle"}</h2>
                      <p className="mt-3 text-xs text-[#667085]">Mulai: {date(auction.start_at)}</p>
                    </div>
                    <div className="md:text-right">
                      <p className="text-[9px] tracking-[0.2em] text-[#7A8496]">NOMINAL TERCATAT</p>
                      <p className="mt-2 text-xl font-light text-[#946B24]">{rupiah(auction.deposit_amount)}</p>
                      {deposit && <span className="mt-3 inline-flex border border-[#DCE2EC] px-3 py-2 text-[8px] tracking-wider text-[#475467]">{statusLabels[deposit.status] || deposit.status.toUpperCase()}</span>}

                    </div>
                  </div>

                  {deposit?.payment_note && <p className="mt-5 border-l border-[#8B6828]/50 pl-4 text-xs leading-6 text-[#667085]">{deposit.payment_note}</p>}



                  {!canSubmit ? (
                    <div className="mt-6 border border-[#8B6828]/20 bg-[#8B6828]/5 p-4">
                      <p className="text-sm text-[#E6D2A7]">Persetujuan pendaftaran peserta diperlukan sebelum mengajukan deposit.</p>
                      <Link href="/auctions/register" className="mt-4 inline-flex border border-[#8B6828] px-5 py-3 text-[9px] tracking-wider text-[#946B24] transition hover:bg-[#8B6828] hover:text-[#172033]">AUCTION REGISTRATION</Link>
                    </div>
                  ) : verified ? (
                    <div className="mt-6 border border-[#ABEFC6] bg-[#ECFDF3] p-5">
                      <p className="text-sm text-[#067647]">Your submission has been approved.</p>
                      <p className="mt-2 text-xs text-[#667085]">Status untuk kendaraan ini sudah diperbarui.</p>
                      {auction.vehicle?.slug && (
                        <Link href={`/shop/${auction.vehicle.slug}`} className="mt-4 inline-flex border border-[#8B6828] px-5 py-3 text-[9px] tracking-[0.16em] text-[#946B24] transition hover:bg-[#8B6828] hover:text-[#172033]">
                          BACK TO VEHICLE →
                        </Link>
                      )}
                    </div>
                  ) : waiting ? (
                    <div className="mt-6 border border-[#8B6828]/20 bg-[#8B6828]/5 p-4 text-sm text-[#E6D2A7]">Your attachment has been received and is awaiting review.</div>
                  ) : needsFile ? (
                    <div className="mt-6 border-t border-[#E5EAF1] pt-6">
                      <div className="mb-5 rounded-sm border border-[#8B6828]/20 bg-[#8B6828]/[0.06] p-4">
                        <p className="text-[9px] font-semibold tracking-[0.18em] text-[#946B24]">INFORMASI ADMINISTRASI PESERTA</p>
                        <p className="mt-2 text-[10px] leading-5 text-[#667085]">Gunakan nama tampilan dan kode referensi administrasi. Jangan masukkan nomor rekening atau data keuangan asli.</p>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div><label className="block text-[9px] tracking-[0.18em] text-[#667085]" htmlFor={`sender-name-${auction.id}`}>NAMA PENGIRIM</label><input id={`sender-name-${auction.id}`} value={senderNames[auction.id] ?? deposit?.sender_name ?? ""} onChange={(event) => setSenderNames((current) => ({ ...current, [auction.id]: event.target.value }))} maxLength={80} placeholder="Enter sender name" className="mt-2 w-full border border-[#E5EAF1] bg-[#F8FAFC] px-4 py-3 text-xs text-[#172033] outline-none focus:border-[#8B6828]" /></div>
                        <div><label className="block text-[9px] tracking-[0.18em] text-[#667085]" htmlFor={`sender-account-${auction.id}`}>KODE REFERENSI ADMINISTRASI</label><input id={`sender-account-${auction.id}`} inputMode="numeric" value={senderAccounts[auction.id] ?? deposit?.sender_account_number ?? "000000000000"} onChange={(event) => setSenderAccounts((current) => ({ ...current, [auction.id]: event.target.value.replace(/\D/g, "").slice(0, 16) }))} maxLength={16} placeholder="000000000000" className="mt-2 w-full border border-[#E5EAF1] bg-[#F8FAFC] px-4 py-3 text-xs tracking-wider text-[#172033] outline-none focus:border-[#8B6828]" /></div>
                      </div>
                      <label className="mt-5 block text-[9px] tracking-[0.2em] text-[#667085]" htmlFor={`proof-${auction.id}`}>DOKUMEN PENDUKUNG (JPG, PNG, WEBP, PDF · MAKS. 5 MB)</label>
                      <input id={`proof-${auction.id}`} type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                        onChange={(event) => setFiles((current) => ({ ...current, [auction.id]: event.target.files?.[0] ?? null }))}
                        className="mt-3 block w-full text-xs text-[#667085] file:mr-4 file:border-0 file:bg-[#8B6828] file:px-4 file:py-3 file:text-[9px] file:tracking-wider file:text-white hover:file:bg-[#e4c983]" />
                      <button onClick={() => submit(auction.id)} disabled={!files[auction.id] || uploadingId === auction.id}
                        className="mt-5 border border-[#8B6828] bg-[#8B6828] px-6 py-3 text-[9px] tracking-[0.18em] text-white transition hover:bg-transparent hover:text-[#946B24] disabled:cursor-not-allowed disabled:opacity-40">
                        {uploadingId === auction.id ? "MENGIRIM..." : "SEND PENGAJUAN"}
                      </button>
                    </div>
                  ) : (
                    <div className="mt-6 border border-[#E5EAF1] p-4 text-xs leading-6 text-[#667085]">
                      Pengajuan deposit untuk lelang ini sudah memiliki catatan status. Hubungi Concierge jika memerlukan bantuan.
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        <section id="deposit-history" className="mt-12 scroll-mt-8 border-t border-[#E5EAF1] pt-10">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[9px] tracking-[0.25em] text-[#946B24]">ACCOUNT RECORDS</p>
              <h2 className="mt-3 text-2xl font-light tracking-wide">DEPOSIT HISTORY</h2>
              <p className="mt-2 text-xs leading-6 text-[#667085]">Seluruh catatan deposit akun, termasuk lelang yang telah berakhir.</p>
            </div>
            <span className="border border-[#E5EAF1] px-3 py-2 text-[9px] tracking-wider text-[#667085]">{deposits.length} CATATAN</span>
          </div>
          {deposits.length === 0 ? (
            <div className="border border-[#E5EAF1] bg-white px-6 py-12 text-center text-sm text-[#667085]">No deposit records yet.</div>
          ) : (
            <div className="space-y-3">
              {deposits.map((item) => (
                <article key={item.id} className="border border-[#E5EAF1] bg-white p-5 md:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-[8px] tracking-[0.2em] text-[#946B24]">{item.auction?.vehicle?.brand || "PRESTIGE CROWN"}</p>
                      <h3 className="mt-2 text-base font-light">{item.auction?.vehicle?.name || "Auction vehicle"} {item.auction?.vehicle?.year || ""}</h3>
                      <p className="mt-2 text-[9px] text-[#7A8496]">ID: {item.id.slice(0, 8).toUpperCase()} · {date(item.created_at)}</p>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="text-[8px] tracking-[0.18em] text-[#7A8496]">NOMINAL TERCATAT</p>
                      <p className="mt-2 text-lg text-[#946B24]">{rupiah(item.amount)}</p>
                      <span className={`mt-2 inline-flex border px-3 py-2 text-[8px] tracking-wider ${item.status === "refunded" ? "border-emerald-400/30 text-[#067647]" : item.status === "refund_pending" || (item.status === "verified" && item.auction?.status === "ended" && !item.auction?.customer_won && ["winner_selected", "reserve_not_met", "no_bids"].includes(item.auction?.result_status || "")) ? "border-[#FEDF89] text-[#946200]" : "border-[#DCE2EC] text-[#667085]"}`}>{item.status === "verified" && item.auction?.status === "ended" && !item.auction?.customer_won && ["winner_selected", "reserve_not_met", "no_bids"].includes(item.auction?.result_status || "") ? "RETURN PENDING PEMBARUAN" : statusLabels[item.status] || item.status.toUpperCase()}</span>
                    </div>
                  </div>
                  <div className="mt-4 grid gap-3 border-t border-[#E5EAF1] pt-4 sm:grid-cols-2">
                    <p className="text-[10px] text-[#667085]">Nama pengirim: <span className="text-[#344054]">{item.sender_name || "—"}</span></p>
                    <p className="text-[10px] text-[#667085]">No. rekening pengirim: <span className="text-[#344054]">{item.sender_account_number || "—"}</span></p>
                  </div>
                  {item.payment_note && <p className="mt-3 border-l border-[#8B6828]/40 pl-3 text-[10px] leading-6 text-[#667085]">{item.payment_note}</p>}
                  {item.status === "refund_pending" && <p className="mt-4 border border-[#FEDF89] bg-[#FFFAEB] p-3 text-xs text-[#946200]">Return status recorded menunggu pembaruan.</p>}
                  {item.status === "verified" && item.auction?.status === "ended" && !item.auction?.customer_won && ["winner_selected", "reserve_not_met", "no_bids"].includes(item.auction?.result_status || "") && <p className="mt-4 border border-[#FEDF89] bg-[#FFFAEB] p-3 text-xs leading-6 text-[#946200]">Akun Anda tidak tercatat sebagai pemenang. Status pengembalian deposit belum diperbarui pada catatan ini.</p>}
                  {item.status === "refunded" && <p className="mt-4 border border-emerald-300/20 bg-emerald-300/5 p-3 text-xs text-[#067647]">Status catatan pengembalian telah diperbarui.</p>}
                </article>
              ))}
            </div>
          )}
          <p className="mt-5 text-[9px] leading-5 text-[#7A8496]">Riwayat ini hanya menampilkan catatan status pada akun. Tidak ada transfer atau pengembalian dana yang diproses melalui halaman ini.</p>
        </section>
      </div>
    </main>
  );
}
