"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { API_URL } from "../lib/api";

type NotificationPreferences = {
  enabled: boolean;
  activityNotifications: boolean;
  messageNotifications: boolean;
};

type AuthUser = {
  id: string;
  email: string;
  status: string;
};

const defaultPreferences: NotificationPreferences = {
  enabled: false,
  activityNotifications: true,
  messageNotifications: true,
};

const notificationOptions = [
  {
    key: "enabled",
    title: "All notifications",
    description: "Master switch for in-app activity and message alerts.",
  },
  {
    key: "activityNotifications",
    title: "Activity updates",
    description: "New join requests, approvals, declines, and cancellations.",
  },
  {
    key: "messageNotifications",
    title: "Chat messages",
    description: "Alerts when a connection sends you a new message.",
  },
] as const;

function ToggleSwitch({
  id,
  checked,
  disabled,
  label,
  onToggle,
}: {
  readonly id: string;
  readonly checked: boolean;
  readonly disabled: boolean;
  readonly label: string;
  readonly onToggle: () => void;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
      style={{
        position: "relative",
        width: 48,
        height: 28,
        borderRadius: 999,
        border: 0,
        padding: 3,
        background: checked ? "#263f32" : "#cbd5ce",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.55 : 1,
        transition: "background 160ms ease",
        flexShrink: 0,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          display: "block",
          width: 22,
          height: 22,
          borderRadius: "50%",
          background: "#ffffff",
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.2)",
          transform: checked ? "translateX(20px)" : "translateX(0)",
          transition: "transform 160ms ease",
        }}
      />
    </button>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [locationEnabled, setLocationEnabled] = useState(false);
  const [preferences, setPreferences] =
    useState<NotificationPreferences>(defaultPreferences);

  const [loading, setLoading] = useState(true);
  const [savingLocation, setSavingLocation] = useState(false);
  const [savingPreferences, setSavingPreferences] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadSettings() {
      try {
        const [meResponse, locationResponse, notificationResponse] =
          await Promise.all([
            fetch(`${API_URL}/api/auth/me`, {
              credentials: "include",
              cache: "no-store",
            }),
            fetch(`${API_URL}/api/profile/location`, {
              credentials: "include",
              cache: "no-store",
            }),
            fetch(`${API_URL}/api/profile/notifications`, {
              credentials: "include",
              cache: "no-store",
            }),
          ]);

        const meData = await meResponse.json();
        const locationData = await locationResponse.json();
        const notificationData = await notificationResponse.json();

        if (!meResponse.ok) {
          throw new Error(
            meData.message || "Please log in to view your settings.",
          );
        }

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
          setAuthUser(meData.user ?? null);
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
        const response = await fetch(`${API_URL}/api/profile/location`, {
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
        setMessage("Nearby location sharing turned off.");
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

        const response = await fetch(`${API_URL}/api/profile/location`, {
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
        setMessage("Nearby location sharing turned on.");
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
      const response = await fetch(`${API_URL}/api/profile/notifications`, {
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

      setMessage("Notification preferences updated.");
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

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch(`${API_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // Redirect even if session already expired.
    } finally {
      setLoggingOut(false);
      router.push("/login");
    }
  }

  return (
    <div
      style={{
        minHeight: "calc(100vh - 60px)",
        background: "#f6f8f5",
        color: "#1e2923",
        padding: "28px 18px 64px",
      }}
    >
      <main style={{ maxWidth: 760, margin: "0 auto", display: "grid", gap: 18 }}>
        <header>
          <span
            style={{
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: "0.1em",
              color: "#39786b",
            }}
          >
            PREFERENCES
          </span>
          <h1 style={{ margin: "4px 0 6px", fontSize: 30 }}>Settings</h1>
          <p style={{ margin: 0, color: "#5b6860", fontSize: 15 }}>
            Manage your account, location privacy, notifications, and safety.
          </p>
        </header>

        {loading && (
          <section style={cardStyle}>
            <p style={{ margin: 0, color: "#5b6860" }}>
              Loading your settings...
            </p>
          </section>
        )}

        {!loading && error && (
          <div
            role="alert"
            style={{
              padding: "12px 16px",
              borderRadius: 12,
              border: "1px solid #fecaca",
              background: "#fef2f2",
              color: "#b91c1c",
              fontSize: 14,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <span>{error}</span>
            {error.toLowerCase().includes("authentication") ||
            error.toLowerCase().includes("log in") ? (
              <Link
                href="/login"
                style={{ color: "#b91c1c", fontWeight: 700 }}
              >
                Log in →
              </Link>
            ) : null}
          </div>
        )}

        {!loading && message && (
          <div
            role="status"
            aria-live="polite"
            style={{
              padding: "12px 16px",
              borderRadius: 12,
              border: "1px solid #cfe0cb",
              background: "#edf2e8",
              color: "#263f32",
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            {message}
          </div>
        )}

        {!loading && authUser && (
          <>
            {/* 1. Account */}
            <section style={cardStyle}>
              <h2 style={cardTitleStyle}>Account</h2>
              <div style={rowStyle}>
                <div>
                  <div style={rowTitleStyle}>{authUser.email}</div>
                  <div style={rowDescStyle}>
                    Status:{" "}
                    <span
                      style={{
                        display: "inline-block",
                        padding: "2px 8px",
                        borderRadius: 999,
                        background: "#edf2e8",
                        color: "#263f32",
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    >
                      {authUser.status === "ACTIVE"
                        ? "Verified"
                        : authUser.status}
                    </span>
                  </div>
                </div>
                <Link href="/profile" style={actionLinkStyle}>
                  View Profile →
                </Link>
              </div>
            </section>

            {/* 2. Location & Privacy */}
            <section style={cardStyle}>
              <h2 style={cardTitleStyle}>Location & Privacy</h2>
              <div style={rowStyle}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <label htmlFor="location-switch" style={rowTitleStyle}>
                    Nearby location sharing
                  </label>
                  <p style={rowDescStyle}>
                    Save your device location so BRULYS can show nearby
                    activities around you.
                  </p>
                </div>

                <ToggleSwitch
                  id="location-switch"
                  checked={locationEnabled}
                  disabled={savingLocation || savingPreferences}
                  label="Toggle nearby location sharing"
                  onToggle={() => void toggleLocation()}
                />
              </div>
            </section>

            {/* 3. Notifications */}
            <section style={cardStyle}>
              <h2 style={cardTitleStyle}>Notifications</h2>
              <div style={{ display: "grid", gap: 4 }}>
                {notificationOptions.map((item, idx) => {
                  const isSubToggle = item.key !== "enabled";
                  const subDisabled = isSubToggle && !preferences.enabled;

                  return (
                    <div
                      key={item.key}
                      style={{
                        ...rowStyle,
                        paddingTop: idx === 0 ? 4 : 14,
                        paddingBottom:
                          idx === notificationOptions.length - 1 ? 4 : 14,
                        borderTop: idx === 0 ? "none" : "1px solid #eef2ec",
                        opacity: subDisabled ? 0.55 : 1,
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 200 }}>
                        <label
                          htmlFor={`notif-${item.key}`}
                          style={rowTitleStyle}
                        >
                          {item.title}
                        </label>
                        <p style={rowDescStyle}>{item.description}</p>
                      </div>

                      <ToggleSwitch
                        id={`notif-${item.key}`}
                        checked={preferences[item.key]}
                        disabled={
                          savingPreferences || savingLocation || subDisabled
                        }
                        label={item.title}
                        onToggle={() =>
                          void savePreference(item.key, !preferences[item.key])
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 4. Safety & Connections */}
            <section style={cardStyle}>
              <h2 style={cardTitleStyle}>Safety & Connections</h2>
              <div style={{ display: "grid", gap: 10 }}>
                <Link href="/connections" style={navRowStyle}>
                  <div>
                    <div style={rowTitleStyle}>
                      Connections & Request History
                    </div>
                    <div style={rowDescStyle}>
                      View connected people, activity history, and join
                      requests.
                    </div>
                  </div>
                  <span style={chevronStyle} aria-hidden="true">
                    →
                  </span>
                </Link>

                <Link href="/blocked-users" style={navRowStyle}>
                  <div>
                    <div style={rowTitleStyle}>Blocked Users</div>
                    <div style={rowDescStyle}>
                      Review or unblock people you&apos;ve blocked.
                    </div>
                  </div>
                  <span style={chevronStyle} aria-hidden="true">
                    →
                  </span>
                </Link>
              </div>
            </section>

            {/* 5. Session */}
            <section style={cardStyle}>
              <h2 style={cardTitleStyle}>Session</h2>
              <div style={rowStyle}>
                <div>
                  <div style={rowTitleStyle}>Sign out</div>
                  <p style={rowDescStyle}>
                    Log out of your BRULYS account on this browser.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  disabled={loggingOut}
                  style={{
                    padding: "9px 16px",
                    borderRadius: 10,
                    border: "1px solid #fecaca",
                    background: "#ffffff",
                    color: "#b91c1c",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: loggingOut ? "wait" : "pointer",
                  }}
                >
                  {loggingOut ? "Logging out..." : "Log out"}
                </button>
              </div>
            </section>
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
  padding: "20px 22px",
};

const cardTitleStyle: React.CSSProperties = {
  margin: "0 0 14px",
  fontSize: 16,
  fontWeight: 700,
  color: "#1e2923",
};

const rowStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 16,
  flexWrap: "wrap",
};

const rowTitleStyle: React.CSSProperties = {
  display: "block",
  fontSize: 14,
  fontWeight: 600,
  color: "#1e2923",
};

const rowDescStyle: React.CSSProperties = {
  margin: "4px 0 0",
  fontSize: 13,
  color: "#5b6860",
  lineHeight: 1.5,
};

const actionLinkStyle: React.CSSProperties = {
  padding: "8px 13px",
  borderRadius: 10,
  background: "#edf2e8",
  color: "#263f32",
  fontSize: 13,
  fontWeight: 700,
  textDecoration: "none",
};

const navRowStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 14,
  padding: "13px 14px",
  borderRadius: 12,
  border: "1px solid #e6ece3",
  background: "#fafbf9",
  textDecoration: "none",
};

const chevronStyle: React.CSSProperties = {
  color: "#39786b",
  fontWeight: 700,
  fontSize: 16,
};
