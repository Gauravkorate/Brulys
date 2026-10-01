"use client";

import { useEffect } from "react";
import {
  CircleMarker,
  MapContainer,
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
};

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

  useEffect(() => {
    if (selectedActivity) {
      map.flyTo(
        [selectedActivity.latitude, selectedActivity.longitude],
        15,
        { duration: 0.6 }
      );
    } else {
      map.setView(center, zoom, { animate: true });
    }
  }, [
    map,
    center,
    zoom,
    selectedActivity,
  ]);

  return null;
}

export default function ExploreMap({
  activities,
  center,
  zoom,
  selectedActivity,
  onSelectActivity,
}: ExploreMapProps) {
  return (
    <MapContainer
      center={center}
      zoom={zoom}
      scrollWheelZoom
      className="brulys-map"
      style={{
        width: "100%",
        height: "460px",
        borderRadius: "18px",
        zIndex: 0,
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
          <CircleMarker
            key={activity.id}
            center={[activity.latitude, activity.longitude]}
            radius={selected ? 11 : 8}
            pathOptions={{
              color: "#ffffff",
              weight: selected ? 3 : 2,
              fillColor: selected ? "#f97316" : "#0d9488",
              fillOpacity: 1,
            }}
            eventHandlers={{
              click: () => onSelectActivity(activity.id),
            }}
          >
            <Popup>
              <div style={{ minWidth: "170px" }}>
                <strong>{activity.title}</strong>

                <p style={{ margin: "5px 0" }}>
                  {activity.category}
                </p>

                <p style={{ margin: "5px 0" }}>
                  {activity.city}, {activity.country}
                </p>

                <p style={{ margin: "5px 0" }}>
                  {activity.distanceKm} km away
                </p>

                <p style={{ margin: "5px 0" }}>
                  {new Date(activity.startsAt).toLocaleString()}
                </p>
              </div>
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}