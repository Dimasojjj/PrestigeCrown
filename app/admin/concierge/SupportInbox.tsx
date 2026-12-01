"use client";

import { useState, type FormEvent } from "react";

type SupportConversation = {
  id: string;
  category: "auction_support" | "account_support" | "general_support";
  subject: string;
  status: string;
  createdAt: string;
  customerName?: string;
  customerEmail?: string;
};

type Message = {
  id: string;
  sender_type: string;
  message: string;
  created_at: string;
};

const categories = [
  { id: "auction_support", label: "Auction Support" },
  { id: "account_support", label: "Account Support" },
  { id: "general_support", label: "General Support" },
] as const;

export default function SupportInbox({ conversations }: { conversations: SupportConversation[] }) {
  const [activeCategory, setActiveCategory] = useState<SupportConversation["category"]>("auction_support");
  const [selectedId, setSelectedId] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const filtered = conversations
    .filter((item) => item.category === activeCategory)
    .filter((item) => statusFilter === "all" || item.status === statusFilter)
    .filter((item) => !search.trim() || `${item.customerName ?? ""} ${item.customerEmail ?? ""} ${item.subject} ${item.status}`.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => {
      const priority = (status: string) => status === "open" ? 0 : status === "waiting" ? 1 : 2;
      const diff = priority(a.status) - priority(b.status);
      return diff || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);
  const selected = filtered.find((item) => item.id === selectedId) ?? null;

  async function openConversation(id: string) {
    setSelectedId(id);
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/concierge/messages?conversation_id=${encodeURIComponent(id)}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Unable to load conversation.");
      setMessages(result.messages ?? []);
    } catch (err) {
      setMessages([]);
      setError(err instanceof Error ? err.message : "Unable to load conversation.");
    } finally {
      setLoading(false);
    }
  }

  async function sendReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !reply.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/admin/concierge/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversation_id: selected.id, message: reply.trim() }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Unable to send reply.");
      setMessages((current) => [...current, result.data]);
      setReply("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send reply.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="mt-12 rounded-2xl border border-white/10 bg-[#191c1f] p-5 sm:p-7">
      <div className="mb-6">
        <p className="text-[10px] tracking-[.25em] text-[#C5A66A]">DIRECT CUSTOMER SUPPORT</p>
        <h2 className="mt-2 text-xl font-semibold text-white">Support Conversations</h2>
        <p className="mt-2 text-xs text-white/40">Support conversations are kept separate from vehicle enquiries.</p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-4">
        {categories.map((category) => {
          const count = conversations.filter((item) => item.category === category.id).length;
          const active = activeCategory === category.id;
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => {
                setActiveCategory(category.id);
                setPage(1);
                setSelectedId("");
                setMessages([]);
                setError("");
              }}
              className={`rounded-lg px-4 py-3 text-xs transition ${active ? "bg-[#C5A66A] font-semibold text-[#101416]" : "border border-white/10 text-white/60 hover:border-[#C5A66A]/40 hover:text-white"}`}
            >
              {category.label}<span className="ml-2 opacity-70">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search customer or subject..." className="w-full rounded-lg border border-white/10 bg-[#101416] px-4 py-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#C5A66A]/50" />
        <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} className="w-full rounded-lg border border-white/10 bg-[#101416] px-4 py-3 text-sm text-white outline-none focus:border-[#C5A66A]/50">
          <option value="all">All Statuses</option><option value="open">Open</option><option value="waiting">Waiting</option><option value="closed">Closed</option>
        </select>
      </div>

      <div className="mt-5 grid min-h-[340px] gap-4 lg:grid-cols-[minmax(250px,0.8fr)_1.2fr]">
        <div className="space-y-2">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 p-8 text-center text-xs text-white/35">There are no conversations in this category yet.</div>
          ) : paginated.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => openConversation(item.id)}
              className={`w-full rounded-xl border p-4 text-left transition ${selectedId === item.id ? "border-[#C5A66A]/50 bg-[#C5A66A]/10" : "border-white/10 bg-white/[0.02] hover:border-white/20"}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] uppercase tracking-wider text-[#C5A66A]">{item.status}</span>
                <span className="text-[9px] text-white/30">{new Date(item.createdAt).toLocaleDateString("id-ID")}</span>
              </div>
              <p className="mt-2 text-sm text-white">{item.customerName || "Customer"}</p>
              <p className="mt-1 text-xs text-white/40">{item.subject}</p>
            </button>
          ))}
          {filtered.length > pageSize && (
            <div className="flex items-center justify-between gap-2 pt-2">
              <span className="text-[10px] text-white/35">Page {page}/{pageCount}</span>
              <div className="flex gap-2">
                <button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page === 1} className="rounded border border-white/10 px-2 py-1 text-[10px] text-white/60 disabled:opacity-30">Previous</button>
                <button type="button" onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={page === pageCount} className="rounded border border-white/10 px-2 py-1 text-[10px] text-white/60 disabled:opacity-30">Next</button>
              </div>
            </div>
          )}
        </div>

        <div className="flex min-h-[300px] flex-col rounded-xl border border-white/10 bg-[#101416]">
          {selected ? (
            <>
              <div className="border-b border-white/10 p-4">
                <p className="text-sm font-medium text-white">{selected.customerName || "Customer"}</p>
                <p className="mt-1 text-xs text-white/40">{selected.customerEmail || "Email unavailable"} · {selected.subject}</p>
              </div>
              <div className="max-h-[360px] flex-1 space-y-3 overflow-y-auto p-4">
                {loading ? <p className="text-xs text-white/40">Loading messages...</p> : messages.map((item) => (
                  <div key={item.id} className={`flex ${item.sender_type === "admin" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[85%] rounded-xl px-4 py-3 ${item.sender_type === "admin" ? "bg-[#C5A66A] text-[#101416]" : "border border-white/10 bg-white/[0.04] text-white"}`}>
                      <p className="whitespace-pre-wrap text-sm">{item.message}</p>
                      <p className="mt-2 text-right text-[9px] opacity-50">{new Date(item.created_at).toLocaleString("id-ID")}</p>
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={sendReply} className="border-t border-white/10 p-4">
                <textarea value={reply} onChange={(event) => setReply(event.target.value)} rows={3} maxLength={5000} placeholder="Write a reply..." className="w-full rounded-lg border border-white/10 bg-[#202527] p-3 text-sm text-white outline-none focus:border-[#C5A66A]/50" />
                <button type="submit" disabled={!reply.trim() || sending || loading} className="mt-3 rounded-lg bg-[#C5A66A] px-5 py-3 text-xs font-semibold text-[#101416] disabled:opacity-40">{sending ? "SENDING..." : "SEND REPLY"}</button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-8 text-center text-xs text-white/35">Select a conversation to view its messages.</div>
          )}
        </div>
      </div>
      {error && <p className="mt-4 rounded-lg border border-red-400/20 bg-red-400/5 p-3 text-xs text-red-300">{error}</p>}
    </section>
  );
}
