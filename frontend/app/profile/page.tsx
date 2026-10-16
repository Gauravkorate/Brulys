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
  const [step, setStep] = useState(1);

  const stepTitles = [
    "Basic information",
    "Education & languages",
    "Interests & goals",
    "Location & notifications",
  ];

  function nextStep() {
    setMessage("");

    if (step === 1) {
      if (
        !form.name.trim() ||
        !form.gender ||
        !form.bio.trim() ||
        !form.city.trim() ||
        !form.country.trim()
      ) {
        setMessage("Please complete all required fields.");
        return;
      }
    }

    if (step === 2 && languages.length === 0) {
      setMessage("Please select at least one language.");
      return;
    }

    if (step === 3) {
      if (interests.length === 0) {
        setMessage("Please select at least one interest.");
        return;
      }

      if (lookingFor.length === 0) {
        setMessage("Please select what you are looking for.");
        return;
      }
    }

    setStep((current) => Math.min(current + 1, 4));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function previousStep() {
    setMessage("");
    setStep((current) => Math.max(current - 1, 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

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
        credentials: "include",
        body: JSON.stringify({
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

      setTimeout(() => {
        router.replace("/explore");
      }, 1000);
    } catch {
      setMessage("Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  }

  function enableNearbyLocation() {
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
              credentials: "include",
              body: JSON.stringify({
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
    setLocationLoading(true);
    setLocationMessage("");

    try {
      const res = await fetch("http://localhost:5000/api/profile/location", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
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
      credentials: "include",
      body: JSON.stringify({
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
    <main
      className="profile-page"
      style={{
        maxWidth: "1000px",
        margin: "0 auto",
        padding: "40px 24px 64px",
      }}
    >
      <h1>Create Your BRULYS Profile</h1>

      <p>Tell people a little about yourself.</p>

      <form onSubmit={handleSubmit}>
        <div className="wizard-header">
          <p className="wizard-count">STEP {step} OF 4</p>

          <div className="wizard-progress">
            {[1, 2, 3, 4].map((number) => (
              <div
                key={number}
                className={`wizard-progress-segment ${
                  number <= step ? "active" : ""
                }`}
              />
            ))}
          </div>

          <h2>{stepTitles[step - 1]}</h2>

          <p className="wizard-description">
            {step === 1 && "Let's start with the basics about you."}
            {step === 2 && "Tell us about your background and languages."}
            {step === 3 && "Find people who share your interests."}
            {step === 4 &&
              "Choose optional settings for your BRULYS experience."}
          </p>
        </div>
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

        <div className="wizard-actions">
          {step > 1 && (
            <button
              type="button"
              className="wizard-back"
              onClick={previousStep}
              disabled={loading}
            >
              Back
            </button>
          )}

          {step < 4 ? (
            <button type="button" className="wizard-next" onClick={nextStep}>
              Continue
              <span aria-hidden="true"> →</span>
            </button>
          ) : (
            <button type="submit" className="wizard-next" disabled={loading}>
              {loading ? "Creating profile..." : "Create Profile"}
            </button>
          )}
        </div>

        {message && (
          <p role="status" aria-live="polite" className="wizard-message">
            {message}
          </p>
        )}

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

      <style jsx global>
        {`
          body {
            margin: 0;
            background: #803c3c;
            color: #fff8f5;
            font-family: Arial, Helvetica, sans-serif;
          }

          .profile-page {
            min-height: 100vh;
            color: #fff8f5;
          }

          .profile-page h1 {
            margin: 0 0 10px;
            font-size: clamp(28px, 4vw, 38px);
            font-weight: 800;
            letter-spacing: -0.8px;
          }

          .profile-page > p {
            margin: 0 0 28px;
            color: #f0dada;
            line-height: 1.6;
          }

          .profile-page form {
            display: flex;
            flex-direction: column;
            gap: 14px;
          }

          .profile-page h2 {
            margin: 26px 0 8px;
            font-size: 20px;
            font-weight: 700;
            letter-spacing: -0.2px;
          }

          .profile-page input:not([type="checkbox"]),
          .profile-page select,
          .profile-page textarea {
            box-sizing: border-box;
            width: 100%;
            min-width: 0;
            padding: 14px 16px;
            border: 1px solid #d8b6b6;
            border-radius: 12px;
            background: #fffaf8;
            color: #292020;
            font: inherit;
            outline: none;
            transition:
              border-color 180ms ease,
              box-shadow 180ms ease;
          }

          .profile-page textarea {
            min-height: 120px;
            resize: vertical;
            line-height: 1.6;
          }

          .profile-page input:focus,
          .profile-page select:focus,
          .profile-page textarea:focus {
            border-color: #f4d5a0;
            box-shadow: 0 0 0 3px rgb(244 213 160 / 22%);
          }

          .profile-page input::placeholder,
          .profile-page textarea::placeholder {
            color: #827272;
          }

          .profile-page form > div {
            line-height: 1.5;
          }

          .profile-page form > div:has(button) {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 9px;
          }

          .profile-page form button {
            font: inherit;
            cursor: pointer;
            transition:
              transform 160ms ease,
              background 160ms ease,
              box-shadow 160ms ease;
          }

          .profile-page form button:disabled {
            cursor: not-allowed;
            opacity: 0.65;
          }

          .profile-page form > div button {
            margin: 0 !important;
            padding: 10px 15px !important;
            border: 1px solid #e5c4c4;
            border-radius: 999px;
            background: #fff7f4 !important;
            color: #603030 !important;
            font-size: 14px;
            font-weight: 600;
          }

          .profile-page form > div button:hover {
            transform: translateY(-1px);
          }

          .profile-page form > div button:focus-visible {
            outline: 3px solid #f4d5a0;
            outline-offset: 3px;
          }

          .profile-page form > div button[style*="background: rgb(0, 0, 0)"],
          .profile-page form > div button[style*="background: #000"] {
            background: #321919 !important;
            color: #fff !important;
            border-color: #321919;
          }

          .profile-page form section {
            padding: 24px !important;
            border: 1px solid rgb(255 245 240 / 22%) !important;
            border-radius: 18px !important;
            background: rgb(47 19 19 / 22%);
          }

          .profile-page form section h2 {
            margin-top: 0;
          }

          .profile-page form section p {
            color: #f1dede;
            line-height: 1.6;
          }

          .profile-page form section label {
            color: #fff8f5;
            line-height: 1.8;
          }

          .profile-page input[type="checkbox"] {
            width: 17px;
            height: 17px;
            margin-right: 8px;
            accent-color: #f4d5a0;
            vertical-align: middle;
          }

          .profile-page form > button[type="submit"] {
            align-self: flex-start;
            min-width: 200px;
            margin-top: 12px;
            padding: 15px 24px;
            border: 0;
            border-radius: 12px;
            background: #fff1e8;
            color: #713434;
            font-size: 16px;
            font-weight: 800;
            box-shadow: 0 8px 20px rgb(35 10 10 / 18%);
          }

          .profile-page form > button[type="submit"]:hover:not(:disabled) {
            transform: translateY(-2px);
            background: #ffffff;
            box-shadow: 0 12px 24px rgb(35 10 10 / 24%);
          }

          .profile-page form > p[role="status"] {
            overflow-wrap: anywhere;
          }

          @media (min-width: 760px) {
            .profile-page form {
              gap: 16px;
            }

            .profile-page form > input,
            .profile-page form > select,
            .profile-page form > textarea {
              max-width: 100%;
            }
          }

          @media (max-width: 600px) {
            .profile-page {
              padding: 28px 16px 44px !important;
            }

            .profile-page form section {
              padding: 18px !important;
            }

            .profile-page h2 {
              font-size: 18px;
            }

            .profile-page form > button[type="submit"] {
              width: 100%;
            }
          }
          .profile-page {
            max-width: 780px !important;
          }

          .wizard-header {
            margin-bottom: 20px;
          }

          .wizard-count {
            margin: 0 0 12px;
            color: #f4d5a0;
            font-size: 12px;
            font-weight: 800;
            letter-spacing: 2px;
          }

          .wizard-progress {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 8px;
            margin-bottom: 28px;
          }

          .wizard-progress-segment {
            height: 5px;
            border-radius: 99px;
            background: rgb(255 255 255 / 20%);
            transition: background 180ms ease;
          }

          .wizard-progress-segment.active {
            background: #f4d5a0;
          }

          .wizard-header h2 {
            margin: 0 0 8px !important;
            font-size: clamp(24px, 4vw, 32px) !important;
          }

          .wizard-description {
            margin: 0 0 24px;
            color: #f0dada;
            line-height: 1.6;
          }

          .wizard-panel {
            display: flex;
            flex-direction: column;
            gap: 14px;
            animation: wizardFadeIn 180ms ease;
          }

          .wizard-panel h2 {
            margin-top: 20px;
          }

          .wizard-actions {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 12px;
            margin-top: 28px;
          }

          .wizard-actions button {
            min-height: 48px;
            padding: 12px 22px;
            border-radius: 12px;
            font-weight: 800;
          }

          .wizard-next {
            margin-left: auto;
            border: 0;
            background: #fff1e8;
            color: #713434;
          }

          .wizard-back {
            border: 1px solid rgb(255 255 255 / 30%);
            background: transparent;
            color: #fff8f5;
          }

          .wizard-message {
            color: #fff1e8;
            overflow-wrap: anywhere;
          }

          @keyframes wizardFadeIn {
            from {
              opacity: 0;
              transform: translateY(5px);
            }

            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          @media (max-width: 600px) {
            .wizard-actions button {
              flex: 1;
            }
          }
        `}
      </style>
    </main>
  );
}
