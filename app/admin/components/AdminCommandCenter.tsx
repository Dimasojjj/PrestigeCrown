"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import AdminShell from "./AdminShell";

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
  if (!Number.isFinite(value) || value <= 0) return "Not available";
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
        <p className="text-sm text-[#687074]">No vehicles have been added to the inventory yet.</p>
        <Link href="/admin/inventory/new" className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#8B6828] hover:underline">
          Add your first vehicle <Icon name="arrow" size={16} />
        </Link>
      </div>
    );
  }

  return (
    <div className="divide-y divide-[#E5E1D8]">
      {vehicles.map((vehicle) => (
        <Link
          key={vehicle.id}
          href={`/admin/inventory/${vehicle.id}`}
          className="group grid grid-cols-[88px_minmax(0,1fr)_auto] items-center gap-4 px-5 py-4 transition-colors hover:bg-[#FBF8F0] sm:grid-cols-[104px_minmax(0,1fr)_auto]"
        >
          <div className="aspect-[4/3] overflow-hidden bg-[#E5E1D8]">
            {vehicle.image ? (
              // The source is an admin-managed vehicle photograph.
              <img src={vehicle.image} alt={vehicle.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
            ) : (
              <div className="flex h-full items-center justify-center text-[#687074]"><Icon name="inventory" size={22} /></div>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#8B6828]">{vehicle.brand}</p>
            <h3 className="mt-1 truncate text-sm font-semibold text-[#202527]">{vehicle.name}</h3>
            <p className="mt-1 text-xs text-[#687074]">{vehicle.year} <span aria-hidden="true">·</span> {vehicle.condition}</p>
          </div>
          <div className="text-right">
            <p className="hidden text-xs font-semibold tabular-nums text-[#202527] sm:block">{formatPrice(Number(vehicle.price))}</p>
            <span className="mt-1 inline-flex border border-[#D8D4C9] px-2 py-1 text-[10px] font-medium text-[#687074]">{statusLabel(vehicle.status)}</span>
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
  const statusItems = [
    { label: "Published", value: inventory.published, color: "bg-[#8B6828]" },
    { label: "Draft", value: inventory.draft, color: "bg-[#7D8A8F]" },
    { label: "Unpublished", value: inventory.unpublished, color: "bg-[#A8B0B2]" },
    { label: "Coming soon", value: inventory.comingSoon, color: "bg-[#758C7D]" },
    { label: "Reserved", value: inventory.reserved, color: "bg-[#A47D4B]" },
    { label: "Sold", value: inventory.sold, color: "bg-[#2F9B72]" },
  ];
  const statusTotal = Math.max(1, statusItems.reduce((sum, item) => sum + item.value, 0));
  const systemConnected = inventory.connected && concierge.connected && operations.connected;

  const metrics = [
    { label: "Total vehicles", value: inventory.connected ? inventory.total : "—", note: `${inventory.newVehicles} new · ${inventory.preOwned} pre-owned`, icon: "inventory" },
    { label: "Published in Collection", value: inventory.connected ? inventory.published : "—", note: "Vehicles visible in the public Collection", icon: "overview" },
    { label: "Pending requests", value: concierge.connected ? concierge.pending : "—", note: "Awaiting Concierge team review", icon: "clock" },
    { label: "Customer accounts", value: concierge.connected ? concierge.customers : "—", note: `${concierge.openConversations} open conversations`, icon: "support" },
    { label: "Pending test drives", value: operations.connected ? operations.testDrives : "—", note: "Awaiting appointment review", icon: "clock" },
    { label: "Vehicles sold", value: operations.connected ? operations.soldVehicles : "—", note: "Recorded as sold in inventory", icon: "check" },
  ];

  return (
    <AdminShell
      activeHref="/admin"
      title="Command Center"
      eyebrow="SHOWROOM OPERATIONS"
      description="Monitor the vehicle collection, customer activity, and showroom operations."
    >
        <div className="px-4 pb-12 pt-5 sm:px-7 lg:px-10 lg:pt-8">

          <section className="relative isolate overflow-hidden border border-[#DDD8CC] bg-white px-5 py-7 text-[#202527] shadow-[0_18px_55px_rgba(23,32,51,.05)] sm:px-8 sm:py-9 lg:px-10">
            <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-[#8B6828]/12" />
            <div className="pointer-events-none absolute -right-5 -top-12 h-52 w-52 rounded-full border border-[#8B6828]/10" />
            <div className="relative grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(250px,.62fr)] lg:items-end">
              <div>
                <p className="text-xs text-[#8B6828]">Your showroom, in focus</p>
                <h2 className="mt-3 max-w-2xl text-3xl font-medium leading-[1.08] tracking-[-.04em] sm:text-4xl lg:text-5xl">Good vehicles deserve<br className="hidden sm:block" /> a considered experience.</h2>
                <p className="mt-4 max-w-xl text-sm leading-6 text-[#687074]">Monitor the collection, respond to customers, and oversee showroom activity from one workspace.</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href="/admin/inventory/new" className="inline-flex min-h-12 items-center gap-3 bg-[#8B6828] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#73551F]">Add vehicle <Icon name="plus" size={16} /></Link>
                  <Link href="/admin/3d-models" className="inline-flex min-h-12 items-center gap-3 border border-[#E3D5B7] px-5 text-xs font-medium text-[#626B70] transition-colors hover:border-[#8B6828] hover:bg-[#FBF8F0] hover:text-[#8B6828]">Manage 3D models <Icon name="cube" size={16} /></Link>
                </div>
              </div>
              <div className="relative min-h-[230px] overflow-hidden border border-[#DDD8CC] bg-[#F1E8D7] lg:min-h-[260px]">
                {inventory.recentVehicles[0]?.image ? (
                  <img
                    src={inventory.recentVehicles[0].image}
                    alt={`${inventory.recentVehicles[0].brand} ${inventory.recentVehicles[0].name} vehicle`}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-[#A8B0B2]"><Icon name="inventory" size={42} /></div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#101416]/95 via-[#101416]/35 to-transparent" />
                <div className="absolute inset-x-5 bottom-5">
                  <div className="flex items-center justify-between gap-3 text-[10px] text-white/75">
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
                      <p className="text-[10px] text-white/65">Inventory value</p>
                      <p className="mt-1 text-sm font-semibold text-white">{operations.connected ? formatPrice(operations.inventoryValue) : "—"}</p>
                    </div>
                    {inventory.recentVehicles[0] ? (
                      <Link href={`/admin/inventory/${inventory.recentVehicles[0].id}`} className="inline-flex min-h-10 items-center gap-2 text-xs font-semibold text-[#D8C49A] hover:text-white hover:underline">Open record <Icon name="arrow" size={15} /></Link>
                    ) : (
                      <Link href="/admin/inventory/new" className="inline-flex min-h-10 items-center gap-2 text-xs font-semibold text-[#D8C49A] hover:text-white hover:underline">Add first vehicle <Icon name="arrow" size={15} /></Link>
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
                <button key={key} id={`dashboard-tab-${key}`} type="button" role="tab" aria-controls="dashboard-panel" aria-selected={activeView === key} onClick={() => setActiveView(key)} className={`min-h-11 border px-4 text-xs font-semibold transition-colors ${activeView === key ? "border-[#8B6828] bg-[#8B6828] text-white" : "border-[#DDD8CC] bg-white text-[#687074] hover:border-[#8B6828] hover:text-[#202527]"}`}>
                  {label}
                </button>
              ))}
            </div>
            <p className="text-xs text-[#687074]">Operational data from Supabase</p>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {metrics.map((metric) => (
              <article key={metric.label} className="pc-card-interactive group bg-white p-5 transition-colors hover:border-[#8B6828]">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[#687074]">{metric.label}</p>
                  <span className="text-[#8B6828]"><Icon name={metric.icon} size={18} /></span>
                </div>
                <p className="mt-5 text-3xl font-semibold tracking-[-.04em] tabular-nums transition-transform duration-300 group-hover:translate-x-1">{metric.value}</p>
                <p className="mt-2 text-xs leading-5 text-[#687074]">{metric.note}</p>
              </article>
            ))}
          </div>

          <div id="dashboard-panel" role="tabpanel" aria-labelledby={`dashboard-tab-${activeView}`} tabIndex={0}>
          {activeView === "overview" && (
            <>
            <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(300px,.75fr)]">
              <section className="border border-[#DDD8CC] bg-white">
                <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E5E1D8] px-5 py-5 sm:px-6">
                  <div><h3 className="text-lg font-semibold">Latest inventory</h3><p className="mt-1 text-xs text-[#687074]">Vehicles most recently added to the showroom.</p></div>
                  <Link href="/admin/inventory" className="inline-flex min-h-10 items-center gap-2 text-xs font-semibold text-[#8B6828] hover:underline">All vehicles <Icon name="arrow" size={15} /></Link>
                </div>
                <VehicleRows vehicles={inventory.recentVehicles} />
              </section>

              <div className="space-y-5">
                <section className="border border-[#DDD8CC] bg-white p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3"><h3 className="text-lg font-semibold">Customer desk</h3><span className="text-[#8B6828]"><Icon name="message" /></span></div>
                  <p className="mt-1 text-xs text-[#687074]">Requests received from customers.</p>
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="bg-[#F3F0E8] p-4"><p className="text-xs text-[#687074]">Vehicle enquiries</p><p className="mt-2 text-2xl font-semibold tabular-nums">{concierge.connected ? concierge.enquiries : "—"}</p></div>
                    <div className="bg-[#F3F0E8] p-4"><p className="text-xs text-[#687074]">Configurations</p><p className="mt-2 text-2xl font-semibold tabular-nums">{concierge.connected ? concierge.configurations : "—"}</p></div>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[#E5E1D8] pt-4"><span className="text-xs text-[#687074]">Open conversations</span><strong className="tabular-nums">{concierge.connected ? concierge.openConversations : "—"}</strong></div>
                  <div className="mt-5 border-t border-[#E5E1D8] pt-4">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <p className="text-xs font-semibold text-[#202527]">Recent requests</p>
                      <span className="text-[10px] text-[#687074]">Latest activity</span>
                    </div>
                    {concierge.connected && concierge.recentRequests.length > 0 ? (
                      <div className="space-y-3">
                        {concierge.recentRequests.slice(0, 3).map((request) => (
                          <div key={request.id} className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-[10px] font-medium text-[#202527]">{request.category}</p>
                              <p className="mt-0.5 truncate text-xs text-[#687074]">{request.vehicleName || "General enquiry"}</p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="text-[10px] capitalize text-[#687074]">{request.status.replace(/_/g, " ")}</p>
                              <time dateTime={request.createdAt} className="mt-0.5 block text-[10px] text-[#8A9295]">
                                {new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short" }).format(new Date(request.createdAt))}
                              </time>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#687074]">{concierge.connected ? "No new requests yet." : "Request data is currently unavailable."}</p>
                    )}
                  </div>
                  <Link href="/admin/concierge" className="mt-4 inline-flex min-h-11 w-full items-center justify-between border border-[#DDD8CC] px-4 text-xs font-semibold transition-colors hover:border-[#8B6828] hover:bg-[#F3F0E8]">Open Concierge <Icon name="arrow" size={16} /></Link>
                </section>

                <section className="border border-[#E9DFC9] bg-[#FBF8F0] p-5 text-[#202527] sm:p-6">
                  <p className="text-xs font-semibold text-[#8B6828]">Auction Management</p>
                  <h3 className="mt-2 text-xl font-medium">Session overview</h3>
                  <div className="mt-5 flex items-end justify-between border-b border-[#DDD8CC] pb-4"><span className="text-xs text-[#687074]">Live sessions</span><strong className="text-3xl tabular-nums">{operations.connected ? operations.liveAuctions : "—"}</strong></div>
                  <div className="mt-4 flex items-center justify-between text-xs"><span className="text-[#687074]">Recorded bids</span><strong className="tabular-nums">{operations.connected ? operations.totalBids : "—"}</strong></div>
                  <Link href="/admin/auctions" className="mt-5 inline-flex min-h-10 items-center gap-2 text-xs font-semibold text-[#8B6828] hover:underline">Manage auction sessions <Icon name="arrow" size={15} /></Link>
                </section>
              </div>
            </div>
              <section className="mt-6">
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold tracking-[.16em] text-[#9AA4B5]">WORKFLOW ACCESS</p>
                    <h3 className="mt-1 text-lg font-semibold text-[#202527]">Daily operations</h3>
                  </div>
                  <p className="text-xs text-[#687074]">Open the workspace for the next customer or inventory action.</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    { title: "Test Drive", detail: "Review requests and manage appointment schedules.", href: "/admin/concierge?type=test_drive", code: "01" },
                    { title: "Vehicle Purchase & DP", detail: "Continue agreed purchase workflows and down-payment review.", href: "/admin/concierge?type=purchase_intention", code: "02" },
                    { title: "Selected Collection", detail: "Choose which vehicles appear in the homepage feature.", href: "/admin/selected-collection", code: "03" },
                    { title: "Auction Deposits", detail: "Review participant deposits and verification status.", href: "/admin/auction-deposits", code: "04" },
                  ].map((item) => (
                    <Link key={item.code} href={item.href} className="group flex min-h-[148px] flex-col justify-between border border-[#DDD8CC] bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-[#8B6828] hover:shadow-[0_12px_30px_rgba(23,32,51,.06)]">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold tracking-[.15em] text-[#A77B2E]">{item.code} / WORKSPACE</span>
                        <span className="text-[#8B6828] transition-transform group-hover:translate-x-1"><Icon name="arrow" size={17} /></span>
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-[#202527]">{item.title}</h4>
                        <p className="mt-2 text-xs leading-5 text-[#687074]">{item.detail}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            </>
          )}

          {activeView === "inventory" && (
            <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,.82fr)_minmax(0,1.18fr)]">
              <section className="border border-[#DDD8CC] bg-white p-5 sm:p-6">
                <h3 className="text-lg font-semibold">Inventory status</h3>
                <p className="mt-1 text-xs text-[#687074]">Status distribution across recorded vehicles.</p>
                <div className="mt-6 space-y-5" role="img" aria-label={statusItems.map((item) => `${item.label}: ${item.value}`).join(", ")}>
                  {statusItems.map((item) => (
                    <div key={item.label}>
                      <div className="mb-2 flex items-center justify-between text-xs"><span className="text-[#687074]">{item.label}</span><strong className="tabular-nums">{inventory.connected ? item.value : "—"}</strong></div>
                      <div className="h-2 overflow-hidden bg-[#E5E1D8]"><div className={`h-full ${item.color}`} style={{ width: inventory.connected ? `${(item.value / statusTotal) * 100}%` : "0%" }} /></div>
                    </div>
                  ))}
                </div>
                <div className="mt-7 grid grid-cols-2 gap-3 border-t border-[#E5E1D8] pt-5">
                  <div><p className="text-xs text-[#687074]">New</p><p className="mt-1 text-xl font-semibold tabular-nums">{inventory.connected ? inventory.newVehicles : "—"}</p></div>
                  <div><p className="text-xs text-[#687074]">Pre-owned</p><p className="mt-1 text-xl font-semibold tabular-nums">{inventory.connected ? inventory.preOwned : "—"}</p></div>
                </div>
              </section>
              <section className="border border-[#DDD8CC] bg-white">
                <div className="flex items-center justify-between gap-3 border-b border-[#E5E1D8] px-5 py-5 sm:px-6"><div><h3 className="text-lg font-semibold">Recently added</h3><p className="mt-1 text-xs text-[#687074]">Manage vehicle details and listing status.</p></div><Link href="/admin/inventory/new" className="inline-flex min-h-10 items-center gap-2 bg-[#8B6828] px-3 text-xs font-semibold text-white hover:bg-[#F1E8D7]"><Icon name="plus" size={15} /> Add</Link></div>
                <VehicleRows vehicles={inventory.recentVehicles} />
              </section>
            </div>
          )}

          {activeView === "customers" && (
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              <section className="border border-[#DDD8CC] bg-white p-6">
                <p className="text-xs text-[#687074]">Concierge workload</p>
                <h3 className="mt-2 text-3xl font-semibold tabular-nums">{concierge.connected ? concierge.pending : "—"}</h3>
                <p className="mt-1 text-sm text-[#687074]">Requests awaiting follow-up.</p>
                <div className="mt-6 space-y-3 border-t border-[#E5E1D8] pt-5 text-sm">
                  <div className="flex justify-between gap-3"><span className="text-[#687074]">Vehicle enquiries</span><strong>{concierge.connected ? concierge.enquiries : "—"}</strong></div>
                  <div className="flex justify-between gap-3"><span className="text-[#687074]">Configuration requests</span><strong>{concierge.connected ? concierge.configurations : "—"}</strong></div>
                  <div className="flex justify-between gap-3"><span className="text-[#687074]">Open conversations</span><strong>{concierge.connected ? concierge.openConversations : "—"}</strong></div>
                  <div className="flex justify-between gap-3"><span className="text-[#687074]">Test drive requests</span><strong>{operations.connected ? operations.testDrives : "—"}</strong></div>
                </div>
                <Link href="/admin/concierge" className="mt-6 inline-flex min-h-11 items-center gap-2 bg-[#8B6828] px-4 text-xs font-semibold text-white hover:bg-[#F1E8D7]">Open Concierge <Icon name="arrow" size={15} /></Link>
              </section>
              <section className="flex flex-col justify-between border border-[#DDD8CC] bg-white p-6">
                <div><p className="text-xs text-[#687074]">Customer care</p><h3 className="mt-2 text-2xl font-semibold">Keep every enquiry moving.</h3><p className="mt-3 max-w-md text-sm leading-6 text-[#687074]">Review customer requests, continue conversations, and update statuses from one workspace.</p></div>
                <div className="mt-8 grid gap-3 sm:grid-cols-2">
                  <Link href="/admin/concierge" className="flex min-h-12 items-center justify-between border border-[#DDD8CC] px-4 text-xs font-semibold hover:border-[#8B6828]">Concierge <Icon name="arrow" size={15} /></Link>
                  <Link href="/admin/customer-support" className="flex min-h-12 items-center justify-between border border-[#DDD8CC] px-4 text-xs font-semibold hover:border-[#8B6828]">Customer support <Icon name="arrow" size={15} /></Link>
                </div>
              </section>
            </div>
          )}

          </div>

          <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#DDD8CC] pt-5 text-xs text-[#687074]">
            <span>PRESTIGE CROWN · SHOWROOM OPERATIONS</span>
            <span>{systemConnected ? "Supabase data connected" : "One or more data sources could not be loaded"}</span>
          </footer>
        </div>
    </AdminShell>
  );
}
