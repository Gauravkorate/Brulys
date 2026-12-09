"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import SafetyActions from "../components/SafetyActions";
import { API_URL, getPhotoUrl } from "../lib/api";

type Profile = {
  name: string;
  gender: string;
  sexualOrientation: string | null;
  bio: string;
  city: string;
  country: string;
  profession: string | null;
  university: string | null;
  company: string | null;
  languages: string[];
  interests: string[];
  lookingFor: string[];
  photos: {
    url: string;
    isPrimary: boolean;
    position: number;
  }[];
  questions: {
    question: string;
    answer: string;
    position: number;
  }[];
};

type SharedActivity = {
  requestId: string;
  activityId: string;
  title: string;
  category: string;
  startsAt: string;
  city: string;
  role: "HOST" | "GUEST";
  connectedAt: string;
};

type LastMessage = {
  id: string;
  body: string;
  senderId: string;
  createdAt: string;
} | null;

type ConnectionItem = {
  id: string;
  connectedAt: string;
  user: {
    id: string;
    age: number;
    profile: Profile | null;
  };
  sharedActivities: SharedActivity[];
  lastMessage: LastMessage;
  unreadCount: number;
};

type IncomingRequestItem = {
  id: string;
  status: string;
  message: string | null;
  createdAt: string;
  updatedAt: string;
  activity: {
    id: string;
    title: string;
    category: string;
    startsAt: string;
    city: string;
  };
  requester: {
    id: string;
    age: number;
    profile: {
      name: string;
      city: string;
      country: string;
      profession: string | null;
      bio: string;
      primaryPhotoUrl: string | null;
    } | null;
  };
};

type SentRequestItem = {
  id: string;
  status: string;
  message: string | null;
  createdAt: string;
  updatedAt: string;
  activity: {
    id: string;
    title: string;
    category: string;
    startsAt: string;
    city: string;
    status: string;
    hostId: string;
    hostName: string;
    hostPhotoUrl: string | null;
  };
};

type TabKey = "connected" | "incoming" | "sent";

