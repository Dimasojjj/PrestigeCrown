"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import AdminLogoutButton from "./AdminLogoutButton";
import AdminMobileNavigation from "./AdminMobileNavigation";

type DashboardVehicle = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  year: number;
  condition: string;
  price: number | string;
  image: string | null;
  status: string;
};

type InventoryStats = {
  connected: boolean;
  total: number;
  preOwned: number;
  newVehicles: number;
  published: number;
  draft: number;
  unpublished: number;
  comingSoon: number;
  reserved: number;
  sold: number;
  recentVehicles: DashboardVehicle[];
};

type ConciergeStats = {
  connected: boolean;
  configurations: number;
  enquiries: number;
  pending: number;
  openConversations: number;
  customers: number;
  recentRequests: {
    id: string;
    category: "Configuration" | "Enquiry";
    vehicleName: string | null;
    status: string;
    createdAt: string;
  }[];
};

type OperationsStats = {
  connected: boolean;
  inventoryValue: number;
  liveAuctions: number;
  totalBids: number;
  testDrives: number;
  soldVehicles: number;
};

type NavItem = { label: string; href: string; icon: string; active?: boolean };

const navigationGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "Workspace",
    items: [
      { label: "Overview", href: "/admin", icon: "overview", active: true },
      { label: "Inventory", href: "/admin/inventory", icon: "inventory" },
      { label: "Selected Collection", href: "/admin/selected-collection", icon: "star" },
      { label: "Add vehicle", href: "/admin/inventory/new", icon: "plus" },
      { label: "3D model library", href: "/admin/3d-models", icon: "cube" },
    ],
  },
  {
    label: "Customer relations",
    items: [
      { label: "Concierge", href: "/admin/concierge", icon: "message" },
      { label: "Customer support", href: "/admin/customer-support", icon: "support" },
    ],
  },
  {
    label: "Auction demonstration",
    items: [
      { label: "Auction sessions", href: "/admin/auctions", icon: "auction" },
      { label: "Bid activity", href: "/admin/auctions/bids", icon: "activity" },
      { label: "Results", href: "/admin/auction-results", icon: "results" },
    ],
  },
];

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    overview: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    inventory: <><path d="M3 8.5 12 3l9 5.5v10L12 23l-9-4.5z" /><path d="m3.5 8.5 8.5 5 8.5-5M12 13.5V23" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    cube: <><path d="m12 2.8 8.5 4.8v8.8L12 21.2l-8.5-4.8V7.6z" /><path d="m3.8 7.8 8.2 4.7 8.2-4.7M12 12.5v8.2" /></>,
    message: <><path d="M20.5 11.5a7.8 7.8 0 0 1-8.2 7.5 9 9 0 0 1-3.6-.8L4 20l1.2-3.7a7.1 7.1 0 0 1-1.1-3.8A7.8 7.8 0 0 1 12.3 5h.4a7.8 7.8 0 0 1 7.8 6.5Z" /><path d="M8.5 11.5h7M8.5 14.5h4" /></>,
    support: <><path d="M4 13v-2a8 8 0 0 1 16 0v2" /><path d="M4 13h3v6H5a2 2 0 0 1-2-2v-2a2 2 0 0 1 1-2ZM20 13h-3v6h2a2 2 0 0 0 2-2v-2a2 2 0 0 0-1-2ZM17 20a5 5 0 0 1-5 2" /></>,
    auction: <><path d="m4 18 11-11M8 5l11 11M3 21h18M13 3l8 8" /><path d="m6 7 3-3 4 4-3 3z" /></>,
    activity: <><path d="M3 12h4l3-8 4 16 3-8h4" /></>,
    results: <><path d="M5 3h14v18H5zM8 8h8M8 12h8M8 16h5" /><path d="m15 17 2 2 4-5" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    check: <path d="m5 12 4 4L19 6" />,
  };

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name] ?? paths.overview}
    </svg>
  );
}

