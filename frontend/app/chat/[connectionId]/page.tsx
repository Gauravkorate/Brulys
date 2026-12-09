
"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

const API =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5000";

type ChatMessage = {
  id: string;
  connectionId: string;
  senderId: string;
  body: string;
  createdAt: string;
  readAt: string | null;
};

type ConnectionSummary = {
  id: string;
  user: {
    id: string;
    age: number;
    profile: {
      name: string;
      city: string;
      country: string;
    } | null;
  };
};

export default function ChatPage() {
  const params = useParams<{ connectionId: string }>();
  const connectionId = params.connectionId;

  const [connection, setConnection] =
    useState<ConnectionSummary | null>(null);
  const [currentUserId, setCurrentUserId] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loadingConnection, setLoadingConnection] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const bottomRef = useRef<HTMLDivElement>(null);

  // Load the other participant's information from existing connections.
  useEffect(() => {
    if (!connectionId) return;

    let cancelled = false;

    async function loadConnection() {
      try {
        const response = await fetch(`${API}/api/connections`, {
          credentials: "include",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load connection");
        }

        const found = Array.isArray(data.connections)
          ? data.connections.find(
              (item: ConnectionSummary) => item.id === connectionId,
            )
          : undefined;

        if (!found) {
          throw new Error(
            "This connection is unavailable. You may no longer be connected.",
          );
        }

        if (!cancelled) {
          setConnection(found);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load connection",
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingConnection(false);
        }
      }
    }

    void loadConnection();

    return () => {
      cancelled = true;
    };
  }, [connectionId]);

  // Poll for messages so new messages appear without manual refresh.
  useEffect(() => {
    if (!connectionId) return;

    let cancelled = false;
    let firstLoad = true;
    let intervalId = 0;

    async function loadMessages() {
      try {
        const response = await fetch(
          `${API}/api/chat/${encodeURIComponent(connectionId)}/messages`,
          {
            credentials: "include",
            cache: "no-store",
          },
        );

        const data = await response.json();

        if (!response.ok) {
          if (
            response.status === 401 ||
            response.status === 403 ||
            response.status === 404
          ) {
            window.clearInterval(intervalId);
          }
          throw new Error(data.message || "Unable to load messages");
        }

        if (!cancelled) {
          setCurrentUserId(data.currentUserId);
          setMessages(
            Array.isArray(data.messages) ? data.messages : [],
          );
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load chat",
          );
        }
      } finally {
        if (firstLoad && !cancelled) {
          firstLoad = false;
          setLoadingMessages(false);
        }
      }
    }

    void loadMessages();

    intervalId = window.setInterval(() => {
      void loadMessages();
    }, 4000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [connectionId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend(
  event: Parameters<
    NonNullable<React.ComponentProps<"form">["onSubmit"]>
  >[0],
) {
    event.preventDefault();

    const body = draft.trim();

    if (!body || sending || !connectionId) return;

    setSending(true);
    setError("");

    try {
      const response = await fetch(
        `${API}/api/chat/${encodeURIComponent(connectionId)}/messages`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({ message: body }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to send message");
      }

      const sentMessage: ChatMessage = data.chatMessage;

      setMessages((current) =>
        current.some((item) => item.id === sentMessage.id)
          ? current
          : [...current, sentMessage].sort(
              (a, b) =>
                new Date(a.createdAt).getTime() -
                new Date(b.createdAt).getTime(),
            ),
      );

      setDraft("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to send message",
      );
    } finally {
      setSending(false);
    }
  }

  if (loadingConnection || loadingMessages) {
    return (
      <main style={{ maxWidth: 800, margin: "0 auto", padding: 24 }}>
        <p>Loading conversation...</p>
      </main>
    );
  }

  const person = connection?.user;
  const name = person?.profile?.name || "Your connection";

  return (
    <main
      style={{
        maxWidth: 850,
        width: "100%",
        margin: "0 auto",
        padding: "24px 16px",
        color: "#292d24",
      }}
    >
      <Link
        href="/connections"
        style={{ color: "#6d28d9", textDecoration: "none" }}
      >
        ← Back to Connections
      </Link>

      <section
        style={{
          marginTop: 20,
          height: "min(75vh, 750px)",
          minHeight: 420,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          border: "1px solid #e5e7eb",
          borderRadius: 18,
          background: "white",
        }}
      >
        <header
          style={{
            padding: 18,
            borderBottom: "1px solid #e5e7eb",
            background: "#f8f9f6",
          }}
        >
          <h1 style={{ margin: 0, fontSize: 23 }}>
            Chat with {name}
          </h1>
          {person?.profile && (
            <p style={{ margin: "6px 0 0", color: "#64748b" }}>
              {[person.profile.city, person.profile.country]
                .filter(Boolean)
                .join(", ")}
            </p>
          )}
        </header>

        <div
          aria-live="polite"
          style={{
            flex: 1,
            overflowY: "auto",
            padding: 18,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          {messages.length === 0 && !error && (
            <div style={{ textAlign: "center", margin: "auto" }}>
              <h2>Start a conversation</h2>
              <p style={{ color: "#64748b" }}>
                Say hello and plan your next experience together.
              </p>
            </div>
          )}

          {messages.map((message) => {
            const ownMessage = message.senderId === currentUserId;

            return (
              <div
                key={message.id}
                style={{
                  alignSelf: ownMessage ? "flex-end" : "flex-start",
                  maxWidth: "80%",
                }}
              >
                <div
                  style={{
                    padding: "11px 15px",
                    borderRadius: 16,
                    borderBottomRightRadius: ownMessage ? 4 : 16,
                    borderBottomLeftRadius: ownMessage ? 16 : 4,
                    background: ownMessage ? "#6d28d9" : "#f1f5f9",
                    color: ownMessage ? "white" : "#172033",
                    overflowWrap: "anywhere",
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {message.body}
                </div>

                <p
                  style={{
                    fontSize: 11,
                    color: "#64748b",
                    textAlign: ownMessage ? "right" : "left",
                    margin: "4px 4px 0",
                  }}
                >
                  {new Date(message.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  {ownMessage && message.readAt ? " · Read" : ""}
                </p>
              </div>
            );
          })}

          <div ref={bottomRef} />
        </div>

        {error && (
          <p
            role="alert"
            style={{
              margin: 0,
              padding: "10px 16px",
              background: "#fff1f1",
              color: "#a32121",
            }}
          >
            {error}
          </p>
        )}

        <form
          onSubmit={handleSend}
          style={{
            display: "flex",
            gap: 10,
            padding: 14,
            borderTop: "1px solid #e5e7eb",
          }}
        >
          <textarea
            aria-label="Message"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Write a message..."
            maxLength={2000}
            rows={2}
            style={{
              flex: 1,
              minWidth: 0,
              resize: "vertical",
              border: "1px solid #d1d5db",
              borderRadius: 10,
              padding: 12,
              font: "inherit",
            }}
          />

          <button
            type="submit"
            disabled={sending || !draft.trim()}
            style={{
              alignSelf: "flex-end",
              padding: "12px 18px",
              border: 0,
              borderRadius: 10,
              background: "#6d28d9",
              color: "white",
              fontWeight: 700,
              cursor: sending ? "wait" : "pointer",
            }}
          >
            {sending ? "Sending..." : "Send"}
          </button>
        </form>
      </section>
    </main>
  );
}
