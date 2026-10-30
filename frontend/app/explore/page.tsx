"use client";
import Link from "next/link";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type SubmitEvent,
} from "react";
import { useRouter } from "next/navigation";

import type { Coordinates, NearbyActivity } from "./types";
import type { ExploreMapProps } from "./ExploreMap";

const ExploreMap = dynamic<ExploreMapProps>(() => import("./ExploreMap"), {
  ssr: false,
  loading: () => <div className="map-loading">Loading map...</div>,
});

const API =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5000";

const DEFAULT_RADIUS_KM = 25;
const DEFAULT_CENTER: [number, number] = [20.5937, 78.9629];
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
  const initialLocationRequested = useRef(false);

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
  const [locationPromptVisible, setLocationPromptVisible] = useState(true);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const selectedActivity =
    activities.find((activity) => activity.id === selectedId) ?? null;

  const fetchActivities = useCallback(
    async (coords: Coordinates, radius: number) => {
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
    },
    [],
  );

  const requestUserLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setError("Location is not supported by this browser.");
      setLocationPromptVisible(true);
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
        setLocationPromptVisible(false);
        setLocating(false);

        void fetchActivities(coords, radiusKm);
      },
      (geoError) => {
        setLocating(false);
        setLocationPromptVisible(true);

        if (geoError.code === geoError.PERMISSION_DENIED) {
          setError(
            "Location permission was denied. Search for a place or enable location access in your browser settings.",
          );
        } else if (geoError.code === geoError.TIMEOUT) {
          setError("Location request timed out. Please try again.");
        } else {
          setError(
            "Unable to detect your location. Try searching for a place.",
          );
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 15000,
        maximumAge: 300000,
      },
    );
  }, [fetchActivities, radiusKm]);

  useEffect(() => {
    if (initialLocationRequested.current) {
      return;
    }

    initialLocationRequested.current = true;
    requestUserLocation();
  }, [requestUserLocation]);

  async function searchPlace(event: SubmitEvent<HTMLFormElement>) {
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
      setLocationPromptVisible(false);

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

  const mapZoom = location ? 13 : 5;
  const busy = loading || locating || searchingPlace;

  return (
    <main className="explore-screen">
      <section className="map-canvas" aria-label="Explore activities">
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
        <div className="map-brand">
          <Link href="/" aria-label="Brulys home">
            BRULYS
          </Link>
        </div>

        <form className="map-search" onSubmit={searchPlace}>
          <span className="search-symbol" aria-hidden="true">
            ⌕
          </span>

          <input
            type="search"
            value={placeQuery}
            onChange={(event) => setPlaceQuery(event.target.value)}
            placeholder="Search places and activities"
            aria-label="Search activities by city or area"
            maxLength={150}
          />

          <button type="submit" disabled={busy} aria-label="Search">
            {searchingPlace ? "…" : "↵"}
          </button>
        </form>

        <div className="map-tools">
          <button
            type="button"
            className="map-tool-button"
            onClick={requestUserLocation}
            disabled={busy}
            aria-label="Use my current location"
            title="Use my location"
          >
            {locating ? "…" : "◎"}
          </button>

          <div className="radius-wrapper">
            <button
              type="button"
              className="map-tool-button"
              aria-label="Change search radius"
              aria-expanded={radiusOpen}
              onClick={() => setRadiusOpen((open) => !open)}
            >
              ⚙
            </button>

            {radiusOpen && (
              <div className="radius-popover">
                <div className="radius-title">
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
                          ? "radius-option radius-option-active"
                          : "radius-option"
                      }
                      aria-pressed={radiusKm === radius}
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

        {locationLabel && (
          <div className="map-location-label">
            <span aria-hidden="true">●</span>
            <span>Near {locationLabel}</span>
          </div>
        )}

        {locationPromptVisible && !location && (
          <section className="location-prompt" aria-label="Location access">
            <button
              type="button"
              className="dismiss-prompt"
              onClick={() => setLocationPromptVisible(false)}
              aria-label="Dismiss location prompt"
            >
              ×
            </button>

            <div className="location-prompt-icon" aria-hidden="true">
              ◎
            </div>

            <h2>Find activities around you</h2>
            <p>
              Share your location to explore activities in your area, or search
              for a place using the search bar.
            </p>

            <button
              type="button"
              className="primary-location-button"
              onClick={requestUserLocation}
              disabled={busy}
            >
              {locating ? "Finding location…" : "Use my location"}
            </button>
          </section>
        )}

        {(error || notice) && (
          <div
            className={error ? "map-status map-status-error" : "map-status"}
            role={error ? "alert" : undefined}
          >
            <output>{error || notice}</output>

            <button
              type="button"
              onClick={() => {
                setError("");
                setNotice("");
              }}
              aria-label="Dismiss message"
            >
              ×
            </button>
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
                className={active ? "nav-item nav-item-active" : "nav-item"}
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
        .explore-screen {
          position: relative;
          width: 100%;
          height: 100dvh;
          min-height: 480px;
          overflow: hidden;
          background: #e9eee6;
        }

        .map-canvas {
          position: absolute;
          inset: 0;
          overflow: hidden;
          background: #e9eee6;
        }

        .map-canvas :global(.brulys-map) {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          min-height: 0;
          border-radius: 0;
        }

        .map-brand {
          position: absolute !important;
          top: 20px !important;
          left: 20px !important;
          z-index: 2000 !important;

          display: block !important;
          visibility: visible !important;
          opacity: 1 !important;

          padding: 10px 14px;
          border-radius: 12px;
          background: #ffffff;

          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
        }

        .map-brand :global(a) {
          display: block;
          color: #263f32 !important;
          font-size: 25px;
          font-weight: 900;
          letter-spacing: 0.12em;
          line-height: 1.3;
          text-decoration: none;
        }

        .map-brand :global(a:hover) {
          color: #39786b !important;
        }

        .map-brand:hover {
          background: #ffffff;
        }

        .map-search {
          position: absolute;
          top: max(70px, calc(env(safe-area-inset-top) + 58px));
          left: 50%;
          z-index: 1000;
          display: flex;
          width: min(520px, calc(100% - 36px));
          min-height: 54px;
          align-items: center;
          gap: 10px;
          padding: 6px 7px 6px 17px;
          border: 1px solid rgba(38, 63, 50, 0.1);
          border-radius: 17px;
          background: rgba(255, 255, 255, 0.96);
          box-shadow: 0 7px 28px rgba(27, 45, 34, 0.15);
          transform: translateX(-50%);
          backdrop-filter: blur(12px);
        }

        .search-symbol {
          flex-shrink: 0;
          color: #6b796e;
          font-size: 25px;
          line-height: 1;
        }

        .map-search input {
          width: 100%;
          min-width: 0;
          border: 0;
          outline: 0;
          background: transparent;
          color: #263f32;
          font: inherit;
          font-size: 14px;
        }

        .map-search input::placeholder {
          color: #7c887f;
        }

        .map-search button {
          display: grid;
          width: 40px;
          height: 40px;
          flex-shrink: 0;
          place-items: center;
          border: 0;
          border-radius: 12px;
          background: #edf2e8;
          color: #345548;
          font-size: 22px;
          cursor: pointer;
        }

        .map-search button:hover {
          background: #dfe8d8;
        }

        .map-search button:disabled {
          opacity: 0.55;
          cursor: wait;
        }

        .map-tools {
          position: absolute;
          right: 18px;
          bottom: calc(125px + env(safe-area-inset-bottom));
          z-index: 1000;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .map-tool-button {
          display: grid;
          width: 46px;
          height: 46px;
          place-items: center;
          border: 1px solid rgba(38, 63, 50, 0.1);
          border-radius: 15px;
          background: rgba(255, 255, 255, 0.97);
          color: #345548;
          box-shadow: 0 5px 18px rgba(27, 45, 34, 0.15);
          font-size: 22px;
          cursor: pointer;
        }

        .map-tool-button:hover {
          background: #edf2e8;
        }

        .map-tool-button:disabled {
          opacity: 0.6;
          cursor: wait;
        }

        .radius-wrapper {
          position: relative;
        }

        .radius-popover {
          position: absolute;
          right: 56px;
          bottom: 0;
          width: 225px;
          padding: 16px;
          border: 1px solid #e4e9df;
          border-radius: 17px;
          background: #fff;
          box-shadow: 0 12px 32px rgba(27, 45, 34, 0.18);
        }

        .radius-title {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          color: #263f32;
          font-size: 13px;
        }

        .radius-title span {
          color: #39786b;
          font-weight: 700;
        }

        .radius-options {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 7px;
          margin: 14px 0;
        }

        .radius-option {
          min-height: 35px;
          border: 1px solid #e1e8de;
          border-radius: 9px;
          background: #fff;
          color: #526257;
          font-size: 12px;
          cursor: pointer;
        }

        .radius-option-active {
          border-color: #345548;
          background: #345548;
          color: #fff;
        }

        .apply-radius-button,
        .primary-location-button {
          width: 100%;
          min-height: 42px;
          border: 0;
          border-radius: 11px;
          background: #345548;
          color: #fff;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
        }

        .apply-radius-button:hover,
        .primary-location-button:hover {
          background: #263f32;
        }

        .apply-radius-button:disabled,
        .primary-location-button:disabled {
          opacity: 0.6;
          cursor: wait;
        }

        .map-location-label {
          position: absolute;
          top: 140px;
          left: 50%;
          z-index: 999;
          display: flex;
          align-items: center;
          gap: 7px;
          max-width: calc(100% - 40px);
          padding: 8px 12px;
          overflow: hidden;
          border: 1px solid rgba(38, 63, 50, 0.08);
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.93);
          color: #526257;
          font-size: 11px;
          text-overflow: ellipsis;
          white-space: nowrap;
          transform: translateX(-50%);
          box-shadow: 0 3px 12px rgba(27, 45, 34, 0.08);
        }

        .map-location-label span:first-child {
          color: #39786b;
          font-size: 9px;
        }

        .location-prompt {
          position: absolute;
          top: 50%;
          left: 50%;
          z-index: 1001;
          width: min(360px, calc(100% - 36px));
          padding: 26px;
          border: 1px solid rgba(38, 63, 50, 0.09);
          border-radius: 23px;
          background: rgba(255, 255, 255, 0.97);
          box-shadow: 0 16px 45px rgba(27, 45, 34, 0.2);
          text-align: center;
          transform: translate(-50%, -42%);
          backdrop-filter: blur(12px);
        }

        .dismiss-prompt {
          position: absolute;
          top: 10px;
          right: 12px;
          width: 32px;
          height: 32px;
          border: 0;
          border-radius: 50%;
          background: #f1f4ed;
          color: #526257;
          font-size: 22px;
          cursor: pointer;
        }

        .location-prompt-icon {
          display: grid;
          width: 52px;
          height: 52px;
          margin: 0 auto 15px;
          place-items: center;
          border-radius: 17px;
          background: #e8efe2;
          color: #345548;
          font-size: 29px;
        }

        .location-prompt h2 {
          margin: 0 0 9px;
          color: #263f32;
          font-size: 19px;
          font-weight: 800;
        }

        .location-prompt p {
          margin: 0 0 19px;
          color: #69766b;
          font-size: 13px;
          line-height: 1.65;
        }

        .map-status {
          position: absolute;
          top: 195px;
          left: 50%;
          z-index: 1000;
          display: flex;
          width: max-content;
          max-width: calc(100% - 36px);
          align-items: center;
          gap: 12px;
          padding: 10px 14px;
          border: 1px solid #e0e8dc;
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.97);
          color: #345548;
          font-size: 12px;
          line-height: 1.5;
          box-shadow: 0 4px 16px rgba(27, 45, 34, 0.1);
          transform: translateX(-50%);
        }

        .map-status-error {
          border-color: #f0d4d0;
          color: #a33f35;
        }

        .map-status button {
          flex-shrink: 0;
          border: 0;
          background: transparent;
          color: inherit;
          font-size: 18px;
          cursor: pointer;
        }

        .map-attribution {
          position: absolute;
          right: 7px;
          bottom: calc(104px + env(safe-area-inset-bottom));
          z-index: 500;
          padding: 3px 6px;
          border-radius: 5px;
          background: rgba(255, 255, 255, 0.82);
          color: #526257;
          font-size: 9px;
        }

        .bottom-navigation {
          position: absolute;
          bottom: max(12px, env(safe-area-inset-bottom));
          left: 50%;
          z-index: 1100;
          display: grid;
          width: min(505px, calc(100% - 28px));
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 3px;
          padding: 9px 10px 7px;
          border: 1px solid rgba(38, 63, 50, 0.08);
          border-radius: 25px;
          background: rgba(255, 255, 255, 0.97);
          box-shadow: 0 10px 35px rgba(27, 45, 34, 0.17);
          transform: translateX(-50%);
          backdrop-filter: blur(16px);
        }

        .nav-item {
          position: relative;
          display: flex;
          min-width: 0;
          min-height: 59px;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4px;
          border: 0;
          border-radius: 16px;
          background: transparent;
          color: #87918a;
          cursor: pointer;
        }

        .nav-item:hover {
          background: #f4f6f1;
          color: #345548;
        }

        .nav-item-active {
          background: #f1edf9;
          color: #7657b5;
        }

        .nav-item-active::before {
          position: absolute;
          top: -9px;
          left: 50%;
          width: 28px;
          height: 3px;
          border-radius: 999px;
          background: #7657b5;
          content: "";
          transform: translateX(-50%);
        }

        .nav-icon {
          font-size: 21px;
          line-height: 1;
        }

        .nav-label {
          overflow: hidden;
          max-width: 100%;
          font-size: 11px;
          font-weight: 600;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .map-loading {
          display: grid;
          width: 100%;
          height: 100%;
          min-height: 300px;
          place-items: center;
          background: #e9eee6;
          color: #345548;
          font-size: 14px;
        }

        @media (max-width: 640px) {
          .map-brand {
            top: max(15px, env(safe-area-inset-top));
            left: 15px;
            font-size: 21px;
          }

          .map-search {
            top: max(61px, calc(env(safe-area-inset-top) + 52px));
            min-height: 49px;
            border-radius: 15px;
          }

          .map-tools {
            right: 12px;
            bottom: calc(116px + env(safe-area-inset-bottom));
          }

          .map-tool-button {
            width: 43px;
            height: 43px;
          }

          .map-location-label {
            top: 121px;
          }

          .map-status {
            top: 168px;
          }

          .map-attribution {
            bottom: calc(101px + env(safe-area-inset-bottom));
          }

          .bottom-navigation {
            bottom: max(8px, env(safe-area-inset-bottom));
            width: calc(100% - 20px);
            padding: 8px 6px 5px;
            border-radius: 21px;
          }

          .nav-item {
            min-height: 55px;
            border-radius: 13px;
          }

          .nav-icon {
            font-size: 20px;
          }

          .nav-label {
            font-size: 10px;
          }

          .location-prompt {
            padding: 23px 20px;
          }
        }
      `}</style>
    </main>
  );
}
