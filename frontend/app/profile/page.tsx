"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import PhotoPicker from "./PhotoPicker";
import { API_URL, getPhotoUrl } from "../lib/api";

const API_BASE = `${API_URL}/api`;

type ExistingPhoto = {
  id: string;
  url: string;
  isPrimary: boolean;
  position: number;
};

type SavedQuestion = {
  id?: string;
  question: string;
  answer: string;
  position?: number;
};

type SavedProfile = {
  id: string;
  name: string;
  gender: string;
  sexualOrientation: string | null;
  bio: string;
  city: string;
  country: string;
  profession: string | null;
  university: string | null;
  company: string | null;
  languages: string[];
  interests: string[];
  lookingFor: string[];
  photos: ExistingPhoto[];
  questions: SavedQuestion[];
};

type ProfileMeta = {
  email: string;
  age: number;
  hostedCount: number;
  connectionsCount: number;
};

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

export default function ProfilePage() {
  const router = useRouter();

  const [initializing, setInitializing] = useState(true);
  const [authError, setAuthError] = useState("");
  const [hasProfile, setHasProfile] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [justCreated, setJustCreated] = useState(false);

  const [savedProfile, setSavedProfile] = useState<SavedProfile | null>(null);
  const [profileMeta, setProfileMeta] = useState<ProfileMeta | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  const [step, setStep] = useState(1);
  const [photos, setPhotos] = useState<File[]>([]);
  const [existingPhotos, setExistingPhotos] = useState<ExistingPhoto[]>([]);
  const [loading, setLoading] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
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

  const populateFormFromProfile = useCallback((existing: SavedProfile) => {
    setForm({
      name: existing.name ?? "",
      gender: existing.gender ?? "",
      city: existing.city ?? "",
      bio: existing.bio ?? "",
      country: existing.country ?? "",
      sexualOrientation: existing.sexualOrientation ?? "",
      profession: existing.profession ?? "",
      university: existing.university ?? "",
      company: existing.company ?? "",
    });
    setLanguages(Array.isArray(existing.languages) ? existing.languages : []);
    setInterests(Array.isArray(existing.interests) ? existing.interests : []);
    setLookingFor(
      Array.isArray(existing.lookingFor) ? existing.lookingFor : [],
    );
    setExistingPhotos(Array.isArray(existing.photos) ? existing.photos : []);

    const existingAnswers = new Map<string, string>();
    if (Array.isArray(existing.questions)) {
      for (const item of existing.questions) {
        if (
          typeof item.question === "string" &&
          typeof item.answer === "string"
        ) {
          existingAnswers.set(item.question, item.answer);
        }
      }
    }

    setQuestions(
      questionList.map((q) => ({
        question: q,
        answer: existingAnswers.get(q) ?? "",
      })),
    );
  }, []);

  const fetchMyProfileData = useCallback(async () => {
    const res = await fetch(`${API_BASE}/profile/me`, {
      credentials: "include",
      cache: "no-store",
    });

    const data = await res.json();

    if (!res.ok) {
      return {
        unauthorized: res.status === 401 || res.status === 403,
        errorMessage: data.message || "Please log in to view your profile.",
        profile: null as SavedProfile | null,
        meta: null as ProfileMeta | null,
      };
    }

    return {
      unauthorized: false,
      errorMessage: "",
      profile: (data.profile as SavedProfile | null) ?? null,
      meta: (data.meta as ProfileMeta | null) ?? null,
    };
  }, []);

  const applyLoadedProfile = useCallback(
    (result: {
      unauthorized: boolean;
      errorMessage: string;
      profile: SavedProfile | null;
      meta: ProfileMeta | null;
    }) => {
      if (result.unauthorized) {
        setAuthError(result.errorMessage);
        return;
      }

      if (result.meta) {
        setProfileMeta(result.meta);
      }

      if (result.profile) {
        setSavedProfile(result.profile);
        setHasProfile(true);
        setActivePhotoIndex(0);
        populateFormFromProfile(result.profile);
      } else {
        setSavedProfile(null);
        setHasProfile(false);
      }
    },
    [populateFormFromProfile],
  );

  const loadProfile = useCallback(async () => {
    try {
      const result = await fetchMyProfileData();
      applyLoadedProfile(result);
    } catch {
      setMessage("Unable to load your profile right now.");
    } finally {
      setInitializing(false);
    }
  }, [applyLoadedProfile, fetchMyProfileData]);

  useEffect(() => {
    let cancelled = false;

    fetchMyProfileData()
      .then((result) => {
        if (!cancelled) {
          applyLoadedProfile(result);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMessage("Unable to load your profile right now.");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setInitializing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [applyLoadedProfile, fetchMyProfileData]);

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

  function startEditing() {
    if (savedProfile) {
      populateFormFromProfile(savedProfile);
    }
    setPhotos([]);
    setStep(1);
    setShowPreview(false);
    setMessage("");
    setJustCreated(false);
    setIsEditing(true);
  }

  function cancelEditing() {
    if (savedProfile) {
      populateFormFromProfile(savedProfile);
    }
    setPhotos([]);
    setStep(1);
    setShowPreview(false);
    setMessage("");
    setIsEditing(false);
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // Redirect to login even if session already ended.
    } finally {
      setLoggingOut(false);
      router.push("/login");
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

    if (existingPhotos.length + photos.length > 5) {
      setMessage(
        `You already have ${existingPhotos.length} uploaded photo(s). You can upload at most ${Math.max(0, 5 - existingPhotos.length)} more.`,
      );
      return;
    }

    setLoading(true);

    const answeredQuestions = questions
      .map((item) => ({
        question: item.question.trim(),
        answer: item.answer.trim(),
      }))
      .filter((item) => item.answer.length > 0);

    const wasCreating = !hasProfile;

    try {
      const res = await fetch(
        hasProfile ? `${API_BASE}/profile/me` : `${API_BASE}/profile`,
        {
          method: hasProfile ? "PATCH" : "POST",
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
            questions: answeredQuestions,
          }),
        },
      );

      const data = await res.json();

      if (!res.ok) {
        setMessage(data.message || "Profile save failed.");
        return;
      }

      const profileId = data.profile?.id;

      if (!profileId) {
        setMessage(
          "Profile was saved, but the server did not return its ID.",
        );
        return;
      }

      if (photos.length > 0) {
        const photoData = new FormData();

        photos.forEach((photo) => {
          photoData.append("photos", photo);
        });

        const photoRes = await fetch(
          `${API_BASE}/profile/${encodeURIComponent(profileId)}/photos`,
          {
            method: "POST",
            credentials: "include",
            body: photoData,
          },
        );

        const photoResult = await photoRes.json();

        if (!photoRes.ok) {
          setMessage(
            `Your profile was saved, but photo upload failed: ${
              photoResult.message || "Please try again."
            }`,
          );
          await loadProfile();
          return;
        }
      }

      setPhotos([]);
      setShowPreview(false);
      setIsEditing(false);
      setStep(1);
      if (wasCreating) {
        setJustCreated(true);
      }
      await loadProfile();
      setMessage(
        wasCreating
          ? "Your profile is ready!"
          : "Profile updated successfully.",
      );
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
              {active ? "✓ " : ""}
              {item}
            </button>
          );
        })}
      </div>
    );
  }

  if (initializing) {
    return (
      <div className="profile-shell">
        <main className="profile-container">
          <div className="surface-card">
            <p className="muted-text">Loading your profile...</p>
          </div>
        </main>
        <ProfileStyles />
      </div>
    );
  }

  if (authError) {
    return (
      <div className="profile-shell">
        <main className="profile-container">
          <div className="surface-card">
            <h1 style={{ marginTop: 0 }}>Profile</h1>
            <p className="error-banner" role="alert">
              {authError}
            </p>
            <Link href="/login" className="btn-primary">
              Log in to continue
            </Link>
          </div>
        </main>
        <ProfileStyles />
      </div>
    );
  }

  // STATE A: Structured Profile Showcase for returning users
  if (hasProfile && !isEditing && savedProfile) {
    const profilePhotos = savedProfile.photos ?? [];
    const safeIndex =
      activePhotoIndex < profilePhotos.length ? activePhotoIndex : 0;
    const activePhoto = profilePhotos[safeIndex];
    const workLine = [
      savedProfile.profession,
      savedProfile.company,
      savedProfile.university,
    ]
      .filter(Boolean)
      .join(" · ");

    return (
      <div className="profile-shell">
        <main className="profile-container">
          {justCreated && (
            <div className="welcome-banner" role="status">
              <div>
                <strong>Welcome to BRULYS!</strong> Your profile is live.
              </div>
              <Link href="/explore" className="btn-primary">
                Explore Nearby Activities →
              </Link>
            </div>
          )}

          {message && !justCreated && (
            <div className="status-banner" role="status">
              {message}
            </div>
          )}

          {/* Hero Card */}
          <section className="surface-card hero-card">
            <div className="hero-media">
              {activePhoto ? (
                <Image
                  src={getPhotoUrl(activePhoto.url)}
                  alt={`${savedProfile.name}'s profile photo`}
                  width={320}
                  height={340}
                  unoptimized
                  className="hero-photo"
                />
              ) : (
                <div className="hero-avatar-fallback" aria-hidden="true">
                  {savedProfile.name.charAt(0).toUpperCase()}
                </div>
              )}

              {profilePhotos.length > 1 && (
                <div className="thumb-row">
                  {profilePhotos.map((photo, index) => (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => setActivePhotoIndex(index)}
                      className={
                        index === safeIndex ? "thumb-btn active" : "thumb-btn"
                      }
                      aria-label={`View photo ${index + 1}`}
                    >
                      <Image
                        src={getPhotoUrl(photo.url)}
                        alt={`Thumbnail ${index + 1}`}
                        width={56}
                        height={56}
                        unoptimized
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          borderRadius: 8,
                        }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="hero-info">
              <div className="hero-top">
                <div>
                  <span className="eyebrow">YOUR PROFILE</span>
                  <h1 className="profile-name">
                    {savedProfile.name}
                    {typeof profileMeta?.age === "number"
                      ? `, ${profileMeta.age}`
                      : ""}
                  </h1>
                  <p className="profile-location">
                    {savedProfile.city}, {savedProfile.country} ·{" "}
                    {savedProfile.gender}
                  </p>
                </div>
              </div>

              {workLine && <p className="work-line">{workLine}</p>}

              {profileMeta && (
                <div className="stats-strip">
                  <div className="stat-box">
                    <strong>{profileMeta.hostedCount}</strong>
                    <span>Hosted</span>
                  </div>
                  <div className="stat-box">
                    <strong>{profileMeta.connectionsCount}</strong>
                    <span>Connections</span>
                  </div>
                  <div className="stat-box email-stat">
                    <strong>Account</strong>
                    <span>{profileMeta.email}</span>
                  </div>
                </div>
              )}

              <div className="hero-actions">
                <button
                  type="button"
                  onClick={startEditing}
                  className="btn-primary"
                >
                  Edit Profile
                </button>
                <Link href="/settings" className="btn-secondary">
                  Settings
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  disabled={loggingOut}
                  className="btn-danger-outline"
                >
                  {loggingOut ? "Logging out..." : "Log out"}
                </button>
              </div>
            </div>
          </section>

          {/* About Card */}
          <section className="surface-card">
            <h2 className="section-title">About</h2>
            <p className="bio-text">{savedProfile.bio}</p>
          </section>

          {/* Interests, Languages & Looking For */}
          <section className="surface-card detail-grid">
            <div>
              <h2 className="section-title">Interests</h2>
              <div className="chip-row">
                {savedProfile.interests.map((item) => (
                  <span key={item} className="info-chip">
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h2 className="section-title">Languages</h2>
              <div className="chip-row">
                {savedProfile.languages.map((item) => (
                  <span key={item} className="info-chip muted">
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h2 className="section-title">Looking For</h2>
              <div className="chip-row">
                {savedProfile.lookingFor.map((item) => (
                  <span key={item} className="info-chip">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Profile Prompts */}
          {savedProfile.questions.length > 0 && (
            <section className="surface-card">
              <h2 className="section-title">Getting to Know Me</h2>
              <div className="prompts-grid">
                {savedProfile.questions.map((item, idx) => (
                  <div key={`${item.question}-${idx}`} className="prompt-item">
                    <p className="prompt-q">{item.question}</p>
                    <p className="prompt-a">{item.answer}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>
        <ProfileStyles />
      </div>
    );
  }

  // STATE B / C: First-time Onboarding or Editing Profile
  return (
    <div className="profile-shell">
      <main className="profile-container">
        {showPreview ? (
          <section className="surface-card">
            <div className="wizard-top-bar">
              <div>
                <span className="eyebrow">
                  {hasProfile ? "EDIT PROFILE" : "STEP 3 OF 3 · PREVIEW"}
                </span>
                <h1 style={{ margin: "4px 0 6px" }}>Review your profile</h1>
                <p className="muted-text" style={{ margin: 0 }}>
                  Confirm how your details will appear to others on BRULYS.
                </p>
              </div>
            </div>

            <div className="preview-block">
              <h2 style={{ margin: "0 0 4px" }}>{form.name}</h2>
              <p className="muted-text" style={{ margin: "0 0 12px" }}>
                {form.gender} · {form.city}, {form.country}
              </p>

              <h3 className="preview-label">About</h3>
              <p style={{ marginTop: 4, lineHeight: 1.65 }}>{form.bio}</p>

              {(form.profession || form.university || form.company) && (
                <p className="muted-text">
                  {[form.profession, form.company, form.university]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}

              <h3 className="preview-label">Languages</h3>
              <p style={{ marginTop: 4 }}>{languages.join(", ")}</p>

              <h3 className="preview-label">Interests</h3>
              <p style={{ marginTop: 4 }}>{interests.join(", ")}</p>

              <h3 className="preview-label">Looking for</h3>
              <p style={{ marginTop: 4 }}>{lookingFor.join(", ")}</p>

              {questions.some((q) => q.answer.trim()) && (
                <>
                  <h3 className="preview-label">Prompts</h3>
                  {questions
                    .filter((item) => item.answer.trim())
                    .map((item) => (
                      <div key={item.question} className="prompt-item">
                        <p className="prompt-q">{item.question}</p>
                        <p className="prompt-a">{item.answer}</p>
                      </div>
                    ))}
                </>
              )}
            </div>

            {message && (
              <p className="error-banner" role="status">
                {message}
              </p>
            )}

            <div className="wizard-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowPreview(false)}
                disabled={loading}
              >
                ← Back to Edit
              </button>

              <button
                type="button"
                className="btn-primary"
                disabled={loading}
                onClick={() => {
                  const formElement = document.getElementById(
                    "profile-confirm-form",
                  ) as HTMLFormElement | null;
                  formElement?.requestSubmit();
                }}
              >
                {loading
                  ? "Saving Profile..."
                  : hasProfile
                    ? "Save Changes"
                    : "Complete Profile →"}
              </button>
            </div>

            <form
              id="profile-confirm-form"
              onSubmit={handleSubmit}
              style={{ display: "none" }}
            />
          </section>
        ) : (
          <section className="surface-card">
            <div className="wizard-top-bar">
              <div>
                <span className="eyebrow">
                  {hasProfile ? "EDIT PROFILE" : "WELCOME TO BRULYS"}
                </span>
                <h1 style={{ margin: "4px 0 6px" }}>
                  {hasProfile
                    ? "Edit your profile"
                    : "Complete your profile to get started"}
                </h1>
                <p className="muted-text" style={{ margin: 0 }}>
                  {hasProfile
                    ? "Update your details and photos anytime."
                    : "Fill this out once — your arranged profile will appear under Profile afterward."}
                </p>
              </div>

              {hasProfile && (
                <button
                  type="button"
                  onClick={cancelEditing}
                  className="btn-secondary"
                >
                  Cancel
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit} noValidate className="wizard-form">
              <div className="wizard-header">
                <div className="wizard-meta">
                  <span>STEP {step} OF 3</span>
                  <span>{Math.round((step / 3) * 100)}%</span>
                </div>

                <div className="wizard-progress" aria-hidden="true">
                  {[1, 2, 3].map((number) => (
                    <div
                      key={number}
                      className={`progress-segment ${number <= step ? "active" : ""}`}
                    />
                  ))}
                </div>

                <h2 style={{ margin: "16px 0 4px", fontSize: 22 }}>
                  {stepTitles[step - 1]}
                </h2>
                <p className="muted-text" style={{ margin: 0 }}>
                  {step === 1 && "Add photos and the basics about yourself."}
                  {step === 2 &&
                    "Share your interests and what kind of plans you enjoy."}
                  {step === 3 &&
                    "Optional conversation starters to help hosts get to know you."}
                </p>
              </div>

              <div
                className="wizard-panel"
                style={{ display: step === 1 ? "flex" : "none" }}
              >
                {existingPhotos.length > 0 && (
                  <div className="existing-photos-card">
                    <p className="muted-text" style={{ margin: "0 0 8px" }}>
                      Already uploaded ({existingPhotos.length} of 5):
                    </p>
                    <div className="existing-photos-grid">
                      {existingPhotos.map((photo) => (
                        <Image
                          key={photo.id}
                          src={getPhotoUrl(photo.url)}
                          alt="Saved profile photo"
                          width={76}
                          height={76}
                          unoptimized
                          style={{
                            objectFit: "cover",
                            borderRadius: 10,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                <div className="photo-picker-surface">
                  <PhotoPicker onChange={setPhotos} />
                </div>

                <div className="profile-field">
                  <label className="field-label" htmlFor="profile-name">
                    Name <span className="req">*</span>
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
                    Gender <span className="req">*</span>
                  </label>
                  <select
                    id="profile-gender"
                    name="gender"
                    value={form.gender}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select your gender</option>
                    {genderList.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="two-col">
                  <div className="profile-field">
                    <label className="field-label" htmlFor="profile-city">
                      City / Area <span className="req">*</span>
                    </label>
                    <input
                      id="profile-city"
                      name="city"
                      placeholder="Enter your city"
                      value={form.city}
                      onChange={handleChange}
                      autoComplete="address-level2"
                      maxLength={100}
                      required
                    />
                  </div>

                  <div className="profile-field">
                    <label className="field-label" htmlFor="profile-country">
                      Country <span className="req">*</span>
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
                </div>

                <div className="profile-field">
                  <label className="field-label" htmlFor="profile-bio">
                    About you <span className="req">*</span>
                  </label>
                  <textarea
                    id="profile-bio"
                    name="bio"
                    placeholder="Tell people a little about yourself..."
                    value={form.bio}
                    onChange={handleChange}
                    maxLength={1000}
                    rows={4}
                    required
                  />
                </div>
              </div>

              {step === 2 && (
                <div className="wizard-panel">
                  <div className="profile-field">
                    <span className="field-label">
                      Work & education (optional)
                    </span>
                    <div className="three-col">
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
                    </div>
                  </div>

                  <div className="profile-field">
                    <span className="field-label">
                      Languages <span className="req">*</span>
                    </span>
                    {renderOptions(languagesList, languages, setLanguages)}
                  </div>

                  <div className="profile-field">
                    <span className="field-label">
                      Interests <span className="req">*</span>
                    </span>
                    {renderOptions(interestsList, interests, setInterests)}
                  </div>

                  <div className="profile-field">
                    <span className="field-label">
                      What are you looking for? <span className="req">*</span>
                    </span>
                    {renderOptions(lookingForList, lookingFor, setLookingFor)}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="wizard-panel">
                  {questions.map((item, index) => (
                    <div className="profile-field" key={item.question}>
                      <label
                        className="field-label"
                        htmlFor={`question-${index}`}
                      >
                        {item.question}
                      </label>
                      <textarea
                        id={`question-${index}`}
                        placeholder="Write your answer (optional)..."
                        value={item.answer}
                        onChange={(e) => updateQuestion(index, e.target.value)}
                        maxLength={500}
                        rows={3}
                      />
                    </div>
                  ))}
                </div>
              )}

              {message && (
                <p className="error-banner" role="status" aria-live="polite">
                  {message}
                </p>
              )}

              <div className="wizard-actions">
                {step > 1 ? (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => goToStep(step - 1)}
                    disabled={loading}
                  >
                    ← Back
                  </button>
                ) : (
                  <span />
                )}

                {step < 3 ? (
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={nextStep}
                  >
                    Continue →
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={loading}
                  >
                    {loading ? "Saving..." : "Preview Profile →"}
                  </button>
                )}
              </div>
            </form>
          </section>
        )}
      </main>
      <ProfileStyles />
    </div>
  );
}

function ProfileStyles() {
  return (
    <style jsx global>{`
      .profile-shell {
        min-height: calc(100vh - 60px);
        background: #f6f8f5;
        color: #1e2923;
        padding: 28px 18px 64px;
      }

      .profile-container {
        max-width: 880px;
        margin: 0 auto;
        display: grid;
        gap: 18px;
      }

      .surface-card {
        background: #ffffff;
        border: 1px solid #e2e8e0;
        border-radius: 18px;
        padding: 24px;
      }

      .eyebrow {
        display: inline-block;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.1em;
        color: #39786b;
      }

      .muted-text {
        color: #5b6860;
        font-size: 14px;
        line-height: 1.6;
      }

      .welcome-banner,
      .status-banner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        flex-wrap: wrap;
        padding: 14px 18px;
        border-radius: 14px;
        background: #edf2e8;
        border: 1px solid #cfe0cb;
        color: #263f32;
        font-size: 14px;
      }

      .error-banner {
        margin: 0;
        padding: 12px 14px;
        border-radius: 10px;
        background: #fef2f2;
        border: 1px solid #fecaca;
        color: #b91c1c;
        font-size: 14px;
      }

      .hero-card {
        display: grid;
        grid-template-columns: minmax(220px, 280px) 1fr;
        gap: 24px;
        align-items: start;
      }

      .hero-media {
        display: grid;
        gap: 10px;
      }

      .hero-photo {
        width: 100%;
        height: 300px;
        object-fit: cover;
        border-radius: 14px;
        background: #edf2e8;
      }

      .hero-avatar-fallback {
        width: 100%;
        height: 260px;
        border-radius: 14px;
        background: #edf2e8;
        color: #263f32;
        display: grid;
        place-items: center;
        font-size: 64px;
        font-weight: 800;
      }

      .thumb-row {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }

      .thumb-btn {
        width: 52px;
        height: 52px;
        padding: 2px;
        border-radius: 10px;
        border: 2px solid transparent;
        background: transparent;
        cursor: pointer;
      }

      .thumb-btn.active {
        border-color: #263f32;
      }

      .hero-info {
        display: grid;
        gap: 14px;
      }

      .profile-name {
        margin: 6px 0 4px;
        font-size: clamp(26px, 4vw, 34px);
        line-height: 1.15;
        color: #1e2923;
      }

      .profile-location {
        margin: 0;
        color: #5b6860;
        font-size: 15px;
      }

      .work-line {
        margin: 0;
        color: #345548;
        font-size: 14px;
        font-weight: 600;
      }

      .stats-strip {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
      }

      .stat-box {
        padding: 10px 14px;
        border-radius: 12px;
        background: #f6f8f5;
        border: 1px solid #e2e8e0;
        display: grid;
        gap: 2px;
      }

      .stat-box strong {
        font-size: 16px;
        color: #263f32;
      }

      .stat-box span {
        font-size: 12px;
        color: #5b6860;
      }

      .email-stat strong {
        font-size: 12px;
        color: #5b6860;
      }

      .email-stat span {
        font-size: 13px;
        color: #1e2923;
        font-weight: 600;
      }

      .hero-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-top: 4px;
      }

      .section-title {
        margin: 0 0 12px;
        font-size: 17px;
        font-weight: 700;
        color: #1e2923;
      }

      .bio-text {
        margin: 0;
        color: #374151;
        line-height: 1.7;
        white-space: pre-wrap;
      }

      .detail-grid {
        display: grid;
        gap: 20px;
      }

      .chip-row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .info-chip {
        padding: 6px 12px;
        border-radius: 999px;
        background: #edf2e8;
        color: #263f32;
        font-size: 13px;
        font-weight: 600;
      }

      .info-chip.muted {
        background: #f3f4f6;
        color: #374151;
      }

      .prompts-grid {
        display: grid;
        gap: 12px;
      }

      .prompt-item {
        padding: 14px 16px;
        border-radius: 12px;
        background: #f6f8f5;
        border: 1px solid #e2e8e0;
      }

      .prompt-q {
        margin: 0 0 6px;
        font-weight: 700;
        font-size: 14px;
        color: #263f32;
      }

      .prompt-a {
        margin: 0;
        color: #374151;
        font-size: 14px;
        line-height: 1.6;
      }

      .btn-primary {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 10px 18px;
        border-radius: 10px;
        border: 0;
        background: #263f32;
        color: #ffffff;
        font-size: 14px;
        font-weight: 700;
        text-decoration: none;
        cursor: pointer;
      }

      .btn-primary:hover:not(:disabled) {
        background: #345548;
      }

      .btn-secondary {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 10px 16px;
        border-radius: 10px;
        border: 1px solid #d1d5db;
        background: #ffffff;
        color: #1e2923;
        font-size: 14px;
        font-weight: 600;
        text-decoration: none;
        cursor: pointer;
      }

      .btn-danger-outline {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 10px 16px;
        border-radius: 10px;
        border: 1px solid #fecaca;
        background: #ffffff;
        color: #b91c1c;
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
      }

      .wizard-top-bar {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 14px;
        flex-wrap: wrap;
        margin-bottom: 20px;
      }

      .wizard-form {
        display: grid;
        gap: 20px;
      }

      .wizard-meta {
        display: flex;
        justify-content: space-between;
        font-size: 12px;
        font-weight: 700;
        color: #39786b;
        margin-bottom: 8px;
      }

      .wizard-progress {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
      }

      .progress-segment {
        height: 5px;
        border-radius: 99px;
        background: #e2e8e0;
      }

      .progress-segment.active {
        background: #263f32;
      }

      .wizard-panel {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      .photo-picker-surface {
        border-radius: 20px;
        background: #263f32;
        padding: 4px;
      }

      .existing-photos-card {
        padding: 12px 14px;
        border-radius: 12px;
        background: #f6f8f5;
        border: 1px solid #e2e8e0;
      }

      .existing-photos-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .profile-field {
        display: grid;
        gap: 6px;
      }

      .field-label {
        font-size: 14px;
        font-weight: 600;
        color: #1e2923;
      }

      .req {
        color: #b91c1c;
      }

      .profile-shell input,
      .profile-shell select,
      .profile-shell textarea {
        width: 100%;
        box-sizing: border-box;
        padding: 11px 13px;
        border: 1px solid #d1d9cf;
        border-radius: 10px;
        background: #ffffff;
        color: #1e2923;
        font: inherit;
        font-size: 14px;
      }

      .two-col {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 14px;
      }

      .three-col {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
        gap: 10px;
      }

      .option-list {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .option-chip {
        padding: 7px 13px;
        border-radius: 999px;
        border: 1px solid #d1d9cf;
        background: #ffffff;
        color: #374151;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
      }

      .option-chip.selected {
        border-color: #263f32;
        background: #263f32;
        color: #ffffff;
      }

      .wizard-actions {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        margin-top: 8px;
      }

      .preview-block {
        display: grid;
        gap: 10px;
        padding: 18px;
        border-radius: 14px;
        background: #f6f8f5;
        border: 1px solid #e2e8e0;
        margin-bottom: 16px;
      }

      .preview-label {
        margin: 8px 0 0;
        font-size: 13px;
        font-weight: 700;
        color: #39786b;
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }

      @media (max-width: 700px) {
        .hero-card {
          grid-template-columns: 1fr;
        }
      }
    `}</style>
  );
}
