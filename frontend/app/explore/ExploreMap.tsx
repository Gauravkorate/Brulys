
"use client";

import { useEffect } from "react";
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
  activities: NearbyActivity[];
  center: [number, number];
  zoom: number;
  selectedActivity: NearbyActivity | null;
  onSelectActivity: (id: string) => void;
  onViewActivity: (id: string) => void;
};

function createActivityIcon(selected: boolean) {
  const color = selected ? "#243d30" : "#34786f";
  const border = selected ? "#dce5c7" : "#ffffff";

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
        transform: rotate(-45deg);
        box-shadow: 0 3px 10px rgba(0,0,0,0.25);
      ">
        <span style="
          font-size: 20px;
          line-height: 1;
          transform: rotate(45deg);
        ">📍</span>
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
  selectedActivity,
}: {
  center: [number, number];
  zoom: number;
  selectedActivity: NearbyActivity | null;
}) {
  const map = useMap();

  const selectedLatitude = selectedActivity?.latitude;
  const selectedLongitude = selectedActivity?.longitude;
  const selectedId = selectedActivity?.id;

  useEffect(() => {
    if (
      selectedId &&
      selectedLatitude !== undefined &&
      selectedLongitude !== undefined
    ) {
      map.flyTo(
        [selectedLatitude, selectedLongitude],
        Math.max(map.getZoom(), 14),
        { duration: 0.6 },
      );
    } else {
      map.setView(center, zoom, { animate: true });
    }
  }, [
    map,
    center[0],
    center[1],
    zoom,
    selectedId,
    selectedLatitude,
    selectedLongitude,
  ]);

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
      center={center}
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

      <MapViewport
        center={center}
        zoom={zoom}
        selectedActivity={selectedActivity}
      />

      {activities.map((activity) => {
        const selected = selectedActivity?.id === activity.id;

        return (
          <Marker
            key={activity.id}
            position={[activity.latitude, activity.longitude]}
            icon={createActivityIcon(selected)}
            eventHandlers={{
              click: () => onSelectActivity(activity.id),
            }}
          >
            <Popup
              maxWidth={300}
              minWidth={240}
              autoPan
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

                  <div>
                    🕒{" "}
                    {new Date(activity.startsAt).toLocaleString()}
                  </div>

                  {typeof activity.availableSpots === "number" && (
                    <div>
                      👥 {activity.availableSpots} spots available
                    </div>
                  )}

                  <div>
                    📏 {activity.distanceKm.toFixed(1)} km away
                  </div>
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
