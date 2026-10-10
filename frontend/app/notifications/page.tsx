
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const API =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5000";

type NotificationItem = {
  id: string;
  type: string;
  title: string;
  message: string;
  activityId: string | null;
  joinRequestId: string | null;
  readAt: string | null;
  createdAt: string;
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<
    NotificationItem[]
  >([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadNotifications() {
      try {
        const response = await fetch(`${API}/api/notifications`, {
          credentials: "include",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load notifications",
          );
        }

        if (!cancelled) {
          setNotifications(
            Array.isArray(data.notifications)
              ? data.notifications
              : [],
          );
          setUnreadCount(data.unreadCount ?? 0);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load notifications",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadNotifications();

    return () => {
      cancelled = true;
    };
  }, []);

  async function markAsRead(notification: NotificationItem) {
    if (notification.readAt) {
      return;
    }

    setMarkingId(notification.id);
    setError("");

    try {
      const response = await fetch(
        `${API}/api/notifications/${encodeURIComponent(
          notification.id,
        )}/read`,
        {
          method: "PATCH",
          credentials: "include",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to mark notification as read",
        );
      }

      const readAt =
        data.notification?.readAt || new Date().toISOString();

      setNotifications((current) =>
        current.map((item) =>
          item.id === notification.id
            ? { ...item, readAt }
            : item,
        ),
      );

      setUnreadCount((current) => Math.max(0, current - 1));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to mark notification as read",
      );
    } finally {
      setMarkingId(null);
    }
  }

  async function markAllAsRead() {
    if (unreadCount === 0) {
      return;
    }

    setMarkingAll(true);
    setError("");

    try {
      const response = await fetch(
        `${API}/api/notifications/read-all`,
        {
          method: "PATCH",
          credentials: "include",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to mark notifications as read",
        );
      }

      const readAt = new Date().toISOString();

      setNotifications((current) =>
        current.map((item) =>
          item.readAt ? item : { ...item, readAt },
        ),
      );

      setUnreadCount(0);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to mark notifications as read",
      );
    } finally {
      setMarkingAll(false);
    }
  }

  return (
    <main
      style={{
        maxWidth: 850,
        margin: "0 auto",
        padding: "30px 20px 60px",
        color: "#202124",
      }}
    >
      <Link href="/explore">← Back to Explore</Link>

      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
          flexWrap: "wrap",
          marginTop: 24,
          marginBottom: 24,
        }}
      >
        <div>
          <h1 style={{ marginBottom: 8 }}>🔔 Notifications</h1>
          <p style={{ color: "#666", margin: 0 }}>
            You have {unreadCount} unread{" "}
            {unreadCount === 1 ? "notification" : "notifications"}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void markAllAsRead()}
          disabled={unreadCount === 0 || markingAll || loading}
          style={{
            padding: "10px 14px",
            borderRadius: 9,
            border: "1px solid #ddd",
            background: "white",
            cursor: "pointer",
          }}
        >
          {markingAll ? "Updating..." : "Mark All as Read"}
        </button>
      </header>

      {error && (
        <p
          role="alert"
          style={{
            padding: 12,
            borderRadius: 10,
            background: "#fff1f1",
            color: "#a32121",
          }}
        >
          {error}
        </p>
      )}

      {loading && <p>Loading notifications...</p>}

      {!loading && error === "Authentication required" && (
        <p>
          <Link href="/login">Log in to view your notifications</Link>
        </p>
      )}

      {!loading && !error && notifications.length === 0 && (
        <section
          style={{
            textAlign: "center",
            border: "1px solid #e5e7eb",
            borderRadius: 16,
            padding: "45px 20px",
          }}
        >
          <h2>You&apos;re all caught up!</h2>
          <p style={{ color: "#666", lineHeight: 1.6 }}>
            When someone requests to join your activity, or a host
            responds to your request, updates will appear here.
          </p>
          <Link href="/explore">Explore activities</Link>
        </section>
      )}

      {!loading && notifications.length > 0 && (
        <div
          style={{
            display: "grid",
            gap: 12,
          }}
        >
          {notifications.map((notification) => (
            <article
              key={notification.id}
              style={{
                padding: 18,
                borderRadius: 14,
                border: "1px solid #e5e7eb",
                background: notification.readAt ? "white" : "#f5f0ff",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      flexWrap: "wrap",
                    }}
                  >
                    <h3 style={{ margin: "0 0 6px" }}>
                      {notification.title}
                    </h3>

                    {!notification.readAt && (
                      <span
                        style={{
                          fontSize: 12,
                          color: "#6d28d9",
                          fontWeight: 600,
                        }}
                      >
                        New
                      </span>
                    )}
                  </div>

                  <p style={{ margin: "4px 0 10px", lineHeight: 1.6 }}>
                    {notification.message}
                  </p>

                  <small style={{ color: "#666" }}>
                    {new Date(
                      notification.createdAt,
                    ).toLocaleString()}
                  </small>

                  {notification.activityId && (
                    <div style={{ marginTop: 12 }}>
                      <Link
                        href={`/activity/${encodeURIComponent(
                          notification.activityId,
                        )}`}
                      >
                        View activity
                      </Link>
                    </div>
                  )}
                </div>

                {!notification.readAt && (
                  <button
                    type="button"
                    onClick={() =>
                      void markAsRead(notification)
                    }
                    disabled={
                      markingId === notification.id || markingAll
                    }
                    style={{
                      padding: "8px 10px",
                      border: "1px solid #ddd",
                      borderRadius: 8,
                      background: "white",
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {markingId === notification.id
                      ? "Updating..."
                      : "Mark as Read"}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