function formatPrice(value: number) {
  if (!Number.isFinite(value) || value <= 0) return "Belum tersedia";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    published: "Published",
    draft: "Draft",
    unpublished: "Unpublished",
    coming_soon: "Coming soon",
    reserved: "Reserved",
    sold: "Sold",
  };
  return labels[status] ?? status.replace(/_/g, " ");
}

function VehicleRows({ vehicles }: { vehicles: DashboardVehicle[] }) {
  if (vehicles.length === 0) {
    return (
      <div className="px-6 py-12 text-center">
        <p className="text-sm text-[#626B70]">Belum ada kendaraan di inventaris.</p>
        <Link href="/admin/inventory/new" className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#8C6D35] hover:underline">
          Tambahkan kendaraan pertama <Icon name="arrow" size={16} />
        </Link>
      </div>
    );
  }

  return (
    <div className="divide-y divide-[#E1DED5]">
      {vehicles.map((vehicle) => (
        <Link
          key={vehicle.id}
          href={`/admin/inventory/${vehicle.id}`}
          className="group grid grid-cols-[88px_minmax(0,1fr)_auto] items-center gap-4 px-5 py-4 transition-colors hover:bg-[#F7F5EF] sm:grid-cols-[104px_minmax(0,1fr)_auto]"
        >
          <div className="aspect-[4/3] overflow-hidden bg-[#E5E1D8]">
            {vehicle.image ? (
              // The source is an admin-managed vehicle photograph.
              <img src={vehicle.image} alt={vehicle.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
            ) : (
              <div className="flex h-full items-center justify-center text-[#626B70]"><Icon name="inventory" size={22} /></div>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#8C6D35]">{vehicle.brand}</p>
            <h3 className="mt-1 truncate text-sm font-semibold text-[#202527]">{vehicle.name}</h3>
            <p className="mt-1 text-xs text-[#626B70]">{vehicle.year} <span aria-hidden="true">·</span> {vehicle.condition}</p>
          </div>
          <div className="text-right">
            <p className="hidden text-xs font-semibold tabular-nums text-[#202527] sm:block">{formatPrice(Number(vehicle.price))}</p>
            <span className="mt-1 inline-flex border border-[#D8D4C9] px-2 py-1 text-[10px] font-medium text-[#4D575B]">{statusLabel(vehicle.status)}</span>
          </div>
        </Link>
      ))}
    </div>
  );
}

export default function AdminCommandCenter({
  inventory,
  concierge,
  operations,
}: {
  inventory: InventoryStats;
  concierge: ConciergeStats;
  operations: OperationsStats;
}) {
  const [activeView, setActiveView] = useState<"overview" | "inventory" | "customers">("overview");
  const [navQuery, setNavQuery] = useState("");
  const mobileItems = useMemo(() => navigationGroups.flatMap((group) => group.items), []);
  const statusItems = [
    { label: "Published", value: inventory.published, color: "bg-[#C5A66A]" },
    { label: "Draft", value: inventory.draft, color: "bg-[#7D8A8F]" },
    { label: "Unpublished", value: inventory.unpublished, color: "bg-[#A8B0B2]" },
    { label: "Coming soon", value: inventory.comingSoon, color: "bg-[#758C7D]" },
    { label: "Reserved", value: inventory.reserved, color: "bg-[#A47D4B]" },
    { label: "Sold", value: inventory.sold, color: "bg-[#47735B]" },
  ];
  const statusTotal = Math.max(1, statusItems.reduce((sum, item) => sum + item.value, 0));
  const systemConnected = inventory.connected && concierge.connected && operations.connected;

  const metrics = [
    { label: "Total kendaraan", value: inventory.connected ? inventory.total : "—", note: `${inventory.newVehicles} baru · ${inventory.preOwned} pre-owned`, icon: "inventory" },
    { label: "Tayang di Collection", value: inventory.connected ? inventory.published : "—", note: "Kendaraan yang terlihat publik", icon: "overview" },
    { label: "Permintaan tertunda", value: concierge.connected ? concierge.pending : "—", note: "Perlu ditinjau tim Concierge", icon: "clock" },
    { label: "Akun pelanggan", value: concierge.connected ? concierge.customers : "—", note: `${concierge.openConversations} percakapan terbuka`, icon: "support" },
  ];

  return (
    <main className="min-h-screen bg-[#F3F0E8] text-[#202527] lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col bg-[#101416] text-[#FCFAF5] lg:flex">
        <div className="border-b border-white/10 px-7 py-7">
          <Link href="/" className="flex items-center gap-3" aria-label="Prestige Crown website">
            <span className="flex h-10 w-10 items-center justify-center border border-[#C5A66A] text-[#C5A66A]">
              <svg width="25" height="25" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="m4 10 7 6 5-11 5 11 7-6-3 15H7L4 10Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/><path d="M8 28h16" stroke="currentColor" strokeWidth="1.4"/></svg>
            </span>
            <span className="leading-none">
              <span className="block text-sm font-semibold tracking-[.18em]">PRESTIGE</span>
              <span className="mt-1.5 block text-[10px] tracking-[.38em] text-[#C5A66A]">CROWN</span>
            </span>
          </Link>
          <p className="mt-7 text-xs text-white/55">Showroom command center</p>
        </div>

        <nav aria-label="Admin navigation" className="min-h-0 flex-1 space-y-7 overflow-y-auto px-4 py-6">
          <label className="flex min-h-11 items-center gap-3 border border-white/15 px-3 text-white/45 focus-within:border-[#C5A66A]">
            <Icon name="search" size={16} />
            <input
              value={navQuery}
              onChange={(event) => setNavQuery(event.target.value)}
              placeholder="Cari menu..."
              aria-label="Cari menu administrasi"
              className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/35"
            />
          </label>
          {navigationGroups.map((group) => {
            const visibleItems = group.items.filter((item) =>
              item.label.toLowerCase().includes(navQuery.trim().toLowerCase())
            );
            if (visibleItems.length === 0) return null;
            return (
            <div key={group.label}>
              <p className="px-3 text-[10px] font-semibold tracking-[.16em] text-white/40">{group.label}</p>
              <div className="mt-3 space-y-1">
                {visibleItems.map((item) => (
                  <Link key={item.href} href={item.href} aria-current={item.active ? "page" : undefined} className={`group flex min-h-11 items-center gap-3 px-3 text-sm transition-colors ${item.active ? "bg-[#252D30] text-[#F3F0E8]" : "text-white/65 hover:bg-white/[.06] hover:text-white"}`}>
                    <span className={item.active ? "text-[#C5A66A]" : "text-white/45 group-hover:text-[#C5A66A]"}><Icon name={item.icon} size={17} /></span>
                    <span className="flex-1">{item.label}</span>
                    {item.active && <span className="h-1.5 w-1.5 rounded-full bg-[#C5A66A]" />}
                  </Link>
                ))}
              </div>
            </div>
            );
          })}
          {navQuery.trim() && !navigationGroups.some((group) =>
            group.items.some((item) => item.label.toLowerCase().includes(navQuery.trim().toLowerCase()))
          ) && <p className="px-3 py-4 text-xs text-white/45">Menu tidak ditemukan.</p>}
        </nav>

        <div className="border-t border-white/10 px-6 py-5">
          <div className="flex items-center gap-2 text-xs text-white/70">
            <span className={systemConnected ? "h-2 w-2 rounded-full bg-[#6B9B7B]" : "h-2 w-2 rounded-full bg-[#C5A66A]"} />
            {systemConnected ? "Data services connected" : "Some data services unavailable"}
          </div>
          <Link href="/" className="mt-5 flex min-h-10 items-center gap-2 text-xs text-white/55 transition-colors hover:text-[#C5A66A]">
            <Icon name="arrow" size={15} /> View showroom
          </Link>
          <div className="mt-3"><AdminLogoutButton /></div>
        </div>
      </aside>

      <section className="min-w-0">
        <header className="sticky top-0 z-40 flex min-h-[76px] items-center justify-between border-b border-[#D9D5CA] bg-[#FCFAF5]/95 px-4 backdrop-blur-sm sm:px-7 lg:px-10">
          <div className="min-w-0">
            <p className="hidden text-[11px] text-[#626B70] sm:block">PRESTIGE CROWN <span className="px-1 text-[#C5A66A]">/</span> ADMIN</p>
            <h1 className="mt-1 text-lg font-semibold tracking-[-.02em] sm:text-xl">Command center</h1>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <span className={systemConnected ? "hidden items-center gap-2 text-xs text-[#47735B] sm:flex" : "hidden items-center gap-2 text-xs text-[#946D2E] sm:flex"}>
              <span className="h-2 w-2 rounded-full bg-current" /> {systemConnected ? "All systems connected" : "Connection needs attention"}
            </span>
            <span className="flex h-10 w-10 items-center justify-center border border-[#D9D5CA] bg-white text-xs font-semibold text-[#202527]">PC</span>
          </div>
        </header>

        <div className="px-4 pb-12 pt-5 sm:px-7 lg:px-10 lg:pt-8">
          <div className="lg:hidden"><AdminMobileNavigation items={mobileItems} /></div>

          <section className="relative isolate overflow-hidden bg-[#171D20] px-5 py-7 text-[#FCFAF5] sm:px-8 sm:py-9 lg:px-10">
            <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-[#C5A66A]/20" />
            <div className="pointer-events-none absolute -right-5 -top-12 h-52 w-52 rounded-full border border-[#C5A66A]/15" />
            <div className="relative grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(250px,.62fr)] lg:items-end">
              <div>
                <p className="text-xs text-[#C5A66A]">Your showroom, in focus</p>
                <h2 className="mt-3 max-w-2xl text-3xl font-medium leading-[1.08] tracking-[-.04em] sm:text-4xl lg:text-5xl">Good vehicles deserve<br className="hidden sm:block" /> a considered experience.</h2>
                <p className="mt-4 max-w-xl text-sm leading-6 text-white/65">Pantau koleksi, respons pelanggan, dan aktivitas showroom dari satu ruang kerja.</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href="/admin/inventory/new" className="inline-flex min-h-12 items-center gap-3 bg-[#C5A66A] px-5 text-xs font-semibold text-[#101416] transition-colors hover:bg-[#D8C49A]">Tambah kendaraan <Icon name="plus" size={16} /></Link>
                  <Link href="/admin/3d-models" className="inline-flex min-h-12 items-center gap-3 border border-white/25 px-5 text-xs font-medium text-white transition-colors hover:border-[#C5A66A] hover:text-[#D8C49A]">Kelola model 3D <Icon name="cube" size={16} /></Link>
                </div>
              </div>
              <div className="relative min-h-[230px] overflow-hidden border border-white/15 bg-[#252D30] lg:min-h-[260px]">
                {inventory.recentVehicles[0]?.image ? (
                  <img
                    src={inventory.recentVehicles[0].image}
                    alt={`Foto ${inventory.recentVehicles[0].brand} ${inventory.recentVehicles[0].name}`}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-white/30"><Icon name="inventory" size={42} /></div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#101416] via-[#101416]/45 to-transparent" />
                <div className="absolute inset-x-5 bottom-5">
                  <div className="flex items-center justify-between gap-3 text-[10px] text-white/65">
                    <span>Latest addition</span>
                    <span>{inventory.recentVehicles[0] ? statusLabel(inventory.recentVehicles[0].status) : "Inventory preview"}</span>
                  </div>
                  <h3 className="mt-2 truncate text-lg font-semibold text-white">
                    {inventory.recentVehicles[0]
                      ? `${inventory.recentVehicles[0].brand} ${inventory.recentVehicles[0].name}`
                      : "Your collection starts here"}
                  </h3>
                  <div className="mt-3 flex flex-wrap items-end justify-between gap-3 border-t border-white/20 pt-3">
                    <div>
                      <p className="text-[10px] text-white/55">Inventory value</p>
                      <p className="mt-1 text-sm font-semibold text-[#F3F0E8]">{operations.connected ? formatPrice(operations.inventoryValue) : "—"}</p>
                    </div>
                    {inventory.recentVehicles[0] ? (
                      <Link href={`/admin/inventory/${inventory.recentVehicles[0].id}`} className="inline-flex min-h-10 items-center gap-2 text-xs font-semibold text-[#D8C49A] hover:underline">Open record <Icon name="arrow" size={15} /></Link>
                    ) : (
                      <Link href="/admin/inventory/new" className="inline-flex min-h-10 items-center gap-2 text-xs font-semibold text-[#D8C49A] hover:underline">Add first vehicle <Icon name="arrow" size={15} /></Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Dashboard views">
              {([
                ["overview", "Overview"],
                ["inventory", "Inventory"],
                ["customers", "Customer activity"],
              ] as const).map(([key, label]) => (
                <button key={key} id={`dashboard-tab-${key}`} type="button" role="tab" aria-controls="dashboard-panel" aria-selected={activeView === key} onClick={() => setActiveView(key)} className={`min-h-11 border px-4 text-xs font-semibold transition-colors ${activeView === key ? "border-[#171D20] bg-[#171D20] text-white" : "border-[#D9D5CA] bg-white text-[#626B70] hover:border-[#C5A66A] hover:text-[#202527]"}`}>
                  {label}
                </button>
              ))}
            </div>
            <p className="text-xs text-[#626B70]">Data operasional dari Supabase</p>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map((metric) => (
              <article key={metric.label} className="pc-card-interactive group bg-[#FCFAF5] p-5 transition-colors hover:border-[#8B6E3F]">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[#626B70]">{metric.label}</p>
                  <span className="text-[#9B7B43]"><Icon name={metric.icon} size={18} /></span>
                </div>
                <p className="mt-5 text-3xl font-semibold tracking-[-.04em] tabular-nums transition-transform duration-300 group-hover:translate-x-1">{metric.value}</p>
                <p className="mt-2 text-xs leading-5 text-[#626B70]">{metric.note}</p>
              </article>
            ))}
          </div>

          <div id="dashboard-panel" role="tabpanel" aria-labelledby={`dashboard-tab-${activeView}`} tabIndex={0}>
          {activeView === "overview" && (
            <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(300px,.75fr)]">
              <section className="border border-[#D9D5CA] bg-[#FCFAF5]">
                <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E1DED5] px-5 py-5 sm:px-6">
                  <div><h3 className="text-lg font-semibold">Latest inventory</h3><p className="mt-1 text-xs text-[#626B70]">Unit yang terakhir ditambahkan ke showroom.</p></div>
                  <Link href="/admin/inventory" className="inline-flex min-h-10 items-center gap-2 text-xs font-semibold text-[#8C6D35] hover:underline">All vehicles <Icon name="arrow" size={15} /></Link>
                </div>
                <VehicleRows vehicles={inventory.recentVehicles} />
              </section>

              <div className="space-y-5">
                <section className="border border-[#D9D5CA] bg-[#FCFAF5] p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3"><h3 className="text-lg font-semibold">Customer desk</h3><span className="text-[#8C6D35]"><Icon name="message" /></span></div>
                  <p className="mt-1 text-xs text-[#626B70]">Permintaan yang masuk dari pelanggan.</p>
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="bg-[#F3F0E8] p-4"><p className="text-xs text-[#626B70]">Vehicle enquiries</p><p className="mt-2 text-2xl font-semibold tabular-nums">{concierge.connected ? concierge.enquiries : "—"}</p></div>
                    <div className="bg-[#F3F0E8] p-4"><p className="text-xs text-[#626B70]">Configurations</p><p className="mt-2 text-2xl font-semibold tabular-nums">{concierge.connected ? concierge.configurations : "—"}</p></div>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[#E1DED5] pt-4"><span className="text-xs text-[#626B70]">Open conversations</span><strong className="tabular-nums">{concierge.connected ? concierge.openConversations : "—"}</strong></div>
                  <div className="mt-5 border-t border-[#E1DED5] pt-4">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <p className="text-xs font-semibold text-[#202527]">Recent requests</p>
                      <span className="text-[10px] text-[#626B70]">Latest activity</span>
                    </div>
                    {concierge.connected && concierge.recentRequests.length > 0 ? (
                      <div className="space-y-3">
                        {concierge.recentRequests.slice(0, 3).map((request) => (
                          <div key={request.id} className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-[10px] font-medium text-[#202527]">{request.category}</p>
                              <p className="mt-0.5 truncate text-xs text-[#626B70]">{request.vehicleName || "General enquiry"}</p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="text-[10px] capitalize text-[#4D575B]">{request.status.replace(/_/g, " ")}</p>
                              <time dateTime={request.createdAt} className="mt-0.5 block text-[10px] text-[#8A9295]">
                                {new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short" }).format(new Date(request.createdAt))}
                              </time>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#626B70]">{concierge.connected ? "Belum ada permintaan baru." : "Data permintaan belum tersedia."}</p>
                    )}
                  </div>
                  <Link href="/admin/concierge" className="mt-4 inline-flex min-h-11 w-full items-center justify-between border border-[#D9D5CA] px-4 text-xs font-semibold transition-colors hover:border-[#C5A66A] hover:bg-[#F3F0E8]">Open Concierge <Icon name="arrow" size={16} /></Link>
                </section>

                <section className="bg-[#252D30] p-5 text-[#FCFAF5] sm:p-6">
                  <p className="text-xs text-[#D8C49A]">Auction demonstration</p>
                  <h3 className="mt-2 text-xl font-medium">Session overview</h3>
                  <div className="mt-5 flex items-end justify-between border-b border-white/15 pb-4"><span className="text-xs text-white/60">Live sessions</span><strong className="text-3xl tabular-nums">{operations.connected ? operations.liveAuctions : "—"}</strong></div>
                  <div className="mt-4 flex items-center justify-between text-xs"><span className="text-white/60">Recorded demo bids</span><strong className="tabular-nums">{operations.connected ? operations.totalBids : "—"}</strong></div>
                  <Link href="/admin/auctions" className="mt-5 inline-flex min-h-10 items-center gap-2 text-xs font-semibold text-[#D8C49A] hover:underline">Manage demo sessions <Icon name="arrow" size={15} /></Link>
                </section>
              </div>
            </div>
          )}

          {activeView === "inventory" && (
            <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,.82fr)_minmax(0,1.18fr)]">
              <section className="border border-[#D9D5CA] bg-[#FCFAF5] p-5 sm:p-6">
                <h3 className="text-lg font-semibold">Inventory status</h3>
                <p className="mt-1 text-xs text-[#626B70]">Distribusi status berdasarkan catatan kendaraan.</p>
                <div className="mt-6 space-y-5" role="img" aria-label={statusItems.map((item) => `${item.label}: ${item.value}`).join(", ")}>
                  {statusItems.map((item) => (
                    <div key={item.label}>
                      <div className="mb-2 flex items-center justify-between text-xs"><span className="text-[#4D575B]">{item.label}</span><strong className="tabular-nums">{inventory.connected ? item.value : "—"}</strong></div>
                      <div className="h-2 overflow-hidden bg-[#E7E3D9]"><div className={`h-full ${item.color}`} style={{ width: inventory.connected ? `${(item.value / statusTotal) * 100}%` : "0%" }} /></div>
                    </div>
                  ))}
                </div>
                <div className="mt-7 grid grid-cols-2 gap-3 border-t border-[#E1DED5] pt-5">
                  <div><p className="text-xs text-[#626B70]">New</p><p className="mt-1 text-xl font-semibold tabular-nums">{inventory.connected ? inventory.newVehicles : "—"}</p></div>
                  <div><p className="text-xs text-[#626B70]">Pre-owned</p><p className="mt-1 text-xl font-semibold tabular-nums">{inventory.connected ? inventory.preOwned : "—"}</p></div>
                </div>
              </section>
              <section className="border border-[#D9D5CA] bg-[#FCFAF5]">
                <div className="flex items-center justify-between gap-3 border-b border-[#E1DED5] px-5 py-5 sm:px-6"><div><h3 className="text-lg font-semibold">Recently added</h3><p className="mt-1 text-xs text-[#626B70]">Kelola detail dan status unit.</p></div><Link href="/admin/inventory/new" className="inline-flex min-h-10 items-center gap-2 bg-[#171D20] px-3 text-xs font-semibold text-white hover:bg-[#252D30]"><Icon name="plus" size={15} /> Add</Link></div>
                <VehicleRows vehicles={inventory.recentVehicles} />
              </section>
            </div>
          )}

          {activeView === "customers" && (
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              <section className="border border-[#D9D5CA] bg-[#FCFAF5] p-6">
                <p className="text-xs text-[#626B70]">Concierge workload</p>
                <h3 className="mt-2 text-3xl font-semibold tabular-nums">{concierge.connected ? concierge.pending : "—"}</h3>
                <p className="mt-1 text-sm text-[#626B70]">Permintaan yang menunggu tindak lanjut.</p>
                <div className="mt-6 space-y-3 border-t border-[#E1DED5] pt-5 text-sm">
                  <div className="flex justify-between gap-3"><span className="text-[#626B70]">Vehicle enquiries</span><strong>{concierge.connected ? concierge.enquiries : "—"}</strong></div>
                  <div className="flex justify-between gap-3"><span className="text-[#626B70]">Configuration requests</span><strong>{concierge.connected ? concierge.configurations : "—"}</strong></div>
                  <div className="flex justify-between gap-3"><span className="text-[#626B70]">Open conversations</span><strong>{concierge.connected ? concierge.openConversations : "—"}</strong></div>
                  <div className="flex justify-between gap-3"><span className="text-[#626B70]">Test drive requests</span><strong>{operations.connected ? operations.testDrives : "—"}</strong></div>
                </div>
                <Link href="/admin/concierge" className="mt-6 inline-flex min-h-11 items-center gap-2 bg-[#171D20] px-4 text-xs font-semibold text-white hover:bg-[#252D30]">Open Concierge <Icon name="arrow" size={15} /></Link>
              </section>
              <section className="flex flex-col justify-between border border-[#D9D5CA] bg-[#FCFAF5] p-6">
                <div><p className="text-xs text-[#626B70]">Customer care</p><h3 className="mt-2 text-2xl font-semibold">Keep every enquiry moving.</h3><p className="mt-3 max-w-md text-sm leading-6 text-[#626B70]">Buka permintaan pelanggan, lanjutkan percakapan, dan perbarui status dari satu area kerja.</p></div>
                <div className="mt-8 grid gap-3 sm:grid-cols-2">
                  <Link href="/admin/concierge" className="flex min-h-12 items-center justify-between border border-[#D9D5CA] px-4 text-xs font-semibold hover:border-[#C5A66A]">Concierge <Icon name="arrow" size={15} /></Link>
                  <Link href="/admin/customer-support" className="flex min-h-12 items-center justify-between border border-[#D9D5CA] px-4 text-xs font-semibold hover:border-[#C5A66A]">Customer support <Icon name="arrow" size={15} /></Link>
                </div>
              </section>
            </div>
          )}

          </div>

          <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#D9D5CA] pt-5 text-xs text-[#626B70]">
            <span>PRESTIGE CROWN · SHOWROOM OPERATIONS</span>
            <span>{systemConnected ? "Supabase data connected" : "One or more data sources could not be loaded"}</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
