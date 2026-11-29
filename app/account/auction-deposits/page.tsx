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
  const [loading, setLoading] = useState(true);
  const [uploadingId, setUploadingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/account/auction-deposits", { cache: "no-store" });
      const result = await response.json();
      if (response.status === 401) {
        window.location.href = "/account/login?next=/account/auction-deposits";
        return;
      }
      if (!response.ok || !result.success) throw new Error(result.message || "Gagal memuat data deposit.");
      setAuctions(result.auctions ?? []);
      setDeposits(result.deposits ?? []);
      setCanSubmit(Boolean(result.canSubmit));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const submit = async (auctionId: string) => {
    const file = files[auctionId];
    if (!file) {
      setError("Pilih lampiran terlebih dahulu.");
      return;
    }
    const form = new FormData();
    form.set("auctionId", auctionId);
    form.set("file", file);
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
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setUploadingId("");
    }
  };

  const depositByAuction = new Map(deposits.map((deposit) => [deposit.auction_id, deposit]));

  return (
    <main className="min-h-screen bg-[#151719] px-5 py-10 text-[#F4F2EC] md:px-10 md:py-14">
      <div className="mx-auto max-w-5xl">
        <Link href="/account" className="text-[9px] tracking-[0.25em] text-[#D7B76A] transition hover:text-white">
          ← MY ACCOUNT
        </Link>

        <header className="mb-10 mt-8">
          <p className="text-[10px] font-semibold tracking-[0.35em] text-[#D7B76A]">PRESTIGE CROWN</p>
          <h1 className="mt-4 text-2xl font-light tracking-wide md:text-4xl">AUCTION DEPOSIT</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/45">
            Ini adalah deposit demonstrasi dengan nominal fiktif. Hanya gunakan lampiran contoh buatan sendiri; jangan unggah bukti transfer, rekening, mutasi, KTP, atau dokumen keuangan asli. Tidak ada pembayaran atau pengiriman uang.
          </p>
        </header>

        {error && <div className="mb-5 border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300">{error}</div>}
        {notice && <div className="mb-5 border border-[#D7B76A]/25 bg-[#D7B76A]/10 p-4 text-sm text-[#E6D2A7]">{notice}</div>}

        {loading ? (
          <div className="animate-pulse space-y-5">
            {[1, 2, 3].map((item) => <div key={item} className="h-56 border border-white/10 bg-[#202326]" />)}
          </div>
        ) : auctions.length === 0 ? (
          <div className="border border-white/10 bg-[#202326] px-6 py-16 text-center">
            <p className="text-lg font-light">Belum Ada Lelang Aktif</p>
            <p className="mt-3 text-sm text-white/40">Pengajuan deposit akan tersedia saat lelang dibuka.</p>
          </div>
        ) : (
          <div className="space-y-5">
            {auctions.map((auction) => {
              const deposit = depositByAuction.get(auction.id);
              const waiting = deposit?.status === "payment_submitted";
              const verified = deposit?.status === "verified";
              const needsFile = !deposit || deposit.status === "pending";
              return (
                <article key={auction.id} className="border border-white/10 bg-[#202326] p-6 md:p-8">
                  <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0">
                      <p className="text-[9px] tracking-[0.22em] text-[#D7B76A]">AUCTION PARTICIPATION</p>
                      <h2 className="mt-3 text-xl font-light">{auction.vehicle ? `${auction.vehicle.brand} ${auction.vehicle.name} ${auction.vehicle.year}` : "Auction vehicle"}</h2>
                      <p className="mt-3 text-xs text-white/40">Mulai: {date(auction.start_at)}</p>
                    </div>
                    <div className="md:text-right">
                      <p className="text-[9px] tracking-[0.2em] text-white/35">NOMINAL DEMONSTRASI</p>
                      <p className="mt-2 text-xl font-light text-[#D7B76A]">{rupiah(auction.deposit_amount)}</p>
                      {deposit && <span className="mt-3 inline-flex border border-white/15 px-3 py-2 text-[8px] tracking-wider text-white/65">{statusLabels[deposit.status] || deposit.status.toUpperCase()}</span>}
                      {deposit && <div className="mt-4 space-y-2 text-left md:text-right"><p className="text-[9px] tracking-[0.16em] text-white/35">DATA PENGIRIM (DUMMY)</p><p className="text-xs text-white/70">Nama Pengirim: {deposit.sender_name || "Pengirim Dummy"}</p><p className="text-xs text-white/70">No. Rekening Pengirim: {deposit.sender_account_number || "000000000000"}</p></div>}
                    </div>
                  </div>

                  {deposit?.payment_note && <p className="mt-5 border-l border-[#D7B76A]/50 pl-4 text-xs leading-6 text-white/50">{deposit.payment_note}</p>}

                  <div className="mt-6 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2"><div><label className="block text-[9px] tracking-[0.18em] text-white/40">NAMA PENGIRIM (DUMMY)</label><input readOnly value={deposit?.sender_name || "Pengirim Dummy"} className="mt-2 w-full border border-white/10 bg-[#191c1e] px-4 py-3 text-xs text-white/65 outline-none" /></div><div><label className="block text-[9px] tracking-[0.18em] text-white/40">NO. REKENING PENGIRIM (DUMMY)</label><input readOnly value={deposit?.sender_account_number || "000000000000"} className="mt-2 w-full border border-white/10 bg-[#191c1e] px-4 py-3 text-xs tracking-wider text-white/65 outline-none" /></div></div>

                  {!canSubmit ? (
                    <div className="mt-6 border border-[#D7B76A]/20 bg-[#D7B76A]/5 p-4">
                      <p className="text-sm text-[#E6D2A7]">Persetujuan pendaftaran peserta diperlukan sebelum mengajukan deposit.</p>
                      <Link href="/auctions/register" className="mt-4 inline-flex border border-[#D7B76A] px-5 py-3 text-[9px] tracking-wider text-[#D7B76A] transition hover:bg-[#D7B76A] hover:text-[#151719]">REGISTRASI PESERTA LELANG</Link>
                    </div>
                  ) : verified ? (
                    <div className="mt-6 border border-emerald-400/20 bg-emerald-400/5 p-5">
                      <p className="text-sm text-emerald-200">Pengajuan telah disetujui.</p>
                      <p className="mt-2 text-xs text-white/45">Status untuk kendaraan ini sudah diperbarui.</p>
                      {auction.vehicle?.slug && (
                        <Link href={`/shop/${auction.vehicle.slug}`} className="mt-4 inline-flex border border-[#D7B76A] px-5 py-3 text-[9px] tracking-[0.16em] text-[#D7B76A] transition hover:bg-[#D7B76A] hover:text-[#151719]">
                          KEMBALI KE KENDARAAN →
                        </Link>
                      )}
                    </div>
                  ) : waiting ? (
                    <div className="mt-6 border border-[#D7B76A]/20 bg-[#D7B76A]/5 p-4 text-sm text-[#E6D2A7]">Lampiran diterima. Menunggu pemeriksaan Admin.</div>
                  ) : needsFile ? (
                    <div className="mt-6 border-t border-white/10 pt-6">
                      <label className="block text-[9px] tracking-[0.2em] text-white/45" htmlFor={`proof-${auction.id}`}>PILIH FILE CONTOH FIKTIF (JPG, PNG, WEBP, PDF · MAKS. 5 MB)</label>
                      <input id={`proof-${auction.id}`} type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                        onChange={(event) => setFiles((current) => ({ ...current, [auction.id]: event.target.files?.[0] ?? null }))}
                        className="mt-3 block w-full text-xs text-white/55 file:mr-4 file:border-0 file:bg-[#D7B76A] file:px-4 file:py-3 file:text-[9px] file:tracking-wider file:text-[#151719] hover:file:bg-[#e4c983]" />
                      <button onClick={() => submit(auction.id)} disabled={!files[auction.id] || uploadingId === auction.id}
                        className="mt-5 border border-[#D7B76A] bg-[#D7B76A] px-6 py-3 text-[9px] tracking-[0.18em] text-[#151719] transition hover:bg-transparent hover:text-[#D7B76A] disabled:cursor-not-allowed disabled:opacity-40">
                        {uploadingId === auction.id ? "MENGIRIM..." : "KIRIM CONTOH DEMONSTRASI"}
                      </button>
                    </div>
                  ) : (
                    <div className="mt-6 border border-white/10 p-4 text-xs leading-6 text-white/45">
                      Pengajuan deposit untuk lelang ini sudah memiliki catatan status. Hubungi Concierge jika memerlukan bantuan.
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

      </div>
    </main>
  );
}
