
"use client";

import { useMemo, useState } from "react";
import RequestCard from "./RequestCard";

type RequestItem = {
  id: string;
  category: "configuration" | "enquiry";
  vehicleName: string;
  status: string;
  createdAt: string;
  conversationId?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  paint?: string;
  wheel?: string;
  interior?: string;
  enquiryType?: string;
  driverEligibilityConfirmed?: boolean | null;
  driverLicenseConfirmed?: boolean | null;
  note?: string;
  scheduledAt?: string | null;
  approvalStatus?: string;
  inspectionFeeAmount?: number | null;
  inspectionPaymentStatus?: string;
  dpAmount?: number | null;
  dpPaymentStatus?: string;
  finalPaymentAmount?: number | null;
  finalPaymentStatus?: string;
  finalPaymentDueAt?: string | null;
  handoverScheduledAt?: string | null;
  handoverLocation?: string | null;
  handoverStatus?: string;
  handoverNote?: string | null;
  adminNote?: string | null;
};

type Props = {
  requests: RequestItem[];
  vehicleOptions: { id: string; name: string; brand: string | null }[];
  initialEnquiryType?: "test_drive" | "purchase_intention";
};

const activeStatuses = ["pending", "processing", "replied"];
const historyStatuses = ["completed", "cancelled"];

const statusLabels: Record<string, string> = {
  pending: "Pending",
  processing: "In progress",
  replied: "Replied",
  completed: "Completed",
  cancelled: "Cancelled",
};

