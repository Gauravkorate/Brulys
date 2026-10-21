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

type NotificationsResponse = {
  message?: string;
  notifications?: NotificationItem[];
  unreadCount?: number;
  notification?: {
    readAt?: string | null;
  };
};

async function readResponse(
  response: Response,
): Promise<NotificationsResponse> {
  try {
    return (await response.json()) as NotificationsResponse;
  } catch {
    return {};
  }
}

function getNotificationIcon(type: string): string {
  const normalizedType = type.toLowerCase();

  if (normalizedType.includes("message")) {
    return "✉";
  }

  if (normalizedType.includes("activity")) {
    return "✦";
  }

  return "♧";
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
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

        const data = await readResponse(response);

        if (!response.ok) {
          throw new Error(data.message || "Unable to load notifications");
        }

        if (!cancelled) {
          setNotifications(
            Array.isArray(data.notifications) ? data.notifications : [],
          );
          setUnreadCount(data.unreadCount ?? 0);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load notifications",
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
    if (notification.readAt || markingId === notification.id || markingAll) {
      return;
    }

    setMarkingId(notification.id);
    setError("");

    try {
      const response = await fetch(
        `${API}/api/notifications/${encodeURIComponent(notification.id)}/read`,
        {
          method: "PATCH",
          credentials: "include",
        },
      );

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "Unable to mark notification as read");
      }

      const readAt = data.notification?.readAt || new Date().toISOString();

      setNotifications((current) =>
        current.map((item) =>
          item.id === notification.id ? { ...item, readAt } : item,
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
    if (unreadCount === 0) return;

    setMarkingAll(true);
    setError("");

    try {
      const response = await fetch(`${API}/api/notifications/read-all`, {
        method: "PATCH",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to mark notifications as read");
      }

      const readAt = new Date().toISOString();

      setNotifications((current) =>
        current.map((item) => (item.readAt ? item : { ...item, readAt })),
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
    <main className="notifications-page">
      <div className="notifications-container">
        <Link href="/explore" className="back-link">
          <span aria-hidden="true">←</span> Back to Explore
        </Link>

        <header className="notifications-header">
          <div className="header-copy">
            <div className="title-row">
              <div className="bell-icon" aria-hidden="true">
                ♫
              </div>

              <div>
                <p className="eyebrow">STAY IN THE LOOP</p>
                <h1>Notifications</h1>
              </div>
            </div>

            <p className="subtitle">
              Updates about your activities, requests, and connections.
            </p>

            <output className="unread-summary" aria-live="polite">
              <span className="unread-dot" aria-hidden="true" />
              You have <strong>{unreadCount}</strong> unread{" "}
              {unreadCount === 1 ? "notification" : "notifications"}
            </output>
          </div>

          <button
            type="button"
            className="mark-all-button"
            onClick={() => void markAllAsRead()}
            disabled={unreadCount === 0 || markingAll || loading}
          >
            {markingAll ? "Updating..." : "✓ Mark all as read"}
          </button>
        </header>

        {error && (
          <div className="error-message" role="alert">
            <span aria-hidden="true">!</span>
            <p>{error}</p>

            {error === "Authentication required" && (
              <Link href="/login">Log in</Link>
            )}
          </div>
        )}

        <section className="notification-section">
          <div className="section-heading">
            <h2>Your updates</h2>
            {!loading && notifications.length > 0 && (
              <span className="total-count">{notifications.length} total</span>
            )}
          </div>

          {loading && (
            <output className="state-card" aria-live="polite">
              <div className="loading-spinner" />
              <h3>Loading notifications</h3>
              <p>Getting your latest updates...</p>
            </output>
          )}

          {!loading && !error && notifications.length === 0 && (
            <div className="state-card empty-state">
              <div className="empty-icon" aria-hidden="true">
                ♡
              </div>
              <h3>You&apos;re all caught up!</h3>
              <p>
                No notifications yet. When someone requests to join your
                activity or responds to your request, updates will appear here.
              </p>
              <Link href="/explore" className="explore-button">
                Explore activities <span aria-hidden="true">→</span>
              </Link>
            </div>
          )}

          {!loading && notifications.length > 0 && (
            <div className="notification-list">
              {notifications.map((notification) => (
                <article
                  key={notification.id}
                  className={`notification-card ${
                    notification.readAt ? "is-read" : "is-unread"
                  }`}
                >
                  <div className="notification-icon" aria-hidden="true">
                    {notification.type.toLowerCase().includes("message")
                      ? "✉"
                      : notification.type.toLowerCase().includes("activity")
                        ? "✦"
                        : "♧"}
                  </div>

                  <div className="notification-content">
                    <div className="notification-title-row">
                      <h3>{notification.title}</h3>

                      {!notification.readAt && (
                        <span className="new-badge">
                          <span className="badge-dot" />
                          New
                        </span>
                      )}
                    </div>

                    <p className="notification-message">
                      {notification.message}
                    </p>

                    <div className="notification-footer">
                      <time dateTime={notification.createdAt}>
                        {new Date(notification.createdAt).toLocaleString(
                          undefined,
                          {
                            dateStyle: "medium",
                            timeStyle: "short",
                          },
                        )}
                      </time>

                      {notification.activityId && (
                        <Link
                          href={`/activity/${encodeURIComponent(
                            notification.activityId,
                          )}`}
                          className="activity-link"
                        >
                          View activity <span aria-hidden="true">→</span>
                        </Link>
                      )}
                    </div>
                  </div>

                  {!notification.readAt && (
                    <button
                      type="button"
                      className="mark-read-button"
                      onClick={() => void markAsRead(notification)}
                      disabled={markingId === notification.id || markingAll}
                      aria-label={`Mark ${notification.title} as read`}
                    >
                      {markingId === notification.id
                        ? "Updating..."
                        : "Mark read"}
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="notifications-footer">
          <span aria-hidden="true">✦</span>
          <p>You&apos;re part of the BRULYS community.</p>
        </footer>
      </div>

      <style jsx>{`
        .notifications-page {
          min-height: 100vh;
          box-sizing: border-box;
          padding: 34px 24px 60px;
          background: #4d4828;
          color: #f8f5e9;
          font-family: Arial, Helvetica, sans-serif;
        }

        .notifications-container {
          width: 100%;
          max-width: 1000px;
          margin: 0 auto;
        }

        .back-link {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          color: #e5dfc5;
          text-decoration: none;
          font-size: 14px;
          font-weight: 600;
          transition: color 150ms ease;
        }

        .back-link:hover {
          color: #ffffff;
        }

        .back-link span {
          font-size: 20px;
        }

        .notifications-header {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 24px;
          flex-wrap: wrap;
          margin: 38px 0 36px;
          padding-bottom: 30px;
          border-bottom: 1px solid rgb(255 255 255 / 16%);
        }

        .header-copy {
          min-width: 0;
        }

        .title-row {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .bell-icon {
          display: grid;
          place-items: center;
          flex: 0 0 58px;
          width: 58px;
          height: 58px;
          border: 1px solid rgb(244 213 160 / 30%);
          border-radius: 18px;
          background: rgb(244 213 160 / 12%);
          color: #f4d5a0;
          font-size: 28px;
        }

        .eyebrow {
          margin: 0 0 7px;
          color: #e4cd92;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .notifications-header h1 {
          margin: 0;
          color: #fff9e9;
          font-size: clamp(30px, 5vw, 42px);
          line-height: 1.1;
          letter-spacing: -1px;
        }

        .subtitle {
          margin: 18px 0 16px;
          color: #e0ddcd;
          font-size: 15px;
          line-height: 1.7;
        }

        .unread-summary {
          display: inline-flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 7px;
          padding: 9px 13px;
          border: 1px solid rgb(244 213 160 / 22%);
          border-radius: 999px;
          background: rgb(24 26 15 / 22%);
          color: #eae5d2;
          font-size: 13px;
        }

        .unread-summary strong {
          color: #f4d5a0;
        }

        .unread-dot,
        .badge-dot {
          width: 7px;
          height: 7px;
          flex: 0 0 7px;
          border-radius: 50%;
          background: #f4d5a0;
        }

        .mark-all-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 46px;
          padding: 12px 18px;
          border: 1px solid #e9d49d;
          border-radius: 12px;
          background: #f4d5a0;
          color: #39351e;
          font-size: 14px;
          font-weight: 800;
          cursor: pointer;
          transition:
            transform 150ms ease,
            background 150ms ease;
        }

        .mark-all-button:hover:not(:disabled) {
          transform: translateY(-1px);
          background: #ffe6b4;
        }

        .mark-all-button:disabled {
          cursor: not-allowed;
          opacity: 0.55;
        }

        .notification-section {
          margin-top: 0;
        }

        .section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 18px;
        }

        .section-heading h2 {
          margin: 0;
          color: #fff9e9;
          font-size: 21px;
          letter-spacing: -0.3px;
        }

        .total-count {
          padding: 6px 10px;
          border: 1px solid rgb(255 255 255 / 18%);
          border-radius: 999px;
          color: #e0ddcd;
          font-size: 12px;
        }

        .notification-list {
          display: grid;
          gap: 13px;
        }

        .notification-card {
          display: flex;
          align-items: flex-start;
          gap: 15px;
          min-width: 0;
          padding: 21px;
          border: 1px solid rgb(255 255 255 / 15%);
          border-radius: 17px;
          background: #f9f7ef;
          color: #302f24;
          box-shadow: 0 7px 20px rgb(20 20 10 / 8%);
          transition:
            transform 160ms ease,
            box-shadow 160ms ease;
        }

        .notification-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 11px 26px rgb(20 20 10 / 14%);
        }

        .notification-card.is-unread {
          border-color: #e3c985;
          background: #fff9e9;
        }

        .notification-card.is-read {
          background: #f0efe6;
        }

        .notification-icon {
          display: grid;
          place-items: center;
          flex: 0 0 44px;
          width: 44px;
          height: 44px;
          border-radius: 14px;
          background: #e8e5d5;
          color: #4d4828;
          font-size: 22px;
        }

        .is-unread .notification-icon {
          background: #eee0b7;
        }

        .notification-content {
          flex: 1;
          min-width: 0;
        }

        .notification-title-row {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 9px;
        }

        .notification-title-row h3 {
          margin: 1px 0 0;
          color: #302f24;
          font-size: 16px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        .new-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 8px;
          border-radius: 999px;
          background: #eee0b7;
          color: #62501e;
          font-size: 11px;
          font-weight: 800;
        }

        .new-badge .badge-dot {
          width: 6px;
          height: 6px;
          flex-basis: 6px;
          background: #9a7422;
        }

        .notification-message {
          margin: 8px 0 13px;
          color: #5c5a4e;
          font-size: 14px;
          line-height: 1.75;
          overflow-wrap: anywhere;
        }

        .notification-footer {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px 18px;
        }

        .notification-footer time {
          color: #777466;
          font-size: 12px;
          line-height: 1.5;
        }

        .activity-link {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: #45684d;
          font-size: 13px;
          font-weight: 800;
          text-decoration: none;
        }

        .activity-link:hover {
          text-decoration: underline;
        }

        .mark-read-button {
          flex-shrink: 0;
          padding: 9px 12px;
          border: 1px solid #d7d3c2;
          border-radius: 9px;
          background: #ffffff;
          color: #4d4828;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          transition: background 150ms ease;
        }

        .mark-read-button:hover:not(:disabled) {
          background: #eae6d7;
        }

        .mark-read-button:disabled {
          cursor: wait;
          opacity: 0.6;
        }

        .state-card {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 260px;
          padding: 35px 24px;
          box-sizing: border-box;
          border: 1px solid rgb(255 255 255 / 20%);
          border-radius: 20px;
          background: rgb(30 30 19 / 23%);
          text-align: center;
        }

        .state-card h3 {
          margin: 17px 0 8px;
          color: #fff9e9;
          font-size: 22px;
        }

        .state-card > p {
          max-width: 500px;
          margin: 0;
          color: #e0ddcd;
          font-size: 14px;
          line-height: 1.8;
        }

        .empty-icon {
          display: grid;
          place-items: center;
          width: 66px;
          height: 66px;
          border: 1px solid rgb(244 213 160 / 30%);
          border-radius: 22px;
          background: rgb(244 213 160 / 12%);
          color: #f4d5a0;
          font-size: 35px;
        }

        .explore-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          margin-top: 22px;
          padding: 12px 18px;
          border-radius: 11px;
          background: #f4d5a0;
          color: #39351e;
          font-size: 14px;
          font-weight: 800;
          text-decoration: none;
          transition:
            transform 150ms ease,
            background 150ms ease;
        }

        .explore-button:hover {
          transform: translateY(-1px);
          background: #ffe6b4;
        }

        .loading-spinner {
          width: 30px;
          height: 30px;
          border: 3px solid rgb(244 213 160 / 25%);
          border-top-color: #f4d5a0;
          border-radius: 50%;
          animation: spin 800ms linear infinite;
        }

        .error-message {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          margin-bottom: 22px;
          padding: 15px;
          border: 1px solid #efb4a8;
          border-radius: 12px;
          background: #fff0ec;
          color: #8f3024;
          line-height: 1.6;
        }

        .error-message > span {
          display: grid;
          place-items: center;
          flex: 0 0 22px;
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: #f3d2ca;
          font-weight: 800;
        }

        .error-message p {
          flex: 1;
          margin: 0;
          overflow-wrap: anywhere;
        }

        .error-message a {
          color: #8f3024;
          font-weight: 800;
        }

        .notifications-footer {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          margin-top: 35px;
          color: #d5cfb5;
          font-size: 12px;
        }

        .notifications-footer span {
          color: #f4d5a0;
        }

        .notifications-footer p {
          margin: 0;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 650px) {
          .notifications-page {
            padding: 24px 15px 42px;
          }

          .notifications-header {
            align-items: stretch;
            flex-direction: column;
            margin-top: 30px;
            margin-bottom: 28px;
            padding-bottom: 24px;
          }

          .mark-all-button {
            width: 100%;
          }

          .notification-card {
            flex-wrap: wrap;
            gap: 12px;
            padding: 16px;
          }

          .notification-icon {
            flex-basis: 38px;
            width: 38px;
            height: 38px;
            border-radius: 12px;
          }

          .notification-content {
            flex-basis: calc(100% - 54px);
          }

          .mark-read-button {
            margin-left: 50px;
          }

          .state-card {
            min-height: 240px;
            padding: 28px 18px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </main>
  );
}
