
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const API =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5000";

export default function Signup() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const formData = new FormData(e.currentTarget);

    const payload = {
      email: String(formData.get("email") ?? "").trim(),
      password: String(formData.get("password") ?? ""),
      dateOfBirth: String(formData.get("dateOfBirth") ?? ""),
    };

    try {
      const response = await fetch(`${API}/api/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.message || "Signup failed");
        return;
      }

      if (typeof result.userId !== "string" || !result.userId) {
        setMessage("Signup succeeded, but the verification ID was missing.");
        return;
      }

      sessionStorage.setItem(
        "brulysPendingSignupUserId",
        result.userId,
      );

      router.push("/verify-otp");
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
        width: "100%",
      }}
    >
      <h1>Create Your BRULYS Account</h1>
      <p>Sign up to discover activities and meet people.</p>

      <form
        onSubmit={handleSignup}
        style={{ display: "grid", gap: 14 }}
      >
        <label>
          Email
          <input
            name="email"
            type="email"
            placeholder="Email"
            autoComplete="email"
            required
            style={{ display: "block", width: "100%", padding: 10 }}
          />
        </label>

        <label>
          Password
          <input
            name="password"
            type="password"
            placeholder="Password"
            autoComplete="new-password"
            minLength={8}
            required
            style={{ display: "block", width: "100%", padding: 10 }}
          />
        </label>

        <label>
          Date of birth
          <input
            name="dateOfBirth"
            type="date"
            required
            style={{ display: "block", width: "100%", padding: 10 }}
          />
        </label>

        <button type="submit" disabled={loading}>
          {loading ? "Signing Up..." : "Sign Up"}
        </button>
      </form>

      {message && (
        <p role="alert" aria-live="polite">
          {message}
        </p>
      )}

      <p>
        Already have an account? <a href="/login">Log in</a>
      </p>
    </main>
  );
}
