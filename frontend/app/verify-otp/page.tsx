"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const API =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5000";

export default function VerifyOtp() {
  const router = useRouter();

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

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

    try {
      const response = await fetch(`${API}/api/signup/verify-otp`, {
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

      router.replace("/profile");
    } catch {
      setMessage("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      style={{
        maxWidth: 420,
        margin: "60px auto",
        padding: 20,
      }}
    >
      <h1>Verify OTP</h1>

      <p>Enter the 6-digit verification code.</p>

      <form
        onSubmit={handleVerify}
        style={{ display: "grid", gap: 14 }}
      >
        <label>
          <span>Verification code</span>

          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="Enter OTP"
            value={otp}
            onChange={(event) => {
              setOtp(event.target.value.replace(/\D/g, ""));
            }}
            required
            style={{
              display: "block",
              width: "100%",
              padding: 10,
            }}
          />
        </label>

        <button
          type="submit"
          disabled={loading || otp.length !== 6}
        >
          {loading ? "Verifying..." : "Verify OTP"}
        </button>
      </form>

      {message && (
        <p role="alert" aria-live="polite">
          {message}
        </p>
      )}

      <p>
        Wrong page? <a href="/signup">Return to signup</a>
      </p>
    </main>
  );
}