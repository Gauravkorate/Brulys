"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PhotoPicker from "./PhotoPicker";

const API_URL = "http://localhost:5000/api";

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

const questionList = [
  "My ideal weekend is...",
  "Something I can talk about for hours...",
  "The perfect meetup for me is...",
];

function toggleItem(
  item: string,
  update: React.Dispatch<React.SetStateAction<string[]>>,
) {
  update((previous) =>
    previous.includes(item)
      ? previous.filter((value) => value !== item)
      : [...previous, item],
  );
}

export default function Profile() {
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [photos, setPhotos] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [showPreview, setShowPreview] = useState(false);

  const [form, setForm] = useState({
    name: "",
    gender: "",
    city: "",
    bio: "",
    country: "",
    sexualOrientation: "",
    profession: "",
    university: "",
    company: "",
  });

  const [languages, setLanguages] = useState<string[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [lookingFor, setLookingFor] = useState<string[]>([]);

  const [questions, setQuestions] = useState(
    questionList.map((question) => ({ question, answer: "" })),
  );

  const stepTitles = ["Basic information", "About you", "Profile questions"];

  function handleChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) {
    const { name, value } = e.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function updateQuestion(index: number, answer: string) {
    setQuestions((previous) =>
      previous.map((item, i) => (i === index ? { ...item, answer } : item)),
    );
  }

  function goToStep(next: number) {
    setMessage("");
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function nextStep() {
    setMessage("");

    if (step === 1) {
      if (
        !form.name.trim() ||
        !form.gender ||
        !form.city.trim() ||
        !form.country.trim() ||
        !form.bio.trim()
      ) {
        setMessage("Please complete all required fields.");
        return;
      }

      goToStep(2);
      return;
    }

    if (step === 2) {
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

      goToStep(3);
    }
  }

  async function handleSubmit(
    e: Parameters<NonNullable<React.ComponentProps<"form">["onSubmit"]>>[0],
  ) {
    e.preventDefault();
    setMessage("");

    if (step !== 3) {
      nextStep();
      return;
    }

    if (!showPreview) {
      setShowPreview(true);
      return;
    }

    setLoading(true);

    setLoading(true);

    try {
      // 1. Create the profile first.
      const res = await fetch(`${API_URL}/profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: form.name.trim(),
          gender: form.gender,
          city: form.city.trim(),
          bio: form.bio.trim(),
          country: form.country.trim(),
          sexualOrientation: form.sexualOrientation || undefined,
          profession: form.profession.trim() || undefined,
          university: form.university.trim() || undefined,
          company: form.company.trim() || undefined,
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

      const profileId = data.profile?.id;

      if (!profileId) {
        setMessage(
          "Profile was created, but the server did not return its ID. Please contact support before retrying.",
        );
        return;
      }

      // 2. Upload photos only when the user selected some.
      if (photos.length > 0) {
        const photoData = new FormData();

        photos.forEach((photo) => {
          photoData.append("photos", photo);
        });

        const photoRes = await fetch(
          `${API_URL}/profile/${encodeURIComponent(profileId)}/photos`,
          {
            method: "POST",
            credentials: "include",
            body: photoData,
          },
        );

        const photoResult = await photoRes.json();

        if (!photoRes.ok) {
          setMessage(
            `Your profile was created, but photo upload failed: ${
              photoResult.message || "Please try again."
            } You can retry the photo upload without creating another profile.`,
          );
          return;
        }
      }

      setMessage(
        photos.length > 0
          ? "Profile and photos saved successfully!"
          : "Profile created successfully!",
      );

      setTimeout(() => {
        router.replace("/explore");
      }, 800);
    } catch {
      setMessage(
        "Unable to complete your request. Check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  function renderOptions(
    options: string[],
    selected: string[],
    update: React.Dispatch<React.SetStateAction<string[]>>,
  ) {
    return (
      <div className="option-list">
        {options.map((item) => {
          const active = selected.includes(item);

          return (
            <button
              type="button"
              key={item}
              className={`option-chip ${active ? "selected" : ""}`}
              aria-pressed={active}
              onClick={() => toggleItem(item, update)}
            >
              {active && <span aria-hidden="true">✓ </span>}
              {item}
            </button>
          );
        })}
      </div>
    );
  }

  if (showPreview) {
    return (
      <main className="profile-page">
        <header className="page-intro">
          <p className="eyebrow">WELCOME TO BRULYS</p>
          <h1>Review your profile</h1>
          <p>Check your details before continuing.</p>
        </header>

        <section className="wizard-panel">
          <h2>{form.name}</h2>
          <p>{form.gender}</p>
          <p>
            {form.city}, {form.country}
          </p>

          <h3>About me</h3>
          <p>{form.bio}</p>

          {form.profession && <p>Profession: {form.profession}</p>}
          {form.university && <p>University: {form.university}</p>}
          {form.company && <p>Company: {form.company}</p>}

          <h3>Languages</h3>
          <p>{languages.join(", ")}</p>

          <h3>Interests</h3>
          <p>{interests.join(", ")}</p>

          <h3>Looking for</h3>
          <p>{lookingFor.join(", ")}</p>

          <h3>My answers</h3>
          {questions
            .filter((item) => item.answer.trim())
            .map((item) => (
              <div key={item.question}>
                <strong>{item.question}</strong>
                <p>{item.answer}</p>
              </div>
            ))}

          <div className="wizard-actions">
            <button
              type="button"
              className="back-button"
              onClick={() => setShowPreview(false)}
              disabled={loading}
            >
              Edit Profile
            </button>

            <button
              type="button"
              className="continue-button"
              disabled={loading}
              onClick={() => {
                const formElement = document.getElementById(
                  "profile-confirm-form",
                ) as HTMLFormElement | null;

                formElement?.requestSubmit();
              }}
            >
              {loading ? "Saving Profile..." : "Confirm & Continue"}
            </button>
          </div>

          {message && <p role="status">{message}</p>}
        </section>

        <form
          id="profile-confirm-form"
          onSubmit={handleSubmit}
          style={{ display: "none" }}
        />
      </main>
    );
  }

  return (
    <main className="profile-page">
      <header className="page-intro">
        <p className="eyebrow">WELCOME TO BRULYS</p>
        <h1>Create your profile</h1>
        <p>Tell people a little about yourself.</p>
      </header>

      <form onSubmit={handleSubmit} noValidate>
        <div className="wizard-header">
          <div className="wizard-meta">
            <span>STEP {step} OF 3</span>
            <span>{Math.round((step / 3) * 100)}%</span>
          </div>

          <progress
            className="wizard-progress-accessible"
            max={3}
            value={step}
            aria-label={`Profile setup step ${step} of 3`}
          />
          <div className="wizard-progress" aria-hidden="true">
            {[1, 2, 3].map((number) => (
              <div
                key={number}
                className={`progress-segment ${number <= step ? "active" : ""}`}
              />
            ))}
          </div>

          <h2>{stepTitles[step - 1]}</h2>

          <p className="step-description">
            {step === 1 && "First, let's get to know the basics about you."}
            {step === 2 &&
              "Share your interests and the connections you want to make."}
            {step === 3 && "Add a few answers to help people get to know you."}
          </p>
        </div>

        {step === 1 && (
          <section className="wizard-panel" key="basic-info">
            <PhotoPicker onChange={setPhotos} />

            <div className="profile-field">
              <label className="field-label" htmlFor="profile-name">
                Name <span>*</span>
              </label>
              <input
                id="profile-name"
                name="name"
                placeholder="What should people call you?"
                value={form.name}
                onChange={handleChange}
                autoComplete="name"
                maxLength={100}
                required
              />
            </div>

            <div className="profile-field">
              <label className="field-label" htmlFor="profile-gender">
                Gender <span>*</span>
              </label>
              <select
                id="profile-gender"
                name="gender"
                value={form.gender}
                onChange={handleChange}
                required
              >
                <option
                  value=""
                  style={{ backgroundColor: "#fffaf8", color: "#292020" }}
                >
                  Select your gender
                </option>

                {genderList.map((item) => (
                  <option
                    key={item}
                    value={item}
                    style={{ backgroundColor: "#fffaf8", color: "#292020" }}
                  >
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="profile-field">
              <label className="field-label" htmlFor="profile-city">
                City / Area <span>*</span>
              </label>
              <input
                id="profile-city"
                name="city"
                placeholder="Enter your city or area"
                value={form.city}
                onChange={handleChange}
                autoComplete="address-level2"
                maxLength={100}
                required
              />
            </div>

            <div className="profile-field">
              <label className="field-label" htmlFor="profile-country">
                Country <span>*</span>
              </label>
              <input
                id="profile-country"
                name="country"
                placeholder="Enter your country"
                value={form.country}
                onChange={handleChange}
                autoComplete="country-name"
                maxLength={100}
                required
              />
            </div>

            <div className="profile-field">
              <label className="field-label" htmlFor="profile-bio">
                About you <span>*</span>
              </label>
              <textarea
                id="profile-bio"
                name="bio"
                placeholder="Tell people a little about yourself..."
                value={form.bio}
                onChange={handleChange}
                maxLength={1000}
                rows={5}
                required
              />
              <p className="field-hint">
                Share your personality, interests, or what you enjoy doing.
              </p>
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="wizard-panel" key="about-you">
            <div className="section-heading">
              <h3>Work & education</h3>
              <p>These details are optional.</p>
            </div>

            <input
              name="profession"
              placeholder="Profession"
              value={form.profession}
              onChange={handleChange}
              maxLength={100}
            />

            <input
              name="university"
              placeholder="University / College"
              value={form.university}
              onChange={handleChange}
              maxLength={150}
            />

            <input
              name="company"
              placeholder="Company"
              value={form.company}
              onChange={handleChange}
              maxLength={150}
            />

            <div className="section-heading">
              <h3>Languages</h3>
              <p>Select all the languages you speak. Choose at least one.</p>
            </div>
            {renderOptions(languagesList, languages, setLanguages)}

            <div className="section-heading">
              <h3>Interests</h3>
              <p>What do you enjoy doing?</p>
            </div>
            {renderOptions(interestsList, interests, setInterests)}

            <div className="section-heading">
              <h3>What are you here for?</h3>
              <p>Choose what you want to get out of BRULYS.</p>
            </div>
            {renderOptions(lookingForList, lookingFor, setLookingFor)}
          </section>
        )}

        {step === 3 && (
          <section className="wizard-panel" key="profile-questions">
            <div className="section-heading">
              <h3>Profile questions</h3>
              <p>
                Your answers can help start a conversation. These are optional.
              </p>
            </div>

            {questions.map((item, index) => (
              <div className="question-field" key={item.question}>
                <label className="field-label" htmlFor={`question-${index}`}>
                  {item.question}
                </label>
                <textarea
                  id={`question-${index}`}
                  placeholder="Write your answer..."
                  value={item.answer}
                  onChange={(e) => updateQuestion(index, e.target.value)}
                  maxLength={500}
                  rows={4}
                />
              </div>
            ))}

            <div className="finish-note">
              <span aria-hidden="true">✦</span>
              <p>You can update your profile details later.</p>
            </div>
          </section>
        )}

        {message && (
          <p className="form-message" role="status" aria-live="polite">
            {message}
          </p>
        )}

        <div className="wizard-actions">
          {step > 1 ? (
            <button
              type="button"
              className="back-button"
              onClick={() => goToStep(step - 1)}
              disabled={loading}
            >
              <span aria-hidden="true">←</span> Back
            </button>
          ) : (
            <span />
          )}

          {step < 3 ? (
            <button
              type="button"
              className="continue-button"
              onClick={nextStep}
            >
              Continue <span aria-hidden="true">→</span>
            </button>
          ) : (
            <button
              type="submit"
              className="continue-button"
              disabled={loading}
            >
              {loading
                ? "Saving Profile..."
                : showPreview
                  ? "Confirm & Continue"
                  : "Preview Profile"}
              {!loading && <span aria-hidden="true"> →</span>}
            </button>
          )}
        </div>
      </form>

      <style jsx global>{`
        .profile-page .wizard-panel select {
          color: #292020;
        }

        .profile-page .wizard-panel select option {
          background-color: #fffaf8;
          color: #292020;
        }

        body {
          margin: 0;
          background: #803c3c;
          color: #fff8f5;
          font-family: Arial, Helvetica, sans-serif;
        }

        .profile-page {
          box-sizing: border-box;
          width: 100%;
          max-width: 820px;
          min-height: 100vh;
          margin: 0 auto;
          padding: 42px 24px 64px;
          color: #fff8f5;
        }

        .page-intro {
          margin-bottom: 34px;
        }

        .page-intro .eyebrow {
          margin: 0 0 12px;
          color: #f4d5a0;
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .page-intro h1 {
          margin: 0 0 12px;
          font-size: clamp(30px, 5vw, 42px);
          line-height: 1.15;
          letter-spacing: -1px;
        }

        .page-intro > p:last-child {
          margin: 0;
          color: #f0dada;
          line-height: 1.6;
        }

        .profile-page form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .wizard-header {
          margin-bottom: 4px;
        }

        .wizard-meta {
          display: flex;
          justify-content: space-between;
          margin-bottom: 12px;
          color: #f4d5a0;
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .visually-hidden {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border: 0;
        }

        .wizard-progress {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 8px;
          margin-bottom: 28px;
        }

        .progress-segment {
          height: 5px;
          border-radius: 99px;
          background: rgb(255 255 255 / 22%);
          transition: background 180ms ease;
        }

        .progress-segment.active {
          background: #f4d5a0;
        }

        .wizard-header h2 {
          margin: 0 0 8px;
          font-size: clamp(25px, 4vw, 32px);
          letter-spacing: -0.5px;
        }

        .step-description {
          margin: 0;
          color: #f0dada;
          line-height: 1.6;
        }

        .wizard-panel {
          display: flex;
          flex-direction: column;
          gap: 12px;
          animation: brulysFadeIn 180ms ease;
        }

        .profile-page .wizard-panel > input:not([type="checkbox"]),
        .profile-page .wizard-panel > select,
        .profile-page .wizard-panel textarea {
          box-sizing: border-box;
          width: 100%;
          min-width: 0;
          padding: 15px 16px;
          border: 1px solid #e2c6c0;
          border-radius: 12px;
          background: #fffaf8;
          color: #292020;
          font: inherit;
          outline: none;
          transition:
            border-color 180ms ease,
            box-shadow 180ms ease;
        }

        .profile-page .wizard-panel input:focus,
        .profile-page .wizard-panel select:focus,
        .profile-page .wizard-panel textarea:focus {
          border-color: #f4d5a0;
          box-shadow: 0 0 0 3px rgb(244 213 160 / 22%);
        }

        .profile-page .wizard-panel textarea {
          min-height: 110px;
          resize: vertical;
          line-height: 1.6;
        }

        .field-label {
          margin-top: 8px;
          color: #fff8f5;
          font-size: 14px;
          font-weight: 700;
        }

        .field-label span {
          color: #f4d5a0;
        }

        .field-hint {
          margin: -4px 0 8px;
          color: #f0dada;
          font-size: 12px;
          line-height: 1.5;
        }

        .section-heading {
          margin-top: 18px;
        }

        .section-heading:first-child {
          margin-top: 0;
        }

        .section-heading h3 {
          margin: 0 0 6px;
          font-size: 20px;
        }

        .section-heading p {
          margin: 0 0 8px;
          color: #f0dada;
          font-size: 14px;
          line-height: 1.6;
        }

        .option-list {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 9px;
          margin-bottom: 8px;
        }

        .option-chip {
          padding: 10px 15px;
          border: 1px solid #ead3cd;
          border-radius: 999px;
          background: #fff7f4;
          color: #603030;
          font: inherit;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition:
            background 150ms ease,
            color 150ms ease,
            transform 150ms ease;
        }

        .option-chip:hover {
          transform: translateY(-1px);
        }

        .option-chip.selected {
          border-color: #f4d5a0;
          background: #f4d5a0;
          color: #492323;
        }

        .question-field {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .finish-note {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 10px;
          padding: 15px;
          border: 1px solid rgb(255 255 255 / 18%);
          border-radius: 12px;
          background: rgb(47 19 19 / 18%);
        }

        .finish-note span {
          color: #f4d5a0;
          font-size: 22px;
        }

        .finish-note p {
          margin: 0;
          color: #f0dada;
          font-size: 14px;
          line-height: 1.5;
        }

        .wizard-actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-top: 10px;
        }

        .wizard-actions button {
          min-height: 48px;
          padding: 13px 22px;
          border-radius: 12px;
          font: inherit;
          font-weight: 800;
          cursor: pointer;
          transition:
            transform 150ms ease,
            background 150ms ease;
        }

        .wizard-actions button:focus-visible,
        .option-chip:focus-visible {
          outline: 3px solid #f4d5a0;
          outline-offset: 3px;
        }

        .wizard-actions button:disabled {
          cursor: not-allowed;
          opacity: 0.65;
        }

        .back-button {
          border: 1px solid rgb(255 255 255 / 35%);
          background: transparent;
          color: #fff8f5;
        }

        .continue-button {
          margin-left: auto;
          border: 0;
          background: #fff1e8;
          color: #713434;
          box-shadow: 0 8px 20px rgb(35 10 10 / 15%);
        }

        .continue-button:hover:not(:disabled) {
          transform: translateY(-1px);
          background: #ffffff;
        }

        .form-message {
          margin: 0;
          padding: 12px 14px;
          border: 1px solid rgb(255 241 232 / 35%);
          border-radius: 10px;
          color: #fff1e8;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        @keyframes brulysFadeIn {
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
          .profile-page {
            padding: 28px 16px 44px;
          }

          .wizard-actions button {
            flex: 1;
          }

          .option-chip {
            padding: 9px 12px;
            font-size: 13px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .wizard-panel {
            animation: none;
          }

          .option-chip,
          .wizard-actions button,
          .progress-segment {
            transition: none;
          }
        }
        .profile-field {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .profile-field .field-label {
          margin-top: 4px;
        }

        .profile-field input,
        .profile-field select,
        .profile-field textarea {
          width: 100%;
          box-sizing: border-box;
        }

        .profile-field .field-hint {
          margin: 0;
          color: #f0dada;
          font-size: 13px;
          line-height: 1.5;
        }
      `}</style>
    </main>
  );
}
