"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";

type Photo = {
  file: File;
  preview: string;
};

type Props = {
  readonly onChange: (photos: File[]) => void;
};

const MAX_PHOTOS = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 1280;

async function compressImage(file: File): Promise<File> {
  const previewUrl = URL.createObjectURL(file);
  const image = new Image();

  try {
    image.src = previewUrl;

    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () =>
        reject(new Error("Unable to read this image."));
    });

    const scale = Math.min(
      1,
      MAX_IMAGE_DIMENSION / Math.max(image.width, image.height),
    );

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);

    const context = canvas.getContext("2d");

    if (!context) {
      return file;
    }

    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/webp", 0.82);
    });

    if (!blob) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, "");

    return new File([blob], `${baseName}.webp`, {
      type: "image/webp",
      lastModified: Date.now(),
    });
  } finally {
    URL.revokeObjectURL(previewUrl);
  }
}

export default function PhotoPicker({ onChange }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const photosRef = useRef<Photo[]>([]);

  const [photos, setPhotos] = useState<Photo[]>([]);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [processing, setProcessing] = useState(false);

  function updatePhotos(next: Photo[]) {
    photosRef.current = next;
    setPhotos(next);
    onChange(next.map((photo) => photo.file));
  }

  async function addFiles(files: File[]) {
    setMessage("");

    const currentPhotos = photosRef.current;
    const remaining = MAX_PHOTOS - currentPhotos.length;

    if (remaining <= 0) {
      setMessage("You can upload a maximum of 5 photos.");
      return;
    }

    const imageFiles = files.filter((file) =>
      file.type.startsWith("image/"),
    );

    const errors: string[] = [];

    if (imageFiles.length !== files.length) {
      errors.push("Some files were skipped because they aren't images.");
    }

    const selected = imageFiles.slice(0, remaining);

    if (imageFiles.length > remaining) {
      errors.push(
        "Only 5 photos are allowed. Extra files were skipped.",
      );
    }

    if (selected.length === 0) {
      setMessage(
        errors.join(" "),
      );
      return;
    }

    setProcessing(true);

    try {
      const results = await Promise.all(
        selected.map(async (file): Promise<{
          photo: Photo | null;
          error: string | null;
        }> => {
          if (file.size > MAX_FILE_SIZE) {
            return {
              photo: null,
              error: `${file.name} exceeds the 10 MB file-size limit.`,
            };
          }

          try {
            const compressedFile = await compressImage(file);

            return {
              photo: {
                file: compressedFile,
                preview: URL.createObjectURL(compressedFile),
              },
              error: null,
            };
          } catch {
            return {
              photo: null,
              error: `Unable to process ${file.name}. Please try another image.`,
            };
          }
        }),
      );

      const added = results.flatMap((result) =>
        result.photo ? [result.photo] : [],
      );

      errors.push(
        ...results.flatMap((result) =>
          result.error ? [result.error] : [],
        ),
      );

      if (added.length > 0) {
        updatePhotos([...photosRef.current, ...added]);
      }

      setMessage(errors.join(" "));
    } finally {
      setProcessing(false);
    }
  }

  async function handleFileChange(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);

    try {
      await addFiles(files);
    } finally {
      // Allows selecting the same file again after removing it.
      input.value = "";
    }
  }

  async function openCamera() {
    setMessage("");

    if (photosRef.current.length >= MAX_PHOTOS) {
      setMessage("You can upload a maximum of 5 photos.");
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setMessage("Camera access is not supported by this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });

      streamRef.current = stream;
      setCameraOpen(true);
    } catch {
      setMessage(
        "Camera access was denied or is unavailable. Check your browser permissions.",
      );
    }
  }

  useEffect(() => {
    if (!cameraOpen) {
      return;
    }

    const dialog = dialogRef.current;
    const video = videoRef.current;
    const stream = streamRef.current;

    if (!dialog || !video || !stream) {
      return;
    }

    if (!dialog.open) {
      dialog.showModal();
    }

    video.srcObject = stream;

    void video.play().catch(() => {
      setMessage("Unable to start the camera preview.");
    });

    return () => {
      video.srcObject = null;

      if (dialog.open) {
        dialog.close();
      }
    };
  }, [cameraOpen]);

  function closeCamera() {
    const dialog = dialogRef.current;

    if (dialog?.open) {
      dialog.close();
    }

    streamRef.current?.getTracks().forEach((track) => {
      track.stop();
    });

    streamRef.current = null;
    setCameraOpen(false);
  }

  async function capturePhoto() {
    const video = videoRef.current;

    if (!video || video.readyState < 2 || !video.videoWidth) {
      setMessage("Camera is still loading. Please try again.");
      return;
    }

    try {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const context = canvas.getContext("2d");

      if (!context) {
        setMessage("Unable to capture the photo.");
        return;
      }

      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, "image/jpeg", 0.9);
      });

      if (!blob) {
        setMessage("Unable to create the photo.");
        return;
      }

      const file = new File(
        [blob],
        `brulys-${Date.now()}.jpg`,
        { type: "image/jpeg" },
      );

      await addFiles([file]);
      closeCamera();
    } catch {
      setMessage("Unable to capture the photo. Please try again.");
    }
  }

  function removePhoto(index: number) {
    const currentPhotos = photosRef.current;
    const removed = currentPhotos[index];

    if (!removed) {
      return;
    }

    URL.revokeObjectURL(removed.preview);

    updatePhotos(
      currentPhotos.filter((_, photoIndex) => photoIndex !== index),
    );

    setMessage("");
  }

  function makePrimary(index: number) {
    const currentPhotos = photosRef.current;

    if (!currentPhotos[index]) {
      return;
    }

    const reordered = [
      currentPhotos[index],
      ...currentPhotos.filter((_, photoIndex) => photoIndex !== index),
    ];

    updatePhotos(reordered);
  }

  useEffect(() => {
    return () => {
      photosRef.current.forEach((photo) => {
        URL.revokeObjectURL(photo.preview);
      });

      streamRef.current?.getTracks().forEach((track) => {
        track.stop();
      });

      streamRef.current = null;
    };
  }, []);

  return (
    <section className="photo-card">
      <div className="photo-heading">
        <div className="photo-heading-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <rect
              x="3"
              y="5"
              width="18"
              height="15"
              rx="3"
              stroke="currentColor"
              strokeWidth="1.7"
            />
            <circle
              cx="12"
              cy="12"
              r="3.5"
              stroke="currentColor"
              strokeWidth="1.7"
            />
            <path
              d="M8 5l1.5-2h5L16 5"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <div>
          <h3>Profile photos</h3>
          <p>Add photos that show people who you are.</p>
        </div>
      </div>

      <p className="photo-help">
        Add up to 5 photos. Your first photo is your main profile photo.
      </p>

      {photos.length > 0 && (
        <div className="photo-grid">
          {photos.map((photo, index) => (
            <div className="photo-item" key={photo.preview}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.preview}
                alt={`Preview ${index + 1}`}
              />

              {index === 0 && (
                <span className="main-photo-badge">
                  Main photo
                </span>
              )}

              <div className="photo-item-actions">
                {index !== 0 && (
                  <button
                    type="button"
                    onClick={() => makePrimary(index)}
                    aria-label={`Make photo ${index + 1} the main photo`}
                  >
                    Make main
                  </button>
                )}

                <button
                  type="button"
                  className="remove-photo"
                  onClick={() => removePhoto(index)}
                  aria-label={`Remove photo ${index + 1}`}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {photos.length < MAX_PHOTOS && (
        <div className="photo-actions">
          <button
            type="button"
            className="upload-photo-button"
            onClick={() => fileInputRef.current?.click()}
            disabled={processing}
          >
            <span aria-hidden="true">↑</span>
            {processing ? "Processing..." : "Upload photos"}
          </button>

          <button
            type="button"
            className="take-photo-button"
            onClick={openCamera}
            disabled={processing}
          >
            <span aria-hidden="true">◎</span>{" "}
            Take photo
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileChange}
            hidden
          />
        </div>
      )}

      <p className="photo-count">
        {photos.length} of {MAX_PHOTOS} photos selected
      </p>

      {message && (
        <p
          className="photo-message"
          role="status"
          aria-live="polite"
        >
          {message}
        </p>
      )}

      {cameraOpen && (
        <div className="camera-overlay">
          <dialog
            ref={dialogRef}
            className="camera-dialog"
            aria-labelledby="camera-title"
            onCancel={(event) => {
              event.preventDefault();
              closeCamera();
            }}
          >
            <h3 id="camera-title">Take a photo</h3>

            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="camera-video"
            />

            <div className="camera-actions">
              <button
                type="button"
                className="upload-photo-button"
                onClick={capturePhoto}
                disabled={processing}
              >
                Capture photo
              </button>

              <button
                type="button"
                className="take-photo-button"
                onClick={closeCamera}
              >
                Cancel
              </button>
            </div>
          </dialog>
        </div>
      )}

      <style jsx>{`
        .photo-card {
          box-sizing: border-box;
          width: 100%;
          padding: 24px;
          border: 1px solid rgb(255 245 240 / 24%);
          border-radius: 20px;
          background: rgb(47 19 19 / 20%);
        }

        .photo-heading {
          display: flex;
          align-items: center;
          gap: 14px;
        }

        .photo-heading-icon {
          display: grid;
          flex-shrink: 0;
          width: 46px;
          height: 46px;
          place-items: center;
          border-radius: 14px;
          background: rgb(244 213 160 / 14%);
          color: #f4d5a0;
        }

        .photo-heading-icon svg {
          width: 25px;
          height: 25px;
        }

        .photo-heading h3 {
          margin: 0 0 5px;
          color: #fff8f5;
          font-size: 19px;
        }

        .photo-heading p,
        .photo-help {
          margin: 0;
          color: #f0dada;
          font-size: 14px;
          line-height: 1.6;
        }

        .photo-help {
          margin-top: 18px;
          margin-bottom: 18px;
        }

        .photo-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(125px, 1fr));
          gap: 12px;
          margin-bottom: 18px;
        }

        .photo-item {
          position: relative;
          min-width: 0;
          overflow: hidden;
          border: 1px solid rgb(255 255 255 / 20%);
          border-radius: 14px;
          background: rgb(30 12 12 / 25%);
        }

        .photo-item img {
          display: block;
          width: 100%;
          aspect-ratio: 1;
          object-fit: cover;
        }

        .main-photo-badge {
          position: absolute;
          top: 8px;
          left: 8px;
          padding: 5px 8px;
          border-radius: 999px;
          background: #fff1e8;
          color: #713434;
          font-size: 11px;
          font-weight: 800;
        }

        .photo-item-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 5px;
          padding: 8px;
        }

        .photo-item-actions button {
          padding: 6px 8px;
          border: 1px solid rgb(255 255 255 / 25%);
          border-radius: 8px;
          background: transparent;
          color: #fff8f5;
          font-size: 11px;
          cursor: pointer;
        }

        .photo-item-actions .remove-photo {
          color: #ffe0d7;
        }

        .photo-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
        }

        .photo-actions button,
        .camera-actions button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          min-height: 48px;
          padding: 12px 18px;
          border-radius: 12px;
          font: inherit;
          font-size: 14px;
          font-weight: 800;
          cursor: pointer;
          transition:
            background 160ms ease,
            transform 160ms ease;
        }

        .upload-photo-button {
          border: 1px solid #fff1e8;
          background: #fff1e8;
          color: #713434;
        }

        .take-photo-button {
          border: 1px solid #f4d5a0;
          background: transparent;
          color: #fff8f5;
        }

        .photo-actions button:hover:not(:disabled),
        .camera-actions button:hover:not(:disabled) {
          transform: translateY(-1px);
        }

        .photo-actions button:disabled,
        .camera-actions button:disabled {
          opacity: 0.6;
          cursor: wait;
        }

        .photo-count {
          margin: 14px 0 0;
          color: #e9caca;
          font-size: 12px;
        }

        .photo-message {
          margin: 12px 0 0;
          color: #fff1e8;
          font-size: 13px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        .camera-overlay {
          position: fixed;
          z-index: 1000;
          inset: 0;
          display: grid;
          place-items: center;
          padding: 20px;
          background: rgb(20 8 8 / 82%);
        }

        .camera-dialog {
          box-sizing: border-box;
          width: 100%;
          max-width: 560px;
          max-height: calc(100% - 40px);
          margin: auto;
          padding: 20px;
          overflow: auto;
          border: 1px solid rgb(255 255 255 / 20%);
          border-radius: 20px;
          background: #75403d;
          color: #fff8f5;
          box-shadow: 0 20px 70px rgb(0 0 0 / 30%);
        }

        .camera-dialog::backdrop {
          background: transparent;
        }

        .camera-dialog h3 {
          margin: 0 0 16px;
          color: #fff8f5;
        }

        .camera-video {
          display: block;
          width: 100%;
          max-height: 60vh;
          border-radius: 14px;
          background: #241616;
          object-fit: cover;
        }

        .camera-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 16px;
        }

        @media (max-width: 480px) {
          .photo-card {
            padding: 17px;
          }

          .photo-actions button {
            flex: 1;
          }

          .photo-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .photo-actions button,
          .camera-actions button {
            transition: none;
          }
        }
      `}</style>
    </section>
  );
}