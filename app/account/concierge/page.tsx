
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import SupportContactForm from "./SupportContactForm";
import PaymentProofUpload from "./PaymentProofUpload";

type RequestItem = {
  id: string;
  vehicle_name: string;
  vehicle_slug: string;
  status: string;
  created_at: string;
  paint?: string;
  wheel?: string;
  interior?: string;
  enquiry_type?: string;
  message?: string;
  note?: string;
  approval_status?: string;
  scheduled_at?: string | null;
  inspection_fee_amount?: number | null;
  inspection_payment_status?: string;
  dp_amount?: number | null;
  dp_payment_status?: string;
  final_payment_amount?: number | null;
  final_payment_status?: string;
  final_payment_due_at?: string | null;
  final_payment_review_note?: string | null;
  handover_scheduled_at?: string | null;
  handover_location?: string | null;
  handover_status?: string;
  handover_completed_at?: string | null;
  handover_note?: string | null;
  status_history?: Array<{ id: string; field_name: string; old_value: string | null; new_value: string | null; created_at: string }>;
  inspection_payment_review_note?: string | null;
  dp_payment_review_note?: string | null;
  admin_note?: string | null;
};

type Message = {
  id: string;
  conversation_id: string;
  sender_type: string;
  message: string;
  created_at: string;
  read_at?: string | null;
};

type Conversation = {
  id: string;
  customer_id: string;
  request_id: string;
  request_category: string;
  subject: string;
  status: string;
  created_at: string;
  messages: Message[];
};

type ConciergeData = {
  configurations: RequestItem[];
  enquiries: RequestItem[];
  conversations: Conversation[];
};

const gold = "#C5A66A";

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}
async function readApiResponse(response: Response) {
  const text = await response.text();

  if (!text.trim()) {
    throw new Error(`Server returned an empty response (HTTP ${response.status}).`);
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Invalid server response (HTTP ${response.status}).`);
  }
}

function formatPaymentStatus(status?: string | null) {
  const labels: Record<string, string> = {
    not_required: "Not required",
    pending: "Awaiting payment proof",
    payment_submitted: "Under review",
    submitted: "Under review",
    verified: "Verified",
    rejected: "Action required — resubmit proof",
    refund_pending: "Refund being processed",
    refunded: "Refund completed",
    forfeited: "Forfeited",
  };
  const normalized = status?.toLowerCase() || "not_required";
  return labels[normalized] || normalized.replaceAll("_", " ");
}

function StatusBadge({
  status,
  enquiryType,
}: {
  status: string;
  enquiryType?: string;
}) {
  const normalized = status?.toLowerCase() || "pending";

  const styles: Record<string, string> = {
    pending: "border-amber-200 bg-amber-50 text-amber-700",
    processing: "border-[#E8DFC9] bg-[#F8F4EA] text-[#8B6828]",
    replied: "border-emerald-200 bg-emerald-50 text-emerald-700",
    open: "border-[#E8DFC9] bg-[#F8F4EA] text-[#8B6828]",
    in_progress: "border-[#E8DFC9] bg-[#F8F4EA] text-[#8B6828]",
    completed: "border-green-200 bg-green-50 text-green-700",
    approved: "border-green-200 bg-green-50 text-green-700",
    rejected: "border-red-200 bg-red-50 text-red-700",
    cancelled: "border-red-200 bg-red-50 text-red-700",
    closed: "border-[#E3E0D8] bg-[#F3F0E8] text-[#687074]",
  };

  const labels: Record<string, string> =
    enquiryType === "test_drive"
      ? {
          pending: "Awaiting confirmation",
          processing: "Approved",
          replied: "Schedule updated",
          completed: "Completed",
          cancelled: "Cancelled",
        }
      : {
          pending: "Pending",
          processing: "Processing",
          replied: "Replied",
          completed: "Completed",
          cancelled: "Cancelled",
          open: "Open",
          in_progress: "In progress",
          approved: "Approved",
          rejected: "Rejected",
          closed: "Closed",
        };

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-[10px] tracking-wider ${
        styles[normalized] || styles.pending
      }`}
    >
      {labels[normalized] || normalized.replaceAll("_", " ")}
    </span>
  );
}

