"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const API =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ||
  "http://localhost:5000";

type NotificationPreferences = {
  enabled: boolean;
  activityNotifications: boolean;
  messageNotifications: boolean;
};

const defaultPreferences: NotificationPreferences = {
  enabled: false,
  activityNotifications: true,
  messageNotifications: true,
};

const notificationOptions = [
  {
    key: "enabled",
    title: "Enable notifications",
    description: "Master notification preference.",
  },
  {
    key: "activityNotifications",
    title: "Activity notifications",
    description: "Updates related to activities and join requests.",
  },
  {
    key: "messageNotifications",
    title: "Message notifications",
    description: "Preferences for message-related alerts.",
  },
] as const;

export default function SettingsPage() {
  const [locationEnabled, setLocationEnabled] = useState(false);
  const [preferences, setPreferences] =
    useState<NotificationPreferences>(defaultPreferences);

  const [loading, setLoading] = useState(true);
  const [savingLocation, setSavingLocation] = useState(false);
  const [savingPreferences, setSavingPreferences] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  let locationButtonText = "Enable Location";

  if (savingLocation) {
    locationButtonText = "Saving...";
  } else if (locationEnabled) {
    locationButtonText = "Disable Location";
  }

  const locationButtonStyle = {
    padding: "10px 16px",
    border: "1px solid #d1d5db",
    borderRadius: 9,
    background: locationEnabled ? "white" : "#6d28d9",
    color: locationEnabled ? "#333" : "white",
    cursor: "pointer",
  } as const;

  useEffect(() => {
    let cancelled = false;

    async function loadSettings() {
      try {
        const [locationResponse, notificationResponse] = await Promise.all([
          fetch(`${API}/api/profile/location`, {
            credentials: "include",
            cache: "no-store",
          }),
          fetch(`${API}/api/profile/notifications`, {
            credentials: "include",
            cache: "no-store",
          }),
        ]);

        const locationData = await locationResponse.json();
        const notificationData = await notificationResponse.json();

        if (!locationResponse.ok) {
          throw new Error(
            locationData.message || "Unable to load location settings",
          );
        }

        if (!notificationResponse.ok) {
          throw new Error(
            notificationData.message ||
              "Unable to load notification settings",
          );
        }

        if (!cancelled) {
          setLocationEnabled(locationData.enabled === true);
          setPreferences({
            ...defaultPreferences,
            ...notificationData.preferences,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load your settings",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadSettings();

    return () => {
      cancelled = true;
    };
  }, []);

  async function toggleLocation() {
    setSavingLocation(true);
    setError("");
    setMessage("");

    try {
      if (locationEnabled) {
        const response = await fetch(`${API}/api/profile/location`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ enabled: false }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to disable location");
        }

        setLocationEnabled(false);
        setMessage(
          "Location sharing disabled. Previously stored coordinates remain saved but disabled.",
        );
      } else {
        if (!navigator.geolocation) {
          throw new Error(
            "Your browser does not support location access.",
          );
        }

        const position = await new Promise<GeolocationPosition>(
          (resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: false,
              timeout: 15000,
              maximumAge: 60000,
            });
          },
        );

        const response = await fetch(`${API}/api/profile/location`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            enabled: true,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to enable location");
        }

        setLocationEnabled(true);
        setMessage("Nearby location enabled successfully.");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update location settings",
      );
    } finally {
      setSavingLocation(false);
    }
  }

  async function savePreference(
    field: keyof NotificationPreferences,
    value: boolean,
  ) {
    const previous = preferences;
    const next = { ...preferences, [field]: value };

    setPreferences(next);
    setSavingPreferences(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API}/api/profile/notifications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(next),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to save notification preferences",
        );
      }

      setPreferences({
        ...defaultPreferences,
        ...data.preferences,
      });

      setMessage("Notification preferences saved.");
    } catch (err) {
      setPreferences(previous);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save notification preferences",
      );
    } finally {
      setSavingPreferences(false);
    }
  }

  return (
    <main
      style={{
        maxWidth: 850,
        margin: "0 auto",
        width: "100%",
        padding: "32px 20px 60px",
        color: "#202124",
      }}
    >
      <Link href="/explore">← Back to Explore</Link>

      <h1 style={{ fontSize: 32, marginTop: 24, marginBottom: 8 }}>
        Settings
      </h1>

      <p style={{ color: "#666", lineHeight: 1.6 }}>
        Manage your location, notifications, and safety preferences.
      </p>

      {loading && <p>Loading your settings...</p>}

      {!loading && (
        <>
          {error && (
            <p
              role="alert"
              style={{
                background: "#fff1f1",
                color: "#a32121",
                padding: 12,
                borderRadius: 10,
              }}
            >
              {error}
              {error === "Authentication required" && (
                <>
                  {" "}
                  <Link href="/login">Please log in.</Link>
                </>
              )}
            </p>
          )}

          {message && (
            <p
              role="status"
              aria-live="polite"
              style={{
                background: "#f0fdf4",
                color: "#166534",
                padding: 12,
                borderRadius: 10,
              }}
            >
              {message}
            </p>
          )}

          <section
            style={{
              marginTop: 24,
              padding: 22,
              border: "1px solid #e5e7eb",
              borderRadius: 16,
              background: "white",
            }}
          >
            <h2 style={{ marginTop: 0 }}>Location and privacy</h2>

            <p style={{ color: "#666", lineHeight: 1.6 }}>
              Allow Brulys to save your device location for nearby activity
              features. Your browser will ask for permission when you enable it.
            </p>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 16,
                flexWrap: "wrap",
              }}
            >
              <div>
                <strong>
                  {locationEnabled ? "Location enabled" : "Location disabled"}
                </strong>

                <p style={{ marginBottom: 0, color: "#666" }}>
                  {locationEnabled
                    ? "Your saved location is enabled."
                    : "Your saved location is not enabled for nearby features."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => void toggleLocation()}
                disabled={savingLocation || savingPreferences}
                style={locationButtonStyle}
              >
                {locationButtonText}
              </button>
            </div>

            <p style={{ fontSize: 13, color: "#777", marginBottom: 0 }}>
              Disabling location turns off its enabled flag. It does not
              currently delete previously stored coordinates.
            </p>
          </section>

          <section
            style={{
              marginTop: 20,
              padding: 22,
              border: "1px solid #e5e7eb",
              borderRadius: 16,
              background: "white",
            }}
          >
            <h2 style={{ marginTop: 0 }}>Notifications</h2>

            <p style={{ color: "#666", lineHeight: 1.6 }}>
              Control your notification preferences.
            </p>

            {notificationOptions.map((item) => {
              const checkboxId = `notification-${item.key}`;

              return (
                <div
                  key={item.key}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 16,
                    padding: "16px 0",
                    borderTop: "1px solid #eee",
                  }}
                >
                  <label
                    htmlFor={checkboxId}
                    style={{
                      display: "block",
                      cursor: savingPreferences ? "wait" : "pointer",
                    }}
                  >
                    <strong>{item.title}</strong>

                    <span
                      style={{
                        display: "block",
                        marginTop: 5,
                        color: "#666",
                        fontSize: 14,
                      }}
                    >
                      {item.description}
                    </span>
                  </label>

                  <input
                    id={checkboxId}
                    type="checkbox"
                    checked={preferences[item.key]}
                    disabled={savingPreferences || savingLocation}
                    onChange={(event) =>
                      void savePreference(item.key, event.target.checked)
                    }
                    style={{
                      width: 19,
                      height: 19,
                      accentColor: "#6d28d9",
                    }}
                  />
                </div>
              );
            })}

            <p style={{ color: "#777", fontSize: 13, marginBottom: 0 }}>
              These controls save your preferences. We still need to apply
              them consistently to notification creation and any future
              delivery channels.
            </p>
          </section>

          <section
            style={{
              marginTop: 20,
              padding: 22,
              border: "1px solid #e5e7eb",
              borderRadius: 16,
              background: "white",
            }}
          >
            <h2 style={{ marginTop: 0 }}>Safety and account</h2>

            <div style={{ display: "grid", gap: 14 }}>
              <div>
                <strong>Blocked users</strong>

                <p style={{ color: "#666", margin: "5px 0 8px" }}>
                  View and unblock people you have blocked.
                </p>

                <Link href="/blocked-users">Manage blocked users →</Link>
              </div>

              <hr style={{ border: 0, borderTop: "1px solid #eee" }} />

              <div>
                <strong>Connections</strong>

                <p style={{ color: "#666", margin: "5px 0 8px" }}>
                  Manage the people you are connected with.
                </p>

                <Link href="/connections">Manage connections →</Link>
              </div>

              <hr style={{ border: 0, borderTop: "1px solid #eee" }} />

              <div>
                <strong>Profile</strong>

                <p style={{ color: "#666", margin: "5px 0 8px" }}>
                  Review or update your profile information.
                </p>

                <Link href="/profile">Edit profile →</Link>
              </div>
            </div>
          </section>
        </>
      )}
    </main>
  );
}