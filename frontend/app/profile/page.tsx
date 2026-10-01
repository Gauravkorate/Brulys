"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PhotoPicker from "./PhotoPicker";

const languagesList = [
  "English",
  "Spanish",
  "Mandarin Chinese",
  "Hindi",
  "Arabic",
  "Portuguese",
  "French",
  "Bengali",
  "Russian",
  "Urdu",
  "Indonesian",
  "German",
  "Japanese",
  "Punjabi",
  "Marathi",
  "Telugu",
  "Turkish",
  "Korean",
  "Vietnamese",
  "Italian",
  "Tamil",
  "Persian",
  "Thai",
  "Gujarati",
  "Kannada",
  "Malay",
  "Dutch",
  "Polish",
  "Ukrainian",
  "Romanian",
  "Swahili",
];

const interestsList = [
  "Travel",
  "Food",
  "Music",
  "Movies",
  "Gaming",
  "Photography",
  "Sports",
  "Football",
  "Cricket",
  "Basketball",
  "Tennis",
  "Fitness",
  "Gym",
  "Running",
  "Cycling",
  "Hiking",
  "Trekking",
  "Dance",
  "Art",
  "Books",
  "Coding",
  "Technology",
  "Startups",
  "Business",
  "Fashion",
  "Cars",
  "Nature",
  "Cooking",
  "Coffee",
  "Nightlife",
  "Events",
  "Volunteering",
];

const lookingForList = [
  "Make new friends",
  "Find activity partners",
  "Explore new places",
  "Attend activities",
  "Meet people with similar interests",
  "Travel companions",
  "Social networking",
  "Professional networking",
];

const genderList = [
  "Woman",
  "Man",
  "Non-binary",
  "Genderqueer",
  "Agender",
  "Other",
  "Prefer not to say",
];

const orientationList = [
  "Straight / Heterosexual",
  "Gay",
  "Lesbian",
  "Bisexual",
  "Pansexual",
  "Asexual",
  "Queer",
  "Questioning",
  "Other",
  "Prefer not to say",
];

