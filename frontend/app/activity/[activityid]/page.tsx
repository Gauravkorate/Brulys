"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import SafetyActions from "../../components/SafetyActions";
import { API_URL, getPhotoUrl } from "../../lib/api";

type ProfilePhoto = {
  url: string;
  isPrimary: boolean;
  position: number;
};

type ProfileQuestion = {
  question: string;
  answer: string;
  position: number;
};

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
  photos: ProfilePhoto[];
  questions: ProfileQuestion[];
};

type Activity = {
  id: string;
  title: string;
  description: string;
  category: string;
  startsAt: string;
  endsAt: string | null;
  capacity: number;
  acceptedCount: number;
  availableSpots: number;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  venueName: string | null;
  venueAddress?: string | null;
  canSeeExactLocation?: boolean;
  isHost?: boolean;
  status: string;
  requestStatus: string | null;
  host: {
    id: string;
    age: number;
    profile: Profile | null;
  };
};

async function fetchActivity(activityId: string): Promise<Activity> {
  const response = await fetch(
    `${API_URL}/api/activities/${encodeURIComponent(activityId)}`,
    {
      credentials: "include",
    },
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to load activity");
  }

  return data.activity;
}

export default function ActivityDetailsPage() {
  const params = useParams<{ activityid: string }>();
  const activityId = params.activityid;

  const [activity, setActivity] = useState<Activity | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [hostBlocked, setHostBlocked] = useState(false);
  const [joinNote, setJoinNote] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (typeof activityId !== "string") {
      return;
    }

    let cancelled = false;

    fetchActivity(activityId)
      .then((data) => {
        if (!cancelled) {
          setActivity(data);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setActivity(null);
          setMessage(
            error instanceof Error ? error.message : "Unable to load activity",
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
  }, [activityId]);

  async function handleJoin() {
    if (!activity) {
      return;
    }

    setJoining(true);
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/activities/${encodeURIComponent(activity.id)}/join`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            message: joinNote.trim(),
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to send join request");
      }

      setMessage("Join request sent successfully.");

      setActivity((previous) =>
        previous
          ? {
              ...previous,
              requestStatus: "PENDING",
            }
          : previous,
      );
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to send join request",
      );
    } finally {
      setJoining(false);
    }
  }

  async function handleWithdraw() {
    if (!activity) {
      return;
    }

    setWithdrawing(true);
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/activities/${encodeURIComponent(activity.id)}/requests/me`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to withdraw join request");
      }

      setActivity((previous) =>
        previous
          ? {
              ...previous,
              requestStatus: "WITHDRAWN",
            }
          : previous,
      );

      setMessage("Your join request was withdrawn successfully.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to withdraw join request",
      );
    } finally {
      setWithdrawing(false);
    }
  }

  if (typeof activityId !== "string") {
    return (
      <main style={{ padding: 30 }}>
        <h1>Invalid activity ID</h1>
        <Link href="/explore">Back to Explore</Link>
      </main>
    );
  }

  if (loading) {
    return (
      <main style={{ padding: 30 }}>
        <h1>Loading activity...</h1>
      </main>
    );
  }

  if (!activity) {
    return (
      <main style={{ padding: 30 }}>
        <h1>Unable to load activity</h1>
        <output aria-live="polite">{message}</output>
        <p>
          <Link href="/login">Go to login</Link>
          {" · "}
          <Link href="/explore">Back to Explore</Link>
        </p>
      </main>
    );
  }

  const hostProfile = activity.host.profile;

  const hostPhotos = hostProfile?.photos ?? [];

  const primaryPhoto =
    hostPhotos.find((photo) => photo.isPrimary) ?? hostPhotos[0];

  return (
    <main
      style={{
        maxWidth: 900,
        margin: "0 auto",
        padding: "30px 20px 60px",
        color: "#202124",
      }}
    >
      <Link href="/explore">← Back to Explore</Link>

      <section
        style={{
          marginTop: 20,
          padding: 24,
          border: "1px solid #ddd",
          borderRadius: 20,
          background: "white",
        }}
      >
        <span
          style={{
            display: "inline-block",
            padding: "6px 10px",
            borderRadius: 999,
            background: "#e6f4f1",
          }}
        >
          {activity.category}
        </span>

        <h1>{activity.title}</h1>

        <p style={{ lineHeight: 1.7 }}>{activity.description}</p>

        <hr />

        <h2>Activity Details</h2>

        <p>
          📍 {activity.city}, {activity.country}
        </p>

        <p>🕒 {new Date(activity.startsAt).toLocaleString()}</p>

        {activity.endsAt && (
          <p>🕒 Ends {new Date(activity.endsAt).toLocaleString()}</p>
        )}

        <p>👥 {activity.acceptedCount} participants joined</p>

        <p>🎟️ {activity.availableSpots} spots available</p>

        {activity.venueName && <p>📌 Meeting area: {activity.venueName}</p>}

        {activity.canSeeExactLocation && (
          <div
            style={{
              marginTop: 14,
              padding: 14,
              borderRadius: 12,
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              color: "#166534",
            }}
          >
            <strong>Exact meetup location unlocked</strong>
            {activity.venueAddress && (
              <p style={{ margin: "6px 0" }}>{activity.venueAddress}</p>
            )}
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${activity.latitude},${activity.longitude}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#15803d", fontWeight: 700 }}
            >
              Open in Google Maps →
            </a>
          </div>
        )}

        <hr />

        <h2>Meet Your Host</h2>

        {hostProfile ? (
          <div>
            <div
              style={{
                display: "flex",
                gap: 20,
                alignItems: "flex-start",
                flexWrap: "wrap",
              }}
            >
              {primaryPhoto && (
                <Image
                  src={getPhotoUrl(primaryPhoto.url)}
                  alt={`${hostProfile.name}'s profile photo`}
                  width={160}
                  height={180}
                  sizes="160px"
                  style={{
                    objectFit: "cover",
                    borderRadius: 16,
                    background: "#f3f0ff",
                  }}
                />
              )}

              <div style={{ flex: 1, minWidth: 220 }}>
                <h3 style={{ fontSize: 24, marginTop: 0 }}>
                  {hostProfile.name}
                  {typeof activity.host.age === "number" &&
                    `, ${activity.host.age}`}
                </h3>

                <p>
                  {[hostProfile.city, hostProfile.country]
                    .filter(Boolean)
                    .join(", ")}
                </p>

                {hostProfile.gender && (
                  <p>
                    <strong>Gender:</strong> {hostProfile.gender}
                  </p>
                )}

                {hostProfile.sexualOrientation && (
                  <p>
                    <strong>Sexual orientation:</strong>{" "}
                    {hostProfile.sexualOrientation}
                  </p>
                )}

                {hostProfile.profession && (
                  <p>
                    <strong>Profession:</strong> {hostProfile.profession}
                  </p>
                )}

                {hostProfile.bio && (
                  <p style={{ lineHeight: 1.7 }}>{hostProfile.bio}</p>
                )}
              </div>
            </div>

            {hostPhotos.length > 0 && (
              <section style={{ marginTop: 24 }}>
                <h3>Host Photos</h3>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 12,
                  }}
                >
                  {hostPhotos.map((photo, index) => (
                    <Image
                      key={`${photo.url}-${index}`}
                      src={getPhotoUrl(photo.url)}
                      alt={`${hostProfile.name}'s photo ${index + 1}`}
                      width={120}
                      height={120}
                      sizes="120px"
                      style={{
                        objectFit: "cover",
                        borderRadius: 12,
                        background: "#f3f0ff",
                      }}
                    />
                  ))}
                </div>
              </section>
            )}

            {(hostProfile.interests.length > 0 ||
              hostProfile.languages.length > 0 ||
              hostProfile.lookingFor.length > 0 ||
              hostProfile.university ||
              hostProfile.company) && (
              <section
                style={{
                  marginTop: 24,
                  padding: 18,
                  background: "#faf9ff",
                  borderRadius: 14,
                }}
              >
                <h3 style={{ marginTop: 0 }}>More About the Host</h3>

                {hostProfile.interests.length > 0 && (
                  <p>
                    <strong>Interests:</strong>{" "}
                    {hostProfile.interests.join(", ")}
                  </p>
                )}

                {hostProfile.languages.length > 0 && (
                  <p>
                    <strong>Languages:</strong>{" "}
                    {hostProfile.languages.join(", ")}
                  </p>
                )}

                {hostProfile.lookingFor.length > 0 && (
                  <p>
                    <strong>Looking for:</strong>{" "}
                    {hostProfile.lookingFor.join(", ")}
                  </p>
                )}

                {hostProfile.university && (
                  <p>
                    <strong>University:</strong> {hostProfile.university}
                  </p>
                )}

                {hostProfile.company && (
                  <p>
                    <strong>Company:</strong> {hostProfile.company}
                  </p>
                )}
              </section>
            )}

            {hostProfile.questions.length > 0 && (
              <section style={{ marginTop: 24 }}>
                <h3>Get to Know the Host</h3>

                {hostProfile.questions.map((item, index) => (
                  <div
                    key={`${item.question}-${index}`}
                    style={{
                      marginTop: 12,
                      padding: 14,
                      border: "1px solid #eee",
                      borderRadius: 10,
                    }}
                  >
                    <p style={{ marginTop: 0 }}>
                      <strong>{item.question}</strong>
                    </p>
                    <p style={{ marginBottom: 0 }}>{item.answer}</p>
                  </div>
                ))}
              </section>
            )}
          </div>
        ) : (
          <p>BRULYS member</p>
        )}

        {!activity.isHost && (
          <SafetyActions
            userId={activity.host.id}
            activityId={activity.id}
            onBlocked={() => setHostBlocked(true)}
          />
        )}

        <hr style={{ margin: "28px 0" }} />

        {activity.isHost ? (
          <div
            style={{
              padding: 16,
              borderRadius: 12,
              background: "#f5f0ff",
              color: "#4c1d95",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <span>You are hosting this activity ({activity.status}).</span>
            <Link
              href="/host-dashboard"
              style={{ fontWeight: 700, color: "#4c1d95" }}
            >
              Manage join requests in Host Dashboard →
            </Link>
          </div>
        ) : (
          <>
            {activity.requestStatus === "PENDING" && (
              <div
                style={{
                  display: "flex",
                  gap: 10,
                  alignItems: "center",
                  flexWrap: "wrap",
                }}
              >
                <button type="button" disabled>
                  Request Sent ✓
                </button>

                <button
                  type="button"
                  onClick={() => void handleWithdraw()}
                  disabled={withdrawing}
                >
                  {withdrawing ? "Withdrawing..." : "Withdraw Request"}
                </button>
              </div>
            )}

            {activity.requestStatus === "ACCEPTED" && (
              <div
                style={{
                  display: "flex",
                  gap: 12,
                  alignItems: "center",
                  flexWrap: "wrap",
                }}
              >
                <button type="button" disabled>
                  You&apos;re Joining ✓
                </button>
                <Link
                  href="/connections"
                  style={{
                    padding: "10px 16px",
                    borderRadius: 10,
                    background: "#6d28d9",
                    color: "#ffffff",
                    textDecoration: "none",
                    fontWeight: 600,
                  }}
                >
                  Message Host in Connections →
                </Link>
              </div>
            )}

            {activity.requestStatus === "DECLINED" && (
              <button type="button" disabled>
                Request Declined
              </button>
            )}
            {activity.requestStatus === "WITHDRAWN" && (
              <p>
                Your previous request was withdrawn. You may request to join
                again.
              </p>
            )}

            {!hostBlocked &&
              (!activity.requestStatus ||
                activity.requestStatus === "WITHDRAWN") &&
              activity.availableSpots > 0 &&
              activity.status === "OPEN" && (
                <div style={{ display: "grid", gap: 12, maxWidth: 480 }}>
                  <label style={{ display: "grid", gap: 6 }}>
                    <span style={{ fontWeight: 600 }}>
                      Intro message for the host (optional)
                    </span>
                    <textarea
                      value={joinNote}
                      onChange={(event) => setJoinNote(event.target.value)}
                      placeholder="Say hello or share why you'd like to join..."
                      maxLength={500}
                      rows={3}
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        border: "1px solid #d1d5db",
                        font: "inherit",
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleJoin()}
                    disabled={joining}
                    style={{
                      justifySelf: "start",
                      padding: "12px 20px",
                      borderRadius: 10,
                      border: 0,
                      background: "#345548",
                      color: "#ffffff",
                      fontWeight: 700,
                      cursor: joining ? "wait" : "pointer",
                    }}
                  >
                    {joining ? "Sending Request..." : "Request to Join"}
                  </button>
                </div>
              )}

            {hostBlocked && (
              <output aria-live="polite">
                You blocked this host. New join requests are disabled.
              </output>
            )}

            {activity.availableSpots <= 0 && (
              <p>This activity is currently full.</p>
            )}
          </>
        )}

        {message && (
          <output aria-live="polite">
            {message}
            {message === "Authentication required" && (
              <>
                {" "}
                <Link href="/login">Please log in.</Link>
              </>
            )}
          </output>
        )}
      </section>
    </main>
  );
}
