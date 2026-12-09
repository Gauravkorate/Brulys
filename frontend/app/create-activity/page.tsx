"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useRouter } from "next/navigation";

import { API_URL } from "../lib/api";

const CATEGORY_SUGGESTIONS = [
  "Movie",
  "Dinner",
  "Drive",
  "Football",
  "Coffee",
  "Hiking",
  "Nightlife",
  "Sports",
];

const ActivityLocationPicker = dynamic(
  () => import("./ActivityLocationPicker"),
  {
    ssr: false,
  },
);

export default function CreateActivityPage() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [capacity, setCapacity] = useState("5");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [venueName, setVenueName] = useState("");
  const [venueAddress, setVenueAddress] = useState("");

  const [loadingLocation, setLoadingLocation] = useState(false);
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState("");

  function useMyLocation() {
    if (!navigator.geolocation) {
      setMessage("Geolocation is not supported by your browser.");
      return;
    }

    setLoadingLocation(true);
    setMessage("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(String(position.coords.latitude));
        setLongitude(String(position.coords.longitude));
        setLoadingLocation(false);
        setMessage("Location added successfully.");
      },
      () => {
        setLoadingLocation(false);
        setMessage(
          "Unable to get your location. Please allow location permission.",
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      },
    );
  }

  async function handleSubmit(
    event: Parameters<NonNullable<React.ComponentProps<"form">["onSubmit"]>>[0],
  ) {
    event.preventDefault();

    setCreating(true);
    setMessage("");

    const latitudeNumber = Number(latitude);
    const longitudeNumber = Number(longitude);
    const capacityNumber = Number(capacity);

    if (!Number.isFinite(latitudeNumber) || !Number.isFinite(longitudeNumber)) {
      setMessage("Please provide a valid location.");
      setCreating(false);
      return;
    }

    if (
      latitudeNumber < -90 ||
      latitudeNumber > 90 ||
      longitudeNumber < -180 ||
      longitudeNumber > 180
    ) {
      setMessage("Please provide valid latitude and longitude.");
      setCreating(false);
      return;
    }

    if (
      !Number.isInteger(capacityNumber) ||
      capacityNumber < 2 ||
      capacityNumber > 100
    ) {
      setMessage("Capacity must be between 2 and 100 (including you).");
      setCreating(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/activities`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          title,
          description,
          category,
          startsAt: new Date(startsAt).toISOString(),
          endsAt: endsAt ? new Date(endsAt).toISOString() : null,
          capacity: capacityNumber,
          city,
          country,
          latitude: latitudeNumber,
          longitude: longitudeNumber,
          venueName: venueName || null,
          venueAddress: venueAddress || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to create activity");
      }

      setMessage("Activity created successfully.");

      setTimeout(() => {
        router.push("/host-dashboard");
      }, 700);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to create activity",
      );
    } finally {
      setCreating(false);
    }
  }

  return (
    <main
      style={{
        maxWidth: "800px",
        margin: "0 auto",
        padding: "30px 20px 60px",
      }}
    >
      <h1>Create Activity</h1>

      <p>Create an activity and let people nearby request to join.</p>

      {message && (
        <div
          style={{
            marginTop: 16,
            padding: 12,
            borderRadius: 10,
            background: "#f3f4f6",
          }}
        >
          {message}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        style={{
          display: "grid",
          gap: 16,
          marginTop: 24,
        }}
      >
        <label style={{ display: "block" }}>
          <span>Title</span>
          <input
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Weekend Football"
            required
            style={inputStyle}
          />
        </label>

        <label style={{ display: "block" }}>
          <span>Description</span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Let's play football and meet new people."
            required
            rows={5}
            style={inputStyle}
          />
        </label>

        <label style={{ display: "block" }}>
          <span>Category</span>
          <input
            type="text"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            placeholder="e.g. Movie, Dinner, Drive, Football, Coffee..."
            required
            style={inputStyle}
          />
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              marginTop: 8,
            }}
          >
            {CATEGORY_SUGGESTIONS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                style={{
                  padding: "6px 12px",
                  borderRadius: 999,
                  border:
                    category.toLowerCase() === item.toLowerCase()
                      ? "1px solid #345548"
                      : "1px solid #d1d5db",
                  background:
                    category.toLowerCase() === item.toLowerCase()
                      ? "#345548"
                      : "#ffffff",
                  color:
                    category.toLowerCase() === item.toLowerCase()
                      ? "#ffffff"
                      : "#374151",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {item}
              </button>
            ))}
          </div>
        </label>

        <label style={{ display: "block" }}>
          <span>Start date and time</span>
          <input
            type="datetime-local"
            value={startsAt}
            onChange={(event) => setStartsAt(event.target.value)}
            required
            style={inputStyle}
          />
        </label>

        <label style={{ display: "block" }}>
          <span>End date and time</span>
          <input
            type="datetime-local"
            value={endsAt}
            onChange={(event) => setEndsAt(event.target.value)}
            style={inputStyle}
          />
        </label>

        <label style={{ display: "block" }}>
          <span>Maximum participants (min 2, includes you)</span>
          <input
            type="number"
            min="2"
            max="100"
            value={capacity}
            onChange={(event) => setCapacity(event.target.value)}
            required
            style={inputStyle}
          />
        </label>

        <label style={{ display: "block" }}>
          <span>City</span>
          <input
            type="text"
            value={city}
            onChange={(event) => setCity(event.target.value)}
            placeholder="Pune"
            required
            style={inputStyle}
          />
        </label>

        <label style={{ display: "block" }}>
          <span>Country</span>
          <input
            type="text"
            value={country}
            onChange={(event) => setCountry(event.target.value)}
            placeholder="India"
            required
            style={inputStyle}
          />
        </label>

        <div>
          <h3>Activity Location</h3>

          <p style={{ marginTop: 0 }}>
            Add the place where the activity will actually happen.
          </p>

          <label style={{ display: "block" }}>
            <span>Venue name</span>
            <input
              type="text"
              value={venueName}
              onChange={(event) => setVenueName(event.target.value)}
              placeholder="e.g. XYZ Sports Ground, Club, Cafe..."
              style={inputStyle}
            />
          </label>

          <label style={{ display: "block", marginTop: 12 }}>
            <span>Venue address</span>
            <textarea
              value={venueAddress}
              onChange={(event) => setVenueAddress(event.target.value)}
              placeholder="Exact meetup address (only shared with accepted participants)"
              rows={3}
              style={inputStyle}
            />
          </label>

          <div style={{ marginTop: 16 }}>
            <ActivityLocationPicker
              latitude={latitude ? Number(latitude) : null}
              longitude={longitude ? Number(longitude) : null}
              onLocationChange={(lat, lng) => {
                setLatitude(lat.toFixed(6));
                setLongitude(lng.toFixed(6));
              }}
            />
          </div>

          <button
            type="button"
            onClick={useMyLocation}
            disabled={loadingLocation}
            style={{
              marginTop: 12,
              padding: "10px 16px",
              borderRadius: 10,
              border: "1px solid #ccc",
              cursor: loadingLocation ? "not-allowed" : "pointer",
            }}
          >
            {loadingLocation
              ? "Getting location..."
              : "Use My Current Location"}
          </button>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 12,
              marginTop: 12,
            }}
          >
            <input
              type="number"
              step="any"
              value={latitude}
              onChange={(event) => setLatitude(event.target.value)}
              placeholder="Latitude"
              style={inputStyle}
              required
            />

            <input
              type="number"
              step="any"
              value={longitude}
              onChange={(event) => setLongitude(event.target.value)}
              placeholder="Longitude"
              style={inputStyle}
              required
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={creating}
          style={{
            padding: "14px 20px",
            borderRadius: 12,
            border: "none",
            cursor: creating ? "not-allowed" : "pointer",
            fontSize: 16,
            fontWeight: 600,
          }}
        >
          {creating ? "Creating..." : "Create Activity"}
        </button>
      </form>
    </main>
  );
}

const inputStyle: React.CSSProperties = {
  display: "block",
  width: "100%",
  marginTop: 6,
  padding: "12px",
  borderRadius: 10,
  border: "1px solid #ccc",
  boxSizing: "border-box",
};
