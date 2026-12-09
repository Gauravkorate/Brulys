"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import { API_URL, getPhotoUrl } from "../lib/api";

type RequestItem = {
  id: string;
  message: string | null;
  status: string;
  createdAt: string;
  requester: {
    id: string;
    age: number;
    profile: {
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
    } | null;
  };
};

type Activity = {
  id: string;
  title: string;
  description: string;
  category: string;
  startsAt: string;
  endsAt: string | null;
  capacity: number;
  city: string;
  country: string;
  venueName: string | null;
  status: string;
  joinRequests: RequestItem[];
};

const buttonStyle = {
  border: "none",
  borderRadius: 10,
  padding: "10px 15px",
  fontWeight: 650,
  fontSize: 13,
  cursor: "pointer",
};

export default function HostDashboard() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedActivityId, setExpandedActivityId] = useState<string | null>(
    null,
  );
  const [expandedProfileId, setExpandedProfileId] = useState<string | null>(
    null,
  );
  const [message, setMessage] = useState("");
  const [updatingRequest, setUpdatingRequest] = useState<string | null>(null);
  const [cancellingActivityId, setCancellingActivityId] = useState<
    string | null
  >(null);

  async function fetchDashboard(): Promise<Activity[]> {
    const response = await fetch(`${API_URL}/api/activities/host-dashboard`, {
      credentials: "include",
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to load dashboard");
    }

    return Array.isArray(data.activities) ? data.activities : [];
  }

  useEffect(() => {
    void fetchDashboard()
      .then((data) => setActivities(data))
      .catch((error) => {
        setMessage(
          error instanceof Error ? error.message : "Unable to load dashboard",
        );
      })
      .finally(() => setLoading(false));
  }, []);

  async function reviewRequest(
    activityId: string,
    requestId: string,
    status: "ACCEPTED" | "DECLINED",
  ) {
    setUpdatingRequest(requestId);
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/activities/${encodeURIComponent(activityId)}/requests/${encodeURIComponent(requestId)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({ status }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update request");
      }

      const updatedActivities = await fetchDashboard();
      setActivities(updatedActivities);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to update request",
      );
    } finally {
      setUpdatingRequest(null);
    }
  }

  async function cancelHostedActivity(activityId: string) {
    const confirmed = window.confirm(
      "Cancel this activity? Accepted and pending participants will be notified.",
    );

    if (!confirmed) return;

    setCancellingActivityId(activityId);
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/activities/${encodeURIComponent(activityId)}/cancel`,
        {
          method: "PATCH",
          credentials: "include",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to cancel activity");
      }

      const updatedActivities = await fetchDashboard();
      setActivities(updatedActivities);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to cancel activity",
      );
    } finally {
      setCancellingActivityId(null);
    }
  }

  const pageStyle: React.CSSProperties = {
    minHeight: "calc(100vh - 84px)",
    padding: "42px 24px 80px",
    color: "#29243b",
    background: "#803c3c",
  };

  if (loading) {
    return (
      <main style={pageStyle}>
        <div
          style={{
            maxWidth: 1120,
            margin: "70px auto",
            textAlign: "center",
            color: "#777187",
          }}
        >
          <div style={{ fontSize: 30, marginBottom: 12 }}>✦</div>
          <p>Loading your hosted activities...</p>
        </div>
      </main>
    );
  }

  return (
    <main style={pageStyle}>
      <div
        style={{
          maxWidth: 1120,
          margin: "0 auto",
          animation: "brulysFadeIn 450ms ease both",
        }}
      >
        <style jsx>{`
          @keyframes brulysFadeIn {
            from {
              opacity: 0;
              transform: translateY(10px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          .create-button {
            transition:
              transform 180ms ease,
              box-shadow 180ms ease;
          }

          .create-button:hover {
            transform: translateY(-2px);
            box-shadow: 0 12px 26px rgba(103, 65, 186, 0.3);
          }

          .activity-card {
            transition:
              transform 200ms ease,
              box-shadow 200ms ease;
          }

          .activity-card:hover {
            transform: translateY(-3px);
            box-shadow: 0 14px 34px rgba(42, 30, 76, 0.09);
          }

          .activity-toggle:focus-visible,
          .create-button:focus-visible {
            outline: 3px solid #bba6f5;
            outline-offset: 3px;
          }

          @media (max-width: 600px) {
            .host-header {
              align-items: stretch !important;
              flex-direction: column !important;
            }

            .create-button {
              width: 100%;
            }

            .activity-grid {
              grid-template-columns: minmax(0, 1fr) !important;
            }
          }

          @media (prefers-reduced-motion: reduce) {
            .create-button,
            .activity-card {
              transition: none;
              animation: none;
            }

            .create-button:hover,
            .activity-card:hover {
              transform: none;
            }
          }
        `}</style>

        {/* Dashboard header */}
        <header
          className="host-header"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 24,
            marginBottom: 36,
          }}
        >
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: "clamp(30px, 4vw, 42px)",
                lineHeight: 1.15,
                letterSpacing: "-0.04em",
                fontWeight: 800,
                color: "#f2e205fc",
                fontFamily: "'Plus Jakarta Sans', sans-serif",
              }}
            >
              Host Dashboard
            </h1>

            <p
              style={{
                margin: "12px 0 0",
                color: "#06040c",
                fontSize: 19,
                lineHeight: 1.7,
              }}
            >
              Host The Event....
            </p>
          </div>

          <Link
            href="/create-activity"
            className="create-button"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 9,
              minHeight: 48,
              padding: "0 22px",
              borderRadius: 14,
              background: "linear-gradient(135deg, #8059d5, #6741ba)",
              color: "#fff",
              textDecoration: "none",
              fontSize: 14,
              fontWeight: 750,
              boxShadow: "0 8px 20px rgba(103, 65, 186, 0.22)",
              whiteSpace: "nowrap",
            }}
          >
            <span aria-hidden="true" style={{ fontSize: 20 }}>
              +
            </span>
            {"Create an Activity"}
          </Link>
        </header>

        {message && (
          <div
            role="alert"
            style={{
              padding: "14px 16px",
              marginBottom: 24,
              border: "1px solid #f0caca",
              borderRadius: 12,
              background: "#fff4f4",
              color: "#a22f3a",
              fontSize: 14,
              lineHeight: 1.6,
            }}
          >
            {message}
          </div>
        )}

        {/* Activity list */}
        <section>
          <div style={{ marginBottom: 20 }}>
            <p
              style={{
                margin: "7px 0 0",
                color: "#030303",
                fontSize: 24,
              }}
            >
              Select an activity to view its details and join requests.
            </p>
          </div>

          {activities.length === 0 ? (
            <div
              style={{
                padding: "54px 20px",
                textAlign: "center",
                border: "1px dashed #e7e6f3",
                borderRadius: 24,
                background: "rgba(255, 255, 255, 0.55)",
              }}
            >
              <div
                style={{
                  display: "grid",
                  placeItems: "center",
                  width: 66,
                  height: 66,
                  margin: "0 auto 18px",
                  borderRadius: 22,
                  background: "#f0eaff",
                  color: "#c550bd",
                  fontSize: 28,
                }}
              >
                ✦
              </div>

              <h3
                style={{
                  margin: 0,
                  color: "#29243b",
                  fontSize: 21,
                  fontWeight: 800,
                }}
              >
                No activities yet
              </h3>

              <p
                style={{
                  maxWidth: 380,
                  margin: "10px auto 0",
                  color: "#777187",
                  fontSize: 14,
                  lineHeight: 1.7,
                }}
              >
                Your hosted activities will appear here after you create your
                first one. Ready to bring people together?
              </p>
            </div>
          ) : (
            <div
              className="activity-grid"
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 310px), 1fr))",
                alignItems: "start",
                gap: 22,
              }}
            >
              {activities.map((activity) => {
                const pendingRequests = activity.joinRequests.filter(
                  (request) => request.status === "PENDING",
                );

                const acceptedRequests = activity.joinRequests.filter(
                  (request) => request.status === "ACCEPTED",
                );

                const isExpanded = expandedActivityId === activity.id;

                return (
                  <article
                    key={activity.id}
                    className="activity-card"
                    style={{
                      minWidth: 0,
                      overflow: "hidden",
                      border: "1px solid #e9e3f3",
                      borderRadius: 22,
                      background: "#fff",
                      boxShadow: "0 8px 30px rgba(42,30,76,0.045)",
                    }}
                  >
                    {/* Clickable activity card header */}
                    <button
                      type="button"
                      className="activity-toggle"
                      aria-expanded={isExpanded}
                      onClick={() => {
                        setExpandedActivityId((current) =>
                          current === activity.id ? null : activity.id,
                        );
                        setExpandedProfileId(null);
                      }}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        justifyContent: "space-between",
                        gap: 14,
                        width: "100%",
                        minHeight: 190,
                        padding: 23,
                        border: 0,
                        background:
                          "linear-gradient(145deg, #ffffff 0%, #faf7ff 100%)",
                        color: "#29243b",
                        textAlign: "left",
                        cursor: "pointer",
                        font: "inherit",
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <span
                          style={{
                            display: "inline-flex",
                            padding: "6px 10px",
                            marginBottom: 15,
                            borderRadius: 999,
                            background: "#f0eaff",
                            color: "#7049bf",
                            fontSize: 11,
                            fontWeight: 800,
                            letterSpacing: "0.03em",
                          }}
                        >
                          {activity.category}
                        </span>

                        <h3
                          style={{
                            margin: "0 0 12px",
                            fontSize: 21,
                            lineHeight: 1.35,
                            fontWeight: 800,
                            overflowWrap: "anywhere",
                          }}
                        >
                          {activity.title}
                        </h3>

                        <p
                          style={{
                            margin: "0 0 8px",
                            color: "#777187",
                            fontSize: 13,
                            lineHeight: 1.6,
                          }}
                        >
                          <span aria-hidden="true">⌖ </span>
                          {activity.city}, {activity.country}
                        </p>

                        <p
                          style={{
                            margin: 0,
                            color: "#777187",
                            fontSize: 13,
                            lineHeight: 1.6,
                          }}
                        >
                          <span aria-hidden="true">◷ </span>
                          {new Date(activity.startsAt).toLocaleString()}
                        </p>

                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: 8,
                            marginTop: 17,
                          }}
                        >
                          <span
                            style={{
                              padding: "6px 9px",
                              borderRadius: 9,
                              background: "#f6f4fa",
                              color: "#625b74",
                              fontSize: 11,
                              fontWeight: 700,
                            }}
                          >
                            {acceptedRequests.length} joined
                          </span>

                          <span
                            style={{
                              padding: "6px 9px",
                              borderRadius: 9,
                              background:
                                pendingRequests.length > 0
                                  ? "#fff4df"
                                  : "#f6f4fa",
                              color:
                                pendingRequests.length > 0
                                  ? "#966317"
                                  : "#625b74",
                              fontSize: 11,
                              fontWeight: 700,
                            }}
                          >
                            {pendingRequests.length} pending
                          </span>
                        </div>
                      </div>

                      <span
                        aria-hidden="true"
                        style={{
                          display: "grid",
                          flexShrink: 0,
                          placeItems: "center",
                          width: 34,
                          height: 34,
                          borderRadius: "50%",
                          background: "#efe8ff",
                          color: "#7049bf",
                          fontSize: 22,
                          fontWeight: 500,
                        }}
                      >
                        {isExpanded ? "−" : "+"}
                      </span>
                    </button>

                    {/* Expandable activity details */}
                    {isExpanded && (
                      <div
                        style={{
                          padding: 23,
                          borderTop: "1px solid #eee9f6",
                          animation: "brulysFadeIn 250ms ease both",
                        }}
                      >
                        <h4
                          style={{
                            margin: "0 0 10px",
                            fontSize: 16,
                            fontWeight: 800,
                          }}
                        >
                          About this activity
                        </h4>

                        <p
                          style={{
                            margin: "0 0 20px",
                            color: "#625d72",
                            fontSize: 14,
                            lineHeight: 1.8,
                            whiteSpace: "pre-wrap",
                            overflowWrap: "anywhere",
                          }}
                        >
                          {activity.description}
                        </p>

                        <div
                          style={{
                            display: "grid",
                            gap: 12,
                            padding: 15,
                            marginBottom: 22,
                            borderRadius: 14,
                            background: "#f8f6fc",
                            fontSize: 13,
                            color: "#625d72",
                          }}
                        >
                          <p style={{ margin: 0 }}>
                            <strong style={{ color: "#29243b" }}>
                              Status:
                            </strong>{" "}
                            {activity.status}
                          </p>

                          <p style={{ margin: 0 }}>
                            <strong style={{ color: "#29243b" }}>
                              Participants:
                            </strong>{" "}
                            {acceptedRequests.length} /{" "}
                            {Math.max(0, activity.capacity - 1)}
                          </p>

                          <p style={{ margin: 0 }}>
                            <strong style={{ color: "#29243b" }}>Start:</strong>{" "}
                            {new Date(activity.startsAt).toLocaleString()}
                          </p>

                          {activity.endsAt && (
                            <p style={{ margin: 0 }}>
                              <strong style={{ color: "#29243b" }}>End:</strong>{" "}
                              {new Date(activity.endsAt).toLocaleString()}
                            </p>
                          )}

                          {activity.venueName && (
                            <p style={{ margin: 0 }}>
                              <strong style={{ color: "#29243b" }}>
                                Venue:
                              </strong>{" "}
                              {activity.venueName}
                            </p>
                          )}

                          {activity.status !== "CANCELLED" && (
                            <div style={{ marginTop: 6 }}>
                              <button
                                type="button"
                                onClick={() =>
                                  void cancelHostedActivity(activity.id)
                                }
                                disabled={cancellingActivityId === activity.id}
                                style={{
                                  ...buttonStyle,
                                  border: "1px solid #f0caca",
                                  background: "#fff4f4",
                                  color: "#a22f3a",
                                  cursor:
                                    cancellingActivityId === activity.id
                                      ? "wait"
                                      : "pointer",
                                }}
                              >
                                {cancellingActivityId === activity.id
                                  ? "Cancelling..."
                                  : "Cancel Activity"}
                              </button>
                            </div>
                          )}
                        </div>

                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            flexWrap: "wrap",
                            gap: 10,
                            marginBottom: 16,
                          }}
                        >
                          <h4 style={{ margin: 0, fontSize: 16 }}>
                            Join Requests
                          </h4>

                          <span
                            style={{
                              padding: "6px 10px",
                              borderRadius: 999,
                              background: "#fff4df",
                              color: "#966317",
                              fontSize: 11,
                              fontWeight: 800,
                            }}
                          >
                            {pendingRequests.length} pending
                          </span>
                        </div>

                        {activity.joinRequests.length === 0 ? (
                          <div
                            style={{
                              padding: 22,
                              border: "1px dashed #e2dced",
                              borderRadius: 14,
                              textAlign: "center",
                              color: "#817b90",
                              fontSize: 13,
                            }}
                          >
                            No one has requested to join yet.
                          </div>
                        ) : (
                          <div style={{ display: "grid", gap: 14 }}>
                            {activity.joinRequests.map((request) => {
                              const profile = request.requester.profile;
                              const profileExpanded =
                                expandedProfileId === request.id;

                              return (
                                <div
                                  key={request.id}
                                  style={{
                                    padding: 15,
                                    border: "1px solid #eee9f5",
                                    borderRadius: 16,
                                    background: "#fff",
                                  }}
                                >
                                  <div
                                    style={{
                                      display: "flex",
                                      alignItems: "flex-start",
                                      gap: 12,
                                      flexWrap: "wrap",
                                    }}
                                  >
                                    {profile?.photos[0]?.url && (
                                      <Image
                                        src={getPhotoUrl(profile.photos[0].url)}
                                        alt={`${profile.name}'s profile`}
                                        width={58}
                                        height={58}
                                        unoptimized
                                        style={{
                                          objectFit: "cover",
                                          borderRadius: 14,
                                          flexShrink: 0,
                                        }}
                                      />
                                    )}

                                    <div style={{ flex: 1, minWidth: 120 }}>
                                      <strong
                                        style={{
                                          display: "block",
                                          marginBottom: 5,
                                          color: "#29243b",
                                          fontSize: 14,
                                        }}
                                      >
                                        {profile?.name ?? "BRULYS user"}
                                      </strong>

                                      {profile && (
                                        <p
                                          style={{
                                            margin: 0,
                                            color: "#777187",
                                            fontSize: 12,
                                            lineHeight: 1.6,
                                          }}
                                        >
                                          {profile.city}, {profile.country}
                                          {profile.profession
                                            ? ` · ${profile.profession}`
                                            : ""}
                                        </p>
                                      )}

                                      {request.message && (
                                        <p
                                          style={{
                                            margin: "10px 0 0",
                                            color: "#625d72",
                                            fontSize: 13,
                                            lineHeight: 1.6,
                                          }}
                                        >
                                          “{request.message}”
                                        </p>
                                      )}

                                      <div style={{ marginTop: 9 }}>
                                        <span
                                          style={{
                                            color: "#777187",
                                            fontSize: 11,
                                          }}
                                        >
                                          Status: {request.status}
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  {profile && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedProfileId((current) =>
                                          current === request.id
                                            ? null
                                            : request.id,
                                        )
                                      }
                                      style={{
                                        ...buttonStyle,
                                        marginTop: 13,
                                        background: "#f0eaff",
                                        color: "#7049bf",
                                      }}
                                    >
                                      {profileExpanded
                                        ? "Hide Full Profile"
                                        : "View Full Profile"}
                                    </button>
                                  )}

                                  {profileExpanded && profile && (
                                    <div
                                      style={{
                                        marginTop: 15,
                                        padding: 16,
                                        borderRadius: 13,
                                        background: "#f8f6fc",
                                        color: "#625d72",
                                        fontSize: 13,
                                        lineHeight: 1.8,
                                        overflowWrap: "anywhere",
                                      }}
                                    >
                                      <h4
                                        style={{
                                          margin: "0 0 12px",
                                          color: "#29243b",
                                          fontSize: 15,
                                        }}
                                      >
                                        Requester Profile
                                      </h4>

                                      <p>
                                        <strong>Age:</strong>{" "}
                                        {request.requester.age}
                                      </p>
                                      <p>
                                        <strong>Gender:</strong>{" "}
                                        {profile.gender}
                                      </p>

                                      {profile.sexualOrientation && (
                                        <p>
                                          <strong>Sexual orientation:</strong>{" "}
                                          {profile.sexualOrientation}
                                        </p>
                                      )}

                                      <p>
                                        <strong>Location:</strong>{" "}
                                        {[profile.city, profile.country]
                                          .filter(Boolean)
                                          .join(", ")}
                                      </p>

                                      {profile.bio && (
                                        <p>
                                          <strong>About:</strong> {profile.bio}
                                        </p>
                                      )}

                                      {profile.profession && (
                                        <p>
                                          <strong>Profession:</strong>{" "}
                                          {profile.profession}
                                        </p>
                                      )}

                                      {profile.university && (
                                        <p>
                                          <strong>University:</strong>{" "}
                                          {profile.university}
                                        </p>
                                      )}

                                      {profile.company && (
                                        <p>
                                          <strong>Company:</strong>{" "}
                                          {profile.company}
                                        </p>
                                      )}

                                      {profile.interests.length > 0 && (
                                        <p>
                                          <strong>Interests:</strong>{" "}
                                          {profile.interests.join(", ")}
                                        </p>
                                      )}

                                      {profile.languages.length > 0 && (
                                        <p>
                                          <strong>Languages:</strong>{" "}
                                          {profile.languages.join(", ")}
                                        </p>
                                      )}

                                      {profile.lookingFor.length > 0 && (
                                        <p>
                                          <strong>Looking for:</strong>{" "}
                                          {profile.lookingFor.join(", ")}
                                        </p>
                                      )}

                                      {profile.photos.length > 0 && (
                                        <div style={{ marginTop: 16 }}>
                                          <strong>Photos</strong>
                                          <div
                                            style={{
                                              display: "flex",
                                              flexWrap: "wrap",
                                              gap: 10,
                                              marginTop: 10,
                                            }}
                                          >
                                            {profile.photos.map(
                                              (photo, index) => (
                                                <Image
                                                  key={`${photo.url}-${index}`}
                                                  src={getPhotoUrl(photo.url)}
                                                  alt={`${profile.name}'s photo ${index + 1}`}
                                                  width={100}
                                                  height={100}
                                                  unoptimized
                                                  style={{
                                                    objectFit: "cover",
                                                    borderRadius: 12,
                                                  }}
                                                />
                                              ),
                                            )}
                                          </div>
                                        </div>
                                      )}

                                      {profile.questions.length > 0 && (
                                        <div style={{ marginTop: 16 }}>
                                          <h4
                                            style={{
                                              marginBottom: 10,
                                              color: "#29243b",
                                            }}
                                          >
                                            Profile Questions
                                          </h4>

                                          {profile.questions.map(
                                            (item, index) => (
                                              <div
                                                key={`${item.question}-${index}`}
                                                style={{
                                                  padding: "10px 0",
                                                  borderTop:
                                                    "1px solid #e9e3f3",
                                                }}
                                              >
                                                <strong>{item.question}</strong>
                                                <p
                                                  style={{ margin: "4px 0 0" }}
                                                >
                                                  {item.answer}
                                                </p>
                                              </div>
                                            ),
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {request.status === "PENDING" && (
                                    <div
                                      style={{
                                        display: "flex",
                                        gap: 8,
                                        flexWrap: "wrap",
                                        marginTop: 15,
                                      }}
                                    >
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void reviewRequest(
                                            activity.id,
                                            request.id,
                                            "ACCEPTED",
                                          )
                                        }
                                        disabled={
                                          updatingRequest === request.id
                                        }
                                        style={{
                                          ...buttonStyle,
                                          background:
                                            updatingRequest === request.id
                                              ? "#d8d1e8"
                                              : "#7650c8",
                                          color: "#fff",
                                          opacity:
                                            updatingRequest === request.id
                                              ? 0.7
                                              : 1,
                                          cursor:
                                            updatingRequest === request.id
                                              ? "wait"
                                              : "pointer",
                                        }}
                                      >
                                        {updatingRequest === request.id
                                          ? "Updating..."
                                          : "Accept"}
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          void reviewRequest(
                                            activity.id,
                                            request.id,
                                            "DECLINED",
                                          )
                                        }
                                        disabled={
                                          updatingRequest === request.id
                                        }
                                        style={{
                                          ...buttonStyle,
                                          border: "1px solid #eadfe8",
                                          background: "#fff",
                                          color: "#a34458",
                                          cursor:
                                            updatingRequest === request.id
                                              ? "wait"
                                              : "pointer",
                                        }}
                                      >
                                        Decline
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
