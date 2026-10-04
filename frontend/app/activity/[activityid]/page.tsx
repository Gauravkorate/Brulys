"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

const API = "http://localhost:5000";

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
  status: string;
  requestStatus: string | null;
  host: {
    id: string;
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
      photos: {
        url: string;
      }[];
    } | null;
  };
};
async function fetchActivity(
  activityId: string,
  userId?: string,
): Promise<Activity> {
  const query = userId ? `?userId=${encodeURIComponent(userId)}` : "";

  const response = await fetch(
    `http://localhost:5000/api/activities/${encodeURIComponent(
      activityId,
    )}${query}`,
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to load activity");
  }

  return data.activity;
}

export default function ActivityDetailsPage() {
  const params = useParams();
  const activityId = params.activityId;

  const [activity, setActivity] = useState<Activity | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (typeof activityId !== "string") {
      return;
    }

    async function loadActivity() {
      try {
        const userId = localStorage.getItem("brulysUserId");

        const query = userId ? `?userId=${encodeURIComponent(userId)}` : "";

        const response = await fetch(
          `${API}/api/activities/${encodeURIComponent(activityId)}${query}`,
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load activity");
        }

        setActivity(data.activity);
      } catch (error) {
        setMessage(
          error instanceof Error ? error.message : "Unable to load activity",
        );
      } finally {
        setLoading(false);
      }
    }

    void loadActivity();
  }, [activityId]);

  async function handleJoin() {
    if (!activity) {
      return;
    }

    const requesterId = localStorage.getItem("brulysUserId");

    if (!requesterId) {
      setMessage("Please sign in before joining.");
      return;
    }

    setJoining(true);
    setMessage("");

    try {
      const response = await fetch(
        `${API}/api/activities/${encodeURIComponent(activity.id)}/join`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            requesterId,
            message: "",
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
        <h1>Activity not found</h1>
        <Link href="/explore">← Back to Explore</Link>
        {message && <p>{message}</p>}
      </main>
    );
  }

  const hostProfile = activity.host.profile;

  return (
    <main
      style={{
        maxWidth: 900,
        margin: "0 auto",
        padding: "30px 20px 60px",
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

        <p>{activity.description}</p>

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

        <hr />

        <h2>Hosted by</h2>

        {hostProfile ? (
          <div
            style={{
              display: "flex",
              gap: 16,
              alignItems: "flex-start",
              flexWrap: "wrap",
            }}
          >
            {hostProfile.photos[0]?.url && (
              <img
                src={`${API}${hostProfile.photos[0].url}`}
                alt={hostProfile.name}
                width={100}
                height={100}
                style={{
                  objectFit: "cover",
                  borderRadius: 16,
                }}
              />
            )}

            <div>
              <h3>{hostProfile.name}</h3>

              <p>
                {hostProfile.city}, {hostProfile.country}
              </p>

              {hostProfile.profession && <p>{hostProfile.profession}</p>}

              {hostProfile.bio && <p>{hostProfile.bio}</p>}
            </div>
          </div>
        ) : (
          <p>BRULYS member</p>
        )}

        <hr />

        {activity.requestStatus === "PENDING" && (
          <button type="button" disabled>
            Request Sent ✓
          </button>
        )}

        {activity.requestStatus === "ACCEPTED" && (
          <button type="button" disabled>
            You're Joining ✓
          </button>
        )}

        {activity.requestStatus === "DECLINED" && (
          <button type="button" disabled>
            Request Declined
          </button>
        )}

        {!activity.requestStatus &&
          activity.availableSpots > 0 &&
          activity.status === "OPEN" && (
            <button
              type="button"
              onClick={() => void handleJoin()}
              disabled={joining}
            >
              {joining ? "Sending Request..." : "Request to Join"}
            </button>
          )}

        {activity.availableSpots <= 0 && (
          <p>This activity is currently full.</p>
        )}

        {message && (
          <p role="status" aria-live="polite">
            {message}
          </p>
        )}
      </section>
    </main>
  );
}
