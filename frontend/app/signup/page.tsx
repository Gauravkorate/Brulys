"use client";

import { useState } from "react";

export default function Signup() {
  const [loading, setLoading] = useState(false);

  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    try {
      const data = Object.fromEntries(new FormData(e.currentTarget));
      const res = await fetch("http://localhost:5000/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      console.log("BACKEND:", res.status, await res.json());
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSignup}>
      <input name="email" type="email" placeholder="Email" required />
      <input name="password" type="password" placeholder="Password" required />
      <input name="dateOfBirth" type="date" required />
      <button type="submit" disabled={loading}>
        {loading ? "Signing Up..." : "Sign Up"}
      </button>
    </form>
  );
}