function getStatusBadge(status: string) {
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

export default function ConnectionsPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("connected");
  const [connections, setConnections] = useState<ConnectionItem[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<
    IncomingRequestItem[]
  >([]);
  const [sentRequests, setSentRequests] = useState<SentRequestItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);

  const [expandedProfileId, setExpandedProfileId] = useState<string | null>(
    null,
  );
  const [expandedSafetyId, setExpandedSafetyId] = useState<string | null>(null);

  const fetchOverviewData = useCallback(async () => {
    const response = await fetch(`${API_URL}/api/connections`, {
      credentials: "include",
      cache: "no-store",
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.message ||
          (response.status === 401
            ? "Please log in to view your connections."
            : "Unable to load connections."),
      );
    }

    return {
      connections: Array.isArray(result.connections) ? result.connections : [],
      incomingRequests: Array.isArray(result.incomingRequests)
        ? result.incomingRequests
        : [],
      sentRequests: Array.isArray(result.sentRequests)
        ? result.sentRequests
        : [],
    };
  }, []);

  const loadOverview = useCallback(async () => {
    try {
      const data = await fetchOverviewData();
      setConnections(data.connections);
      setIncomingRequests(data.incomingRequests);
      setSentRequests(data.sentRequests);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load connections.",
      );
    } finally {
      setLoading(false);
    }
  }, [fetchOverviewData]);

  useEffect(() => {
    let cancelled = false;

    fetchOverviewData()
      .then((data) => {
        if (!cancelled) {
          setConnections(data.connections);
          setIncomingRequests(data.incomingRequests);
          setSentRequests(data.sentRequests);
          setError("");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load connections.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fetchOverviewData]);

  async function handleRemoveConnection(connection: ConnectionItem) {
    const confirmed = window.confirm(
      "Remove this person from your connections?",
    );
    if (!confirmed) return;

    setRemovingId(connection.id);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${API_URL}/api/connections/${encodeURIComponent(connection.id)}`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to remove connection");
      }

      setConnections((current) =>
        current.filter((item) => item.id !== connection.id),
      );
      setNotice("Connection removed.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to remove connection",
      );
    } finally {
      setRemovingId(null);
    }
  }

  async function handleReviewRequest(
    activityId: string,
    requestId: string,
    decision: "ACCEPTED" | "DECLINED",
  ) {
    setReviewingId(requestId);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${API_URL}/api/activities/${encodeURIComponent(activityId)}/requests/${encodeURIComponent(requestId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ status: decision }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to review request");
      }

      await loadOverview();
      setNotice(
        decision === "ACCEPTED"
          ? "Request accepted! You are now connected and can chat."
          : "Request declined.",
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to review request",
      );
    } finally {
      setReviewingId(null);
    }
  }

  async function handleWithdrawRequest(activityId: string, requestId: string) {
    setWithdrawingId(requestId);
    setError("");
    setNotice("");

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

      setSentRequests((current) =>
        current.map((item) =>
          item.id === requestId ? { ...item, status: "WITHDRAWN" } : item,
        ),
      );
      setNotice("Join request withdrawn.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to withdraw request",
      );
    } finally {
      setWithdrawingId(null);
    }
  }

  const pendingIncomingCount = incomingRequests.filter(
    (item) => item.status === "PENDING",
  ).length;

  return (
    <div
      style={{
        minHeight: "calc(100vh - 60px)",
        background: "#f6f8f5",
        color: "#1e2923",
        padding: "28px 18px 64px",
      }}
    >
      <main style={{ maxWidth: 980, margin: "0 auto", display: "grid", gap: 18 }}>
        <header>
          <span
            style={{
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: "0.1em",
              color: "#39786b",
            }}
          >
            PEOPLE & HISTORY
          </span>
          <h1 style={{ margin: "4px 0 6px", fontSize: 30 }}>Connections</h1>
          <p style={{ margin: 0, color: "#5b6860", fontSize: 15 }}>
            Review activity requests, see how you connected, and chat with your
            connections.
          </p>
        </header>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Connections sections"
          style={{
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          {(
            [
              {
                key: "connected" as const,
                label: `Connected (${connections.length})`,
              },
              {
                key: "incoming" as const,
                label:
                  pendingIncomingCount > 0
                    ? `Incoming Requests (${pendingIncomingCount} pending)`
                    : `Incoming Requests (${incomingRequests.length})`,
              },
              {
                key: "sent" as const,
                label: `Sent Requests (${sentRequests.length})`,
              },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.key)}
                style={{
                  padding: "9px 15px",
                  borderRadius: 999,
                  border: active
                    ? "1px solid #263f32"
                    : "1px solid #d5ded2",
                  background: active ? "#263f32" : "#ffffff",
                  color: active ? "#ffffff" : "#263f32",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {notice && (
          <div
            role="status"
            style={{
              padding: "12px 16px",
              borderRadius: 12,
              background: "#edf2e8",
              border: "1px solid #cfe0cb",
              color: "#263f32",
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            {notice}
          </div>
        )}

        {error && (
          <div
            role="alert"
            style={{
              padding: "12px 16px",
              borderRadius: 12,
              background: "#fef2f2",
              border: "1px solid #fecaca",
              color: "#b91c1c",
              fontSize: 14,
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <span>{error}</span>
            <Link href="/login" style={{ color: "#b91c1c", fontWeight: 700 }}>
              Go to login →
            </Link>
          </div>
        )}

        {loading && (
          <section style={cardStyle}>
            <p style={{ margin: 0, color: "#5b6860" }}>
              Loading connections and request history...
            </p>
          </section>
        )}

        {/* TAB 1: CONNECTED */}
        {!loading && activeTab === "connected" && (
          <>
            {connections.length === 0 ? (
              <section style={{ ...cardStyle, textAlign: "center", padding: 44 }}>
                <h2 style={{ margin: "0 0 8px", fontSize: 21 }}>
                  No connections yet
                </h2>
                <p
                  style={{
                    color: "#5b6860",
                    maxWidth: 460,
                    margin: "0 auto 18px",
                    lineHeight: 1.6,
                  }}
                >
                  When you accept someone&apos;s request to join your activity
                  or a host accepts yours, you&apos;ll become connected here with
                  chat unlocked.
                </p>
                <Link href="/explore" style={primaryButtonLinkStyle}>
                  Explore Activities →
                </Link>
              </section>
            ) : (
              <div style={{ display: "grid", gap: 16 }}>
                {connections.map((connection) => {
                  const person = connection.user;
                  const profile = person.profile;
                  const photo =
                    profile?.photos.find((item) => item.isPrimary) ||
                    profile?.photos[0];
                  const isProfileOpen = expandedProfileId === connection.id;
                  const isSafetyOpen = expandedSafetyId === connection.id;

                  return (
                    <article key={connection.id} style={cardStyle}>
                      <div
                        style={{
                          display: "flex",
                          gap: 16,
                          alignItems: "flex-start",
                          flexWrap: "wrap",
                        }}
                      >
                        {photo ? (
                          <Image
                            src={getPhotoUrl(photo.url)}
                            alt={profile?.name || "Connected user"}
                            width={84}
                            height={84}
                            unoptimized
                            style={{
                              borderRadius: 14,
                              objectFit: "cover",
                              flexShrink: 0,
                              background: "#edf2e8",
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: 84,
                              height: 84,
                              borderRadius: 14,
                              background: "#edf2e8",
                              color: "#263f32",
                              display: "grid",
                              placeItems: "center",
                              fontSize: 28,
                              fontWeight: 800,
                              flexShrink: 0,
                            }}
                          >
                            {profile?.name?.charAt(0)?.toUpperCase() || "?"}
                          </div>
                        )}

                        <div style={{ flex: 1, minWidth: 220 }}>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: 10,
                              flexWrap: "wrap",
                            }}
                          >
                            <h2 style={{ margin: 0, fontSize: 20 }}>
                              {profile?.name || "BRULYS member"}
                              {typeof person.age === "number" &&
                                `, ${person.age}`}
                            </h2>

                            <span style={{ fontSize: 12, color: "#5b6860" }}>
                              Connected{" "}
                              {new Date(
                                connection.connectedAt,
                              ).toLocaleDateString()}
                            </span>
                          </div>

                          {(profile?.city || profile?.country) && (
                            <p
                              style={{
                                margin: "4px 0 8px",
                                color: "#5b6860",
                                fontSize: 13,
                              }}
                            >
                              {[profile.city, profile.country]
                                .filter(Boolean)
                                .join(", ")}
                              {profile.profession
                                ? ` · ${profile.profession}`
                                : ""}
                            </p>
                          )}

                          {profile?.bio && (
                            <p
                              style={{
                                margin: "0 0 10px",
                                color: "#374151",
                                fontSize: 14,
                                lineHeight: 1.55,
                              }}
                            >
                              {profile.bio}
                            </p>
                          )}

                          {/* Connection History: how they met */}
                          {connection.sharedActivities.length > 0 && (
                            <div
                              style={{
                                padding: "10px 12px",
                                borderRadius: 12,
                                background: "#f6f8f5",
                                border: "1px solid #e6ece3",
                                marginBottom: 10,
                              }}
                            >
                              <div
                                style={{
                                  fontSize: 11,
                                  fontWeight: 700,
                                  color: "#39786b",
                                  textTransform: "uppercase",
                                  letterSpacing: "0.05em",
                                  marginBottom: 6,
                                }}
                              >
                                Connection History
                              </div>
                              <div
                                style={{
                                  display: "flex",
                                  flexWrap: "wrap",
                                  gap: 8,
                                }}
                              >
                                {connection.sharedActivities.map((act) => (
                                  <Link
                                    key={act.requestId}
                                    href={`/activity/${encodeURIComponent(act.activityId)}`}
                                    style={{
                                      padding: "5px 10px",
                                      borderRadius: 999,
                                      background: "#ffffff",
                                      border: "1px solid #dce5d8",
                                      color: "#263f32",
                                      fontSize: 12,
                                      fontWeight: 600,
                                      textDecoration: "none",
                                    }}
                                  >
                                    {act.title} ·{" "}
                                    {act.role === "HOST"
                                      ? "You hosted"
                                      : "You joined"}{" "}
                                    ·{" "}
                                    {new Date(
                                      act.startsAt,
                                    ).toLocaleDateString()}
                                  </Link>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Last message preview */}
                          {connection.lastMessage && (
                            <p
                              style={{
                                margin: "0 0 10px",
                                fontSize: 13,
                                color: "#5b6860",
                              }}
                            >
                              <strong style={{ color: "#263f32" }}>
                                Latest message:
                              </strong>{" "}
                              {connection.lastMessage.body.length > 90
                                ? `${connection.lastMessage.body.slice(0, 90)}...`
                                : connection.lastMessage.body}
                            </p>
                          )}

                          {/* Actions */}
                          <div
                            style={{
                              display: "flex",
                              gap: 8,
                              flexWrap: "wrap",
                              alignItems: "center",
                            }}
                          >
                            <Link
                              href={`/chat/${encodeURIComponent(connection.id)}`}
                              style={primaryButtonLinkStyle}
                            >
                              Chat
                              {connection.unreadCount > 0
                                ? ` (${connection.unreadCount} new)`
                                : ""}
                            </Link>

                            {profile && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedProfileId(
                                    isProfileOpen ? null : connection.id,
                                  )
                                }
                                style={secondaryButtonStyle}
                              >
                                {isProfileOpen
                                  ? "Hide Profile"
                                  : "View Profile"}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                setExpandedSafetyId(
                                  isSafetyOpen ? null : connection.id,
                                )
                              }
                              style={secondaryButtonStyle}
                            >
                              {isSafetyOpen ? "Close Options" : "Manage"}
                            </button>
                          </div>
                        </div>
                      </div>

                      {isProfileOpen && profile && (
                        <div
                          style={{
                            marginTop: 16,
                            paddingTop: 16,
                            borderTop: "1px solid #eef2ec",
                            display: "grid",
                            gap: 10,
                            fontSize: 14,
                          }}
                        >
                          {profile.interests.length > 0 && (
                            <div>
                              <strong>Interests:</strong>{" "}
                              {profile.interests.join(", ")}
                            </div>
                          )}
                          {profile.languages.length > 0 && (
                            <div>
                              <strong>Languages:</strong>{" "}
                              {profile.languages.join(", ")}
                            </div>
                          )}
                          {profile.lookingFor.length > 0 && (
                            <div>
                              <strong>Looking for:</strong>{" "}
                              {profile.lookingFor.join(", ")}
                            </div>
                          )}
                          {profile.questions.map((q, idx) => (
                            <div
                              key={`${q.question}-${idx}`}
                              style={{
                                padding: 10,
                                borderRadius: 10,
                                background: "#f6f8f5",
                              }}
                            >
                              <div style={{ fontWeight: 700 }}>{q.question}</div>
                              <div style={{ color: "#4b5563", marginTop: 3 }}>
                                {q.answer}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {isSafetyOpen && (
                        <div
                          style={{
                            marginTop: 16,
                            paddingTop: 16,
                            borderTop: "1px solid #eef2ec",
                            display: "grid",
                            gap: 12,
                          }}
                        >
                          <div>
                            <button
                              type="button"
                              onClick={() =>
                                void handleRemoveConnection(connection)
                              }
                              disabled={removingId === connection.id}
                              style={{
                                padding: "8px 14px",
                                borderRadius: 9,
                                border: "1px solid #fecaca",
                                background: "#ffffff",
                                color: "#b91c1c",
                                fontSize: 13,
                                fontWeight: 600,
                                cursor:
                                  removingId === connection.id
                                    ? "wait"
                                    : "pointer",
                              }}
                            >
                              {removingId === connection.id
                                ? "Removing..."
                                : "Remove Connection"}
                            </button>
                          </div>

                          <SafetyActions
                            userId={connection.user.id}
                            onBlocked={() => {
                              setConnections((current) =>
                                current.filter(
                                  (item) => item.id !== connection.id,
                                ),
                              );
                            }}
                          />
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* TAB 2: INCOMING REQUESTS */}
        {!loading && activeTab === "incoming" && (
          <>
            {incomingRequests.length === 0 ? (
              <section style={{ ...cardStyle, textAlign: "center", padding: 44 }}>
                <h2 style={{ margin: "0 0 8px", fontSize: 21 }}>
                  No incoming requests
                </h2>
                <p style={{ color: "#5b6860", margin: "0 0 18px" }}>
                  When someone asks to join an activity you host, their request
                  will appear here.
                </p>
                <Link href="/create-activity" style={primaryButtonLinkStyle}>
                  Host an Activity →
                </Link>
              </section>
            ) : (
              <div style={{ display: "grid", gap: 14 }}>
                {incomingRequests.map((req) => {
                  const badge = getStatusBadge(req.status);
                  const requesterProfile = req.requester.profile;

                  return (
                    <article key={req.id} style={cardStyle}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          gap: 14,
                          flexWrap: "wrap",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            gap: 14,
                            alignItems: "flex-start",
                            flex: 1,
                            minWidth: 240,
                          }}
                        >
                          {requesterProfile?.primaryPhotoUrl ? (
                            <Image
                              src={getPhotoUrl(
                                requesterProfile.primaryPhotoUrl,
                              )}
                              alt={requesterProfile.name}
                              width={60}
                              height={60}
                              unoptimized
                              style={{
                                borderRadius: 12,
                                objectFit: "cover",
                                flexShrink: 0,
                              }}
                            />
                          ) : (
                            <div
                              style={{
                                width: 60,
                                height: 60,
                                borderRadius: 12,
                                background: "#edf2e8",
                                color: "#263f32",
                                display: "grid",
                                placeItems: "center",
                                fontSize: 22,
                                fontWeight: 700,
                                flexShrink: 0,
                              }}
                            >
                              {requesterProfile?.name?.charAt(0)?.toUpperCase() ||
                                "?"}
                            </div>
                          )}

                          <div>
                            <div style={{ fontWeight: 700, fontSize: 16 }}>
                              {requesterProfile?.name || "BRULYS member"},{" "}
                              {req.requester.age}
                            </div>
                            {requesterProfile && (
                              <div
                                style={{
                                  fontSize: 13,
                                  color: "#5b6860",
                                  marginTop: 2,
                                }}
                              >
                                {requesterProfile.city},{" "}
                                {requesterProfile.country}
                                {requesterProfile.profession
                                  ? ` · ${requesterProfile.profession}`
                                  : ""}
                              </div>
                            )}

                            <div
                              style={{
                                marginTop: 8,
                                fontSize: 13,
                                color: "#263f32",
                              }}
                            >
                              Requested to join{" "}
                              <Link
                                href={`/activity/${encodeURIComponent(req.activity.id)}`}
                                style={{
                                  color: "#263f32",
                                  fontWeight: 700,
                                }}
                              >
                                {req.activity.title}
                              </Link>{" "}
                              ({req.activity.category})
                            </div>

                            {req.message && (
                              <p
                                style={{
                                  margin: "8px 0 0",
                                  padding: "8px 12px",
                                  borderRadius: 10,
                                  background: "#f6f8f5",
                                  color: "#374151",
                                  fontSize: 13,
                                }}
                              >
                                &ldquo;{req.message}&rdquo;
                              </p>
                            )}

                            <div
                              style={{
                                marginTop: 6,
                                fontSize: 12,
                                color: "#5b6860",
                              }}
                            >
                              Requested{" "}
                              {new Date(req.createdAt).toLocaleString()}
                            </div>
                          </div>
                        </div>

                        <span
                          style={{
                            ...badge,
                            padding: "5px 11px",
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 700,
                          }}
                        >
                          {req.status}
                        </span>
                      </div>

                      {req.status === "PENDING" && (
                        <div
                          style={{
                            display: "flex",
                            gap: 10,
                            marginTop: 14,
                            flexWrap: "wrap",
                          }}
                        >
                          <button
                            type="button"
                            disabled={reviewingId === req.id}
                            onClick={() =>
                              void handleReviewRequest(
                                req.activity.id,
                                req.id,
                                "ACCEPTED",
                              )
                            }
                            style={{
                              padding: "9px 16px",
                              borderRadius: 10,
                              border: 0,
                              background: "#263f32",
                              color: "#ffffff",
                              fontSize: 13,
                              fontWeight: 700,
                              cursor:
                                reviewingId === req.id ? "wait" : "pointer",
                            }}
                          >
                            {reviewingId === req.id
                              ? "Updating..."
                              : "Accept & Connect"}
                          </button>

                          <button
                            type="button"
                            disabled={reviewingId === req.id}
                            onClick={() =>
                              void handleReviewRequest(
                                req.activity.id,
                                req.id,
                                "DECLINED",
                              )
                            }
                            style={{
                              padding: "9px 16px",
                              borderRadius: 10,
                              border: "1px solid #fecaca",
                              background: "#ffffff",
                              color: "#b91c1c",
                              fontSize: 13,
                              fontWeight: 700,
                              cursor:
                                reviewingId === req.id ? "wait" : "pointer",
                            }}
                          >
                            Decline
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* TAB 3: SENT REQUESTS */}
        {!loading && activeTab === "sent" && (
          <>
            {sentRequests.length === 0 ? (
              <section style={{ ...cardStyle, textAlign: "center", padding: 44 }}>
                <h2 style={{ margin: "0 0 8px", fontSize: 21 }}>
                  No sent requests yet
                </h2>
                <p style={{ color: "#5b6860", margin: "0 0 18px" }}>
                  Browse nearby activities and request to join plans that
                  interest you.
                </p>
                <Link href="/explore" style={primaryButtonLinkStyle}>
                  Explore Activities →
                </Link>
              </section>
            ) : (
              <div style={{ display: "grid", gap: 14 }}>
                {sentRequests.map((req) => {
                  const badge = getStatusBadge(req.status);

                  return (
                    <article key={req.id} style={cardStyle}>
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
                              padding: "3px 10px",
                              borderRadius: 999,
                              background: "#edf2e8",
                              color: "#263f32",
                              fontSize: 11,
                              fontWeight: 700,
                              marginBottom: 8,
                            }}
                          >
                            {req.activity.category}
                          </span>

                          <h2 style={{ margin: "0 0 4px", fontSize: 19 }}>
                            {req.activity.title}
                          </h2>

                          <p
                            style={{
                              margin: "0 0 4px",
                              color: "#5b6860",
                              fontSize: 13,
                            }}
                          >
                            Hosted by {req.activity.hostName} ·{" "}
                            {req.activity.city}
                          </p>

                          <p
                            style={{
                              margin: 0,
                              color: "#5b6860",
                              fontSize: 13,
                            }}
                          >
                            {new Date(req.activity.startsAt).toLocaleString()}
                            {req.activity.status === "CANCELLED" &&
                              " · Cancelled"}
                          </p>
                        </div>

                        <span
                          style={{
                            ...badge,
                            padding: "5px 11px",
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 700,
                          }}
                        >
                          {req.status}
                        </span>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          gap: 10,
                          marginTop: 14,
                          flexWrap: "wrap",
                        }}
                      >
                        <Link
                          href={`/activity/${encodeURIComponent(req.activity.id)}`}
                          style={secondaryButtonStyle}
                        >
                          View Activity
                        </Link>

                        {req.status === "ACCEPTED" && (
                          <button
                            type="button"
                            onClick={() => setActiveTab("connected")}
                            style={primaryButtonLinkStyle}
                          >
                            Open Connection & Chat →
                          </button>
                        )}

                        {req.status === "PENDING" && (
                          <button
                            type="button"
                            disabled={withdrawingId === req.id}
                            onClick={() =>
                              void handleWithdrawRequest(
                                req.activity.id,
                                req.id,
                              )
                            }
                            style={{
                              padding: "9px 14px",
                              borderRadius: 10,
                              border: "1px solid #fecaca",
                              background: "#ffffff",
                              color: "#b91c1c",
                              fontSize: 13,
                              fontWeight: 600,
                              cursor:
                                withdrawingId === req.id ? "wait" : "pointer",
                            }}
                          >
                            {withdrawingId === req.id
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
          </>
        )}
      </main>
    </div>
  );
}

const cardStyle: React.CSSProperties = {
  background: "#ffffff",
  border: "1px solid #e2e8e0",
  borderRadius: 16,
  padding: 20,
};

const primaryButtonLinkStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "9px 16px",
  borderRadius: 10,
  border: 0,
  background: "#263f32",
  color: "#ffffff",
  fontSize: 13,
  fontWeight: 700,
  textDecoration: "none",
  cursor: "pointer",
};

const secondaryButtonStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "9px 14px",
  borderRadius: 10,
  border: "1px solid #d1d5db",
  background: "#ffffff",
  color: "#1e2923",
  fontSize: 13,
  fontWeight: 600,
  textDecoration: "none",
  cursor: "pointer",
};
