"use client";

import { useState } from "react";
import type { CSSProperties } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const API =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5000";

const inputStyle: CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: "13px 14px",
  border: "1px solid #d5d9d1",
  borderRadius: 9,
  background: "#ffffff",
  color: "#202820",
  fontSize: 15,
  outlineOffset: 2,
};

const labelStyle: CSSProperties = {
  display: "grid",
  gap: 8,
  color: "#344239",
  fontSize: 14,
  fontWeight: 600,
};

function getFormString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export default function Signup() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSignup(
    event: Parameters<
      NonNullable<React.ComponentProps<"form">["onSubmit"]>
    >[0],
  ) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setMessage("");

    const formData = new FormData(event.currentTarget);

    const payload = {
      email: getFormString(formData, "email").trim(),
      password: getFormString(formData, "password"),
      dateOfBirth: getFormString(formData, "dateOfBirth"),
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
        setMessage(result.message || "Signup failed. Please try again.");
        return;
      }

      if (typeof result.userId !== "string" || !result.userId) {
        setMessage("Unable to start verification. Please try again.");
        return;
      }

      sessionStorage.setItem("brulysPendingSignupUserId", result.userId);
      sessionStorage.setItem("brulysPendingSignupEmail", payload.email);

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
        flex: 1,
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
        <div style={{ marginBottom: 28 }}>
          <p
            style={{
              margin: "0 0 12px",
              color: "#68785b",
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: 2,
            }}
          >
            JOIN THE COMMUNITY
          </p>

          <h1
            style={{
              margin: "0 0 10px",
              fontSize: 32,
              lineHeight: 1.2,
              letterSpacing: -0.8,
            }}
          >
            Create your account
          </h1>

          <p
            style={{
              margin: 0,
              color: "#6b756b",
              fontSize: 15,
              lineHeight: 1.7,
            }}
          >
            Sign up to discover activities and meet people through Brulys.
          </p>
        </div>

        <form
          onSubmit={handleSignup}
          style={{
            display: "grid",
            gap: 19,
          }}
        >
          <label style={labelStyle}>
            <span>Email address</span>
            <input
              name="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
              style={inputStyle}
            />
          </label>

          <label style={labelStyle}>
            <span>Password</span>
            <input
              name="password"
              type="password"
              placeholder="Create a password"
              autoComplete="new-password"
              minLength={8}
              required
              style={inputStyle}
            />
          </label>

          <label style={labelStyle}>
            <span>Date of birth</span>
            <input
              name="dateOfBirth"
              type="date"
              autoComplete="bday"
              required
              style={inputStyle}
            />
          </label>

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
            disabled={loading}
            style={{
              width: "100%",
              padding: "14px 18px",
              border: 0,
              borderRadius: 10,
              background: loading ? "#87947e" : "#344d3b",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 15,
              cursor: loading ? "wait" : "pointer",
              marginTop: 3,
            }}
          >
            {loading ? "Creating Account..." : "Create Account →"}
          </button>
        </form>

        <div
          style={{
            marginTop: 26,
            paddingTop: 20,
            borderTop: "1px solid #e5e8df",
            textAlign: "center",
          }}
        >
          <p style={{ margin: 0, color: "#677267", fontSize: 14 }}>
            Already have an account?{" "}
            <Link
              href="/login"
              style={{
                color: "#344d3b",
                fontWeight: 800,
                textDecoration: "none",
              }}
            >
              Log in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}