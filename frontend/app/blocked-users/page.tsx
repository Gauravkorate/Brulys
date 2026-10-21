"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

const API =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5000";

type BlockedEntry = {
  id: string;
  createdAt: string;
  blocked: {
    id: string;
    profile: {
      name: string;
      photos: {
        url: string;
      }[];
    } | null;
  };
};

function getPhotoUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  return `${API}${url.startsWith("/") ? "" : "/"}${url}`;
}

export default function BlockedUsersPage() {
  const [users, setUsers] = useState<BlockedEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [unblockingId, setUnblockingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadBlockedUsers() {
      try {
        const response = await fetch(`${API}/api/safety/blocks`, {
          credentials: "include",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load blocked users");
        }

        if (!cancelled) {
          setUsers(Array.isArray(data.users) ? data.users : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load blocked users",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadBlockedUsers();

    return () => {
      cancelled = true;
    };
  }, []);

  function getPhotoUrl(url: string) {
    if (/^https?:\/\//i.test(url)) {
      return url;
    }

    return `${API}${url.startsWith("/") ? "" : "/"}${url}`;
  }

  async function handleUnblock(userId: string) {
    const confirmed = window.confirm(
      "Unblock this person? They may be able to interact with you again, subject to other Brulys restrictions.",
    );

    if (!confirmed) {
      return;
    }

    setUnblockingId(userId);
    setError("");

    try {
      const response = await fetch(
        `${API}/api/safety/blocks/${encodeURIComponent(userId)}`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to unblock this user");
      }

      setUsers((current) =>
        current.filter((entry) => entry.blocked.id !== userId),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to unblock this user",
      );
    } finally {
      setUnblockingId(null);
    }
  }

  return (
    <main
      style={{
        maxWidth: 850,
        margin: "0 auto",
        padding: "30px 20px 60px",
        color: "#202124",
      }}
    >
      <Link href="/connections">← Back to Connections</Link>

      <h1 style={{ marginTop: 24 }}>Blocked Users</h1>
      <p style={{ color: "#666", lineHeight: 1.6 }}>
        Manage the people you&apos;ve blocked on Brulys.
      </p>

      {error && (
        <p
          role="alert"
          style={{ color: "#b91c1c", background: "#fff1f1", padding: 12 }}
        >
          {error}
        </p>
      )}

      {loading && <p>Loading blocked users...</p>}

      {!loading && !error && users.length === 0 && (
        <section
          style={{
            marginTop: 20,
            padding: 30,
            border: "1px solid #e5e7eb",
            borderRadius: 14,
            textAlign: "center",
          }}
        >
          <h2>No blocked users</h2>
          <p style={{ color: "#666" }}>People you block will appear here.</p>
        </section>
      )}

      {!loading && users.length > 0 && (
        <div style={{ display: "grid", gap: 14, marginTop: 24 }}>
          {users.map((entry) => {
            const person = entry.blocked;
            const photo = person.profile?.photos[0];

            return (
              <article
                key={entry.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  flexWrap: "wrap",
                  padding: 16,
                  border: "1px solid #e5e7eb",
                  borderRadius: 14,
                }}
              >
                {photo ? (
                  <Image
                    src={getPhotoUrl(photo.url)}
                    alt={person.profile?.name || "Blocked user"}
                    width={64}
                    height={64}
                    sizes="64px"
                    style={{ objectFit: "cover", borderRadius: 12 }}
                  />
                ) : (
                  <div
                    style={{
                      width: 64,
                      height: 64,
                      display: "grid",
                      placeItems: "center",
                      borderRadius: 12,
                      background: "#f3f0ff",
                      color: "#6d28d9",
                      fontSize: 24,
                    }}
                  >
                    {person.profile?.name?.charAt(0) || "?"}
                  </div>
                )}

                <div style={{ flex: 1, minWidth: 150 }}>
                  <strong>{person.profile?.name || "Brulys member"}</strong>
                  <p style={{ color: "#666", fontSize: 13, marginBottom: 0 }}>
                    Blocked on {new Date(entry.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleUnblock(person.id)}
                  disabled={unblockingId === person.id}
                  style={{
                    padding: "10px 14px",
                    borderRadius: 8,
                    border: "1px solid #d1d5db",
                    background: "white",
                    cursor: "pointer",
                  }}
                >
                  {unblockingId === person.id ? "Unblocking..." : "Unblock"}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
