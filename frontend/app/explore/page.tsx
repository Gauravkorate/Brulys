
"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useRouter } from "next/navigation";

import type { Coordinates, NearbyActivity } from "./types";
import type { ExploreMapProps } from "./ExploreMap";

const ExploreMap = dynamic<ExploreMapProps>(
  () => import("./ExploreMap"),
  {
    ssr: false,
    loading: () => (
      <div
        style={{
          minHeight: 440,
          display: "grid",
          placeItems: "center",
          borderRadius: 18,
          background: "#e7ebe2",
          color: "#536157",
        }}
      >
        Loading interactive map...
      </div>
    ),
  },
);

const API =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5000";

export default function ExplorePage() {
  const router = useRouter();

  const [location, setLocation] = useState<Coordinates | null>(null);
  const [radiusKm, setRadiusKm] = useState(25);
  const [activities, setActivities] = useState<NearbyActivity[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const selectedActivity =
    activities.find((activity) => activity.id === selectedId) ?? null;

  async function fetchActivities(
    coords: Coordinates,
    radius: number,
  ) {
    setLoading(true);
    setError("");
    setNotice("");
    setSelectedId(null);

    try {
      const params = new URLSearchParams({
        latitude: String(coords.latitude),
        longitude: String(coords.longitude),
        radiusKm: String(radius),
      });

      const response = await fetch(
        `${API}/api/activities/nearby?${params.toString()}`,
        {
          credentials: "include",
          cache: "no-store",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load nearby activities",
        );
      }

      const fetchedActivities: NearbyActivity[] =
        Array.isArray(data.activities) ? data.activities : [];

      setActivities(fetchedActivities);

      setNotice(
        fetchedActivities.length > 0
          ? `${fetchedActivities.length} activities found within ${radius} km. Select a map pin to explore.`
          : `No activities found within ${radius} km. Try increasing your radius.`,
      );
    } catch (err) {
      setActivities([]);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load activities",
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
    setSelectedId(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords: Coordinates = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };

        setLocation(coords);
        setLocating(false);

        void fetchActivities(coords, radiusKm);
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

  function applyRadius() {
    if (!location) {
      setError("Please select your location first.");
      return;
    }

    void fetchActivities(location, radiusKm);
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
          box-sizing: border-box;
          background: #f5f6f2;
          color: #26352b;
          padding: 32px 20px 48px;
        }

        .explore-container {
          width: 100%;
          max-width: 1400px;
          margin: 0 auto;
        }

        .explore-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          flex-wrap: wrap;
          margin-bottom: 24px;
        }

        .muted {
          color: #647067;
        }

        .header-actions {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }

        .location-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 0;
          border-radius: 999px;
          background: #34786f;
          color: white;
          padding: 12px 19px;
          font-weight: 700;
          cursor: pointer;
        }

        .location-button:disabled,
        .update-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .panel {
          box-sizing: border-box;
          width: 100%;
          min-width: 0;
          padding: 20px;
          background: white;
          border: 1px solid #e3e9e4;
          border-radius: 20px;
          box-shadow: 0 5px 20px rgba(20, 40, 25, 0.04);
        }

        .map-toolbar {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 24px;
          flex-wrap: wrap;
          margin-bottom: 18px;
        }

        .radius-control {
          width: 100%;
          max-width: 350px;
          display: grid;
          gap: 10px;
        }

        .radius-value {
          display: inline-block;
          min-width: 65px;
          padding: 6px 10px;
          box-sizing: border-box;
          border-radius: 8px;
          background: #e6eee4;
          color: #345548;
          text-align: center;
          font-size: 14px;
          font-weight: 800;
        }

        .radius-slider {
          width: 100%;
          accent-color: #34786f;
          cursor: pointer;
        }

        .radius-labels {
          display: flex;
          justify-content: space-between;
          color: #647067;
          font-size: 12px;
        }

        .update-button {
          width: 100%;
          padding: 11px 14px;
          border: 0;
          border-radius: 9px;
          background: #345548;
          color: white;
          font-weight: 700;
          cursor: pointer;
        }

        .error {
          margin: 12px 0;
          padding: 12px 14px;
          color: #9f2929;
          background: #fff0f0;
          border-radius: 12px;
        }

        .notice {
          margin: 14px 0 0;
          color: #536b56;
          font-size: 14px;
          line-height: 1.6;
        }

        .empty {
          min-height: 130px;
          display: grid;
          place-items: center;
          align-content: center;
          text-align: center;
          padding: 20px;
          margin-top: 16px;
          color: #647067;
          background: #f7f9f7;
          border-radius: 14px;
        }

        @media (max-width: 600px) {
          .explore-page {
            padding: 22px 12px 32px;
          }

          .explore-header {
            align-items: stretch;
          }

          .header-actions {
            width: 100%;
          }

          .location-button {
            width: 100%;
          }

          .panel {
            padding: 12px;
          }

          .radius-control {
            max-width: none;
          }
        }
      `}</style>

      <div className="explore-container">
        <header className="explore-header">
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: "clamp(28px, 4vw, 38px)",
                letterSpacing: "-1px",
              }}
            >
              Explore activities nearby
            </h1>

            <p
              className="muted"
              style={{ margin: "9px 0 0", lineHeight: 1.7 }}
            >
              Find people, discover experiences, and make plans together.
            </p>
          </div>

          <div className="header-actions">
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
              {locating
                ? "Finding your location..."
                : "📍 Use my location"}
            </button>
          </div>
        </header>

        <section className="panel">
          <div className="map-toolbar">
            <div>
              <h2
                style={{
                  margin: 0,
                  fontSize: 22,
                  fontWeight: 750,
                }}
              >
                Discover on the map
              </h2>

              <p
                className="muted"
                style={{
                  fontSize: 14,
                  lineHeight: 1.6,
                  margin: "6px 0 0",
                }}
              >
                Select a location pin to preview an activity and review its host.
              </p>
            </div>

            <div className="radius-control">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <label
                  htmlFor="radius-slider"
                  style={{ fontSize: 14, fontWeight: 600 }}
                >
                  Search radius
                </label>

                <span className="radius-value">{radiusKm} km</span>
              </div>

              <input
                id="radius-slider"
                className="radius-slider"
                type="range"
                min={0}
                max={100}
                step={1}
                value={radiusKm}
                onChange={(event) => {
                  setRadiusKm(Number(event.target.value));
                  setSelectedId(null);
                }}
                aria-label="Search radius in kilometers"
              />

              <div className="radius-labels">
                <span>0 km</span>
                <span>50 km</span>
                <span>100 km</span>
              </div>

              <button
                type="button"
                className="update-button"
                onClick={applyRadius}
                disabled={!location || loading || locating}
              >
                {loading ? "Updating map..." : "Update Map"}
              </button>
            </div>
          </div>

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          <ExploreMap
            activities={activities}
            center={mapCenter}
            zoom={mapZoom}
            selectedActivity={selectedActivity}
            onSelectActivity={setSelectedId}
            onViewActivity={(id) =>
              router.push(`/activity/${encodeURIComponent(id)}`)
            }
          />

          {loading && (
            <p className="notice" role="status">
              Finding activities within {radiusKm} km...
            </p>
          )}

          {!location && !loading && (
            <div className="empty">
              <div style={{ fontSize: 30 }}>📍</div>
              <strong>Discover activities around you</strong>
              <p style={{ margin: "8px 0 0", fontSize: 14, lineHeight: 1.7 }}>
                Select Use my location to center the map and load activities
                near your current area.
              </p>
            </div>
          )}

          {location && !loading && activities.length === 0 && !error && (
            <div className="empty">
              <div style={{ fontSize: 30 }}>🧭</div>
              <strong>No activities found here yet</strong>
              <p style={{ margin: "8px 0 0", fontSize: 14 }}>
                Try increasing the search radius.
              </p>
            </div>
          )}

          {notice && location && !loading && activities.length > 0 && (
            <p className="notice" role="status">
              {notice}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
