"use client";

import { useEffect } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";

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

  if (/clubbing|club|nightlife|party|dj/.test(value)) {
    return "🎉";
  }

  if (/trek|trekking|hiking|hike|mountain|trail|camping/.test(value)) {
    return "🥾";
  }

  if (/movie|cinema|film/.test(value)) {
    return "🎬";
  }

  if (/music|concert|singing|dance/.test(value)) {
    return "🎵";
  }

  if (/coffee|cafe|café/.test(value)) {
    return "☕";
  }

  if (/food|dining|restaurant|cooking/.test(value)) {
    return "🍽️";
  }

  if (/photography|photograph|camera/.test(value)) {
    return "📷";
  }

  if (/art|painting|craft/.test(value)) {
    return "🎨";
  }

  if (/gaming|game|esports/.test(value)) {
    return "🎮";
  }

  if (/travel|sightseeing|explore/.test(value)) {
    return "🧭";
  }

  return "✨";
}

function createActivityIcon(category: string, selected: boolean) {
  const color = selected ? "#243d30" : "#34786f";
  const border = selected ? "#dce5c7" : "#ffffff";
  const emoji = getActivityEmoji(category);

  return L.divIcon({
    className: "brulys-activity-marker",
    html: `
      <div style="
        width: 42px;
        height: 42px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: ${color};
        border: 3px solid ${border};
        border-radius: 50% 50% 50% 8px;
        box-sizing: border-box;
        transform: rotate(-45deg);
        box-shadow: 0 3px 10px rgba(0,0,0,0.25);
      ">
        <span style="
          font-size: 19px;
          line-height: 1;
          transform: rotate(45deg);
          display: inline-block;
        ">${emoji}</span>
      </div>
    `,
    iconSize: [42, 42],
    iconAnchor: [21, 42],
    popupAnchor: [0, -38],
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

  const centerLatitude = center[0];
  const centerLongitude = center[1];

  useEffect(() => {
    map.setView([centerLatitude, centerLongitude], zoom, { animate: true });
  }, [map, centerLatitude, centerLongitude, zoom]);

  return null;
}

export default function ExploreMap({
  activities,
  center,
  zoom,
  selectedActivity,
  onSelectActivity,
  onViewActivity,
}: ExploreMapProps) {
  return (
    <MapContainer
      center={[center[0], center[1]]}
      zoom={zoom}
      scrollWheelZoom
      className="brulys-map"
      style={{
        width: "100%",
        height: "min(72vh, 680px)",
        minHeight: "440px",
        borderRadius: "18px",
        zIndex: 0,
        background: "#e7ebe2",
      }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <MapViewport center={center} zoom={zoom} />

      {activities.map((activity) => {
        const selected = selectedActivity?.id === activity.id;

        return (
          <Marker
            key={activity.id}
            position={[activity.latitude, activity.longitude]}
            icon={createActivityIcon(activity.category, selected)}
            eventHandlers={{
              click: () => onSelectActivity(activity.id),
            }}
          >
            <Popup
              maxWidth={320}
              minWidth={260}
              maxHeight={280}
              autoPan
              keepInView
              autoPanPadding={[30, 100]}
            >
              <div style={{ padding: "4px 2px" }}>
                <span
                  style={{
                    display: "inline-block",
                    padding: "4px 9px",
                    borderRadius: 999,
                    background: "#e6eee4",
                    color: "#345548",
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  {activity.category}
                </span>

                <h3
                  style={{
                    margin: "10px 0 7px",
                    fontSize: 18,
                    lineHeight: 1.3,
                    color: "#26352b",
                  }}
                >
                  {activity.title}
                </h3>

                {activity.description && (
                  <p
                    style={{
                      margin: "0 0 12px",
                      fontSize: 13,
                      lineHeight: 1.6,
                      color: "#536157",
                      whiteSpace: "pre-wrap",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {activity.description}
                  </p>
                )}

                <div
                  style={{
                    padding: "10px 0",
                    borderTop: "1px solid #e6e9e2",
                    fontSize: 12,
                    lineHeight: 1.8,
                    color: "#536157",
                  }}
                >
                  <div>
                    📍{" "}
                    {activity.venueName
                      ? activity.venueName
                      : `${activity.city}, ${activity.country}`}
                  </div>

                  {activity.venueName && (
                    <div>
                      {activity.city}, {activity.country}
                    </div>
                  )}

                  <div>🕒 {new Date(activity.startsAt).toLocaleString()}</div>

                  {typeof activity.availableSpots === "number" && (
                    <div>👥 {activity.availableSpots} spots available</div>
                  )}

                  <div>📏 {activity.distanceKm.toFixed(1)} km away</div>
                </div>

                <button
                  type="button"
                  onClick={() => onViewActivity(activity.id)}
                  style={{
                    width: "100%",
                    border: 0,
                    borderRadius: 9,
                    padding: "11px 12px",
                    marginTop: 4,
                    background: "#345548",
                    color: "#ffffff",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  View Activity &amp; Review Host →
                </button>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
