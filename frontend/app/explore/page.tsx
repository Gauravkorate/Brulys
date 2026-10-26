"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useRouter } from "next/navigation";

import type { Coordinates, NearbyActivity } from "./types";
import type { ExploreMapProps } from "./ExploreMap";

const ExploreMap = dynamic<ExploreMapProps>(() => import("./ExploreMap"), {
  ssr: false,
  loading: () => <div className="explore-map-loading">Loading your map...</div>,
});

const API =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5000";

const DEFAULT_RADIUS_KM = 25;
const DEFAULT_CENTER: [number, number] = [37.7749, -122.4194];

const RADIUS_OPTIONS = [5, 10, 25, 50, 75, 100];

type GeocodingResult = {
  lat: string;
  lon: string;
  display_name: string;
  name?: string;
};

const NAV_ITEMS = [
  { label: "Home", icon: "⌂", path: "/" },
  { label: "Explore", icon: "◉", path: "/explore" },
  { label: "Events", icon: "▦", path: "/events" },
  { label: "Chats", icon: "●", path: "/chat" },
  { label: "Profile", icon: "♙", path: "/profile" },
];

export default function ExplorePage() {
  const router = useRouter();

  const [location, setLocation] = useState<Coordinates | null>(null);
  const [locationLabel, setLocationLabel] = useState("");
  const [placeQuery, setPlaceQuery] = useState("");

  const [radiusKm, setRadiusKm] = useState(DEFAULT_RADIUS_KM);
  const [radiusOpen, setRadiusOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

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
        { credentials: "include" },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load nearby activities.");
      }

      const results: NearbyActivity[] = Array.isArray(data.activities)
        ? data.activities
        : [];

      setActivities(results);

      setNotice(
        results.length
          ? `${results.length} activities found within ${radius} km.`
          : `No activities found within ${radius} km. Try another location or radius.`,
      );
    } catch (err) {
      setActivities([]);
      setError(
        err instanceof Error ? err.message : "Unable to load activities.",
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
          setError("Location access denied. Check your browser permissions.");
        } else if (geoError.code === geoError.TIMEOUT) {
          setError("Location request timed out. Please try again.");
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

    try {
      const params = new URLSearchParams({
        q: query,
        format: "jsonv2",
        limit: "1",
      });

      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?${params.toString()}`,
        {
          headers: { Accept: "application/json" },
          referrerPolicy: "strict-origin-when-cross-origin",
        },
      );

      if (!response.ok) {
        throw new Error("Location search is temporarily unavailable.");
      }

      const results: GeocodingResult[] = await response.json();
      const result = results[0];

      if (!result) {
        throw new Error("Location not found. Try a city name and country.");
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

      setLocation(coords);
      setLocationLabel(
        result.name || result.display_name.split(",").slice(0, 2).join(","),
      );

      await fetchActivities(coords, radiusKm);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to search for that place.",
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
    : DEFAULT_CENTER;

  const mapZoom = location ? 13 : 12;
  const featuredActivities = activities.slice(0, 2);
  const busy = loading || locating || searchingPlace;

  return (
    <main className="explore-page">
      <section className="explore-map-area" aria-label="Explore activities map">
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

        <header className="explore-topbar">
          <button
            type="button"
            className="floating-button menu-button"
            aria-label="Open navigation menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span aria-hidden="true">{menuOpen ? "×" : "☰"}</span>
          </button>

          <h1 className="explore-logo">BRULYS</h1>

          <button
            type="button"
            className="profile-pill"
            onClick={() => router.push("/profile")}
          >
            <span>Profile</span>
            <span className="profile-symbol" aria-hidden="true">
              ♙
            </span>
          </button>
        </header>

        {menuOpen && (
          <nav className="menu-popover" aria-label="Main menu">
            <button
              type="button"
              onClick={() => router.push("/host-dashboard")}
            >
              Host dashboard
            </button>
            <button type="button" onClick={() => router.push("/notifications")}>
              Notifications
            </button>
            <button type="button" onClick={() => router.push("/settings")}>
              Settings
            </button>
            <button type="button" onClick={useMyLocation}>
              Use my location
            </button>
          </nav>
        )}

        <form className="explore-search" onSubmit={searchPlace}>
          <span className="search-icon" aria-hidden="true">
            ⌕
          </span>

          <input
            type="search"
            value={placeQuery}
            onChange={(event) => setPlaceQuery(event.target.value)}
            placeholder="Search friends, events, places"
            aria-label="Search activities by city or area"
            maxLength={150}
          />

          <button
            type="submit"
            className="filter-button"
            aria-label="Search location"
            disabled={busy}
          >
            {searchingPlace ? "…" : "↵"}
          </button>
        </form>

        <div className="map-action-buttons">
          <button
            type="button"
            className="floating-button location-button"
            onClick={useMyLocation}
            disabled={busy}
            aria-label="Use my current location"
            title="Use my location"
          >
            {locating ? "…" : "◎"}
          </button>

          <div className="radius-control">
            <button
              type="button"
              className="floating-button radius-button"
              aria-label="Change search radius"
              aria-expanded={radiusOpen}
              onClick={() => setRadiusOpen((open) => !open)}
            >
              ⚙
            </button>

            {radiusOpen && (
              <div className="radius-popover">
                <div className="radius-heading">
                  <strong>Search radius</strong>
                  <span>{radiusKm} km</span>
                </div>

                <div className="radius-options">
                  {RADIUS_OPTIONS.map((radius) => (
                    <button
                      type="button"
                      key={radius}
                      className={
                        radiusKm === radius
                          ? "radius-option active"
                          : "radius-option"
                      }
                      onClick={() => setRadiusKm(radius)}
                    >
                      {radius}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className="apply-radius-button"
                  onClick={applyRadius}
                  disabled={!location || busy}
                >
                  Apply radius
                </button>
              </div>
            )}
          </div>
        </div>

        <section className="featured-events" aria-label="Nearby activities">
          <div className="section-heading">
            <div>
              <p className="eyebrow">DISCOVER TOGETHER</p>
              <h2>Happening nearby</h2>
            </div>

            <button
              type="button"
              className="view-all-button"
              onClick={() => router.push("/create-activity")}
            >
              + Create
            </button>
          </div>

          {featuredActivities.length > 0 ? (
            <div className="event-card-list">
              {featuredActivities.map((activity, index) => (
                <article
                  className={
                    selectedId === activity.id
                      ? "event-card selected"
                      : "event-card"
                  }
                  key={activity.id}
                >
                  <div className="event-card-top">
                    <span className="event-category">
                      {activity.category || "Activity"}
                    </span>
                    <button
                      type="button"
                      className="bookmark-button"
                      aria-label={`Show ${activity.title} on map`}
                      onClick={() => setSelectedId(activity.id)}
                    >
                      ♧
                    </button>
                  </div>

                  <h3>{activity.title}</h3>

                  <p className="event-description">
                    {activity.description ||
                      `${activity.city}, ${activity.country}`}
                  </p>

                  <div className="event-card-footer">
                    <span>📍 {activity.distanceKm.toFixed(1)} km away</span>

                    <button
                      type="button"
                      className="event-view-button"
                      onClick={() =>
                        router.push(
                          `/activity/${encodeURIComponent(activity.id)}`,
                        )
                      }
                    >
                      View
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-events">
              <span className="empty-events-icon" aria-hidden="true">
                ✳
              </span>
              <div>
                <strong>
                  {loading ? "Finding activities..." : "Find your next plan"}
                </strong>
                <p>
                  {loading
                    ? "Looking for activities near your selected location."
                    : "Search a city or use your location to discover activities nearby."}
                </p>
              </div>
            </div>
          )}

          {error && (
            <p className="status-message error-message" role="alert">
              {error}
            </p>
          )}

          {notice && !error && (
            <p className="status-message" role="status">
              {notice}
            </p>
          )}
        </section>

        {locationLabel && (
          <div className="location-label">
            <span aria-hidden="true">●</span>
            Near {locationLabel}
          </div>
        )}

        <div className="map-attribution">© OpenStreetMap contributors</div>

        <nav className="bottom-navigation" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const active = item.label === "Explore";

            return (
              <button
                type="button"
                key={item.label}
                className={active ? "nav-item active" : "nav-item"}
                aria-current={active ? "page" : undefined}
                onClick={() => router.push(item.path)}
              >
                <span className="nav-icon" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="nav-label">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </section>

      <style jsx>{`
        .explore-page {
          width: 100%;
          min-height: calc(100dvh - 70px);
          color: #202a30;
          background: #e6f0f4;
          font-family: Arial, Helvetica, sans-serif;
        }

        .explore-map-area {
          position: relative;
          min-height: calc(100dvh - 70px);
          height: calc(100dvh - 70px);
          overflow: hidden;
          isolation: isolate;
          background: #dcebf3;
        }

        .explore-topbar {
          position: absolute;
          z-index: 500;
          top: 18px;
          left: 22px;
          right: 22px;
          display: grid;
          grid-template-columns: 44px 1fr 100px;
          align-items: center;
          gap: 12px;
          pointer-events: none;
        }

        .explore-topbar > * {
          pointer-events: auto;
        }

        .floating-button,
        .profile-pill {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(30, 47, 54, 0.06);
          background: rgba(255, 255, 255, 0.96);
          color: #26333b;
          box-shadow: 0 4px 15px rgba(38, 55, 65, 0.13);
          cursor: pointer;
        }

        .floating-button {
          width: 42px;
          height: 42px;
          border-radius: 14px;
          font-size: 20px;
        }

        .floating-button:disabled {
          cursor: wait;
          opacity: 0.6;
        }

        .explore-logo {
          margin: 0;
          text-align: center;
          font-size: 23px;
          font-weight: 800;
          letter-spacing: -0.8px;
          color: #18232b;
        }

        .profile-pill {
          min-height: 42px;
          gap: 10px;
          padding: 5px 7px 5px 14px;
          border-radius: 999px;
          font-size: 13px;
          font-weight: 700;
        }

        .profile-symbol {
          display: grid;
          width: 30px;
          height: 30px;
          place-items: center;
          border-radius: 50%;
          background: #e9e0f7;
          color: #6e4da3;
          font-size: 21px;
        }

        .menu-popover {
          position: absolute;
          z-index: 700;
          top: 70px;
          left: 22px;
          display: grid;
          width: 205px;
          gap: 4px;
          padding: 10px;
          border: 1px solid #e6e9ed;
          border-radius: 16px;
          background: white;
          box-shadow: 0 12px 35px rgba(25, 40, 48, 0.18);
        }

        .menu-popover button {
          padding: 11px 12px;
          border: 0;
          border-radius: 9px;
          background: transparent;
          color: #27333a;
          text-align: left;
          cursor: pointer;
        }

        .menu-popover button:hover {
          background: #f1f5f6;
        }

        .explore-search {
          position: absolute;
          z-index: 500;
          top: 78px;
          left: 50%;
          display: flex;
          width: min(460px, calc(100% - 36px));
          min-height: 48px;
          align-items: center;
          gap: 10px;
          padding: 5px 7px 5px 15px;
          border: 1px solid rgba(30, 47, 54, 0.07);
          border-radius: 15px;
          background: rgba(255, 255, 255, 0.96);
          box-shadow: 0 6px 22px rgba(38, 55, 65, 0.14);
          transform: translateX(-50%);
          box-sizing: border-box;
        }

        .search-icon {
          color: #74828a;
          font-size: 25px;
          line-height: 1;
        }

        .explore-search input {
          width: 100%;
          min-width: 0;
          border: 0;
          outline: 0;
          background: transparent;
          color: #27343b;
          font: inherit;
          font-size: 13px;
        }

        .explore-search input::placeholder {
          color: #7a858c;
        }

        .filter-button {
          display: grid;
          flex: 0 0 36px;
          width: 36px;
          height: 36px;
          place-items: center;
          border: 0;
          border-radius: 10px;
          background: #f0f4f5;
          color: #34454d;
          font-size: 20px;
          cursor: pointer;
        }

        .filter-button:disabled {
          cursor: wait;
          opacity: 0.6;
        }

        .map-action-buttons {
          position: absolute;
          z-index: 450;
          right: 18px;
          bottom: 112px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .radius-control {
          position: relative;
        }

        .radius-popover {
          position: absolute;
          right: 52px;
          bottom: 0;
          width: 235px;
          padding: 15px;
          border: 1px solid #e5e9eb;
          border-radius: 16px;
          background: white;
          box-shadow: 0 12px 35px rgba(25, 40, 48, 0.18);
          box-sizing: border-box;
        }

        .radius-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          font-size: 13px;
        }

        .radius-heading span {
          color: #7552ad;
          font-weight: 700;
        }

        .radius-options {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin: 13px 0;
        }

        .radius-option {
          min-width: 48px;
          padding: 8px 10px;
          border: 1px solid #e0e6e8;
          border-radius: 9px;
          background: #fff;
          color: #42515a;
          cursor: pointer;
        }

        .radius-option.active {
          border-color: #7958b4;
          background: #f0eafb;
          color: #64459a;
          font-weight: 700;
        }

        .apply-radius-button {
          width: 100%;
          padding: 10px;
          border: 0;
          border-radius: 10px;
          background: #7453ad;
          color: white;
          font-weight: 700;
          cursor: pointer;
        }

        .apply-radius-button:disabled {
          cursor: not-allowed;
          opacity: 0.5;
        }

        .featured-events {
          position: absolute;
          z-index: 400;
          top: 145px;
          left: 22px;
          display: grid;
          width: min(555px, calc(100% - 80px));
          gap: 12px;
        }

        .section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 0 2px;
        }

        .eyebrow {
          margin: 0 0 4px;
          color: #6d5a9d;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.1px;
        }

        .section-heading h2 {
          margin: 0;
          color: #1e2a31;
          font-size: 20px;
          font-weight: 800;
          letter-spacing: -0.5px;
        }

        .view-all-button {
          padding: 9px 13px;
          border: 1px solid rgba(40, 54, 63, 0.08);
          border-radius: 10px;
          background: rgba(255, 255, 255, 0.95);
          color: #5e438f;
          font-size: 12px;
          font-weight: 700;
          white-space: nowrap;
          cursor: pointer;
        }

        .event-card-list {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .event-card {
          min-width: 0;
          padding: 15px;
          border: 1px solid rgba(255, 255, 255, 0.8);
          border-radius: 19px;
          background: rgba(255, 255, 255, 0.92);
          box-shadow: 0 10px 27px rgba(43, 65, 78, 0.14);
          backdrop-filter: blur(12px);
          transition:
            transform 160ms ease,
            box-shadow 160ms ease;
        }

        .event-card.selected {
          outline: 2px solid #8d6bc3;
          box-shadow: 0 12px 30px rgba(87, 63, 129, 0.2);
        }

        .event-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
        }

        .event-category {
          display: inline-block;
          max-width: calc(100% - 28px);
          overflow: hidden;
          padding: 5px 8px;
          border-radius: 7px;
          background: #f1eafb;
          color: #70509f;
          font-size: 10px;
          font-weight: 700;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .bookmark-button {
          display: grid;
          flex: 0 0 27px;
          width: 27px;
          height: 27px;
          place-items: center;
          border: 0;
          border-radius: 8px;
          background: transparent;
          color: #637078;
          font-size: 22px;
          cursor: pointer;
        }

        .event-card h3 {
          margin: 10px 0 6px;
          color: #1e2930;
          font-size: 16px;
          font-weight: 800;
          line-height: 1.35;
          overflow-wrap: anywhere;
        }

        .event-description {
          display: -webkit-box;
          min-height: 35px;
          margin: 0 0 12px;
          overflow: hidden;
          color: #637078;
          font-size: 12px;
          line-height: 1.5;
          overflow-wrap: anywhere;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
        }

        .event-card-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding-top: 10px;
          border-top: 1px solid #edf0f1;
        }

        .event-card-footer > span {
          min-width: 0;
          color: #68767d;
          font-size: 10px;
          line-height: 1.4;
        }

        .event-view-button {
          flex-shrink: 0;
          padding: 8px 12px;
          border: 0;
          border-radius: 9px;
          background: #7554ad;
          color: white;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
        }

        .empty-events {
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 18px;
          border: 1px solid rgba(255, 255, 255, 0.8);
          border-radius: 18px;
          background: rgba(255, 255, 255, 0.93);
          box-shadow: 0 10px 27px rgba(43, 65, 78, 0.12);
          backdrop-filter: blur(12px);
        }

        .empty-events-icon {
          display: grid;
          flex: 0 0 40px;
          width: 40px;
          height: 40px;
          place-items: center;
          border-radius: 13px;
          background: #f0eafb;
          color: #7453ad;
          font-size: 23px;
        }

        .empty-events strong {
          color: #26323a;
          font-size: 13px;
        }

        .empty-events p {
          margin: 5px 0 0;
          color: #66757d;
          font-size: 12px;
          line-height: 1.5;
        }

        .status-message {
          margin: 0;
          padding: 10px 12px;
          border-radius: 10px;
          background: rgba(255, 255, 255, 0.95);
          color: #536c5c;
          font-size: 12px;
          line-height: 1.5;
        }

        .error-message {
          background: #fff0f0;
          color: #a12b2b;
        }

        .location-label {
          position: absolute;
          z-index: 300;
          bottom: 105px;
          left: 20px;
          display: flex;
          align-items: center;
          gap: 8px;
          max-width: calc(100% - 105px);
          padding: 9px 12px;
          border: 1px solid rgba(255, 255, 255, 0.8);
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.9);
          color: #40515a;
          font-size: 11px;
          box-shadow: 0 4px 14px rgba(43, 65, 78, 0.1);
          backdrop-filter: blur(10px);
        }

        .location-label span {
          color: #7554ad;
          font-size: 10px;
        }

        .map-attribution {
          position: absolute;
          z-index: 300;
          right: 10px;
          bottom: 78px;
          padding: 4px 7px;
          border-radius: 5px;
          background: rgba(255, 255, 255, 0.8);
          color: #53616a;
          font-size: 9px;
        }

        .bottom-navigation {
          position: absolute;
          z-index: 500;
          bottom: 15px;
          left: 50%;
          display: grid;
          width: min(440px, calc(100% - 28px));
          grid-template-columns: repeat(5, minmax(0, 1fr));
          padding: 8px 5px;
          border: 1px solid rgba(255, 255, 255, 0.85);
          border-radius: 23px;
          background: rgba(255, 255, 255, 0.96);
          box-shadow: 0 8px 30px rgba(40, 57, 66, 0.17);
          transform: translateX(-50%);
          backdrop-filter: blur(18px);
        }

        .nav-item {
          position: relative;
          display: flex;
          min-width: 0;
          min-height: 55px;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4px;
          border: 0;
          border-radius: 14px;
          background: transparent;
          color: #89949a;
          cursor: pointer;
        }

        .nav-item.active {
          color: #7654af;
          background: #f4effb;
        }

        .nav-item.active::before {
          position: absolute;
          top: -8px;
          width: 25px;
          height: 3px;
          border-radius: 999px;
          background: #7958b5;
          content: "";
        }

        .nav-icon {
          font-size: 21px;
          line-height: 1;
        }

        .nav-label {
          font-size: 10px;
          font-weight: 600;
        }

        .explore-map-loading {
          display: grid;
          min-height: 100%;
          place-items: center;
          background: #dcebf3;
          color: #4f6069;
          font-size: 14px;
        }

        @media (min-width: 1000px) {
          .featured-events {
            width: min(555px, calc(100% - 100px));
          }

          .event-card {
            padding: 17px;
          }
        }

        @media (max-width: 650px) {
          .explore-page,
          .explore-map-area {
            min-height: 100dvh;
            height: 100dvh;
          }

          .explore-topbar {
            top: 14px;
            left: 13px;
            right: 13px;
            grid-template-columns: 40px 1fr 88px;
            gap: 7px;
          }

          .floating-button {
            width: 39px;
            height: 39px;
            border-radius: 12px;
          }

          .explore-logo {
            font-size: 20px;
          }

          .profile-pill {
            min-height: 39px;
            gap: 6px;
            padding-left: 10px;
            font-size: 11px;
          }

          .profile-symbol {
            width: 27px;
            height: 27px;
          }

          .explore-search {
            top: 68px;
            width: calc(100% - 28px);
          }

          .featured-events {
            top: 132px;
            left: 13px;
            width: calc(100% - 62px);
            gap: 9px;
          }

          .section-heading h2 {
            font-size: 17px;
          }

          .eyebrow {
            font-size: 9px;
          }

          .event-card-list {
            gap: 8px;
          }

          .event-card {
            padding: 11px;
            border-radius: 15px;
          }

          .event-card h3 {
            font-size: 14px;
          }

          .event-description {
            font-size: 11px;
          }

          .event-card-footer {
            align-items: flex-start;
            flex-direction: column;
          }

          .event-view-button {
            width: 100%;
          }

          .map-action-buttons {
            right: 12px;
            bottom: 100px;
          }

          .location-label {
            bottom: 91px;
            left: 12px;
          }

          .map-attribution {
            bottom: 76px;
          }

          .bottom-navigation {
            bottom: 10px;
            width: calc(100% - 24px);
          }

          .nav-item {
            min-height: 52px;
          }

          .nav-label {
            font-size: 9px;
          }
        }

        @media (max-width: 380px) {
          .featured-events {
            width: calc(100% - 54px);
          }

          .event-card-list {
            grid-template-columns: 1fr;
            max-height: 245px;
            overflow-y: auto;
          }

          .event-card {
            padding: 10px;
          }

          .event-card h3 {
            margin: 7px 0 4px;
          }

          .event-description {
            min-height: auto;
            margin-bottom: 8px;
          }

          .event-card-footer {
            align-items: center;
            flex-direction: row;
          }

          .event-view-button {
            width: auto;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .event-card {
            transition: none;
          }
        }
      `}</style>
    </main>
  );
}