export default function CustomerConciergePage() {
  const [data, setData] = useState<ConciergeData>({
    configurations: [],
    enquiries: [],
    conversations: [],
  });

  const [loading, setLoading] = useState(true);
  const [authStatus, setAuthStatus] = useState<
  "checking" | "authenticated" | "guest"
>("checking");
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [conversationFilter, setConversationFilter] = useState("all");
  const [workflowFilter, setWorkflowFilter] = useState("all");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  
const loadData = useCallback(async (silent = false) => {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  try {
    if (silent) {
      await Promise.resolve();
      setRefreshing(true);
    }

    const controller = new AbortController();

    timeoutId = setTimeout(() => controller.abort(), 15000);

    const response = await fetch("/api/account/concierge", {
      method: "GET",
      cache: "no-store",
      credentials: "include",
      signal: controller.signal,
    });

    const result = await readApiResponse(response);

    if (response.status === 401) {
      setAuthStatus("guest");
      throw new Error("Please login to access your Concierge.");
    }

    if (
      response.status === 404 &&
      result.code === "CUSTOMER_NOT_LINKED"
    ) {
      setAuthStatus("authenticated");
      throw new Error(
        "Your account is logged in, but your customer profile has not been linked yet."
      );
    }

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || `Failed to load Concierge data (${response.status}).`
      );
    }

    setAuthStatus("authenticated");
    setError("");

    const nextData: ConciergeData = {
      configurations: result.data?.configurations || [],
      enquiries: result.data?.enquiries || [],
      conversations: result.data?.conversations || [],
    };

    setData(nextData);

    setSelectedId((current) => {
      if (
        current &&
        nextData.conversations.some((item) => item.id === current)
      ) {
        return current;
      }

      return nextData.conversations[0]?.id || "";
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      setError("Request timed out. Please check your connection and try again.");
    } else {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load Concierge."
      );
    }
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    setLoading(false);
    setRefreshing(false);
  }
}, []);

  useEffect(() => {
    const syncWorkflowFilter = () => {
      const requestedWorkflow = new URLSearchParams(window.location.search).get("type");
      const nextFilter =
        requestedWorkflow === "test_drive" || requestedWorkflow === "purchase_intention"
          ? requestedWorkflow
          : "all";
      // eslint-disable-next-line react-hooks/set-state-in-effect -- synchronize the selected request view with browser navigation.
      setWorkflowFilter(nextFilter);
    };

    syncWorkflowFilter();
    window.addEventListener("popstate", syncWorkflowFilter);
    return () => window.removeEventListener("popstate", syncWorkflowFilter);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- conversation state is updated after the asynchronous request.
    loadData();
  }, [loadData]);

  const visibleConversations = useMemo(() => {
    const matchingEnquiryIds = new Set(
      data.enquiries
        .filter((item) => workflowFilter === "all" || item.enquiry_type === workflowFilter)
        .map((item) => item.id)
    );

    return data.conversations.filter((conversation) => {
      if (
        workflowFilter !== "all" &&
        (conversation.request_category !== "enquiry" || !matchingEnquiryIds.has(conversation.request_id))
      ) return false;
      if (conversationFilter === "all") return true;
      if (conversationFilter === "vehicle") {
        return ["configuration", "enquiry"].includes(conversation.request_category);
      }
      return conversation.request_category === conversationFilter;
    });
  }, [data.conversations, data.enquiries, conversationFilter, workflowFilter]);

  useEffect(() => {
    if (visibleConversations.length === 0) {
      if (selectedId) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- keep selection inside the active workflow filter.
        setSelectedId("");
      }
      return;
    }

    if (!visibleConversations.some((item) => item.id === selectedId)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- select the first conversation in the active workflow.
      setSelectedId(visibleConversations[0].id);
    }
  }, [visibleConversations, selectedId]);

  const selectedConversation = useMemo(
    () => visibleConversations.find((item) => item.id === selectedId) || null,
    [visibleConversations, selectedId]
  );

  const visibleEnquiries = workflowFilter === "all"
    ? data.enquiries
    : data.enquiries.filter((item) => item.enquiry_type === workflowFilter);
  const totalRequests = workflowFilter === "all"
    ? data.configurations.length + data.enquiries.length
    : visibleEnquiries.length;

  const activeRequests = [
    ...(workflowFilter === "all" ? data.configurations : []),
    ...visibleEnquiries,
  ].filter((item) => {
    const status = item.status?.toLowerCase();
    return !["completed", "closed", "rejected"].includes(status);
  }).length;

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedConversation || !message.trim() || sending) return;

    try {
      setSending(true);
      setError("");

      const response = await fetch("/api/account/concierge", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          conversationId: selectedConversation.id,
          message: message.trim(),
        }),
      });

      const result = await readApiResponse(response);

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to send message.");
      }

      setMessage("");
      await loadData(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send the message."
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="pc-customer-workspace min-h-screen overflow-x-clip bg-[#F3F0E8] text-[#202527]">

      {/* HEADER */}
      <header className="sticky top-0 z-40 border-b border-[#E3E0D8] bg-[#F3F0E8]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-6 md:px-10">
          <div>
            <Link
              href="/account"
              className="text-[10px] tracking-[0.3em] text-[#8490A3] transition hover:text-[#A77B2E]"
            >
              ← BACK TO MY ACCOUNT
            </Link>

            <p className="mt-4 text-xs tracking-[0.4em] text-[#A77B2E]">
              PRESTIGE CROWN
            </p>

            <h1 className="mt-2 text-[clamp(1.8rem,4vw,3rem)] font-light tracking-[-0.045em]">
              Customer Concierge
            </h1>

            <p className="mt-2 text-sm text-[#8490A3]">
              Your personal automotive assistance.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              onClick={() => loadData(true)}
              disabled={refreshing}
              className="rounded-full border border-[#DDD8CC] px-4 py-3 text-[10px] tracking-wider text-[#626B70] transition hover:border-[#8B6828] hover:text-[#A77B2E] disabled:opacity-40"
            >
              {refreshing ? "REFRESHING..." : "↻ REFRESH"}
            </button>

            {authStatus === "guest" ? (
  <>
    <Link
      href="/account/login"
      className="rounded-full border border-[#DDD8CC] px-5 py-3 text-[10px] tracking-[0.2em] text-[#626B70] transition hover:border-[#8B6828] hover:text-[#A77B2E]"
    >
      SIGN IN
    </Link>

    <Link
      href="/account/register"
      className="rounded-full bg-[#8B6828] px-5 py-3 text-[10px] tracking-[0.2em] text-white transition hover:bg-[#73551F]"
    >
      CREATE ACCOUNT
    </Link>
  </>
) : authStatus === "authenticated" ? (
  <Link
    href="/account"
    className="rounded-full border border-[#F1E8D7] px-5 py-3 text-[10px] tracking-[0.2em] text-[#A77B2E] transition hover:bg-[#8B6828] hover:text-[#202527]"
  >
    MY ACCOUNT
  </Link>

            ) : null}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1500px] px-6 py-10 md:px-10">

        {/* INTRO */}
        <div className="mb-10">
          <p className="text-[10px] tracking-[0.35em] text-[#A77B2E]">
            PERSONAL ASSISTANCE
          </p>

          <h2 className="mt-3 text-2xl font-light md:text-3xl">
            Welcome to your Concierge.
          </h2>

          <p className="mt-3 max-w-2xl text-sm leading-7 text-[#687074]">
            Follow your vehicle requests and keep every conversation in one place. When you agree on a Test Drive or purchase, the Concierge team moves the same request into its dedicated workflow.
          </p>
          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter Concierge requests">
            {[
              ["all", "All requests"],
              ["test_drive", "Test Drive"],
              ["purchase_intention", "Vehicle Purchase & DP"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={workflowFilter === value}
                onClick={() => {
                  setWorkflowFilter(value);
                  setSelectedId("");
                }}
                className={`min-h-11 rounded-full border px-5 py-3 text-[10px] font-semibold tracking-[0.12em] transition ${workflowFilter === value ? "border-[#202527] bg-[#202527] text-white" : "border-[#DDD8CC] bg-white text-[#626B70] hover:border-[#8B6828] hover:text-[#73551F]"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* ERROR */}
        {error && (
          <div className="mb-6 rounded-xl border border-red-700/20 bg-red-50 p-4 text-sm text-red-800">
            {error}
            <button
              onClick={() => loadData()}
              className="ml-3 underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* LOADING */}
        {loading ? (
          <div aria-busy="true" aria-label="Loading Concierge" className="animate-pulse space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">{[1,2,3].map((item) => <div key={item} className="h-28 rounded-xl border border-[#E3E0D8] bg-[#F3F0E8]" />)}</div>
            <div className="grid gap-4 lg:grid-cols-2">{[1,2,3,4].map((item) => <div key={item} className="h-36 rounded-xl border border-[#E3E0D8] bg-[#F3F0E8]" />)}</div>
            <div className="h-[420px] rounded-xl border border-[#E3E0D8] bg-[#F3F0E8]" />
          </div>
        ) : (
          <>
            {authStatus === "authenticated" && (
              <SupportContactForm onSubmitted={() => loadData(true)} />
            )}

            {/* STATISTICS */}
            <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
              {[
                {
                  label: "TOTAL REQUESTS",
                  value: totalRequests,
                  icon: "◇",
                },
                {
                  label: "ACTIVE REQUESTS",
                  value: activeRequests,
                  icon: "◷",
                },
                {
                  label: "CONVERSATIONS",
                  value: visibleConversations.length,
                  icon: "✉",
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-[#E3E0D8] bg-white p-6 transition hover:border-[#F1E8D7]"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] tracking-[0.25em] text-[#8490A3]">
                      {stat.label}
                    </p>
                    <span className="text-xl text-[#A77B2E]">
                      {stat.icon}
                    </span>
                  </div>

                  <p className="mt-5 text-4xl font-light">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            {/* REQUESTS */}
            <section className="mb-12">
              <div className="mb-6 flex items-end justify-between">
                <div>
                  <p className="text-[10px] tracking-[0.3em] text-[#A77B2E]">
                    {workflowFilter === "test_drive" ? "TEST DRIVE" : workflowFilter === "purchase_intention" ? "VEHICLE PURCHASE" : "YOUR VEHICLES"}
                  </p>
                  <h2 className="mt-2 text-2xl font-light">
                    {workflowFilter === "test_drive" ? "My Test Drive Requests" : workflowFilter === "purchase_intention" ? "My Vehicle Purchase & DP" : "My Requests"}
                  </h2>
                </div>

                {workflowFilter === "all" ? (
                  <Link href="/shop" className="text-xs text-[#A77B2E] transition hover:text-[#202527]">
                    Explore Collection →
                  </Link>
                ) : (
                  <Link href="/account/concierge" onClick={() => setWorkflowFilter("all")} className="text-xs text-[#A77B2E] transition hover:text-[#202527]">
                    All Concierge Requests →
                  </Link>
                )}
              </div>

              {totalRequests === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#DDD8CC] bg-white px-6 py-14 text-center">
                  <p className="text-3xl text-[#A77B2E]">◇</p>
                  <h3 className="mt-4 text-lg font-light">
                    No requests yet
                  </h3>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#8490A3]">
                    {workflowFilter === "test_drive"
                      ? "Your test-drive requests, approval updates and appointment schedules will appear here."
                      : workflowFilter === "purchase_intention"
                        ? "Your vehicle purchase requests, down payment verification and payment updates will appear here."
                        : "Your vehicle configuration requests and enquiries will appear here."}
                  </p>
                  <Link
                    href="/shop"
                    className="mt-6 inline-flex rounded-full bg-[#8B6828] px-6 py-3 text-xs font-semibold tracking-wider text-white transition hover:bg-[#73551F]"
                  >
                    EXPLORE VEHICLES
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {[
                    ...data.configurations.map((item) => ({
                      ...item,
                      category: "configuration",
                    })),
                    ...visibleEnquiries.map((item) => ({
                      ...item,
                      category: "enquiry",
                    })),
                  ]
                    .filter((item) => workflowFilter === "all" || item.category === "enquiry")
                    .sort(
                      (a, b) =>
                        new Date(b.created_at).getTime() -
                        new Date(a.created_at).getTime()
                    )
                    .map((item) => (
                      <article
                        key={`${item.category}-${item.id}`}
                        className="rounded-2xl border border-[#E3E0D8] bg-white p-6 transition hover:border-[#F1E8D7]"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-[9px] tracking-[0.25em] text-[#A77B2E]">
                              {item.category === "configuration"
                                ? "CONFIGURATION REQUEST"
                                : "VEHICLE ENQUIRY"}
                            </p>

                            <h3 className="mt-3 text-xl font-light">
                              {item.vehicle_name}
                            </h3>
                          </div>

                          <StatusBadge status={item.status} enquiryType={item.enquiry_type} />
                        </div>

                        {item.category === "configuration" ? (
                          <div className="mt-6 grid grid-cols-3 gap-3 border-t border-[#E3E0D8] pt-5">
                            <div>
                              <p className="text-[9px] text-[#8490A3]">
                                PAINT
                              </p>
                              <p className="mt-2 text-xs text-[#4B3A20]">
                                {item.paint || "—"}
                              </p>
                            </div>
                            <div>
                              <p className="text-[9px] text-[#8490A3]">
                                WHEELS
                              </p>
                              <p className="mt-2 text-xs text-[#4B3A20]">
                                {item.wheel || "—"}
                              </p>
                            </div>
                            <div>
                              <p className="text-[9px] text-[#8490A3]">
                                INTERIOR
                              </p>
                              <p className="mt-2 text-xs text-[#4B3A20]">
                                {item.interior || "—"}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="mt-6 border-t border-[#E3E0D8] pt-5">
                            <p className="text-[9px] text-[#8490A3]">
                              REQUEST TYPE
                            </p>
                            <p className="mt-2 text-xs capitalize text-[#4B3A20]">
                              {(item.enquiry_type || "General").replaceAll(
                                "_",
                                " "
                              )}
                            </p>
                          </div>
                        )}

                        {item.category === "enquiry" && ["vehicle_inspection", "test_drive", "purchase_intention"].includes(item.enquiry_type || "") && (
                          <div className="mt-5 space-y-3 border-t border-[#E3E0D8] pt-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[9px] tracking-wider text-[#8490A3]">CONCIERGE UPDATE</span>
                              <StatusBadge status={item.approval_status || "pending"} />
                            </div>
                            {item.enquiry_type === "test_drive" && (
                              <div className="rounded-xl border border-[#E3D5B7] bg-[#FBF8F0] p-4 sm:p-5">
                                <p className="text-[10px] font-semibold tracking-[0.12em] text-[#A77B2E]">
                                  {item.scheduled_at
                                    ? item.approval_status === "approved" ? "CONFIRMED TEST DRIVE" : "PROPOSED TEST DRIVE"
                                    : "TEST DRIVE SCHEDULING"}
                                </p>
                                {item.scheduled_at ? (
                                  <>
                                    <p className="mt-2 text-base font-semibold text-[#202527]">
                                      {new Date(item.scheduled_at).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                                    </p>
                                    <p className="mt-1 text-sm text-[#202527]">
                                      {new Date(item.scheduled_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                                    </p>
                                    <p className="mt-2 text-xs leading-5 text-[#687074]">
                                      {item.approval_status === "approved" ? "Your appointment is confirmed by the Concierge team." : "The Concierge team has proposed this time. Check your conversation for updates."}
                                    </p>
                                  </>
                                ) : (
                                  <p className="mt-2 text-xs leading-5 text-[#687074]">
                                    Your preferred appointment is awaiting a schedule from the Concierge team. Updates will appear here and in your conversation.
                                  </p>
                                )}
                              </div>
                            )}
                            {item.scheduled_at && item.enquiry_type !== "test_drive" && (
                              <p className="text-xs text-[#626B70]">Appointment: {new Date(item.scheduled_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}</p>
                            )}
                            {(item.enquiry_type === "vehicle_inspection" || item.enquiry_type === "purchase_intention") && (
                              <div className="grid gap-2 sm:grid-cols-2">
                                {item.enquiry_type === "purchase_intention" && (
                                  <div className="sm:col-span-2 grid gap-2 sm:grid-cols-2">
                                    <div className="rounded-xl border border-[#E3D5B7] bg-[#FBF8F0] p-3">
                                      <p className="text-[9px] font-semibold tracking-[0.12em] text-[#8B6828]">01 / DOWN PAYMENT</p>
                                      <p className="mt-1 text-[10px] leading-5 text-[#687074]">
                                        {item.dp_payment_status === "verified" ? "Payment verified" : "Complete this stage before the remaining balance becomes available."}
                                      </p>
                                    </div>
                                    <div className={`rounded-xl border p-3 ${item.dp_payment_status === "verified" ? "border-[#E3D5B7] bg-[#FBF8F0]" : "border-[#E3E0D8] bg-white"}`}>
                                      <p className={`text-[9px] font-semibold tracking-[0.12em] ${item.dp_payment_status === "verified" ? "text-[#8B6828]" : "text-[#8490A3]"}`}>02 / REMAINING BALANCE</p>
                                      <p className="mt-1 text-[10px] leading-5 text-[#687074]">
                                        {item.dp_payment_status === "verified" ? "Available for the next payment stage." : "Available after the down payment is verified."}
                                      </p>
                                    </div>
                                  </div>
                                )}
                                {item.enquiry_type === "vehicle_inspection" && <div className="rounded-xl border border-[#E3E0D8] bg-[#FBF8F0] p-4">
                                  <p className="text-[9px] text-[#8490A3]">INSPECTION FEE</p>
                                  <p className="mt-1 text-xs text-[#626B70]">
                                    {item.inspection_fee_amount == null ? "To be confirmed" : "IDR " + item.inspection_fee_amount.toLocaleString("id-ID")} · {formatPaymentStatus(item.inspection_payment_status)}
                                  </p>
                                  {item.inspection_payment_review_note && (
                                    <p className="mt-2 text-[10px] leading-5 text-amber-800">{item.inspection_payment_review_note}</p>
                                  )}
                                  <PaymentProofUpload
                                    enquiryId={item.id}
                                    paymentType="inspection_fee"
                                    amount={item.inspection_fee_amount}
                                    status={item.inspection_payment_status}
                                    approved={item.approval_status === "approved"}
                                    onUploaded={() => loadData(true)}
                                  />
                                </div>}
                                {item.enquiry_type === "purchase_intention" && (
                                  <div className="rounded-xl border border-[#E3E0D8] bg-[#FBF8F0] p-4">
                                    <p className="text-[9px] text-[#8490A3]">DOWN PAYMENT</p>
                                    <p className="mt-1 text-xs text-[#626B70]">
                                      {item.dp_amount == null ? "To be confirmed" : "IDR " + item.dp_amount.toLocaleString("id-ID")} · {formatPaymentStatus(item.dp_payment_status)}
                                    </p>
                                    {item.dp_payment_review_note && (
                                      <p className="mt-2 text-[10px] leading-5 text-amber-800">{item.dp_payment_review_note}</p>
                                    )}
                                    <PaymentProofUpload
                                      enquiryId={item.id}
                                      paymentType="down_payment"
                                      amount={item.dp_amount}
                                      status={item.dp_payment_status}
                                      approved={item.approval_status === "approved"}
                                      onUploaded={() => loadData(true)}
                                    />
                                  </div>
                                )}
                                {item.enquiry_type === "purchase_intention" && item.dp_payment_status === "verified" && (
                                  <div className="rounded-xl border border-[#E3E0D8] bg-[#FBF8F0] p-4">
                                    <p className="text-[9px] text-[#687074]">REMAINING BALANCE</p>
                                    <p className="mt-1 text-xs text-[#626B70]">
                                      {item.final_payment_amount == null ? "To be confirmed" : "IDR " + item.final_payment_amount.toLocaleString("id-ID")} · {formatPaymentStatus(item.final_payment_status)}
                                    </p>
                                    {item.final_payment_due_at && <p className="mt-1 text-[10px] text-[#687074]">Due: {new Date(item.final_payment_due_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}</p>}
                                    {item.final_payment_review_note && <p className="mt-2 text-[10px] leading-5 text-amber-800">{item.final_payment_review_note}</p>}
                                    <PaymentProofUpload
                                      enquiryId={item.id}
                                      paymentType="final_payment"
                                      amount={item.final_payment_amount}
                                      status={item.final_payment_status}
                                      approved={item.approval_status === "approved" && item.dp_payment_status === "verified"}
                                      onUploaded={() => loadData(true)}
                                    />
                                  </div>
                                )}
                              </div>
                            )}
                            {item.enquiry_type === "purchase_intention" && item.final_payment_status === "verified" && (
                                <div className="mt-3 rounded-lg border border-[#E3E0D8] bg-white p-3">
                                  <p className="text-[9px] tracking-wider text-[#687074]">VEHICLE HANDOVER</p>
                                  <p className="mt-2 text-xs text-[#4B3A20]">{(item.handover_status || "not_scheduled").replaceAll("_", " ")}</p>
                                  {item.handover_scheduled_at && <p className="mt-1 text-xs text-[#687074]">{new Date(item.handover_scheduled_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}</p>}
                                  {item.handover_location && <p className="mt-1 text-xs text-[#687074]">{item.handover_location}</p>}
                                  {item.handover_note && <p className="mt-2 text-xs leading-5 text-[#687074]">{item.handover_note}</p>}
                                  {item.handover_completed_at && <p className="mt-2 text-[10px] text-emerald-700">Handover completed · {new Date(item.handover_completed_at).toLocaleString("id-ID")}</p>}
                                </div>
                              )}
                              {item.enquiry_type === "purchase_intention" && !!item.status_history?.length && (
                                <div className="mt-3 rounded-lg border border-[#E3E0D8] bg-white p-3">
                                  <p className="text-[9px] tracking-wider text-[#8490A3]">PURCHASE TIMELINE</p>
                                  <ol className="mt-3 space-y-3">
                                    {item.status_history.map((entry) => (
                                      <li key={entry.id} className="flex gap-3 text-xs">
                                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8B6828]" />
                                        <span className="min-w-0">
                                          <span className="block text-[#626B70]">{entry.field_name.replaceAll("_", " ")}: {(entry.new_value || "updated").replaceAll("_", " ")}</span>
                                          <span className="mt-1 block text-[10px] text-[#8490A3]">{new Date(entry.created_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}</span>
                                        </span>
                                      </li>
                                    ))}
                                  </ol>
                                </div>
                              )}
                          </div>
                        )}
                        <div className="mt-5 flex items-center justify-between border-t border-[#E3E0D8] pt-4">
                          <p className="text-[10px] text-[#8490A3]">
                            {formatDate(item.created_at)}
                          </p>

                          <button
                            onClick={() => {
                              const conversation =
                                data.conversations.find(
                                  (entry) =>
                                    entry.request_id === item.id &&
                                    entry.request_category === item.category
                                );

                              if (conversation) {
                                setSelectedId(conversation.id);
                                document
                                  .getElementById("concierge-chat")
                                  ?.scrollIntoView({
                                    behavior: "smooth",
                                  });
                              } else {
                                setError(
                                  "The conversation for this request is not available yet."
                                );
                              }
                            }}
                            className="text-[10px] tracking-wider text-[#A77B2E] hover:text-[#202527]"
                          >
                            VIEW CONVERSATION →
                          </button>
                        </div>
                      </article>
                    ))}
                </div>
              )}
            </section>

            {/* CONVERSATION */}
            <section id="concierge-chat">
              <div className="mb-6">
                <p className="text-[10px] tracking-[0.3em] text-[#A77B2E]">
                  DIRECT COMMUNICATION
                </p>
                <h2 className="mt-2 text-2xl font-light">
                  Concierge Messages
                </h2>
                <p className="mt-2 text-sm text-[#8490A3]">
                  Your conversations with the showroom team.
                </p>
              </div>

              <div className="grid min-h-[480px] grid-cols-1 overflow-hidden rounded-xl border border-[#E3E0D8] bg-white lg:grid-cols-[minmax(260px,320px)_minmax(0,1fr)]">
                {/* CONVERSATION LIST */}
                <aside className="border-b border-[#E3E0D8] lg:border-b-0 lg:border-r">
                  <div className="border-b border-[#E3E0D8] p-5">
                    <p className="text-[10px] tracking-[0.25em] text-[#8490A3]">
                      YOUR CONVERSATIONS
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {[
                        ["all", "All"],
                        ["vehicle", "Vehicles"],
                        ["auction_support", "Auctions"],
                        ["account_support", "Account"],
                        ["general_support", "General"],
                      ].map(([value, label]) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => {
                            setConversationFilter(value);
                            setSelectedId("");
                          }}
                          className={`rounded-full px-3 py-2 text-[9px] transition ${
                            conversationFilter === value
                              ? "bg-[#8B6828] text-white"
                              : "border border-[#E3E0D8] text-[#687074] hover:text-[#202527]"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="max-h-[500px] overflow-y-auto">
                    {visibleConversations.length === 0 ? (
                      <div className="p-8 text-center">
                        <p className="text-sm text-[#8490A3]">
                          No conversations yet.
                        </p>
                      </div>
                    ) : (
                      visibleConversations.map((conversation) => (
                        <button
                          key={conversation.id}
                          onClick={() => setSelectedId(conversation.id)}
                          className={`w-full border-b border-[#E3E0D8] p-5 text-left transition ${
                            selectedId === conversation.id
                              ? "border-l-2 border-l-[#C5A66A] bg-[#FBF8F0]"
                              : "hover:bg-white"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[9px] uppercase tracking-[0.2em] text-[#A77B2E]">
                              {conversation.request_category}
                            </span>
                            <StatusBadge status={conversation.status} />
                          </div>

                          <p className="mt-3 text-sm text-[#202527]">
                            {conversation.subject}
                          </p>

                          <p className="mt-2 line-clamp-1 text-[10px] text-[#8490A3]">
                            {conversation.messages?.[
                              conversation.messages.length - 1
                            ]?.message || "No messages yet"}
                          </p>

                          <p className="mt-3 text-[9px] text-[#9AA4B5]">
                            {formatDate(conversation.created_at)}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </aside>

                {/* CHAT WINDOW */}
                <div className="flex min-h-[550px] flex-col">
                  {selectedConversation ? (
                    <>
                      <div className="border-b border-[#E3E0D8] p-5 md:p-6">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <h3 className="text-sm font-medium">
                              {selectedConversation.subject}
                            </h3>
                            <p className="mt-2 text-[10px] text-[#8490A3]">
                              PRESTIGE CROWN CONCIERGE
                            </p>
                          </div>
                          <StatusBadge
                            status={selectedConversation.status}
                          />
                        </div>
                      </div>

                      <div className="flex-1 space-y-5 overflow-y-auto p-5 md:p-6">
                        {selectedConversation.messages?.length ? (
                          selectedConversation.messages.map((msg) => {
                            const isCustomer =
                              msg.sender_type === "customer";

                            return (
                              <div
                                key={msg.id}
                                className={`flex ${
                                  isCustomer
                                    ? "justify-end"
                                    : "justify-start"
                                }`}
                              >
                                <div
                                  className={`max-w-[85%] rounded-2xl p-4 ${
                                    isCustomer
                                      ? "rounded-br-sm bg-[#8B6828] text-white"
                                      : "rounded-bl-sm border border-[#E3E0D8] bg-[#F8FAFD] text-[#202527]"
                                  }`}
                                >
                                  <p
                                    className={`mb-2 text-[9px] uppercase tracking-wider ${
                                      isCustomer
                                        ? "text-black/50"
                                        : "text-[#A77B2E]"
                                    }`}
                                  >
                                    {isCustomer
                                      ? "You"
                                      : "Concierge Team"}
                                  </p>

                                  <p className="whitespace-pre-wrap break-words text-sm leading-6">
                                    {msg.message}
                                  </p>

                                  <p
                                    className={`mt-3 text-right text-[9px] ${
                                      isCustomer
                                        ? "text-black/45"
                                        : "text-[#9AA4B5]"
                                    }`}
                                  >
                                    {formatTime(msg.created_at)}
                                  </p>
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <div className="flex h-full items-center justify-center text-center">
                            <p className="text-sm text-[#8490A3]">
                              Start your conversation with our team.
                            </p>
                          </div>
                        )}
                      </div>

                      <form
                        onSubmit={sendMessage}
                        className="border-t border-[#E3E0D8] p-4 md:p-5"
                      >
                        <div className="flex items-end gap-3">
                          <textarea
                            value={message}
                            onChange={(event) =>
                              setMessage(event.target.value)
                            }
                            placeholder="Write a message..."
                            maxLength={3000}
                            rows={2}
                            className="min-h-[55px] flex-1 resize-none rounded-xl border border-[#E3E0D8] bg-[#F8FAFD] px-4 py-3 text-sm text-[#202527] outline-none transition placeholder:text-[#9AA4B5] focus:border-[#C5A66A]/50"
                          />

                          <button
                            type="submit"
                            disabled={!message.trim() || sending}
                            className="rounded-xl bg-[#8B6828] px-5 py-4 text-xs font-semibold tracking-wider text-white transition hover:bg-[#73551F] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {sending ? "..." : "SEND"}
                          </button>
                        </div>

                        <p className="mt-3 text-right text-[9px] text-[#8490A3]">
                          {message.length}/3000 KARAKTER
                        </p>
                      </form>
                    </>
                  ) : (
                    <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
                      <div className="text-4xl text-[#A77B2E]">✉</div>
                      <h3 className="mt-5 text-xl font-light">
                        Your Concierge Awaits
                      </h3>
                      <p className="mt-3 max-w-sm text-sm leading-6 text-[#8490A3]">
                        Select a conversation to view messages,
                        or submit a vehicle request to start a new one.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </section>
          </>
        )}
      </div>

      {/* FOOTER */}
      <footer className="mt-16 border-t border-[#E3E0D8] px-6 py-8 text-center">
        <p className="text-[9px] tracking-[0.3em] text-[#9AA4B5]">
          PRESTIGE CROWN · DRIVE YOUR PRESTIGE
        </p>
      </footer>
    </main>
  );
}
