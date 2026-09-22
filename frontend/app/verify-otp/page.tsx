"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function VerifyOtp() {
  const router = useRouter();

  const [userId, setUserId] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const id = localStorage.getItem("brulysUserId");
    setUserId(id || "");
  }, []);

  async function handleVerify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!userId) {
      setMessage("User ID missing. Please sign up again.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const res = await fetch(
        "http://localhost:5000/api/signup/verify-otp",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId,
            otp,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setMessage(data.message || "OTP verification failed");
        return;
      }

      setMessage("OTP verified successfully!");

      localStorage.removeItem("brulysUserId");

      setTimeout(() => {
        router.push("/profile");
      }, 800);
    } catch {
      setMessage("Unable to connect to server");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <h1>Verify OTP</h1>

      <p>Enter the 6-digit OTP.</p>

      <form onSubmit={handleVerify}>
        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          placeholder="Enter OTP"
          value={otp}
          onChange={(e) =>
            setOtp(e.target.value.replace(/\D/g, ""))
          }
          required
        />

        <button
          type="submit"
          disabled={loading || otp.length !== 6}
        >
          {loading ? "Verifying..." : "Verify OTP"}
        </button>
      </form>

      {message && <p>{message}</p>}
    </main>
  );
}