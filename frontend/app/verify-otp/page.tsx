"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { API_URL } from "../lib/api";

function subscribeNoop() {
  return () => {};
}

export default function VerifyOtp() {
  const router = useRouter();

  const pendingEmail = useSyncExternalStore(
    subscribeNoop,
    () => sessionStorage.getItem("brulysPendingSignupEmail") ?? "",
    () => "",
  );

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [message, setMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = window.setTimeout(() => {
      setCooldown((current) => Math.max(0, current - 1));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function handleVerify(
    event: Parameters<
      NonNullable<React.ComponentProps<"form">["onSubmit"]>
    >[0],
  ) {
    event.preventDefault();

    if (loading) return;

    const userId = sessionStorage.getItem("brulysPendingSignupUserId");

    if (!userId) {
      setMessage("Signup session missing. Please sign up again.");
      return;
    }

    setLoading(true);
    setMessage("");
    setStatusMessage("");

    try {
      const response = await fetch(`${API_URL}/api/signup/verify-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ userId, otp }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "OTP verification failed");
        return;
      }

      // The backend has now created the authenticated session cookie.
      sessionStorage.removeItem("brulysPendingSignupUserId");
      sessionStorage.removeItem("brulysPendingSignupEmail");

      router.replace("/profile");
    } catch {
      setMessage("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (resending || cooldown > 0) return;

    const userId = sessionStorage.getItem("brulysPendingSignupUserId");

    if (!userId) {
      setMessage("Signup session missing. Please sign up again.");
      return;
    }

    setResending(true);
    setMessage("");
    setStatusMessage("");

    try {
      const response = await fetch(`${API_URL}/api/signup/resend-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userId }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Unable to resend verification code");
        return;
      }

      setStatusMessage(
        data.message || "A new verification code has been sent.",
      );
      setCooldown(30);
    } catch {
      setMessage("Unable to connect to the server. Please try again.");
    } finally {
      setResending(false);
    }
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        width: "100%",
        boxSizing: "border-box",
        background: "#345548",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "48px 20px",
      }}
    >
      <section
        style={{
          width: "100%",
          maxWidth: 450,
          boxSizing: "border-box",
          padding: "38px 34px",
          borderRadius: 20,
          background: "#f9faf6",
          color: "#26352b",
          boxShadow: "0 24px 65px rgba(0, 0, 0, 0.18)",
        }}
      >
        <div style={{ marginBottom: 24 }}>
          <p
            style={{
              margin: "0 0 10px",
              color: "#68785b",
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: 2,
            }}
          >
            EMAIL VERIFICATION
          </p>

          <h1
            style={{
              margin: "0 0 10px",
              fontSize: 30,
              lineHeight: 1.2,
              letterSpacing: -0.6,
            }}
          >
            Verify your email
          </h1>

          <p
            style={{
              margin: 0,
              color: "#556157",
              fontSize: 15,
              lineHeight: 1.65,
            }}
          >
            {pendingEmail
              ? `Enter the 6-digit verification code sent to ${pendingEmail}.`
              : "Enter the 6-digit verification code sent to your email."}
          </p>
        </div>

        <form onSubmit={handleVerify} style={{ display: "grid", gap: 16 }}>
          <label
            style={{
              display: "grid",
              gap: 8,
              color: "#344239",
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            <span>Verification code</span>

            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              value={otp}
              onChange={(event) => {
                setOtp(event.target.value.replace(/\D/g, ""));
              }}
              required
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "13px 14px",
                border: "1px solid #d5d9d1",
                borderRadius: 9,
                background: "#ffffff",
                color: "#202820",
                fontSize: 18,
                fontWeight: 700,
                letterSpacing: "0.25em",
                textAlign: "center",
              }}
            />
          </label>

          {statusMessage && (
            <p
              role="status"
              aria-live="polite"
              style={{
                margin: 0,
                padding: 12,
                borderRadius: 8,
                background: "#edf2e8",
                color: "#263f32",
                fontSize: 14,
                lineHeight: 1.5,
              }}
            >
              {statusMessage}
            </p>
          )}

          {message && (
            <p
              role="alert"
              aria-live="polite"
              style={{
                margin: 0,
                padding: 12,
                borderRadius: 8,
                background: "#fcebea",
                color: "#a12e2e",
                fontSize: 14,
                lineHeight: 1.5,
              }}
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || otp.length !== 6}
            style={{
              width: "100%",
              padding: "14px 18px",
              border: 0,
              borderRadius: 10,
              background:
                loading || otp.length !== 6 ? "#87947e" : "#344d3b",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 15,
              cursor:
                loading || otp.length !== 6 ? "not-allowed" : "pointer",
            }}
          >
            {loading ? "Verifying..." : "Verify & Continue →"}
          </button>
        </form>

        <div
          style={{
            marginTop: 18,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            paddingTop: 18,
            borderTop: "1px solid #e5e8df",
          }}
        >
          <button
            type="button"
            onClick={() => void handleResend()}
            disabled={resending || cooldown > 0}
            style={{
              padding: "9px 14px",
              borderRadius: 9,
              border: "1px solid #d5d9d1",
              background: "#ffffff",
              color: "#26352b",
              fontSize: 13,
              fontWeight: 600,
              cursor:
                resending || cooldown > 0 ? "not-allowed" : "pointer",
            }}
          >
            {resending
              ? "Sending..."
              : cooldown > 0
                ? `Resend code (${cooldown}s)`
                : "Resend code"}
          </button>

          <Link
            href="/signup"
            style={{
              color: "#344d3b",
              fontSize: 13,
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            ← Back to signup
          </Link>
        </div>
      </section>
    </main>
  );
}
