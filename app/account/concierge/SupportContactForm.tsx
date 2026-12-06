"use client";

import { useState, type FormEvent } from "react";

const categories = [
  { id: "auction_support", label: "Auction Support", description: "Pertanyaan umum mengenai informasi dan bantuan Auction." },
  { id: "account_support", label: "Account Support", description: "Bantuan akses akun dan profil pelanggan." },
  { id: "general_support", label: "General Support", description: "Other general questions for the PRESTIGE CROWN team." },
] as const;

type Category = (typeof categories)[number]["id"];

export default function SupportContactForm({ onSubmitted }: { onSubmitted: () => void }) {
  const [category, setCategory] = useState<Category>("general_support");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [success, setSuccess] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!message.trim() || sending) return;
    setSending(true);
    setFeedback("");
    setSuccess(false);
    try {
      const response = await fetch("/api/account/concierge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, message: message.trim() }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Unable to submit your message.");
      setMessage("");
      setSuccess(true);
      setFeedback("Your message has been sent to the Concierge team.");
      onSubmitted();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Unable to submit your message.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="mb-10 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-6 md:p-8">
      <div className="mb-6">
        <p className="text-[10px] tracking-[0.3em] text-[#D7B76A]">CONTACT OUR TEAM</p>
        <h2 className="mt-2 text-2xl font-light">Dedicated Support</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/40">
          Choose a support category so your message reaches the right Concierge team. Vehicle questions can still be submitted through Vehicle Inquiry on the Shop page.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {categories.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setCategory(item.id)}
            className={`rounded-xl border p-4 text-left transition ${category === item.id ? "border-[#D7B76A]/60 bg-[#D7B76A]/10" : "border-white/10 bg-[#151719] hover:border-white/25"}`}
          >
            <span className={`text-sm font-medium ${category === item.id ? "text-[#D7B76A]" : "text-white/80"}`}>{item.label}</span>
            <span className="mt-2 block text-xs leading-5 text-white/40">{item.description}</span>
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-5">
        <label htmlFor="support-message" className="mb-2 block text-[10px] tracking-[0.18em] text-white/45">YOUR MESSAGE</label>
        <textarea
          id="support-message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={4}
          maxLength={3000}
          required
          placeholder="How can our Concierge team assist you?"
          className="w-full resize-y rounded-xl border border-white/10 bg-[#151719] px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-[#D7B76A]/50"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[10px] text-white/30">{message.length}/3000 characters</p>
          <button type="submit" disabled={!message.trim() || sending} className="rounded-full bg-[#D7B76A] px-6 py-3 text-[10px] font-semibold tracking-[0.16em] text-[#151719] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40">
            {sending ? "SENDING..." : "SEND TO CONCIERGE"}
          </button>
        </div>
      </form>

      {feedback && (
        <p className={`mt-4 rounded-lg border p-3 text-xs ${success ? "border-emerald-400/20 bg-emerald-400/5 text-emerald-300" : "border-red-400/20 bg-red-400/5 text-red-300"}`}>
          {feedback}
        </p>
      )}
    </section>
  );
}
