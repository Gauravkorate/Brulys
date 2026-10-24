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

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleLogin(
    e: Parameters<NonNullable<React.ComponentProps<"form">["onSubmit"]>>[0],
  ) {
    e.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(`${API}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Login failed. Please try again.");
        return;
      }

      router.push("/explore");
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
          padding: "40px 34px",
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
            WELCOME TO BRULYS
          </p>

          <h1
            style={{
              margin: "0 0 10px",
              fontSize: 34,
              lineHeight: 1.2,
              letterSpacing: -0.8,
            }}
          >
            Welcome Back
          </h1>

          <p
            style={{
              margin: 0,
              color: "#6b756b",
              fontSize: 15,
              lineHeight: 1.7,
            }}
          >
            Log in to your BRULYS account.
          </p>
        </div>

        <form
          onSubmit={handleLogin}
          style={{
            display: "grid",
            gap: 19,
          }}
        >
          <label style={labelStyle}>
            <span>Email address</span>
            <input
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              style={inputStyle}
            />
          </label>

          <label style={labelStyle}>
            <span>Password</span>
            <input
              type="password"
              placeholder="Enter your password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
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
            {loading ? "Logging In..." : "Login →"}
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
            New to Brulys?{" "}
            <Link
              href="/signup"
              style={{
                color: "#344d3b",
                fontWeight: 800,
                textDecoration: "none",
              }}
            >
              Create an account
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