export default function ConciergeBoard({ requests, vehicleOptions, initialEnquiryType }: Props) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [activeTab, setActiveTab] = useState<"active" | "history">("active");
  const [sortOrder, setSortOrder] = useState<"priority" | "newest" | "oldest">("priority");
  const [vehicleFilter, setVehicleFilter] = useState("all");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const scopedRequests = useMemo(
    () => initialEnquiryType
      ? requests.filter((item) => item.category === "enquiry" && item.enquiryType === initialEnquiryType)
      : requests,
    [requests, initialEnquiryType]
  );

  const activeTotal = scopedRequests.filter((item) =>
    activeStatuses.includes(item.status)
  ).length;

  const pendingTotal = scopedRequests.filter(
    (item) => item.status === "pending"
  ).length;

  const processingTotal = scopedRequests.filter(
    (item) => item.status === "processing"
  ).length;

  const repliedTotal = scopedRequests.filter(
    (item) => item.status === "replied"
  ).length;

  const completedTotal = scopedRequests.filter(
    (item) => item.status === "completed"
  ).length;

  const cancelledTotal = scopedRequests.filter(
    (item) => item.status === "cancelled"
  ).length;

  const configurationTotal = scopedRequests.filter(
    (item) => item.category === "configuration"
  ).length;

  const enquiryTotal = scopedRequests.filter(
    (item) => item.category === "enquiry"
  ).length;

  const filteredRequests = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return scopedRequests
      .filter((item) => {
        const isCorrectTab =
          activeTab === "active"
            ? activeStatuses.includes(item.status)
            : historyStatuses.includes(item.status);

        const matchesStatus =
          statusFilter === "all" || item.status === statusFilter;

        const matchesCategory =
          categoryFilter === "all" || item.category === categoryFilter;

        const matchesWorkflow =
          !initialEnquiryType ||
          (item.category === "enquiry" && item.enquiryType === initialEnquiryType);

        const matchesVehicle =
          vehicleFilter === "all" || item.vehicleName === vehicleFilter;

        const searchableText = [
          item.id,
          item.vehicleName,
          item.customerName,
          item.customerEmail,
          item.customerPhone,
          item.enquiryType,
          item.note,
          item.paint,
          item.wheel,
          item.interior,
          item.category,
          item.status,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        const matchesSearch =
          !keyword || searchableText.includes(keyword);

        return (
          isCorrectTab &&
          matchesStatus &&
          matchesCategory &&
          matchesWorkflow &&
          matchesVehicle &&
          matchesSearch
        );
      })
      .sort((a, b) => {
        const dateA = new Date(a.createdAt).getTime();
        const dateB = new Date(b.createdAt).getTime();

        if (sortOrder === "priority") {
          const priority = (status: string) => status === "pending" ? 0 : status === "processing" ? 1 : status === "replied" ? 2 : 3;
          const difference = priority(a.status) - priority(b.status);
          if (difference !== 0) return difference;
        }
        return sortOrder === "oldest" ? dateA - dateB : dateB - dateA;
      });
  }, [
    scopedRequests,
    search,
    statusFilter,
    categoryFilter,
    initialEnquiryType,
    activeTab,
    sortOrder,
    vehicleFilter,
  ]);

  function resetFilters() {
    setSearch("");
    setStatusFilter("all");
    setCategoryFilter("all");
    setSortOrder("priority");
    setVehicleFilter("all");
    setPage(1);
  }

  function changeTab(tab: "active" | "history") {
    setActiveTab(tab);
    setStatusFilter("all");
    setPage(1);
  }

  const pageCount = Math.max(1, Math.ceil(filteredRequests.length / pageSize));
  const paginatedRequests = filteredRequests.slice((page - 1) * pageSize, page * pageSize);

  function renderRequest(item: RequestItem) {
    const isConfiguration = item.category === "configuration";

    return (
      <article
        key={`${item.category}:${item.id}`}
        className="group overflow-hidden rounded-2xl border border-[#E3E8F0] bg-white transition duration-300 hover:border-[#C5A66A]/30"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF0F5] bg-[#F8FAFD] px-5 py-4">
          <div className="flex items-center gap-3">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                isConfiguration ? "bg-[#C5A66A]" : "bg-sky-400"
              }`}
            />

            <div>
              <p
                className={`text-[10px] font-semibold tracking-[0.2em] ${
                  isConfiguration ? "text-[#2457C5]" : "text-sky-700"
                }`}
              >
                {isConfiguration
                  ? "CONFIGURATION REQUEST"
                  : "VEHICLE ENQUIRY"}
              </p>

              <p className="mt-1 text-[11px] text-[#8490A3]">
                {isConfiguration
                  ? "Vehicle Customization"
                  : "Customer Information"}
              </p>
            </div>
          </div>

          <span className="max-w-full truncate rounded-full border border-[#E3E8F0] px-3 py-1 text-[10px] text-[#8490A3]">
            ID: {item.id.slice(0, 8)}
          </span>
        </div>

        <div className="p-2 sm:p-3">
          <RequestCard
            id={item.id}
            category={item.category}
            vehicleName={item.vehicleName}
            status={item.status}
            createdAt={item.createdAt}
            conversationId={item.conversationId}
            customerName={item.customerName}
            customerEmail={item.customerEmail}
            customerPhone={item.customerPhone}
            paint={item.paint}
            wheel={item.wheel}
            interior={item.interior}
            enquiryType={item.enquiryType}
            driverEligibilityConfirmed={item.driverEligibilityConfirmed}
            driverLicenseConfirmed={item.driverLicenseConfirmed}
            note={item.note}
            scheduledAt={item.scheduledAt}
            approvalStatus={item.approvalStatus}
            inspectionFeeAmount={item.inspectionFeeAmount}
            inspectionPaymentStatus={item.inspectionPaymentStatus}
            dpAmount={item.dpAmount}
            dpPaymentStatus={item.dpPaymentStatus}
            finalPaymentAmount={item.finalPaymentAmount}
            finalPaymentStatus={item.finalPaymentStatus}
            finalPaymentDueAt={item.finalPaymentDueAt}
            handoverScheduledAt={item.handoverScheduledAt}
            handoverLocation={item.handoverLocation}
            handoverStatus={item.handoverStatus}
            handoverNote={item.handoverNote}
            adminNote={item.adminNote}
          />
        </div>
      </article>
    );
  }

  const statCards = [
    {
      label: "ACTIVE REQUESTS",
      value: activeTotal,
      description: "All ongoing requests",
      accent: "text-[#2457C5]",
      border: "border-[#D8E2F6]",
    },
    {
      label: "AWAITING RESPONSE",
      value: pendingTotal,
      description: "New customer requests",
      accent: "text-amber-700",
      border: "border-amber-200",
    },
    {
      label: "IN PROGRESS",
      value: processingTotal,
      description: "Currently being handled",
      accent: "text-sky-700",
      border: "border-sky-200",
    },
    {
      label: "REPLIED",
      value: repliedTotal,
      description: "Waiting for customer",
      accent: "text-emerald-700",
      border: "border-emerald-200",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Overview */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] tracking-[0.25em] text-[#2457C5]">
              OVERVIEW
            </p>
            <h2 className="mt-2 text-xl font-semibold text-[#172033]">
              {initialEnquiryType === "test_drive" ? "Test Drive Management" : initialEnquiryType === "purchase_intention" ? "Vehicle Purchase & DP" : "Concierge Overview"}
            </h2>
          </div>

          <p className="text-xs text-[#8490A3]">
            {scopedRequests.length} total records
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map((stat) => (
            <div
              key={stat.label}
              className={`rounded-2xl border ${stat.border} bg-white p-5 transition hover:bg-[#F8FAFD]`}
            >
              <p className="text-[10px] font-medium tracking-[0.17em] text-[#778399]">
                {stat.label}
              </p>

              <p className={`mt-3 text-3xl font-semibold ${stat.accent}`}>
                {stat.value}
              </p>

              <p className="mt-2 text-xs text-[#8490A3]">
                {stat.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Categories and history summary */}
      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-[#D8E2F6] bg-white p-4">
          <p className="text-[10px] tracking-wider text-[#8490A3]">
            CONFIGURATION
          </p>
          <p className="mt-2 text-2xl font-semibold text-[#2457C5]">
            {configurationTotal}
          </p>
          <p className="mt-1 text-xs text-[#8490A3]">
            Custom vehicle requests
          </p>
        </div>

        <div className="rounded-xl border border-sky-200 bg-white p-4">
          <p className="text-[10px] tracking-wider text-[#8490A3]">
            VEHICLE ENQUIRY
          </p>
          <p className="mt-2 text-2xl font-semibold text-sky-700">
            {enquiryTotal}
          </p>
          <p className="mt-1 text-xs text-[#8490A3]">
            Customer enquiries
          </p>
        </div>

        <div className="rounded-xl border border-[#E3E8F0] bg-white p-4">
          <p className="text-[10px] tracking-wider text-[#8490A3]">
            REQUEST HISTORY
          </p>
          <p className="mt-2 text-2xl font-semibold text-[#172033]">
            {completedTotal + cancelledTotal}
          </p>
          <p className="mt-1 text-xs text-[#8490A3]">
            {completedTotal} completed · {cancelledTotal} cancelled
          </p>
        </div>
      </section>

      {/* Tabs */}
      <section>
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E3E8F0] pb-4">
          <button
            type="button"
            onClick={() => changeTab("active")}
            className={`rounded-xl px-5 py-3 text-sm transition ${
              activeTab === "active"
                ? "bg-[#2457C5] font-semibold text-white"
                : "border border-[#E3E8F0] text-[#657087] hover:bg-white/5 hover:text-[#172033]"
            }`}
          >
            Active Requests
            <span className="ml-2 opacity-70">{activeTotal}</span>
          </button>

          <button
            type="button"
            onClick={() => changeTab("history")}
            className={`rounded-xl px-5 py-3 text-sm transition ${
              activeTab === "history"
                ? "bg-[#2457C5] font-semibold text-white"
                : "border border-[#E3E8F0] text-[#657087] hover:bg-white/5 hover:text-[#172033]"
            }`}
          >
            Request History
            <span className="ml-2 opacity-70">
              {completedTotal + cancelledTotal}
            </span>
          </button>
        </div>
      </section>

      {/* Filters */}
      <section className="rounded-2xl border border-[#E3E8F0] bg-white p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-[#172033]">
              Search & Filters
            </p>
            <p className="mt-1 text-xs text-[#8490A3]">
              {initialEnquiryType === "test_drive" ? "Review driver eligibility and manage test drive appointments." : initialEnquiryType === "purchase_intention" ? "Manage vehicle purchase requests, down payments and final payments." : "Find and organize customer requests."}
            </p>
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="text-xs text-[#2457C5] transition hover:text-[#172033]"
          >
            Reset filters
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <input
            type="search"
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            placeholder="Search customer, vehicle, email..."
            className="min-w-0 rounded-xl border border-[#E3E8F0] bg-[#101416] px-4 py-3 text-sm text-[#172033] outline-none transition placeholder:text-[#172033]/30 focus:border-[#C5A66A]/60"
          />

          <select
            value={categoryFilter}
            onChange={(event) => { setCategoryFilter(event.target.value); setPage(1); }}
            className="min-w-0 rounded-xl border border-[#E3E8F0] bg-[#101416] px-4 py-3 text-sm text-[#172033] outline-none focus:border-[#C5A66A]/60"
          >
            <option value="all">All Categories</option>
            <option value="configuration">Configuration Request</option>
            <option value="enquiry">Vehicle Enquiry</option>
          </select>

          <select
            value={statusFilter}
            onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}
            className="min-w-0 rounded-xl border border-[#E3E8F0] bg-[#101416] px-4 py-3 text-sm text-[#172033] outline-none focus:border-[#C5A66A]/60"
          >
            <option value="all">All Statuses</option>

            {Object.entries(statusLabels)
              .filter(([value]) =>
                activeTab === "active"
                  ? activeStatuses.includes(value)
                  : historyStatuses.includes(value)
              )
              .map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
          </select>

          <select
            value={vehicleFilter}
            onChange={(event) => { setVehicleFilter(event.target.value); setPage(1); }}
            className="min-w-0 rounded-xl border border-[#E3E8F0] bg-[#101416] px-4 py-3 text-sm text-[#172033] outline-none focus:border-[#C5A66A]/60"
          >
            <option value="all">All Vehicles</option>
            {vehicleOptions.map((vehicle) => (
              <option key={vehicle.id} value={vehicle.name}>
                {vehicle.brand ? `${vehicle.brand} · ` : ""}{vehicle.name}
              </option>
            ))}
          </select>

          <select
            value={sortOrder}
            onChange={(event) => { setSortOrder(event.target.value as "priority" | "newest" | "oldest"); setPage(1); }}
            className="min-w-0 rounded-xl border border-[#E3E8F0] bg-[#101416] px-4 py-3 text-sm text-[#172033] outline-none focus:border-[#C5A66A]/60"
          >
            <option value="priority">Needs Reply First</option>
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-4">
          <p className="text-xs text-[#8490A3]">
            Showing{" "}
            <span className="font-semibold text-[#172033]">
              {filteredRequests.length}
            </span>{" "}
            of {activeTab === "active" ? activeTotal : completedTotal + cancelledTotal}{" "}
            requests
          </p>

          <p className="text-[10px] tracking-wider text-[#172033]/30">
            {activeTab === "active" ? "ACTIVE RECORDS" : "ARCHIVED RECORDS"}
          </p>
        </div>
      </section>

      {/* Request List */}
      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] tracking-[0.25em] text-[#2457C5]">
              CUSTOMER MANAGEMENT
            </p>

            <h2 className="mt-2 text-xl font-semibold text-[#172033]">
              {activeTab === "active"
                ? "Active Requests"
                : "Request History"}
            </h2>

            <p className="mt-1 text-sm text-[#8490A3]">
              {activeTab === "active"
                ? "Manage ongoing customer requests and conversations."
                : "Review customer requests that have been completed or cancelled."}
            </p>
          </div>

          <span className="text-xs text-[#8490A3]">
            {filteredRequests.length} records
          </span>
        </div>

        <div className="space-y-4">
          {filteredRequests.length === 0 ? (
            <div className="rounded-2xl border border-[#E3E8F0] bg-white px-6 py-14 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[#E3E8F0] bg-white/[0.03] text-xl text-[#8490A3]">
                {search || categoryFilter !== "all" || statusFilter !== "all"
                  ? "⌕"
                  : "—"}
              </div>

              <h3 className="text-sm font-medium text-[#172033]/75">
                {search || categoryFilter !== "all" || statusFilter !== "all"
                  ? "No matching requests"
                  : activeTab === "active"
                    ? "No active requests"
                    : "No request history"}
              </h3>

              <p className="mt-2 text-xs text-[#8490A3]">
                Try changing your search or filters.
              </p>

              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 rounded-lg border border-[#C5A66A]/30 px-4 py-2 text-xs text-[#2457C5] transition hover:bg-[#EAF0FF]"
              >
                Clear filters
              </button>
            </div>
          ) : (
            paginatedRequests.map(renderRequest)
          )}
        </div>

        {filteredRequests.length > pageSize && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3E8F0] bg-white px-4 py-3">
            <p className="text-xs text-[#778399]">Page {page} of {pageCount} · {filteredRequests.length} results</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1} className="rounded-lg border border-[#E3E8F0] px-3 py-2 text-xs text-[#172033]/70 transition hover:border-[#C5A66A]/50 disabled:opacity-30">Previous</button>
              <button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page === pageCount} className="rounded-lg border border-[#E3E8F0] px-3 py-2 text-xs text-[#172033]/70 transition hover:border-[#C5A66A]/50 disabled:opacity-30">Next</button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
