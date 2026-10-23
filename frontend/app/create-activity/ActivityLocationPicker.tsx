"use client";

import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";
import L from "leaflet";

type ActivityLocationPickerProps = {
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly onLocationChange: (latitude: number, longitude: number) => void;
};

const markerIcon = L.icon({
  iconUrl: "/leaflet/marker-icon.png",
  iconRetinaUrl: "/leaflet/marker-icon-2x.png",
  shadowUrl: "/leaflet/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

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
        zoom={5}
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

        <LocationMarker
          latitude={latitude}
          longitude={longitude}
          onLocationChange={onLocationChange}
        />
      </MapContainer>
    </div>
  );
}
