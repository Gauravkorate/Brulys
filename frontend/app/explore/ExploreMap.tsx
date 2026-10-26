"use client";

import { useEffect, useMemo } from "react";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";

import type { NearbyActivity } from "./types";

export type ExploreMapProps = {
  readonly activities: NearbyActivity[];
  readonly center: readonly [number, number];
  readonly zoom: number;
  readonly selectedActivity: NearbyActivity | null;
  readonly onSelectActivity: (id: string) => void;
  readonly onViewActivity: (id: string) => void;
};

function getActivityEmoji(category: string): string {
  const value = category.toLowerCase();

  if (
    /football|soccer|cricket|basketball|tennis|badminton|sport|fitness|gym|running|cycling/.test(
      value,
    )
  ) {
    return "⚽";
  }

  if (/clubbing|club|nightlife|party|dj/.test(value)) return "🎉";
  if (/trek|trekking|hiking|hike|mountain|trail|camping/.test(value)) {
    return "🥾";
  }
  if (/movie|cinema|film/.test(value)) return "🎬";
  if (/music|concert|singing|dance/.test(value)) return "🎵";
  if (/coffee|cafe|café/.test(value)) return "☕";
  if (/food|dining|restaurant|cooking/.test(value)) return "🍽️";
  if (/photography|photograph|camera/.test(value)) return "📷";
  if (/art|painting|craft/.test(value)) return "🎨";
  if (/gaming|game|esports/.test(value)) return "🎮";
  if (/travel|sightseeing|explore/.test(value)) return "🧭";

  return "✨";
}

function createActivityIcon(category: string, selected: boolean): L.DivIcon {
  const background = selected ? "#263f32" : "#39786b";
  const border = selected ? "#dce8b8" : "#ffffff";
  const emoji = getActivityEmoji(category);

  return L.divIcon({
    className: "brulys-activity-marker",
    html: `
      <div class="brulys-marker-pin" style="
        background: ${background};
        border-color: ${border};
      ">
        <span class="brulys-marker-emoji">${emoji}</span>
      </div>
    `,
    iconSize: [44, 50],
    iconAnchor: [22, 44],
    popupAnchor: [0, -42],
  });
}

function MapViewport({
  center,
  zoom,
}: {
  readonly center: readonly [number, number];
  readonly zoom: number;
}) {
  const map = useMap();

  const latitude = center[0];
  const longitude = center[1];

  useEffect(() => {
    map.setView([latitude, longitude], zoom, { animate: true });
  }, [map, latitude, longitude, zoom]);

  return null;
}

function formatStartDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date to be confirmed";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function ExploreMap({
  activities,
  center,
  zoom,
  selectedActivity,
  onSelectActivity,
  onViewActivity,
}: ExploreMapProps) {
  const icons = useMemo(() => {
    const result = new Map<string, L.DivIcon>();

    for (const activity of activities) {
      const selected = selectedActivity?.id === activity.id;
      result.set(
        activity.id,
        createActivityIcon(activity.category, selected),
      );
    }

    return result;
  }, [activities, selectedActivity?.id]);

  return (
    <>
      <style jsx global>{`
        .brulys-map {
          width: 100%;
          height: min(76vh, 760px);
          min-height: 420px;
          border: 1px solid rgba(38, 63, 50, 0.12);
          border-radius: 24px;
          background: #e9eee6;
          box-shadow: 0 12px 35px rgba(38, 63, 50, 0.09);
          isolation: isolate;
          z-index: 0;
        }

        .brulys-map .leaflet-control-zoom {
          overflow: hidden;
          border: 1px solid rgba(38, 63, 50, 0.12);
          border-radius: 12px;
          box-shadow: 0 4px 14px rgba(38, 63, 50, 0.12);
        }

        .brulys-map .leaflet-control-zoom a {
          width: 36px;
          height: 36px;
          line-height: 36px;
          color: #263f32;
          background: #fff;
        }

        .brulys-map .leaflet-control-zoom a:hover {
          background: #f0f4eb;
        }

        .brulys-map .leaflet-popup-content-wrapper {
          overflow: hidden;
          border-radius: 18px;
          box-shadow: 0 12px 36px rgba(28, 43, 33, 0.18);
        }

        .brulys-map .leaflet-popup-content {
          width: min(270px, calc(100vw - 100px)) !important;
          margin: 16px;
          line-height: 1.5;
        }

        .brulys-map .leaflet-popup-tip {
          background: #fff;
        }

        .brulys-activity-marker {
          background: transparent;
          border: 0;
        }

        .brulys-marker-pin {
          display: flex;
          width: 42px;
          height: 42px;
          align-items: center;
          justify-content: center;
          border: 3px solid #fff;
          border-radius: 50% 50% 50% 9px;
          box-sizing: border-box;
          box-shadow: 0 5px 14px rgba(25, 45, 34, 0.3);
          transform: rotate(-45deg);
          transition:
            width 160ms ease,
            height 160ms ease,
            box-shadow 160ms ease;
        }

        .brulys-marker-emoji {
          display: inline-block;
          font-size: 19px;
          line-height: 1;
          transform: rotate(45deg);
        }

        @media (max-width: 640px) {
          .brulys-map {
            height: 68vh;
            min-height: 360px;
            border-radius: 18px;
          }

          .brulys-map .leaflet-popup-content {
            margin: 13px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .brulys-marker-pin {
            transition: none;
          }
        }
      `}</style>

      <MapContainer
        center={[center[0], center[1]]}
        zoom={zoom}
        scrollWheelZoom
        className="brulys-map"
        preferCanvas
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />

        <MapViewport center={center} zoom={zoom} />

        {activities.map((activity) => {
          const icon = icons.get(activity.id);

          if (!icon) {
            return null;
          }

          return (
            <Marker
              key={activity.id}
              position={[activity.latitude, activity.longitude]}
              icon={icon}
              eventHandlers={{
                click: () => onSelectActivity(activity.id),
              }}
            >
              <Popup
                maxWidth={320}
                minWidth={220}
                autoPan
                keepInView
                autoPanPadding={[24, 36]}
              >
                <article className="activity-popup">
                  <span className="activity-category">
                    {getActivityEmoji(activity.category)} {activity.category}
                  </span>

                  <h3 className="activity-title">{activity.title}</h3>

                  {activity.description ? (
                    <p className="activity-description">
                      {activity.description}
                    </p>
                  ) : null}

                  <div className="activity-details">
                    <p>
                      <span aria-hidden="true">📍</span>{" "}
                      {activity.venueName ||
                        `${activity.city}, ${activity.country}`}
                    </p>

                    {activity.venueName ? (
                      <p>
                        <span aria-hidden="true">🌍</span>{" "}
                        {activity.city}, {activity.country}
                      </p>
                    ) : null}

                    <p>
                      <span aria-hidden="true">🕒</span>{" "}
                      {formatStartDate(activity.startsAt)}
                    </p>

                    {typeof activity.availableSpots === "number" ? (
                      <p>
                        <span aria-hidden="true">👥</span>{" "}
                        {activity.availableSpots} spots available
                      </p>
                    ) : null}

                    {Number.isFinite(activity.distanceKm) ? (
                      <p>
                        <span aria-hidden="true">📏</span>{" "}
                        {activity.distanceKm.toFixed(1)} km away
                      </p>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    className="activity-view-button"
                    onClick={() => onViewActivity(activity.id)}
                  >
                    View activity <span aria-hidden="true">→</span>
                  </button>
                </article>

                <style jsx>{`
                  .activity-popup {
                    color: #263f32;
                    font-family: inherit;
                  }

                  .activity-category {
                    display: inline-flex;
                    align-items: center;
                    padding: 5px 10px;
                    border-radius: 999px;
                    background: #edf2e8;
                    color: #345548;
                    font-size: 11px;
                    font-weight: 700;
                    letter-spacing: 0.02em;
                  }

                  .activity-title {
                    margin: 11px 0 7px;
                    color: #263f32;
                    font-size: 18px;
                    font-weight: 750;
                    line-height: 1.3;
                    overflow-wrap: anywhere;
                  }

                  .activity-description {
                    margin: 0 0 12px;
                    color: #617066;
                    font-size: 13px;
                    line-height: 1.6;
                    white-space: pre-wrap;
                    overflow-wrap: anywhere;
                  }

                  .activity-details {
                    display: grid;
                    gap: 6px;
                    padding: 12px 0;
                    border-top: 1px solid #e9eee6;
                  }

                  .activity-details p {
                    margin: 0;
                    color: #58675c;
                    font-size: 12px;
                    line-height: 1.5;
                    overflow-wrap: anywhere;
                  }

                  .activity-view-button {
                    display: flex;
                    width: 100%;
                    align-items: center;
                    justify-content: space-between;
                    gap: 10px;
                    margin-top: 4px;
                    padding: 12px 14px;
                    border: 0;
                    border-radius: 11px;
                    background: #345548;
                    color: #fff;
                    font-size: 13px;
                    font-weight: 700;
                    cursor: pointer;
                    transition: background 160ms ease;
                  }

                  .activity-view-button:hover {
                    background: #263f32;
                  }

                  .activity-view-button:focus-visible {
                    outline: 3px solid #a8bd83;
                    outline-offset: 3px;
                  }

                  @media (prefers-reduced-motion: reduce) {
                    .activity-view-button {
                      transition: none;
                    }
                  }
                `}</style>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </>
  );
}