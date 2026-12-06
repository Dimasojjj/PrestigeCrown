
"use client";

import { useCallback, useEffect, useState } from "react";

type Message = {
  id: string;
  sender_type: string;
  message: string;
  created_at: string;
};

type Conversation = {
  id: string;
  subject: string | null;
  status: string;
  conversation_type: string;
  created_at: string;
  updated_at: string;
};

type ApiResponse = {
  conversation?: Conversation;
  messages?: Message[];
  error?: string;
};

export default function GuestConciergeClient({
  token,
}: {
  token: string;
}) {
  const [conversation, setConversation] =
    useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const apiUrl = `/api/guest-concierge/${encodeURIComponent(token)}`;

  const loadConversation = useCallback(async () => {
    try {
      const response = await fetch(apiUrl, {
        cache: "no-store",
      });

      const data: ApiResponse = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            "This conversation link is invalid or has expired."
        );
      }

      setConversation(data.conversation ?? null);
      setMessages(data.messages ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load the conversation."
      );
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- conversation state is updated after the asynchronous request.
    void loadConversation();
  }, [loadConversation]);

  async function sendMessage(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    const trimmedMessage = message.trim();

    if (!trimmedMessage || sending) return;

    setSending(true);
    setError("");

    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: trimmedMessage,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to send the message.");
      }

      setMessages((previous) => [
        ...previous,
        data.message,
      ]);

      setMessage("");
      await loadConversation();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An error occurred while sending the message."
      );
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#080808] flex items-center justify-center text-[#c8a96b]">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-[#c8a96b] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm tracking-[0.2em] uppercase">
            Loading Concierge
          </p>
        </div>
      </main>
    );
  }

  if (error && !conversation) {
    return (
      <main className="min-h-screen bg-[#080808] flex items-center justify-center px-6">
        <div className="max-w-md text-center">
          <p className="text-[#c8a96b] tracking-[0.3em] text-sm mb-5">
            PRESTIGE CROWN
          </p>
          <h1 className="text-white text-2xl mb-4">
            Conversation Unavailable
          </h1>
          <p className="text-gray-400 text-sm leading-7">
            {error}
          </p>
        </div>
      </main>
    );
  }

  const isClosed =
    conversation?.status?.toLowerCase() === "closed";

  return (
    <main className="min-h-screen bg-[#080808] text-white">
      <header className="border-b border-white/10 bg-[#0d0d0d]">
        <div className="max-w-5xl mx-auto px-6 py-6 flex items-center justify-between">
          <div>
            <p className="text-[#c8a96b] text-xs tracking-[0.35em]">
              PRESTIGE CROWN
            </p>
            <p className="text-gray-500 text-[10px] tracking-[0.25em] mt-2">
              PRIVATE GUEST CONCIERGE
            </p>
          </div>

          <span className="text-[10px] tracking-[0.2em] uppercase border border-[#c8a96b]/40 text-[#c8a96b] px-3 py-2">
            {isClosed ? "Closed" : "Private Session"}
          </span>
        </div>
      </header>

      <section className="max-w-5xl mx-auto px-6 py-10">
        <div className="mb-8">
          <p className="text-[#c8a96b] text-xs tracking-[0.3em] mb-3">
            CONCIERGE SUPPORT
          </p>

          <h1 className="text-3xl md:text-4xl font-light tracking-wide">
            {conversation?.subject || "Your Private Conversation"}
          </h1>

          <p className="text-gray-500 text-sm mt-3">
            Communicate directly with the PRESTIGE CROWN team.
          </p>
        </div>

        <div className="border border-white/10 bg-[#101010]">
          <div className="px-6 py-5 border-b border-white/10 flex justify-between items-center">
            <div>
              <p className="text-sm tracking-wider">
                Conversation History
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {messages.length} messages
              </p>
            </div>

            <button
              onClick={() => void loadConversation()}
              className="text-xs text-[#c8a96b] hover:text-white transition"
              type="button"
            >
              Refresh
            </button>
          </div>

          <div className="min-h-[350px] max-h-[600px] overflow-y-auto p-6 space-y-5">
            {messages.length === 0 ? (
              <p className="text-gray-500 text-sm text-center py-16">
                No messages yet.
              </p>
            ) : (
              messages.map((item) => {
                const isGuest = item.sender_type === "customer";

                return (
                  <div
                    key={item.id}
                    className={`flex ${
                      isGuest ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[85%] md:max-w-[70%] px-5 py-4 ${
                        isGuest
                          ? "bg-[#c8a96b] text-black"
                          : "bg-[#1c1c1c] border border-white/10 text-white"
                      }`}
                    >
                      <p className="text-[10px] uppercase tracking-[0.2em] mb-2 opacity-60">
                        {isGuest ? "You" : "PRESTIGE CROWN"}
                      </p>

                      <p className="text-sm leading-7 whitespace-pre-wrap break-words">
                        {item.message}
                      </p>

                      <p className="text-xs mt-3 opacity-70">
                        {item.created_at &&
                        !Number.isNaN(new Date(item.created_at).getTime())
                          ? new Date(item.created_at).toLocaleString("en-US", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : ""}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {error && (
            <p className="mx-6 mb-4 text-sm text-red-400">
              {error}
            </p>
          )}

          {isClosed ? (
            <div className="border-t border-white/10 p-6 text-center text-sm text-gray-500">
              This conversation has been closed.
            </div>
          ) : (
            <form
              onSubmit={sendMessage}
              className="border-t border-white/10 p-5"
            >
              <label
                htmlFor="guest-message"
                className="block text-xs tracking-wider text-gray-400 mb-3"
              >
                WRITE A MESSAGE
              </label>

              <div className="flex flex-col md:flex-row gap-3">
                <textarea
                  id="guest-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your message here..."
                  maxLength={3000}
                  rows={3}
                  className="flex-1 resize-none bg-[#080808] border border-white/10 px-4 py-3 text-sm text-white outline-none focus:border-[#c8a96b]/60"
                />

                <button
                  type="submit"
                  disabled={sending || !message.trim()}
                  className="md:self-end bg-[#c8a96b] text-black px-8 py-3 text-xs tracking-[0.2em] uppercase hover:bg-[#dfc28a] transition disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {sending ? "Sending..." : "Send Message"}
                </button>
              </div>

              <p className="text-[10px] text-gray-600 mt-3">
                This is a private conversation link. Keep it confidential.
              </p>
            </form>
          )}
        </div>

        <p className="text-center text-[10px] tracking-[0.2em] text-gray-600 mt-8">
          PRESTIGE CROWN · PRIVATE CLIENT EXPERIENCE
        </p>
      </section>
    </main>
  );
}
