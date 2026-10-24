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

const API =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5000";

const DEFAULT_RADIUS_KM = 25;

type GeocodingResult = {
  lat: string;
  lon: string;
  display_name: string;
  name?: string;
};

export default function ExplorePage() {
  const router = useRouter();

  const [location, setLocation] = useState<Coordinates | null>(null);
  const [locationLabel, setLocationLabel] = useState("");
  const [placeQuery, setPlaceQuery] = useState("");

  const [radiusKm, setRadiusKm] = useState(DEFAULT_RADIUS_KM);
  const [radiusOpen, setRadiusOpen] = useState(false);

  const [activities, setActivities] = useState<NearbyActivity[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [searchingPlace, setSearchingPlace] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const selectedActivity =
    activities.find((activity) => activity.id === selectedId) ?? null;

  async function fetchActivities(coords: Coordinates, radius: number) {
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
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load nearby activities");
      }

      const fetchedActivities: NearbyActivity[] = Array.isArray(data.activities)
        ? data.activities
        : [];

      setActivities(fetchedActivities);

      setNotice(
        fetchedActivities.length > 0
          ? `${fetchedActivities.length} activities found within ${radius} km of ${locationLabel || "your selected location"}.`
          : `No activities found within ${radius} km. Try a larger radius or another location.`,
      );
    } catch (err) {
      setActivities([]);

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
    setSelectedId(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords: Coordinates = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };

        setLocation(coords);
        setLocationLabel("your current location");
        setPlaceQuery("");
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

  async function searchPlace(
    event: Parameters<NonNullable<React.ComponentProps<"form">["onSubmit"]>>[0],
  ) {
    event.preventDefault();

    const query = placeQuery.trim();

    if (!query) {
      setError("Enter a city or area to search.");
      return;
    }

    setSearchingPlace(true);
    setError("");
    setNotice("");
    setSelectedId(null);

    try {
      // This request runs only when the user submits the search.
      // It does not send requests while the user types.
      const params = new URLSearchParams({
        q: query,
        format: "jsonv2",
        limit: "1",
      });

      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?${params.toString()}`,
        {
          headers: {
            Accept: "application/json",
          },
          referrerPolicy: "strict-origin-when-cross-origin",
        },
      );

      if (!response.ok) {
        throw new Error(
          "Location search is temporarily unavailable. Please try again.",
        );
      }

      const results: GeocodingResult[] = await response.json();
      const result = results[0];

      if (!result) {
        throw new Error(
          "Location not found. Try a city name with its country, such as Mumbai, India.",
        );
      }

      const coords: Coordinates = {
        latitude: Number(result.lat),
        longitude: Number(result.lon),
      };

      if (
        !Number.isFinite(coords.latitude) ||
        !Number.isFinite(coords.longitude) ||
        coords.latitude < -90 ||
        coords.latitude > 90 ||
        coords.longitude < -180 ||
        coords.longitude > 180
      ) {
        throw new Error("The selected location has invalid coordinates.");
      }

      const label =
        result.name || result.display_name.split(",").slice(0, 2).join(",");

      setLocation(coords);
      setLocationLabel(label);

      await fetchActivities(coords, radiusKm);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to search for that location",
      );
    } finally {
      setSearchingPlace(false);
    }
  }

  function applyRadius() {
    if (!location) {
      setError("Use your location or search for a city first.");
      return;
    }

    setRadiusOpen(false);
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
          background: #4d4828;
          color: #ebeae9;
          padding: 28px 20px 40px;
        }

        .explore-container {
          width: 100%;
          max-width: 1500px;
          margin: 0 auto;
        }

        .explore-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          flex-wrap: wrap;
          margin-bottom: 20px;
        }

        .muted {
          color: #647067;
        }

        .header-actions {
          display: flex;
          justify-content: flex-end;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .action-button {
          display: inline-flex;
          justify-content: center;
          align-items: center;
          gap: 7px;
          border: 0;
          border-radius: 999px;
          background: #34786f;
          color: #ffffff;
          padding: 11px 16px;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
        }

        .action-button:disabled {
          opacity: 0.6;
          cursor: wait;
        }

        .radius-wrapper {
          position: relative;
        }

        .radius-popover {
          position: absolute;
          top: calc(100% + 10px);
          right: 0;
          z-index: 1500;
          width: 290px;
          box-sizing: border-box;
          padding: 16px;
          border: 1px solid #e0e5dc;
          border-radius: 14px;
          background: #ffffff;
          box-shadow: 0 12px 35px rgba(20, 40, 25, 0.18);
        }

        .radius-slider {
          width: 100%;
          margin: 14px 0;
          accent-color: #34786f;
          cursor: pointer;
        }

        .radius-labels {
          display: flex;
          justify-content: space-between;
          color: #647067;
          font-size: 12px;
        }

        .city-search {
          display: flex;
          gap: 10px;
          align-items: center;
          max-width: 680px;
          margin-bottom: 18px;
        }

        .city-input {
          min-width: 0;
          flex: 1;
          box-sizing: border-box;
          padding: 12px 14px;
          border: 1px solid #d9e0da;
          border-radius: 10px;
          background: #ffffff;
          color: #26352b;
          font: inherit;
        }

        .search-button {
          border: 0;
          border-radius: 10px;
          padding: 12px 18px;
          background: #345548;
          color: #ffffff;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
        }

        .search-button:disabled {
          opacity: 0.6;
          cursor: wait;
        }

        .map-panel {
          position: relative;
          z-index: 1;
          padding: 8px;
          border: 1px solid #e3e9e4;
          border-radius: 20px;
          background: #ffffff;
          box-shadow: 0 5px 20px rgba(20, 40, 25, 0.04);
        }

        .map-loading {
          min-height: 440px;
          display: grid;
          place-items: center;
          border-radius: 16px;
          background: #e7ebe2;
          color: #536157;
        }

        .update-button {
          width: 100%;
          padding: 10px 12px;
          border: 0;
          border-radius: 9px;
          background: #345548;
          color: white;
          font-weight: 700;
          cursor: pointer;
        }

        .update-button:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        .error {
          margin: 0 0 14px;
          padding: 12px 14px;
          color: #9f2929;
          background: #fff0f0;
          border-radius: 10px;
          line-height: 1.5;
        }

        .notice {
          margin: 12px 6px 4px;
          color: #536b56;
          font-size: 13px;
          line-height: 1.6;
        }

        .attribution-note {
          margin: 8px 4px 2px;
          color: #647067;
          font-size: 11px;
        }

        @media (max-width: 700px) {
          .explore-page {
            padding: 20px 12px 30px;
          }

          .explore-header {
            align-items: flex-start;
          }

          .header-actions {
            width: 100%;
            justify-content: flex-start;
          }

          .action-button {
            flex: 1;
          }

          .radius-wrapper {
            flex: 1;
          }

          .radius-popover {
            right: 0;
            width: min(290px, calc(100vw - 32px));
          }

          .city-search {
            max-width: none;
          }
        }

        @media (max-width: 420px) {
          .city-search {
            align-items: stretch;
            flex-direction: column;
          }

          .search-button {
            width: 100%;
          }
        }
      `}</style>

      <div className="explore-container">
        <header className="explore-header">
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: "clamp(27px, 4vw, 38px)",
                letterSpacing: "-1px",
              }}
            >
              Explore activities nearby
            </h1>

            <p className="muted" style={{ margin: "8px 0 0", lineHeight: 1.6 }}>
              Find people, discover experiences, and make plans together.
            </p>

            {locationLabel && (
              <p
                style={{
                  margin: "8px 0 0",
                  color: "#34786f",
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                Showing activities near {locationLabel}
              </p>
            )}
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="action-button"
              onClick={() => router.push("/host-dashboard")}
            >
              🏠 Host Dashboard
            </button>

            <button
              type="button"
              className="action-button"
              onClick={() => router.push("/profile")}
            >
              👤 My Profile
            </button>

            <button
              type="button"
              className="action-button"
              onClick={() => router.push("/settings")}
            >
              ⚙️ Settings
            </button>

            <button
              type="button"
              className="action-button"
              onClick={() => router.push("/notifications")}
            >
              🔔 Notifications
            </button>

            <button
              type="button"
              className="action-button"
              onClick={useMyLocation}
              disabled={locating || loading || searchingPlace}
            >
              {locating ? "Finding..." : "📍 My location"}
            </button>

            <div className="radius-wrapper">
              <button
                type="button"
                className="action-button"
                aria-expanded={radiusOpen}
                aria-controls="radius-popover"
                onClick={() => setRadiusOpen((open) => !open)}
              >
                Radius: {radiusKm} km {radiusOpen ? "▴" : "▾"}
              </button>

              {radiusOpen && (
                <fieldset
                  id="radius-popover"
                  className="radius-popover"
                  aria-label="Search radius settings"
                  style={{ minWidth: 0, margin: 0 }}
                >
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
                      style={{ fontWeight: 700, fontSize: 14 }}
                    >
                      Search radius
                    </label>

                    <strong
                      style={{
                        borderRadius: 8,
                        padding: "5px 8px",
                        background: "#e6eee4",
                        color: "#345548",
                      }}
                    >
                      {radiusKm} km
                    </strong>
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
                    }}
                  />

                  <div className="radius-labels">
                    <span>0 km</span>
                    <span>50 km</span>
                    <span>100 km</span>
                  </div>

                  <button
                    type="button"
                    className="update-button"
                    style={{ marginTop: 14 }}
                    onClick={applyRadius}
                    disabled={
                      !location || loading || locating || searchingPlace
                    }
                  >
                    {loading ? "Updating..." : "Apply radius"}
                  </button>
                </fieldset>
              )}
            </div>
          </div>
        </header>

        <form className="city-search" onSubmit={searchPlace}>
          <input
            className="city-input"
            type="search"
            value={placeQuery}
            onChange={(event) => setPlaceQuery(event.target.value)}
            placeholder="Enter city or area (e.g. Mumbai, India)"
            aria-label="Search activities by city or area"
            maxLength={150}
          />

          <button
            type="submit"
            className="search-button"
            disabled={searchingPlace || loading || locating}
          >
            {searchingPlace ? "Searching..." : "Search location"}
          </button>
        </form>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <section className="map-panel" aria-label="Activity map">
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
        </section>

        {loading && (
          <p className="notice" role="status">
            Finding activities within {radiusKm} km...
          </p>
        )}

        {notice && !loading && (
          <output className="notice">
            Finding activities within {radiusKm} km...
          </output>
        )}

        <p className="attribution-note">
          Place search by{" "}
          <a
            href="https://www.openstreetmap.org/"
            target="_blank"
            rel="noreferrer"
          >
            OpenStreetMap
          </a>
          . Map data © OpenStreetMap contributors.
        </p>
      </div>
    </main>
  );
}
