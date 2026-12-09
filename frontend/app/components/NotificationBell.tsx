"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { API_URL } from "../lib/api";

export default function NotificationBell() {
  const [unreadCount, setUnreadCount] = useState(0);
  const pathname = usePathname();

  useEffect(() => {
    let cancelled = false;

    async function refreshUnreadCount() {
      try {
        const response = await fetch(`${API_URL}/api/notifications`, {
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
            typeof data.unreadCount === "number" ? data.unreadCount : 0,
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
      title="Notifications"
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: 38,
        height: 38,
        borderRadius: 12,
        border: "1px solid #d9e2d6",
        background: "#edf2e8",
        color: "#263f32",
        textDecoration: "none",
        flexShrink: 0,
      }}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>

      {unreadCount > 0 && (
        <span
          style={{
            position: "absolute",
            top: -5,
            right: -5,
            minWidth: 18,
            height: 18,
            borderRadius: 999,
            padding: "0 5px",
            background: "#dc2626",
            color: "#ffffff",
            display: "inline-flex",
            justifyContent: "center",
            alignItems: "center",
            fontSize: 10,
            fontWeight: 700,
            border: "2px solid #ffffff",
          }}
        >
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </Link>
  );
}
