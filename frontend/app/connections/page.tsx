"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import SafetyActions from "../components/SafetyActions";
import Link from "next/dist/client/link";

const API =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5000";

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

type Connection = {
  id: string;
  connectedAt: string;
  user: {
    id: string;
    age: number;
    profile: Profile | null;
  };
};

function getPhotoUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  return `${API}${url.startsWith("/") ? "" : "/"}${url}`;
}

export default function ConnectionsPage() {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removingId, setRemovingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadConnections() {
      try {
        const response = await fetch(`${API}/api/connections`, {
          credentials: "include",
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

        if (!cancelled) {
          setConnections(result.connections || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load connections.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadConnections();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleRemoveConnection(connection: Connection) {
    const confirmed = window.confirm(
      "Remove this person from your connections?",
    );

    if (!confirmed) {
      return;
    }

    setRemovingId(connection.id);
    setError("");

    try {
      const response = await fetch(
        `${API}/api/connections/${encodeURIComponent(connection.id)}`,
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
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to remove connection",
      );
    } finally {
      setRemovingId(null);
    }
  }

  function getPhotoUrl(url: string) {
    if (/^https?:\/\//i.test(url)) {
      return url;
    }

    return `${API}${url.startsWith("/") ? "" : "/"}${url}`;
  }

  return (
    <main
      style={{
        maxWidth: 1100,
        margin: "0 auto",
        padding: "32px 20px",
        color: "#202124",
      }}
    >
      <div style={{ marginBottom: 28 }}>
        <a href="/explore" style={{ color: "#6d28d9" }}>
          ← Back to Explore
        </a>

        <h1 style={{ fontSize: 32, margin: "18px 0 8px" }}>Your Connections</h1>

        <p style={{ color: "#666", margin: 0 }}>
          Meet the people you have connected with through Brulys.
        </p>

        {!loading && !error && (
          <p style={{ marginTop: 12 }}>
            {connections.length}{" "}
            {connections.length === 1 ? "connection" : "connections"}
          </p>
        )}
      </div>

      {loading && <p>Loading your connections...</p>}

      {error && (
        <div>
          <p style={{ color: "#b42318" }}>{error}</p>
          <a href="/login" style={{ color: "#6d28d9" }}>
            Go to login
          </a>
        </div>
      )}

      {!loading && !error && connections.length === 0 && (
        <section
          style={{
            textAlign: "center",
            padding: "55px 20px",
            border: "1px solid #e5e7eb",
            borderRadius: 16,
          }}
        >
          <h2 style={{ fontSize: 23 }}>Your story starts here</h2>
          <p style={{ color: "#666", lineHeight: 1.6 }}>
            You haven&apos;t made any connections yet. When a host accepts your
            join request, or you accept someone&apos;s request to your activity,
            you&apos;ll find each other here.
          </p>
          <a
            href="/explore"
            style={{
              display: "inline-block",
              marginTop: 12,
              padding: "12px 20px",
              borderRadius: 8,
              background: "#6d28d9",
              color: "white",
              textDecoration: "none",
            }}
          >
            Explore activities
          </a>
        </section>
      )}

      {!loading && !error && connections.length > 0 && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: 22,
          }}
        >
          {connections.map((connection) => {
            const person = connection.user;
            const profile = person.profile;

            const photo =
              profile?.photos.find((item) => item.isPrimary) ||
              profile?.photos[0];

            return (
              <article
                key={connection.id}
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: 16,
                  overflow: "hidden",
                  background: "white",
                }}
              >
                <SafetyActions
                  userId={connection.user.id}
                  onBlocked={() => {
                    setConnections((current) =>
                      current.filter((item) => item.id !== connection.id),
                    );
                  }}
                />
                {photo ? (
                  <Image
                    src={getPhotoUrl(photo.url)}
                    alt={profile?.name || "Connected person"}
                    width={600}
                    height={260}
                    sizes="(max-width: 640px) 100vw, 50vw"
                    style={{
                      width: "100%",
                      height: 260,
                      objectFit: "cover",
                      display: "block",
                    }}
                  />
                ) : (
                  <div
                    style={{
                      height: 160,
                      display: "grid",
                      placeItems: "center",
                      background: "#f3f0ff",
                      color: "#6d28d9",
                      fontSize: 48,
                    }}
                  >
                    {profile?.name?.charAt(0)?.toUpperCase() || "?"}
                  </div>
                )}

                <div style={{ padding: 20 }}>
                  <h2 style={{ fontSize: 23, margin: "0 0 8px" }}>
                    {profile?.name || "Brulys member"}
                    {typeof person.age === "number" && `, ${person.age}`}
                  </h2>

                  {(profile?.city || profile?.country) && (
                    <p style={{ color: "#666", margin: "0 0 14px" }}>
                      {[profile.city, profile.country]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  )}

                  {profile?.bio && (
                    <p style={{ lineHeight: 1.6 }}>{profile.bio}</p>
                  )}

                  {profile?.profession && (
                    <p>
                      <strong>Profession:</strong> {profile.profession}
                    </p>
                  )}

                  {profile?.university && (
                    <p>
                      <strong>University:</strong> {profile.university}
                    </p>
                  )}

                  {profile?.company && (
                    <p>
                      <strong>Company:</strong> {profile.company}
                    </p>
                  )}

                  {(profile?.interests?.length ?? 0) > 0 && (
                    <div style={{ marginTop: 16 }}>
                      <strong>Interests</strong>
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: 7,
                          marginTop: 8,
                        }}
                      >
                        {profile?.interests?.map((interest) => (
                          <span
                            key={interest}
                            style={{
                              background: "#f3f0ff",
                              color: "#5b21b6",
                              padding: "6px 10px",
                              borderRadius: 20,
                              fontSize: 13,
                            }}
                          >
                            {interest}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {(profile?.languages?.length ?? 0) > 0 && (
                    <p style={{ marginTop: 16 }}>
                      <strong>Languages:</strong>{" "}
                      {profile?.languages?.join(", ") ?? ""}
                    </p>
                  )}

                  {(profile?.lookingFor?.length ?? 0) > 0 && (
                    <p>
                      <strong>Looking for:</strong>{" "}
                      {profile?.lookingFor?.join(", ") ?? ""}
                    </p>
                  )}

                  {(profile?.questions?.length ?? 0) > 0 && (
                    <div style={{ marginTop: 18 }}>
                      <strong>Getting to know them</strong>
                      {profile?.questions?.map((item, index) => (
                        <div key={`${item.question}-${index}`}>
                          <p style={{ marginBottom: 4, fontWeight: 600 }}>
                            {item.question}
                          </p>
                          <p style={{ marginTop: 0, color: "#555" }}>
                            {item.answer}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <p
                    style={{
                      marginTop: 22,
                      paddingTop: 14,
                      borderTop: "1px solid #eee",
                      fontSize: 12,
                      color: "#777",
                    }}
                  >
                    Connected on{" "}
                    {new Date(connection.connectedAt).toLocaleDateString()}
                  </p>

                  <button
                    type="button"
                    onClick={() => void handleRemoveConnection(connection)}
                    disabled={removingId === connection.id}
                    style={{
                      marginTop: 14,
                      padding: "10px 14px",
                      border: "1px solid #dc2626",
                      borderRadius: 8,
                      background: "white",
                      color: "#dc2626",
                      cursor: removingId === connection.id ? "wait" : "pointer",
                    }}
                  >
                    {removingId === connection.id
                      ? "Removing..."
                      : "Remove Connection"}
                  </button>

                  <Link
                    href={`/chat/${encodeURIComponent(connection.id)}`}
                    style={{
                      display: "inline-block",
                      marginTop: 14,
                      marginRight: 10,
                      padding: "10px 16px",
                      borderRadius: 8,
                      background: "#6d28d9",
                      color: "#ffffff",
                      textDecoration: "none",
                      fontWeight: 600,
                    }}
                  >
                    Chat
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
