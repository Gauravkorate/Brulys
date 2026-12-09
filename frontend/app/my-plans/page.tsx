"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { API_URL } from "../lib/api";

type MyPlanItem = {
  id: string;
  status: string;
  message: string | null;
  createdAt: string;
  activity: {
    id: string;
    title: string;
    category: string;
    startsAt: string;
    endsAt: string | null;
    city: string;
    country: string;
    venueName: string | null;
    venueAddress: string | null;
    latitude: number;
    longitude: number;
    status: string;
    hostName: string;
  };
};

function getStatusColors(status: string) {
  switch (status) {
    case "ACCEPTED":
      return { background: "#dcfce7", color: "#166534" };
    case "PENDING":
      return { background: "#fef3c7", color: "#92400e" };
    case "DECLINED":
      return { background: "#fee2e2", color: "#991b1b" };
    default:
      return { background: "#f3f4f6", color: "#4b5563" };
  }
}

export default function MyPlansPage() {
  const [plans, setPlans] = useState<MyPlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadPlans() {
      try {
        const response = await fetch(`${API_URL}/api/activities/my-plans`, {
          credentials: "include",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load your plans");
        }

        if (!cancelled) {
          setPlans(Array.isArray(data.plans) ? data.plans : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load your plans",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadPlans();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleWithdraw(activityId: string, requestId: string) {
    setWithdrawingId(requestId);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/activities/${encodeURIComponent(activityId)}/requests/me`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to withdraw request");
      }

      setPlans((current) =>
        current.map((plan) =>
          plan.id === requestId ? { ...plan, status: "WITHDRAWN" } : plan,
        ),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to withdraw request",
      );
    } finally {
      setWithdrawingId(null);
    }
  }

  return (
    <main
      style={{
        maxWidth: 960,
        margin: "0 auto",
        padding: "32px 20px 64px",
        color: "#202124",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 14,
          marginBottom: 24,
        }}
      >
        <div>
          <h1 style={{ margin: "0 0 8px", fontSize: 32 }}>My Plans</h1>
          <p style={{ margin: 0, color: "#666" }}>
            Track activities you&apos;ve requested to join and view unlocked
            meetup details.
          </p>
        </div>

        <Link
          href="/explore"
          style={{
            padding: "10px 16px",
            borderRadius: 10,
            background: "#345548",
            color: "#ffffff",
            textDecoration: "none",
            fontWeight: 700,
            fontSize: 14,
          }}
        >
          Explore Activities →
        </Link>
      </div>

      {error && (
        <p
          role="alert"
          style={{
            padding: 12,
            borderRadius: 10,
            background: "#fff1f1",
            color: "#b42318",
          }}
        >
          {error}{" "}
          {error === "Authentication required" && (
            <Link href="/login">Log in</Link>
          )}
        </p>
      )}

      {loading && <p>Loading your plans...</p>}

      {!loading && !error && plans.length === 0 && (
        <section
          style={{
            textAlign: "center",
            padding: "48px 20px",
            border: "1px solid #e5e7eb",
            borderRadius: 16,
            background: "#ffffff",
          }}
        >
          <h2>No plans yet</h2>
          <p style={{ color: "#666", marginBottom: 18 }}>
            Find something fun nearby on the map and send a join request!
          </p>
          <Link
            href="/explore"
            style={{
              display: "inline-block",
              padding: "10px 18px",
              borderRadius: 8,
              background: "#345548",
              color: "#ffffff",
              textDecoration: "none",
              fontWeight: 600,
            }}
          >
            Browse Nearby Activities
          </Link>
        </section>
      )}

      {!loading && plans.length > 0 && (
        <div style={{ display: "grid", gap: 16 }}>
          {plans.map((plan) => {
            const badgeStyle = getStatusColors(plan.status);

            return (
              <article
                key={plan.id}
                style={{
                  padding: 20,
                  border: "1px solid #e5e7eb",
                  borderRadius: 16,
                  background: "#ffffff",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <span
                      style={{
                        display: "inline-block",
                        padding: "4px 10px",
                        borderRadius: 999,
                        background: "#edf2e8",
                        color: "#345548",
                        fontSize: 12,
                        fontWeight: 700,
                        marginBottom: 8,
                      }}
                    >
                      {plan.activity.category}
                    </span>

                    <h2 style={{ margin: "0 0 6px", fontSize: 21 }}>
                      {plan.activity.title}
                    </h2>

                    <p style={{ margin: "0 0 6px", color: "#555", fontSize: 14 }}>
                      Hosted by {plan.activity.hostName} ·{" "}
                      {plan.activity.city}, {plan.activity.country}
                    </p>

                    <p style={{ margin: 0, color: "#555", fontSize: 14 }}>
                      🕒 {new Date(plan.activity.startsAt).toLocaleString()}
                      {plan.activity.status === "CANCELLED" &&
                        " · (Cancelled by host)"}
                    </p>
                  </div>

                  <span
                    style={{
                      ...badgeStyle,
                      padding: "6px 12px",
                      borderRadius: 999,
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    {plan.status}
                  </span>
                </div>

                {plan.status === "ACCEPTED" && (
                  <div
                    style={{
                      marginTop: 14,
                      padding: 12,
                      borderRadius: 10,
                      background: "#f0fdf4",
                      color: "#166534",
                      fontSize: 14,
                    }}
                  >
                    <strong>Meetup details unlocked:</strong>{" "}
                    {plan.activity.venueAddress ||
                      plan.activity.venueName ||
                      `${plan.activity.city}, ${plan.activity.country}`}
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    gap: 10,
                    flexWrap: "wrap",
                    marginTop: 16,
                  }}
                >
                  <Link
                    href={`/activity/${encodeURIComponent(plan.activity.id)}`}
                    style={{
                      padding: "9px 14px",
                      borderRadius: 8,
                      border: "1px solid #d1d5db",
                      color: "#1f2937",
                      textDecoration: "none",
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    View Activity
                  </Link>

                  {plan.status === "ACCEPTED" && (
                    <Link
                      href="/connections"
                      style={{
                        padding: "9px 14px",
                        borderRadius: 8,
                        background: "#6d28d9",
                        color: "#ffffff",
                        textDecoration: "none",
                        fontSize: 13,
                        fontWeight: 600,
                      }}
                    >
                      Message Host →
                    </Link>
                  )}

                  {plan.status === "PENDING" && (
                    <button
                      type="button"
                      onClick={() =>
                        void handleWithdraw(plan.activity.id, plan.id)
                      }
                      disabled={withdrawingId === plan.id}
                      style={{
                        padding: "9px 14px",
                        borderRadius: 8,
                        border: "1px solid #dc2626",
                        background: "#ffffff",
                        color: "#dc2626",
                        fontSize: 13,
                        fontWeight: 600,
                        cursor:
                          withdrawingId === plan.id ? "wait" : "pointer",
                      }}
                    >
                      {withdrawingId === plan.id
                        ? "Withdrawing..."
                        : "Withdraw Request"}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
