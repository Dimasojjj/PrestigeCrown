"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Vehicle = {
  id: string; slug: string; name: string; brand: string; year: number | null;
  image: string | null; model_3d_url: string | null; status: string;
};
type SelectedItem = {
  id: string; vehicle_id: string; display_order: number; presentation_mode: "photo" | "3d";
  vehicles: Vehicle | Vehicle[];
};

export default function SelectedCollectionAdminPage() {
  const [items, setItems] = useState<SelectedItem[]>([]);
  const [available, setAvailable] = useState<Vehicle[]>([]);
  const [vehicleId, setVehicleId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/selected-collection", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Gagal memuat koleksi.");
      setItems(result.data.selected || []);
      setAvailable(result.data.available || []);
    } catch (error) {
      setFeedback({ type: "error", message: error instanceof Error ? error.message : "Gagal memuat koleksi." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const request = async (method: "POST" | "PATCH" | "DELETE", body?: Record<string, string>, id?: string) => {
    setSaving(true);
    setFeedback(null);
    try {
      const response = await fetch(id ? `/api/admin/selected-collection?id=${encodeURIComponent(id)}` : "/api/admin/selected-collection", {
        method,
        headers: method === "DELETE" ? undefined : { "Content-Type": "application/json" },
        body: method === "DELETE" ? undefined : JSON.stringify(body || {}),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Perubahan gagal disimpan.");
      setFeedback({ type: "success", message: result.message || "Perubahan berhasil disimpan." });
      await load();
    } catch (error) {
      setFeedback({ type: "error", message: error instanceof Error ? error.message : "Perubahan gagal disimpan." });
    } finally {
      setSaving(false);
    }
  };

  const selectedVehicle = (item: SelectedItem) => Array.isArray(item.vehicles) ? item.vehicles[0] : item.vehicles;
  const canAdd = useMemo(() => available.some((vehicle) => vehicle.id === vehicleId), [available, vehicleId]);

  return (
    <main className="min-h-screen overflow-x-clip bg-[#E7E3D9] text-[#101416] lg:grid lg:grid-cols-[236px_minmax(0,1fr)]">
      <aside className="flex flex-col bg-[#101416] text-white lg:sticky lg:top-0 lg:h-screen">
        <div className="border-b border-white/10 px-6 py-7">
          <p className="text-[9px] font-semibold tracking-[.28em] text-[#C5A66A]">PRESTIGE CROWN</p>
          <p className="mt-2 text-[9px] tracking-[.2em] text-white/45">ADMINISTRATION</p>
        </div>
        <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-col lg:overflow-visible lg:p-4">
          {[
            ["OVERVIEW", "/admin"], ["INVENTORY", "/admin/inventory"],
            ["SELECTED COLLECTION", "/admin/selected-collection"],
            ["3D MODEL LIBRARY", "/admin/3d-models"], ["ADD VEHICLE", "/admin/inventory/new"],
            ["AUCTION", "/admin/auctions"], ["BID MONITORING", "/admin/auctions/bids"],
          ].map(([label, href]) => <Link key={href} href={href} aria-current={href === "/admin/selected-collection" ? "page" : undefined}
            className={`flex shrink-0 items-center px-4 py-3 text-[9px] font-semibold tracking-[.12em] transition ${href === "/admin/selected-collection" ? "bg-[#C5A66A] text-[#101416]" : "text-white/60 hover:bg-white/5 hover:text-[#C5A66A]"}`}>{label}</Link>)}
        </nav>
        <div className="mt-auto border-t border-white/10 p-5">
          <Link href="/" className="text-[9px] tracking-[.15em] text-[#C5A66A] hover:text-white">← VIEW WEBSITE</Link>
        </div>
      </aside>

      <section className="min-w-0 px-5 py-7 sm:px-8 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-[1400px]">
          <header className="flex flex-col justify-between gap-5 border-b border-[#D9D5CA] pb-8 sm:flex-row sm:items-end">
            <div>
              <p className="text-[9px] font-semibold tracking-[.24em] text-[#C5A66A]">PRESTIGE CROWN / CURATION</p>
              <h1 className="mt-3 text-[clamp(2rem,4vw,3.2rem)] font-light tracking-[-.05em]">Selected Collection</h1>
              <p className="mt-3 max-w-2xl text-xs leading-6 text-[#626B70]">Kurasi kendaraan yang tampil di halaman utama. Pengaturan ini terpisah dari Inventory; menghapus item dari koleksi tidak menghapus kendaraan.</p>
            </div>
            <div className="border border-[#D9D5CA] bg-white px-5 py-4">
              <p className="text-[8px] tracking-[.16em] text-[#626B70]">CURATED VEHICLES</p>
              <p className="mt-1 text-3xl font-light tabular-nums">{String(items.length).padStart(2, "0")}</p>
            </div>
          </header>

          <div className="mt-7 border border-[#D9D5CA] bg-white p-5 sm:p-6">
            <p className="text-[9px] font-semibold tracking-[.18em] text-[#C5A66A]">ADD TO COLLECTION</p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <select value={vehicleId} onChange={(event) => setVehicleId(event.target.value)} className="min-h-12 min-w-0 flex-1 border border-[#D9D5CA] bg-[#FCFAF5] px-4 text-sm outline-none focus:border-[#C5A66A]">
                <option value="">Pilih kendaraan Published dari Inventory</option>
                {available.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.brand} {vehicle.name} · {vehicle.year || "—"}</option>)}
              </select>
              <button type="button" disabled={!canAdd || saving} onClick={() => void request("POST", { vehicleId })}
                className="min-h-12 bg-[#101416] px-6 text-[9px] font-semibold tracking-[.16em] text-white transition hover:bg-[#C5A66A] hover:text-[#101416] disabled:cursor-not-allowed disabled:opacity-40">ADD VEHICLE +</button>
            </div>
            <p className="mt-3 text-[10px] leading-5 text-[#858B8C]">Hanya kendaraan Published yang dapat ditambahkan. Kendaraan tetap muncul di Shop meskipun tidak dipilih di sini.</p>
          </div>

          {feedback && <div role="status" className={`mt-5 border px-4 py-3 text-xs ${feedback.type === "success" ? "border-[#C5A66A]/50 bg-[#F8F4EA] text-[#69542D]" : "border-red-200 bg-red-50 text-red-700"}`}>{feedback.message}</div>}

          <div className="mt-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div><p className="text-[9px] font-semibold tracking-[.18em] text-[#C5A66A]">HOMEPAGE PRESENTATION</p><h2 className="mt-2 text-2xl font-light">Curated order</h2></div>
            <Link href="/#collection" target="_blank" className="text-[9px] font-semibold tracking-[.14em] text-[#8C6D35] hover:text-[#101416]">PREVIEW HOMEPAGE ↗</Link>
          </div>

          {loading ? <div className="mt-5 border border-[#D9D5CA] bg-white p-10 text-center text-xs text-[#626B70]">Memuat Selected Collection...</div> :
            items.length === 0 ? <div className="mt-5 border border-dashed border-[#A8B0B2] bg-white px-6 py-16 text-center"><p className="text-[9px] tracking-[.2em] text-[#C5A66A]">COLLECTION IS EMPTY</p><h3 className="mt-3 text-2xl font-light">Mulai kurasi kendaraan pilihan.</h3><p className="mt-2 text-xs text-[#626B70]">Tambahkan kendaraan Published dari Inventory di atas.</p></div> :
            <div className="mt-5 space-y-3">
              {items.map((item, index) => {
                const vehicle = selectedVehicle(item);
                if (!vehicle) return null;
                return <article key={item.id} className="grid gap-4 border border-[#D9D5CA] bg-white p-4 sm:grid-cols-[150px_minmax(0,1fr)_auto] sm:items-center sm:p-5">
                  <div className="relative aspect-[16/10] overflow-hidden bg-[#E7E3D9]">
                    {vehicle.image ? <img src={vehicle.image} alt={`${vehicle.brand} ${vehicle.name}`} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-[9px] text-[#626B70]">NO IMAGE</div>}
                    <span className="absolute left-2 top-2 bg-[#101416]/85 px-2 py-1 text-[8px] text-white">{String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[8px] font-semibold tracking-[.16em] text-[#C5A66A]">{vehicle.brand} · {vehicle.year || "—"}</p>
                    <h3 className="mt-1 truncate text-xl font-light tracking-[-.03em]">{vehicle.name}</h3>
                    <p className="mt-2 text-[9px] tracking-[.12em] text-[#626B70]">{item.presentation_mode === "3d" ? "3D PRESENTATION" : "PHOTO PRESENTATION"}{vehicle.model_3d_url ? " · GLB AVAILABLE" : " · PHOTO ONLY"}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link href={`/admin/inventory/${vehicle.id}`} className="border border-[#C5A66A]/50 px-3 py-2 text-[8px] font-semibold tracking-[.12em] text-[#8C6D35] hover:bg-[#F8F4EA]">VIEW VEHICLE</Link>
                      <button type="button" disabled={saving || index === 0} onClick={() => void request("PATCH", { action: "move", id: item.id, direction: "up" })} className="border border-[#D9D5CA] px-3 py-2 text-[8px] font-semibold tracking-[.12em] hover:border-[#C5A66A] disabled:opacity-30">↑ MOVE UP</button>
                      <button type="button" disabled={saving || index === items.length - 1} onClick={() => void request("PATCH", { action: "move", id: item.id, direction: "down" })} className="border border-[#D9D5CA] px-3 py-2 text-[8px] font-semibold tracking-[.12em] hover:border-[#C5A66A] disabled:opacity-30">↓ MOVE DOWN</button>
                      <button type="button" disabled={saving} onClick={() => void request("DELETE", undefined, item.id)} className="border border-red-200 px-3 py-2 text-[8px] font-semibold tracking-[.12em] text-red-700 hover:bg-red-50 disabled:opacity-30">REMOVE</button>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 sm:min-w-[150px]">
                    <label className="text-[8px] font-semibold tracking-[.14em] text-[#626B70]">PRESENTATION MODE</label>
                    <select value={item.presentation_mode} disabled={saving || !vehicle.model_3d_url} onChange={(event) => void request("PATCH", { action: "presentation", id: item.id, presentationMode: event.target.value })} className="min-h-11 border border-[#D9D5CA] bg-[#FCFAF5] px-3 text-[10px] outline-none focus:border-[#C5A66A] disabled:opacity-50">
                      <option value="photo">PHOTO</option>
                      <option value="3d" disabled={!vehicle.model_3d_url}>3D MODEL</option>
                    </select>
                    {!vehicle.model_3d_url && <p className="text-[9px] leading-4 text-[#858B8C]">Tambahkan GLB di 3D Model Library untuk mengaktifkan 3D.</p>}
                  </div>
                </article>;
              })}
            </div>}
          <div className="mt-8 flex justify-end"><Link href="/admin/inventory" className="text-[9px] font-semibold tracking-[.14em] text-[#626B70] hover:text-[#C5A66A]">← BACK TO INVENTORY</Link></div>
        </div>
      </section>
    </main>
  );
}
