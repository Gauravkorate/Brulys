"use client";

import { useEffect } from "react";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";

type ActivityLocationPickerProps = {
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly onLocationChange: (latitude: number, longitude: number) => void;
};

const markerIcon = L.divIcon({
  className: "brulys-picker-pin",
  html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 4px;background:#345548;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.3);transform:rotate(-45deg);"></div>`,
  iconSize: [28, 34],
  iconAnchor: [14, 32],
});

function MapRecenter({
  latitude,
  longitude,
}: {
  readonly latitude: number | null;
  readonly longitude: number | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (
      latitude !== null &&
      longitude !== null &&
      Number.isFinite(latitude) &&
      Number.isFinite(longitude)
    ) {
      map.setView([latitude, longitude], Math.max(map.getZoom(), 14), {
        animate: true,
      });
    }
  }, [map, latitude, longitude]);

  return null;
}

function LocationMarker({
  latitude,
  longitude,
  onLocationChange,
}: ActivityLocationPickerProps) {
  useMapEvents({
    click(event) {
      onLocationChange(event.latlng.lat, event.latlng.lng);
    },
  });

  if (latitude === null || longitude === null) {
    return null;
  }

  return <Marker position={[latitude, longitude]} icon={markerIcon} />;
}

export default function ActivityLocationPicker({
  latitude,
  longitude,
  onLocationChange,
}: ActivityLocationPickerProps) {
  const center: [number, number] =
    latitude !== null && longitude !== null
      ? [latitude, longitude]
      : [20.5937, 78.9629];

  return (
    <div>
      <p style={{ marginBottom: 8 }}>
        Click anywhere on the map to choose the activity location.
      </p>

      <MapContainer
        center={center}
        zoom={latitude !== null && longitude !== null ? 14 : 5}
        style={{
          width: "100%",
          height: "350px",
          borderRadius: 14,
          overflow: "hidden",
        }}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapRecenter latitude={latitude} longitude={longitude} />

        <LocationMarker
          latitude={latitude}
          longitude={longitude}
          onLocationChange={onLocationChange}
        />
      </MapContainer>
    </div>
  );
}
