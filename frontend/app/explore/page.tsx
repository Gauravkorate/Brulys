"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useRouter } from "next/navigation";

import type { Coordinates, NearbyActivity } from "./types";

import type { ExploreMapProps } from "./ExploreMap";

const ExploreMap = dynamic<ExploreMapProps>(() => import("./ExploreMap"), {
  ssr: false,
  loading: () => <div className="map-loading">Loading interactive map...</div>,
});

const API = "http://localhost:5000";

const radii = [5, 10, 25, 50, 100];

export default function ExplorePage() {
  const router = useRouter();
  const [location, setLocation] = useState<Coordinates | null>(null);
  const [categories, setCategories] = useState<string[]>(["All"]);
  const [activities, setActivities] = useState<NearbyActivity[]>([]);

  //const [category, setCategory] = useState("All");
  const [radiusKm, setRadiusKm] = useState(25);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const visibleActivities =
    category === "All"
      ? activities
      : activities.filter((activity) => activity.category === category);

  const selectedActivity =
    visibleActivities.find((item) => item.id === selectedId) ?? null;
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [requestedIds, setRequestedIds] = useState<string[]>([]);
  const [joinMessage, setJoinMessage] = useState<{
    activityId: string;
    text: string;
  } | null>(null);

  async function handleJoin(activityId: string) {
    if (requestedIds.includes(activityId)) {
      return;
    }

    setJoiningId(activityId);
    setJoinMessage(null);

    try {
      const response = await fetch(
        `${API}/api/activities/${encodeURIComponent(activityId)}/join`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            message: "",
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to request to join.");
      }

      setRequestedIds((previous) => [...previous, activityId]);

      setJoinMessage({
        activityId,
        text: "Your join request has been sent!",
      });
    } catch (error) {
      setJoinMessage({
        activityId,
        text:
          error instanceof Error
            ? error.message
            : "Unable to send your request.",
      });
    } finally {
      setJoiningId(null);
    }
  }

  async function fetchActivities(coords: Coordinates, radius: number) {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        latitude: String(coords.latitude),
        longitude: String(coords.longitude),
        radiusKm: String(radius),
      });

      const response = await fetch(
        `${API}/api/activities/nearby?${params.toString()}`,
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load nearby activities");
      }

      const fetchedActivities = Array.isArray(data.activities)
        ? data.activities
        : [];

      setActivities(fetchedActivities);

      const dynamicCategories = Array.from(
        new Set(
          fetchedActivities
            .map((activity) => activity.category?.trim())
            .filter((value): value is string => Boolean(value)),
        ),
      );

      setCategories(["All", ...dynamicCategories]);

      setSelectedId(null);
      setNotice(
        data.activities?.length
          ? `${data.activities.length} nearby activities found`
          : "No activities found in this area. Try a larger radius.",
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load activities",
      );
    } finally {
      setLoading(false);
    }
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setError("Location is not supported by this browser.");
      return;
    }

    setLocating(true);
    setError("");
    setNotice("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };

        setLocation(coords);
        setLocating(false);

        void fetchActivities(coords, category, radiusKm);
      },
      (geoError) => {
        setLocating(false);

        if (geoError.code === geoError.PERMISSION_DENIED) {
          setError(
            "Location access denied. Enable it in your browser settings.",
          );
        } else if (geoError.code === geoError.TIMEOUT) {
          setError("Location timed out. Please try again.");
        } else {
          setError("Unable to detect your current location.");
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 15000,
        maximumAge: 300000,
      },
    );
  }

  function changeCategory(value: string) {
    setCategory(value);
    setSelectedId(null);

    if (location) {
      void fetchActivities(location, value, radiusKm);
    }
  }

  function changeRadius(value: number) {
    setRadiusKm(value);
    setSelectedId(null);

    if (location) {
      void fetchActivities(location, category, value);
    }
  }

  const mapCenter: [number, number] = location
    ? [location.latitude, location.longitude]
    : [20, 0];

  const mapZoom = location ? 13 : 2;

  return (
    <main className="explore-page">
      <style jsx>{`
        .explore-page {
          min-height: 100vh;
          background: #f5f7f5;
          color: #17211b;
          padding: 32px 20px 60px;
        }

        .explore-container {
          max-width: 1250px;
          margin: 0 auto;
        }

        .explore-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 18px;
          flex-wrap: wrap;
          margin-bottom: 24px;
        }

        .brand {
          font-size: 25px;
          font-weight: 800;
          letter-spacing: -1px;
        }

        .muted {
          color: #647067;
        }

        .location-button {
          border: 0;
          border-radius: 999px;
          background: #0f766e;
          color: white;
          padding: 12px 19px;
          font-weight: 700;
          cursor: pointer;
        }

        .section-heading {
          font-size: 21px;
          font-weight: 750;
          margin: 0 0 8px;
        }

        .filter-row {
          display: flex;
          overflow-x: auto;
          gap: 8px;
          padding: 12px 0 16px;
        }

        .filter-button {
          flex: 0 0 auto;
          border: 1px solid #d9e0da;
          background: white;
          color: #3c4940;
          border-radius: 999px;
          padding: 9px 15px;
          cursor: pointer;
        }

        .filter-button.active {
          background: #115e59;
          border-color: #115e59;
          color: white;
        }

        .content-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.5fr) minmax(300px, 0.85fr);
          gap: 20px;
          align-items: start;
        }

        .panel {
          background: white;
          border: 1px solid #e3e9e4;
          border-radius: 20px;
          padding: 16px;
          box-shadow: 0 5px 20px rgba(20, 40, 25, 0.04);
          min-width: 0;
        }

        .map-loading {
          height: 460px;
          display: grid;
          place-items: center;
          background: #e8efeb;
          border-radius: 18px;
          color: #43534a;
        }

        .activity-list {
          display: grid;
          gap: 12px;
          max-height: 580px;
          overflow-y: auto;
          padding-right: 2px;
        }

        .activity-card {
          display: block;
          text-align: left;
          width: 100%;
          padding: 15px;
          border: 1px solid #e1e8e2;
          border-radius: 16px;
          background: white;
          color: #17211b;
          cursor: pointer;
        }

        .activity-card.selected {
          border: 2px solid #0f766e;
          background: #f0fdfa;
          padding: 14px;
        }

        .category-label {
          display: inline-block;
          padding: 5px 9px;
          border-radius: 999px;
          background: #e6f4f1;
          color: #11645e;
          font-size: 12px;
          font-weight: 700;
        }

        .activity-title {
          font-size: 16px;
          font-weight: 750;
          margin: 9px 0;
        }

        .activity-info {
          font-size: 13px;
          line-height: 1.7;
          color: #647067;
        }

        .empty {
          padding: 28px 12px;
          text-align: center;
          color: #647067;
          background: #f7f9f7;
          border-radius: 14px;
        }

        .error {
          margin: 12px 0;
          padding: 12px 14px;
          color: #9f2929;
          background: #fff0f0;
          border-radius: 12px;
        }

        .notice {
          margin: 12px 0;
          color: #42664f;
          font-size: 13px;
        }

        .radius-select {
          border: 1px solid #d9e0da;
          background: white;
          border-radius: 10px;
          padding: 9px;
          color: #17211b;
        }

        @media (max-width: 820px) {
          .content-grid {
            grid-template-columns: minmax(0, 1fr);
          }

          .explore-page {
            padding: 20px 12px 40px;
          }
        }

        @media (max-width: 480px) {
          .explore-header {
            align-items: stretch;
          }

          .location-button {
            width: 100%;
          }

          .panel {
            padding: 10px;
          }
        }
      `}</style>

      <div className="explore-container">
        <header className="explore-header">
          <div>
            <div className="brand">BRULYS</div>
            <h1 className="section-heading">Explore activities nearby</h1>
            <p className="muted">
              Find people, discover experiences and make plans together.
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              className="location-button"
              onClick={() => router.push("/host-dashboard")}
            >
              🏠 Host Dashboard
            </button>

            <button
              type="button"
              className="location-button"
              onClick={useMyLocation}
              disabled={locating || loading}
            >
              {locating ? "Finding your location..." : "📍 Use my location"}
            </button>
          </div>
        </header>

        <section className="panel" style={{ marginBottom: 18 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div>
              <div className="section-heading">Browse by category</div>
              <div className="muted" style={{ fontSize: 13 }}>
                Select an activity type to filter the map and cards.
              </div>
            </div>

            <label style={{ fontSize: 13 }}>
              Radius{" "}
              <select
                className="radius-select"
                value={radiusKm}
                onChange={(e) => changeRadius(Number(e.target.value))}
              >
                {radii.map((radius) => (
                  <option key={radius} value={radius}>
                    {radius} km
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="filter-row">
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                className={`filter-button ${category === item ? "active" : ""}`}
                aria-pressed={category === item}
                onClick={() => changeCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          {notice && !error && (
            <p className="notice" role="status">
              {notice}
            </p>
          )}
        </section>

        <div className="content-grid">
          <section className="panel">
            <div className="section-heading">Nearby activity map</div>
            <p className="muted" style={{ fontSize: 13 }}>
              Select a pin to see its activity. Map pins show approximate
              locations.
            </p>

            <ExploreMap
              activities={visibleActivities}
              center={mapCenter}
              zoom={mapZoom}
              selectedActivity={selectedActivity}
              onSelectActivity={setSelectedId}
            />

            {!location && (
              <p className="muted" style={{ fontSize: 13 }}>
                Enable location to center the map and load activities around
                you.
              </p>
            )}
          </section>

          <section className="panel">
            <div className="section-heading">Activities near you</div>

            <p className="muted" style={{ fontSize: 13 }}>
              {loading
                ? "Finding activities..."
                : `${visibleActivities.length} activities found`}
            </p>

            <div className="activity-list">
              {!loading && visibleActivities.length === 0 && (
                <div className="empty">
                  <div style={{ fontSize: 30 }}>🧭</div>
                  <strong>No activities to show yet</strong>
                  <p style={{ fontSize: 13 }}>
                    Enable location or increase your search radius.
                  </p>
                </div>
              )}

              {visibleActivities.map((activity) => (
                <div key={activity.id} style={{ display: "grid", gap: 8 }}>
                  <button
                    type="button"
                    className={`activity-card ${
                      selectedId === activity.id ? "selected" : ""
                    }`}
                    onClick={() => setSelectedId(activity.id)}
                  >
                    <span className="category-label">{activity.category}</span>

                    <div className="activity-title">{activity.title}</div>

                    <div className="activity-info">
                      <div>
                        📍 {activity.city}, {activity.country}
                      </div>

                      <div>
                        🕒 {new Date(activity.startsAt).toLocaleString()}
                      </div>

                      <div>👤 Hosted by {activity.hostName}</div>
                      <div>📏 {activity.distanceKm} km away</div>
                      <div>👥 Capacity: {activity.capacity}</div>
                    </div>

                    <div
                      style={{
                        marginTop: 12,
                        color: "#0f766e",
                        fontSize: 13,
                        fontWeight: 750,
                      }}
                    >
                      Show on map →
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleJoin(activity.id)}
                    disabled={
                      joiningId === activity.id ||
                      requestedIds.includes(activity.id)
                    }
                    style={{
                      border: 0,
                      borderRadius: 12,
                      padding: "12px 16px",
                      background: requestedIds.includes(activity.id)
                        ? "#647067"
                        : "#0f766e",
                      color: "white",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {joiningId === activity.id
                      ? "Sending Request..."
                      : requestedIds.includes(activity.id)
                        ? "Request Sent ✓"
                        : "Request to Join"}
                  </button>

                  {joinMessage?.activityId === activity.id && (
                    <p role="status" aria-live="polite">
                      {joinMessage.text}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
