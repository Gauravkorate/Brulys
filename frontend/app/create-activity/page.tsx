"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

const API = "http://localhost:5000";

const categories = [
  "Sports",
  "Food",
  "Travel",
  "Gaming",
  "Music",
  "Movies",
  "Study",
  "Fitness",
  "Outdoor",
  "Networking",
  "Social",
  "Other",
];

export default function CreateActivityPage() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Social");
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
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
      capacityNumber < 1 ||
      capacityNumber > 100
    ) {
      setMessage("Capacity must be between 1 and 100.");
      setCreating(false);
      return;
    }

    try {
      const response = await fetch(`${API}/api/activities`, {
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
        error instanceof Error
          ? error.message
          : "Unable to create activity",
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

      <p>
        Create an activity and let people nearby request to join.
      </p>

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
        <label>
          Title
          <input
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Weekend Football"
            required
            style={inputStyle}
          />
        </label>

        <label>
          Description
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Let's play football and meet new people."
            required
            rows={5}
            style={inputStyle}
          />
        </label>

        <label>
          Category
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            style={inputStyle}
          >
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label>
          Start date and time
          <input
            type="datetime-local"
            value={startsAt}
            onChange={(event) => setStartsAt(event.target.value)}
            required
            style={inputStyle}
          />
        </label>

        <label>
          End date and time
          <input
            type="datetime-local"
            value={endsAt}
            onChange={(event) => setEndsAt(event.target.value)}
            style={inputStyle}
          />
        </label>

        <label>
          Maximum participants
          <input
            type="number"
            min="1"
            max="100"
            value={capacity}
            onChange={(event) => setCapacity(event.target.value)}
            required
            style={inputStyle}
          />
        </label>

        <label>
          City
          <input
            type="text"
            value={city}
            onChange={(event) => setCity(event.target.value)}
            placeholder="Pune"
            required
            style={inputStyle}
          />
        </label>

        <label>
          Country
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
          <label>
            Latitude
            <input
              type="number"
              step="any"
              value={latitude}
              onChange={(event) => setLatitude(event.target.value)}
              placeholder="18.5204"
              required
              style={inputStyle}
            />
          </label>

          <label style={{ display: "block", marginTop: 12 }}>
            Longitude
            <input
              type="number"
              step="any"
              value={longitude}
              onChange={(event) => setLongitude(event.target.value)}
              placeholder="73.8567"
              required
              style={inputStyle}
            />
          </label>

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
            {loadingLocation ? "Getting location..." : "Use My Location"}
          </button>
        </div>

        <label>
          Venue name
          <input
            type="text"
            value={venueName}
            onChange={(event) => setVenueName(event.target.value)}
            placeholder="XYZ Sports Ground"
            style={inputStyle}
          />
        </label>

        <label>
          Venue address
          <textarea
            value={venueAddress}
            onChange={(event) => setVenueAddress(event.target.value)}
            placeholder="Full venue address"
            rows={3}
            style={inputStyle}
          />
        </label>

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