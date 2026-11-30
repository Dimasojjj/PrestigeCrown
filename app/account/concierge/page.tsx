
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

const gold = "#D7B76A";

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

function StatusBadge({
  status,
  enquiryType,
}: {
  status: string;
  enquiryType?: string;
}) {
  const normalized = status?.toLowerCase() || "pending";

  const styles: Record<string, string> = {
    pending: "border-yellow-500/30 bg-yellow-500/10 text-yellow-400",
    processing: "border-sky-500/30 bg-sky-500/10 text-sky-300",
    replied: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    open: "border-blue-500/30 bg-blue-500/10 text-blue-400",
    in_progress: "border-blue-500/30 bg-blue-500/10 text-blue-400",
    completed: "border-green-500/30 bg-green-500/10 text-green-400",
    approved: "border-green-500/30 bg-green-500/10 text-green-400",
    rejected: "border-red-500/30 bg-red-500/10 text-red-400",
    cancelled: "border-red-500/30 bg-red-500/10 text-red-400",
    closed: "border-white/15 bg-white/5 text-white/50",
  };

  const labels: Record<string, string> =
    enquiryType === "test_drive"
      ? {
          pending: "Menunggu konfirmasi",
          processing: "Disetujui",
          replied: "Jadwal diperbarui",
          completed: "Selesai",
          cancelled: "Dibatalkan",
        }
      : {
          pending: "Menunggu",
          processing: "Diproses",
          replied: "Dibalas",
          completed: "Selesai",
          cancelled: "Dibatalkan",
          open: "Terbuka",
          in_progress: "Diproses",
          approved: "Disetujui",
          rejected: "Ditolak",
          closed: "Ditutup",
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
    // eslint-disable-next-line react-hooks/set-state-in-effect -- conversation state is updated after the asynchronous request.
    loadData();
  }, [loadData]);

  const visibleConversations = useMemo(() => {
    return data.conversations.filter((conversation) => {
      if (conversationFilter === "all") return true;
      if (conversationFilter === "vehicle") {
        return ["configuration", "enquiry"].includes(conversation.request_category);
      }
      return conversation.request_category === conversationFilter;
    });
  }, [data.conversations, conversationFilter]);

  const selectedConversation = useMemo(
    () =>
      data.conversations.find((item) => item.id === selectedId) || null,
    [data.conversations, selectedId]
  );

  const totalRequests =
    data.configurations.length + data.enquiries.length;

  const activeRequests = [
    ...data.configurations,
    ...data.enquiries,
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
          : "Unable to send message."
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="min-h-screen overflow-x-clip bg-[#101315] text-white">

      {/* HEADER */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#151719]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-6 md:px-10">
          <div>
            <Link
              href="/account"
              className="text-[10px] tracking-[0.3em] text-white/40 transition hover:text-[#D7B76A]"
            >
              ← BACK TO MY ACCOUNT
            </Link>

            <p className="mt-4 text-xs tracking-[0.4em] text-[#D7B76A]">
              PRESTIGE CROWN
            </p>

            <h1 className="mt-2 text-[clamp(1.8rem,4vw,3rem)] font-light tracking-[-0.045em]">
              Customer Concierge
            </h1>

            <p className="mt-2 text-sm text-white/40">
              Your personal automotive assistance.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              onClick={() => loadData(true)}
              disabled={refreshing}
              className="rounded-full border border-white/15 px-4 py-3 text-[10px] tracking-wider text-white/70 transition hover:border-[#D7B76A] hover:text-[#D7B76A] disabled:opacity-40"
            >
              {refreshing ? "REFRESHING..." : "↻ REFRESH"}
            </button>

            {authStatus === "guest" ? (
  <>
    <Link
      href="/account/login"
      className="rounded-full border border-white/15 px-5 py-3 text-[10px] tracking-[0.2em] text-white/75 transition hover:border-[#D7B76A] hover:text-[#D7B76A]"
    >
      LOGIN
    </Link>

    <Link
      href="/account/register"
      className="rounded-full bg-[#D7B76A] px-5 py-3 text-[10px] tracking-[0.2em] text-[#151719] transition hover:bg-white"
    >
      REGISTER
    </Link>
  </>
) : authStatus === "authenticated" ? (
  <Link
    href="/account"
    className="rounded-full border border-[#D7B76A]/40 px-5 py-3 text-[10px] tracking-[0.2em] text-[#D7B76A] transition hover:bg-[#D7B76A] hover:text-[#151719]"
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
          <p className="text-[10px] tracking-[0.35em] text-[#D7B76A]">
            PERSONAL ASSISTANCE
          </p>

          <h2 className="mt-3 text-2xl font-light md:text-3xl">
            Welcome to your Concierge.
          </h2>

          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/45">
            Follow your vehicle requests, review your configurations,
            and stay connected with the PRESTIGE CROWN team.
          </p>
        </div>

        {/* ERROR */}
        {error && (
          <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-300">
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
            <div className="grid gap-3 sm:grid-cols-3">{[1,2,3].map((item) => <div key={item} className="h-28 rounded-xl border border-white/10 bg-white/[0.035]" />)}</div>
            <div className="grid gap-4 lg:grid-cols-2">{[1,2,3,4].map((item) => <div key={item} className="h-36 rounded-xl border border-white/10 bg-white/[0.035]" />)}</div>
            <div className="h-[420px] rounded-xl border border-white/10 bg-white/[0.035]" />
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
                  value: data.conversations.length,
                  icon: "✉",
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-6 transition hover:border-[#D7B76A]/30"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] tracking-[0.25em] text-white/40">
                      {stat.label}
                    </p>
                    <span className="text-xl text-[#D7B76A]">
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
                  <p className="text-[10px] tracking-[0.3em] text-[#D7B76A]">
                    YOUR VEHICLES
                  </p>
                  <h2 className="mt-2 text-2xl font-light">
                    My Requests
                  </h2>
                </div>

                <Link
                  href="/shop"
                  className="text-xs text-[#D7B76A] transition hover:text-white"
                >
                  Explore Collection →
                </Link>
              </div>

              {totalRequests === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-14 text-center">
                  <p className="text-3xl text-[#D7B76A]">◇</p>
                  <h3 className="mt-4 text-lg font-light">
                    No requests yet
                  </h3>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-white/40">
                    Your vehicle configuration requests and enquiries
                    will appear here.
                  </p>
                  <Link
                    href="/shop"
                    className="mt-6 inline-flex rounded-full bg-[#D7B76A] px-6 py-3 text-xs font-medium tracking-wider text-black transition hover:bg-white"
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
                    ...data.enquiries.map((item) => ({
                      ...item,
                      category: "enquiry",
                    })),
                  ]
                    .sort(
                      (a, b) =>
                        new Date(b.created_at).getTime() -
                        new Date(a.created_at).getTime()
                    )
                    .map((item) => (
                      <article
                        key={`${item.category}-${item.id}`}
                        className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-6 transition hover:border-[#D7B76A]/30"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-[9px] tracking-[0.25em] text-[#D7B76A]">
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
                          <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/[0.08] pt-5">
                            <div>
                              <p className="text-[9px] text-white/35">
                                PAINT
                              </p>
                              <p className="mt-2 text-xs text-white/80">
                                {item.paint || "—"}
                              </p>
                            </div>
                            <div>
                              <p className="text-[9px] text-white/35">
                                WHEELS
                              </p>
                              <p className="mt-2 text-xs text-white/80">
                                {item.wheel || "—"}
                              </p>
                            </div>
                            <div>
                              <p className="text-[9px] text-white/35">
                                INTERIOR
                              </p>
                              <p className="mt-2 text-xs text-white/80">
                                {item.interior || "—"}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="mt-6 border-t border-white/[0.08] pt-5">
                            <p className="text-[9px] text-white/35">
                              ENQUIRY TYPE
                            </p>
                            <p className="mt-2 text-xs capitalize text-white/80">
                              {(item.enquiry_type || "General").replaceAll(
                                "_",
                                " "
                              )}
                            </p>
                          </div>
                        )}

                        <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-4">
                          <p className="text-[10px] text-white/35">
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
                                  "No conversation is available for this request yet."
                                );
                              }
                            }}
                            className="text-[10px] tracking-wider text-[#D7B76A] hover:text-white"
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
                <p className="text-[10px] tracking-[0.3em] text-[#D7B76A]">
                  DIRECT COMMUNICATION
                </p>
                <h2 className="mt-2 text-2xl font-light">
                  Concierge Messages
                </h2>
                <p className="mt-2 text-sm text-white/40">
                  Your conversations with our automotive specialists.
                </p>
              </div>

              <div className="grid min-h-[480px] grid-cols-1 overflow-hidden rounded-xl border border-white/[0.08] bg-[#1B1E20] lg:grid-cols-[minmax(260px,320px)_minmax(0,1fr)]">
                {/* CONVERSATION LIST */}
                <aside className="border-b border-white/[0.08] lg:border-b-0 lg:border-r">
                  <div className="border-b border-white/[0.08] p-5">
                    <p className="text-[10px] tracking-[0.25em] text-white/40">
                      YOUR CONVERSATIONS
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {[
                        ["all", "All"],
                        ["vehicle", "Vehicle"],
                        ["auction_support", "Auction"],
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
                              ? "bg-[#D7B76A] text-[#151719]"
                              : "border border-white/10 text-white/50 hover:text-white"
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
                        <p className="text-sm text-white/40">
                          No conversations available.
                        </p>
                      </div>
                    ) : (
                      visibleConversations.map((conversation) => (
                        <button
                          key={conversation.id}
                          onClick={() => setSelectedId(conversation.id)}
                          className={`w-full border-b border-white/[0.06] p-5 text-left transition ${
                            selectedId === conversation.id
                              ? "border-l-2 border-l-[#D7B76A] bg-white/[0.05]"
                              : "hover:bg-white/[0.025]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[9px] uppercase tracking-[0.2em] text-[#D7B76A]">
                              {conversation.request_category}
                            </span>
                            <StatusBadge status={conversation.status} />
                          </div>

                          <p className="mt-3 text-sm text-white/90">
                            {conversation.subject}
                          </p>

                          <p className="mt-2 line-clamp-1 text-[10px] text-white/35">
                            {conversation.messages?.[
                              conversation.messages.length - 1
                            ]?.message || "No messages yet"}
                          </p>

                          <p className="mt-3 text-[9px] text-white/30">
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
                      <div className="border-b border-white/[0.08] p-5 md:p-6">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <h3 className="text-sm font-medium">
                              {selectedConversation.subject}
                            </h3>
                            <p className="mt-2 text-[10px] text-white/35">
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
                                      ? "rounded-br-sm bg-[#D7B76A] text-[#151719]"
                                      : "rounded-bl-sm border border-white/[0.08] bg-white/[0.04] text-white"
                                  }`}
                                >
                                  <p
                                    className={`mb-2 text-[9px] uppercase tracking-wider ${
                                      isCustomer
                                        ? "text-black/50"
                                        : "text-[#D7B76A]"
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
                                        : "text-white/30"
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
                            <p className="text-sm text-white/35">
                              Start your conversation with our team.
                            </p>
                          </div>
                        )}
                      </div>

                      <form
                        onSubmit={sendMessage}
                        className="border-t border-white/[0.08] p-4 md:p-5"
                      >
                        <div className="flex items-end gap-3">
                          <textarea
                            value={message}
                            onChange={(event) =>
                              setMessage(event.target.value)
                            }
                            placeholder="Write your message..."
                            maxLength={3000}
                            rows={2}
                            className="min-h-[55px] flex-1 resize-none rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-[#D7B76A]/50"
                          />

                          <button
                            type="submit"
                            disabled={!message.trim() || sending}
                            className="rounded-xl bg-[#D7B76A] px-5 py-4 text-xs font-semibold tracking-wider text-[#151719] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {sending ? "..." : "SEND"}
                          </button>
                        </div>

                        <p className="mt-3 text-right text-[9px] text-white/25">
                          {message.length}/3000 CHARACTERS
                        </p>
                      </form>
                    </>
                  ) : (
                    <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
                      <div className="text-4xl text-[#D7B76A]">✉</div>
                      <h3 className="mt-5 text-xl font-light">
                        Your Concierge Awaits
                      </h3>
                      <p className="mt-3 max-w-sm text-sm leading-6 text-white/40">
                        Select a conversation to view your messages,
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
      <footer className="mt-16 border-t border-white/[0.08] px-6 py-8 text-center">
        <p className="text-[9px] tracking-[0.3em] text-white/25">
          PRESTIGE CROWN · DRIVE YOUR PRESTIGE
        </p>
      </footer>
    </main>
  );
}
