
"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";

const API =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5000";

export default function NotificationBell() {
  const [unreadCount, setUnreadCount] = useState(0);
  const pathname = usePathname();

  useEffect(() => {
    let cancelled = false;

    async function refreshUnreadCount() {
      try {
        const response = await fetch(`${API}/api/notifications`, {
          credentials: "include",
          cache: "no-store",
        });

        if (!response.ok) {
          if (
            !cancelled &&
            (response.status === 401 || response.status === 403)
          ) {
            setUnreadCount(0);
          }
          return;
        }

        const data = await response.json();

        if (!cancelled) {
          setUnreadCount(
            typeof data.unreadCount === "number"
              ? data.unreadCount
              : 0,
          );
        }
      } catch {
        // Keep the last known count if the API is temporarily unavailable.
      }
    }

    void refreshUnreadCount();

    const intervalId = window.setInterval(() => {
      void refreshUnreadCount();
    }, 30000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [pathname]);

  return (
    <Link
      href="/notifications"
      aria-label={
        unreadCount > 0
          ? `Notifications, ${unreadCount} unread`
          : "Notifications"
      }
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        gap: 7,
        padding: "9px 12px",
        borderRadius: 10,
        textDecoration: "none",
        color: "#4c1d95",
        background: "#f5f0ff",
        fontWeight: 600,
        whiteSpace: "nowrap",
      }}
    >
      <span aria-hidden="true">🔔</span>
      <span>Notifications</span>

      {unreadCount > 0 && (
        <span
          style={{
            minWidth: 20,
            height: 20,
            borderRadius: 999,
            padding: "0 5px",
            background: "#dc2626",
            color: "white",
            display: "inline-flex",
            justifyContent: "center",
            alignItems: "center",
            fontSize: 11,
            fontWeight: 700,
          }}
        >
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </Link>
  );
}
