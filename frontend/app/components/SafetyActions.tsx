"use client";

import { useState } from "react";

const API =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5000";

type SafetyActionsProps = {
  readonly userId: string;
  readonly activityId?: string;
  readonly onBlocked?: () => void;
};

export default function SafetyActions({
  userId,
  activityId,
  onBlocked,
}: SafetyActionsProps) {
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [message, setMessage] = useState("");
  let blockButtonLabel = "Block User";

  if (busy) {
    blockButtonLabel = "Please wait...";
  }

  if (blocked) {
    blockButtonLabel = "User Blocked";
  }

  async function handleBlock() {
    const confirmed = window.confirm(
      "Block this person? You will be disconnected if you are currently connected, and Brulys will prevent new join requests between you.",
    );

    if (!confirmed) return;

    setBusy(true);
    setMessage("");

    try {
      const response = await fetch(
        `${API}/api/safety/blocks/${encodeURIComponent(userId)}`,
        {
          method: "POST",
          credentials: "include",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to block this user");
      }

      setBlocked(true);
      setMessage("User blocked successfully.");
      onBlocked?.();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to block this user",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleReport(type: "user" | "activity") {
    const reasonInput = window.prompt(
      type === "user"
        ? "Why are you reporting this user? (3–100 characters)"
        : "Why are you reporting this activity? (3–100 characters)",
    );

    if (reasonInput === null) return;

    const reason = reasonInput.trim();

    if (reason.length < 3 || reason.length > 100) {
      setMessage("Please enter a reason between 3 and 100 characters.");
      return;
    }

    const detailsInput = window.prompt(
      "Additional details (optional, up to 2000 characters):",
    );

    const details = detailsInput?.trim() ?? "";

    if (details.length > 2000) {
      setMessage("Additional details cannot exceed 2000 characters.");
      return;
    }

    const payload = {
      reason,
      ...(type === "user" ? { reportedUserId: userId } : {}),
      ...(type === "activity" && activityId ? { activityId } : {}),
      ...(details ? { details } : {}),
    };

    setBusy(true);
    setMessage("");

    try {
      const response = await fetch(`${API}/api/safety/reports`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit report");
      }

      setMessage(
        "Report submitted successfully. Thank you for letting us know.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to submit report",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-label="Safety actions"
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 10,
        marginTop: 16,
      }}
    >
      <button
        type="button"
        onClick={() => void handleBlock()}
        disabled={busy || blocked}
        style={{
          padding: "9px 13px",
          border: "1px solid #dc2626",
          borderRadius: 8,
          color: "#b91c1c",
          background: "white",
          cursor: busy || blocked ? "not-allowed" : "pointer",
        }}
      >
        {blockButtonLabel}
      </button>

      <button
        type="button"
        onClick={() => void handleReport("user")}
        disabled={busy}
        style={{
          padding: "9px 13px",
          border: "1px solid #d1d5db",
          borderRadius: 8,
          background: "white",
          cursor: busy ? "not-allowed" : "pointer",
        }}
      >
        Report User
      </button>

      {activityId && (
        <button
          type="button"
          onClick={() => void handleReport("activity")}
          disabled={busy}
          style={{
            padding: "9px 13px",
            border: "1px solid #d1d5db",
            borderRadius: 8,
            background: "white",
            cursor: busy ? "not-allowed" : "pointer",
          }}
        >
          Report Activity
        </button>
      )}

      {message && (
        <p
          role="status"
          aria-live="polite"
          style={{ flexBasis: "100%", margin: "4px 0", color: "#555" }}
        >
          {message}
        </p>
      )}
    </section>
  );
}