export default function Profile() {
  const router = useRouter();
  const [, setPhotos] = useState<File[]>([]);

  const [form, setForm] = useState({
    name: "",
    gender: "",
    sexualOrientation: "",
    bio: "",
    city: "",
    country: "",
    profession: "",
    university: "",
    company: "",
  });

  const [languages, setLanguages] = useState<string[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [lookingFor, setLookingFor] = useState<string[]>([]);

  const [locationLoading, setLocationLoading] = useState(false);
  const [locationEnabled, setLocationEnabled] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");

  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  const [activityNotifications, setActivityNotifications] = useState(true);

  const [messageNotifications, setMessageNotifications] = useState(true);

  const [notificationLoading, setNotificationLoading] = useState(false);

  const [notificationMessage, setNotificationMessage] = useState("");

  const [questions, setQuestions] = useState([
    { question: "My ideal weekend is...", answer: "" },
    {
      question: "Something I can talk about for hours...",
      answer: "",
    },
    {
      question: "The perfect meetup for me is...",
      answer: "",
    },
  ]);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  function handleChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  function toggleItem(
    item: string,
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>,
  ) {
    setList(
      list.includes(item)
        ? list.filter((value) => value !== item)
        : [...list, item],
    );
  }

  function updateQuestion(index: number, answer: string) {
    setQuestions((previous) =>
      previous.map((item, i) => (i === index ? { ...item, answer } : item)),
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const userId = localStorage.getItem("brulysUserId");

    if (!userId) {
      setMessage("User session missing. Please sign up again.");
      return;
    }

    if (languages.length === 0) {
      setMessage("Please select at least one language.");
      return;
    }

    if (interests.length === 0) {
      setMessage("Please select at least one interest.");
      return;
    }

    if (lookingFor.length === 0) {
      setMessage("Please select what you are looking for.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const res = await fetch("http://localhost:5000/api/profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId,
          ...form,
          languages,
          interests,
          lookingFor,
          questions,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage(data.message || "Profile creation failed.");
        return;
      }

      setMessage("Profile created successfully!");

      localStorage.removeItem("brulysUserId");

      setTimeout(() => {
        router.push("/");
      }, 1000);
    } catch {
      setMessage("Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  }

  function enableNearbyLocation() {
    const userId = localStorage.getItem("brulysUserId");

    if (!userId) {
      setLocationMessage("User session missing. Please sign up again.");
      return;
    }

    if (!navigator.geolocation) {
      setLocationMessage("Location is not supported by this browser.");
      return;
    }

    setLocationLoading(true);
    setLocationMessage("Waiting for location permission...");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const res = await fetch(
            "http://localhost:5000/api/profile/location",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                userId,
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
                enabled: true,
              }),
            },
          );

          const data = await res.json();

          if (!res.ok) {
            throw new Error(data.message || "Unable to save location");
          }

          setLocationEnabled(true);
          setLocationMessage(
            "Nearby location enabled. You can turn it off at any time.",
          );
        } catch (error) {
          setLocationMessage(
            error instanceof Error ? error.message : "Unable to save location.",
          );
        } finally {
          setLocationLoading(false);
        }
      },
      (error) => {
        setLocationLoading(false);

        if (error.code === error.PERMISSION_DENIED) {
          setLocationMessage(
            "Location permission was denied. You can allow it in browser settings.",
          );
        } else if (error.code === error.TIMEOUT) {
          setLocationMessage("Location request timed out. Please try again.");
        } else {
          setLocationMessage("Unable to detect your location.");
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 15000,
        maximumAge: 300000,
      },
    );
  }

  async function disableNearbyLocation() {
    const userId = localStorage.getItem("brulysUserId");

    if (!userId) {
      setLocationMessage("User session missing.");
      return;
    }

    setLocationLoading(true);
    setLocationMessage("");

    try {
      const res = await fetch("http://localhost:5000/api/profile/location", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId,
          enabled: false,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Unable to disable location");
      }

      setLocationEnabled(false);
      setLocationMessage("Nearby location disabled.");
    } catch (error) {
      setLocationMessage(
        error instanceof Error ? error.message : "Unable to disable location.",
      );
    } finally {
      setLocationLoading(false);
    }
  }
  async function saveNotificationPreferences(enabled: boolean) {
    const userId = localStorage.getItem("brulysUserId");

    if (!userId) {
      throw new Error("User session missing. Please sign up again.");
    }

    const res = await fetch("http://localhost:5000/api/profile/notifications", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        userId,
        enabled,
        activityNotifications,
        messageNotifications,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        data.message || "Unable to save notification preferences",
      );
    }

    setNotificationsEnabled(enabled);
    setNotificationMessage(data.message);
  }
  async function enableNotifications() {
    if (!("Notification" in window)) {
      setNotificationMessage(
        "Notifications are not supported by this browser.",
      );
      return;
    }

    if (Notification.permission === "denied") {
      setNotificationMessage(
        "Notifications are blocked. Allow them in your browser site settings.",
      );
      return;
    }

    setNotificationLoading(true);
    setNotificationMessage("");

    try {
      const permission =
        Notification.permission === "granted"
          ? "granted"
          : await Notification.requestPermission();

      if (permission !== "granted") {
        setNotificationMessage(
          "Notification permission was not granted. You can enable it later in browser settings.",
        );
        return;
      }

      await saveNotificationPreferences(true);
    } catch (error) {
      setNotificationMessage(
        error instanceof Error
          ? error.message
          : "Unable to enable notifications.",
      );
    } finally {
      setNotificationLoading(false);
    }
  }
  async function disableNotifications() {
    setNotificationLoading(true);
    setNotificationMessage("");

    try {
      await saveNotificationPreferences(false);
    } catch (error) {
      setNotificationMessage(
        error instanceof Error
          ? error.message
          : "Unable to pause notifications.",
      );
    } finally {
      setNotificationLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: "800px", margin: "40px auto", padding: "20px" }}>
      <h1>Create Your BRULYS Profile</h1>

      <p>Tell people a little about yourself.</p>

      <form onSubmit={handleSubmit}>
        <PhotoPicker onChange={setPhotos} />
        <h2>Basic Information</h2>

        <input
          name="name"
          placeholder="Name"
          value={form.name}
          onChange={handleChange}
          required
        />

        <select
          name="gender"
          value={form.gender}
          onChange={handleChange}
          required
        >
          <option value="">Select gender</option>
          {genderList.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>

        <select
          name="sexualOrientation"
          value={form.sexualOrientation}
          onChange={handleChange}
        >
          <option value="">Select sexual orientation</option>
          {orientationList.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>

        <textarea
          name="bio"
          placeholder="Tell people about yourself..."
          value={form.bio}
          onChange={handleChange}
          required
        />

        <input
          name="city"
          placeholder="City / Area"
          value={form.city}
          onChange={handleChange}
          required
        />

        <input
          name="country"
          placeholder="Country"
          value={form.country}
          onChange={handleChange}
          required
        />

        <h2>Work & Education</h2>

        <input
          name="profession"
          placeholder="Profession"
          value={form.profession}
          onChange={handleChange}
        />

        <input
          name="university"
          placeholder="University / College"
          value={form.university}
          onChange={handleChange}
        />

        <input
          name="company"
          placeholder="Company"
          value={form.company}
          onChange={handleChange}
        />

        <h2>Languages</h2>

        <div>
          {languagesList.map((item) => (
            <button
              type="button"
              key={item}
              onClick={() => toggleItem(item, languages, setLanguages)}
              style={{
                margin: "4px",
                padding: "8px",
                background: languages.includes(item) ? "#000" : "#eee",
                color: languages.includes(item) ? "#fff" : "#000",
              }}
            >
              {item}
            </button>
          ))}
        </div>

        <h2>Interests</h2>

        <div>
          {interestsList.map((item) => (
            <button
              type="button"
              key={item}
              onClick={() => toggleItem(item, interests, setInterests)}
              style={{
                margin: "4px",
                padding: "8px",
                background: interests.includes(item) ? "#000" : "#eee",
                color: interests.includes(item) ? "#fff" : "#000",
              }}
            >
              {item}
            </button>
          ))}
        </div>

        <h2>What are you here for?</h2>

        <div>
          {lookingForList.map((item) => (
            <button
              type="button"
              key={item}
              onClick={() => toggleItem(item, lookingFor, setLookingFor)}
              style={{
                margin: "4px",
                padding: "8px",
                background: lookingFor.includes(item) ? "#000" : "#eee",
                color: lookingFor.includes(item) ? "#fff" : "#000",
              }}
            >
              {item}
            </button>
          ))}
        </div>

        <h2>Profile Questions</h2>

        {questions.map((item, index) => (
          <div key={item.question}>
            <p>{item.question}</p>

            <textarea
              placeholder="Your answer..."
              value={item.answer}
              onChange={(e) => updateQuestion(index, e.target.value)}
            />
          </div>
        ))}

        <br />

        <button type="submit" disabled={loading}>
          {loading ? "Saving Profile..." : "Create Profile"}
        </button>

        {message && <p>{message}</p>}
        <section
          style={{
            marginTop: "24px",
            padding: "20px",
            border: "1px solid #ddd",
            borderRadius: "16px",
          }}
        >
          <h2>📍 Nearby Activities</h2>

          <p>
            Enable your location to center the Explore map near you and discover
            activities happening nearby.
          </p>

          <p>
            Your exact coordinates are stored privately and are not displayed on
            your public profile.
          </p>

          {!locationEnabled ? (
            <button
              type="button"
              onClick={enableNearbyLocation}
              disabled={locationLoading}
            >
              {locationLoading
                ? "Getting Location..."
                : "Enable Nearby Location"}
            </button>
          ) : (
            <button
              type="button"
              onClick={disableNearbyLocation}
              disabled={locationLoading}
            >
              {locationLoading ? "Updating..." : "Disable Location"}
            </button>
          )}

          {locationMessage && (
            <p role="status" aria-live="polite">
              {locationMessage}
            </p>
          )}
        </section>

        <section
          style={{
            marginTop: "24px",
            padding: "20px",
            border: "1px solid #ddd",
            borderRadius: "16px",
          }}
        >
          <h2>🔔 BRULYS Notifications</h2>

          <p>
            Get updates about nearby activities, join requests, messages and
            reminders.
          </p>

          <label style={{ display: "block", margin: "16px 0" }}>
            <input
              type="checkbox"
              checked={activityNotifications}
              onChange={(e) => setActivityNotifications(e.target.checked)}
            />{" "}
            Activity notifications
          </label>

          <label style={{ display: "block", margin: "16px 0" }}>
            <input
              type="checkbox"
              checked={messageNotifications}
              onChange={(e) => setMessageNotifications(e.target.checked)}
            />{" "}
            Message notifications
          </label>

          {!notificationsEnabled ? (
            <button
              type="button"
              onClick={enableNotifications}
              disabled={notificationLoading}
            >
              {notificationLoading ? "Enabling..." : "Enable Notifications"}
            </button>
          ) : (
            <div>
              <p role="status">✅ BRULYS notifications are enabled.</p>
              <button
                type="button"
                onClick={() => {
                  setNotificationLoading(true);
                  saveNotificationPreferences(true)
                    .catch((error) => {
                      setNotificationMessage(
                        error instanceof Error
                          ? error.message
                          : "Unable to save preferences.",
                      );
                    })
                    .finally(() => setNotificationLoading(false));
                }}
                disabled={notificationLoading}
              >
                Save Preferences
              </button>{" "}
              <button
                type="button"
                onClick={disableNotifications}
                disabled={notificationLoading}
              >
                {notificationLoading ? "Updating..." : "Pause Notifications"}
              </button>
            </div>
          )}

          {notificationMessage && (
            <p role="status" aria-live="polite">
              {notificationMessage}
            </p>
          )}
        </section>
      </form>
    </main>
  );
}
