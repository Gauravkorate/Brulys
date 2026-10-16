"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
const API = "http://localhost:5000";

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

export default function HostDashboard() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedProfileId, setExpandedProfileId] = useState<string | null>(
    null,
  );
  const [message, setMessage] = useState("");
  const [updatingRequest, setUpdatingRequest] = useState<string | null>(null);

  async function fetchDashboard(): Promise<Activity[]> {
    const response = await fetch(`${API}/api/activities/host-dashboard`, {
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
      .then((data) => {
        setActivities(data);
      })
      .catch((error) => {
        setMessage(
          error instanceof Error ? error.message : "Unable to load dashboard",
        );
      })
      .finally(() => {
        setLoading(false);
      });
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
        `${API}/api/activities/${encodeURIComponent(
          activityId,
        )}/requests/${encodeURIComponent(requestId)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            status,
          }),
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

  if (loading) {
    return (
      <main style={{ padding: 30 }}>
        <h1>Host Dashboard</h1>
        <p>Loading your activities...</p>
      </main>
    );
  }

  return (
    <main
      style={{
        maxWidth: "1000px",
        margin: "0 auto",
        padding: "30px 20px 60px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 20,
          marginBottom: 28,
        }}
      >
        <div>
          <h1>Host Dashboard</h1>
          <p>Create activities and manage people who want to join.</p>
        </div>

        <Link
          href="/create-activity"
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            padding: "13px 22px",
            borderRadius: 12,
            background: "#7650C8",
            color: "#FFFFFF",
            textDecoration: "none",
            fontWeight: 700,
            boxShadow: "0 5px 16px rgba(118, 80, 200, 0.22)",
            transition: "transform 180ms ease, background 180ms ease",
          }}
        >
          <span aria-hidden="true">+</span>
          Create an Activity
        </Link>
      </div>

      {message && (
        <p
          style={{
            padding: 12,
            borderRadius: 10,
            background: "#fff1f1",
          }}
        >
          {message}
        </p>
      )}

      {activities.length === 0 ? (
        <div
          style={{
            marginTop: 36,
            padding: "48px 20px",
            textAlign: "center",
            color: "#a7a3b3",
          }}
        >
          <p style={{ fontSize: 16, margin: 0 }}>No activities created yet.</p>
          <p style={{ fontSize: 14, marginTop: 8 }}>
            Your activities will appear here after you create one.
          </p>
          <Link
            href="/create-activity"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              marginTop: 12,
              padding: "12px 20px",
              borderRadius: 12,
              background: "#7650C8",
              color: "#FFFFFF",
              textDecoration: "none",
              fontWeight: 700,
            }}
          ></Link>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gap: 24,
            marginTop: 24,
          }}
        >
          {activities.map((activity) => {
            const pendingRequests = activity.joinRequests.filter(
              (request) => request.status === "PENDING",
            );

            const acceptedRequests = activity.joinRequests.filter(
              (request) => request.status === "ACCEPTED",
            );

            return (
              <section
                key={activity.id}
                style={{
                  border: "1px solid #ddd",
                  borderRadius: 18,
                  padding: 20,
                  background: "white",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 16,
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <h2>{activity.title}</h2>

                    <p>
                      {activity.category} · {activity.city}, {activity.country}
                    </p>

                    <p>{new Date(activity.startsAt).toLocaleString()}</p>

                    <p>
                      Participants: {acceptedRequests.length} /{" "}
                      {activity.capacity - 1}
                    </p>
                  </div>

                  <strong>{activity.status}</strong>
                </div>

                <hr />

                <h3>Join Requests ({pendingRequests.length} pending)</h3>

                {activity.joinRequests.length === 0 ? (
                  <p>No requests yet.</p>
                ) : (
                  <div
                    style={{
                      display: "grid",
                      gap: 14,
                    }}
                  >
                    {activity.joinRequests.map((request) => {
                      const profile = request.requester.profile;

                      return (
                        <article
                          key={request.id}
                          style={{
                            display: "flex",
                            gap: 14,
                            padding: 14,
                            border: "1px solid #e5e7eb",
                            borderRadius: 14,
                            flexWrap: "wrap",
                          }}
                        >
                          {profile?.photos[0]?.url && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={`${API}${profile.photos[0].url}`}
                              alt={profile.name}
                              width={72}
                              height={72}
                              style={{
                                objectFit: "cover",
                                borderRadius: 12,
                              }}
                            />
                          )}

                          <div style={{ flex: 1 }}>
                            <strong>{profile?.name ?? "BRULYS user"}</strong>

                            {profile && (
                              <p style={{ margin: "5px 0" }}>
                                {profile.city}, {profile.country}
                                {profile.profession
                                  ? ` · ${profile.profession}`
                                  : ""}
                              </p>
                            )}

                            {request.message && (
                              <p style={{ margin: "8px 0" }}>
                                &quot;{request.message}&quot;
                              </p>
                            )}

                            <small>Status: {request.status}</small>

                            <div style={{ marginTop: 12 }}>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedProfileId((current) =>
                                    current === request.id ? null : request.id,
                                  )
                                }
                              >
                                {expandedProfileId === request.id
                                  ? "Hide Full Profile"
                                  : "View Full Profile"}
                              </button>
                            </div>
                          </div>

                          {expandedProfileId === request.id && profile && (
                            <div
                              style={{
                                flexBasis: "100%",
                                width: "100%",
                                padding: 18,
                                border: "1px solid #ddd",
                                borderRadius: 12,
                                background: "#fafafa",
                              }}
                            >
                              <h3 style={{ marginTop: 0 }}>
                                Requester Profile
                              </h3>

                              <p>
                                <strong>Age:</strong> {request.requester.age}
                              </p>
                              <p>
                                <strong>Gender:</strong> {profile.gender}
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
                                  <strong>Company:</strong> {profile.company}
                                </p>
                              )}

                              {profile.interests.length > 0 && (
                                <div>
                                  <strong>Interests</strong>
                                  <p>{profile.interests.join(", ")}</p>
                                </div>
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
                                    {profile.photos.map((photo, index) => (
                                      <Image
                                        key={`${photo.url}-${index}`}
                                        src={`${API}${photo.url}`}
                                        alt={`${profile.name}'s photo ${index + 1}`}
                                        width={120}
                                        height={120}
                                        sizes="120px"
                                        style={{
                                          objectFit: "cover",
                                          borderRadius: 10,
                                        }}
                                      />
                                    ))}
                                  </div>
                                </div>
                              )}

                              {profile.questions.length > 0 && (
                                <div style={{ marginTop: 16 }}>
                                  <h4>Profile Questions</h4>

                                  {profile.questions.map((item, index) => (
                                    <div key={`${item.question}-${index}`}>
                                      <p>
                                        <strong>{item.question}</strong>
                                      </p>
                                      <p>{item.answer}</p>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          {request.status === "PENDING" && (
                            <div
                              style={{
                                display: "flex",
                                gap: 8,
                                alignItems: "center",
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
                                disabled={updatingRequest === request.id}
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
                                disabled={updatingRequest === request.id}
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
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}
