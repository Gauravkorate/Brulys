"use client";

import { useEffect, useRef, useState } from "react";

type Photo = {
  file: File;
  preview: string;
};

type Props = {
  onChange: (photos: File[]) => void;
};

async function compressImage(file: File): Promise<File> {
  const image = new Image();
  const previewUrl = URL.createObjectURL(file);

  image.src = previewUrl;

  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = reject;
  });

  const maxSize = 1280;
  const scale = Math.min(1, maxSize / Math.max(image.width, image.height));

  const canvas = document.createElement("canvas");

  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);

  const context = canvas.getContext("2d");

  if (!context) {
    URL.revokeObjectURL(previewUrl);
    return file;
  }

  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.8),
  );

  URL.revokeObjectURL(previewUrl);

  if (!blob) {
    return file;
  }

  return new File([blob], file.name.replace(/\.[^.]+$/, ".webp"), {
    type: "image/webp",
  });
}

export default function PhotoPicker({ onChange }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [photos, setPhotos] = useState<Photo[]>([]);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [message, setMessage] = useState("");

  function updatePhotos(next: Photo[]) {
    setPhotos(next);
    onChange(next.map((photo) => photo.file));
  }

  async function addFiles(files: File[]) {
    setMessage("");

    const remaining = 5 - photos.length;

    if (remaining <= 0) {
      setMessage("Maximum 5 photos allowed.");
      return;
    }

    const selected = files
      .filter((file) => file.type.startsWith("image/"))
      .slice(0, remaining);

    const compressed: Photo[] = [];

    for (const file of selected) {
      if (file.size > 10 * 1024 * 1024) {
        setMessage("Each image must be under 10MB.");
        continue;
      }

      const compressedFile = await compressImage(file);

      compressed.push({
        file: compressedFile,
        preview: URL.createObjectURL(compressedFile),
      });
    }

    updatePhotos([...photos, ...compressed]);
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    await addFiles(files);

    e.target.value = "";
  }

  async function openCamera() {
    setMessage("");

    if (!navigator.mediaDevices?.getUserMedia) {
      setMessage("Camera is not supported on this device.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
        },
        audio: false,
      });

      streamRef.current = stream;
      setCameraOpen(true);
    } catch {
      setMessage("Camera permission was denied or unavailable.");
    }
  }
  useEffect(() => {
    if (!cameraOpen || !videoRef.current || !streamRef.current) {
      return;
    }

    const video = videoRef.current;

    video.srcObject = streamRef.current;

    void video.play().catch(() => {
      setMessage("Unable to start camera preview.");
    });

    return () => {
      video.srcObject = null;
    };
  }, [cameraOpen]);

  function closeCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOpen(false);
  }

  async function capturePhoto() {
    const video = videoRef.current;

    if (!video) {
      setMessage("Camera is not ready.");
      return;
    }

    if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      setMessage("Camera is still loading. Please try again.");
      return;
    }

    try {
      const canvas = document.createElement("canvas");

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const context = canvas.getContext("2d");

      if (!context) {
        setMessage("Unable to capture photo.");
        return;
      }

      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, "image/jpeg", 0.9);
      });

      if (!blob) {
        setMessage("Unable to create photo.");
        return;
      }

      const file = new File([blob], `brulys-${Date.now()}.jpg`, {
        type: "image/jpeg",
      });

      const compressedFile = await compressImage(file);

      const photo = {
        file: compressedFile,
        preview: URL.createObjectURL(compressedFile),
      };

      if (photos.length >= 5) {
        setMessage("Maximum 5 photos allowed.");
        return;
      }

      const nextPhotos = [...photos, photo];

      setPhotos(nextPhotos);
      onChange(nextPhotos.map((item) => item.file));

      console.log("BRULYS PHOTO CAPTURED:", compressedFile);

      closeCamera();
    } catch (error) {
      console.error("PHOTO CAPTURE ERROR:", error);
      setMessage("Unable to capture photo.");
    }
  }

  function removePhoto(index: number) {
    URL.revokeObjectURL(photos[index].preview);

    updatePhotos(photos.filter((_, photoIndex) => photoIndex !== index));
  }

  function makePrimary(index: number) {
    const selected = photos[index];

    if (!selected) {
      return;
    }

    const reordered = [selected, ...photos.filter((_, i) => i !== index)];

    updatePhotos(reordered);
  }

  return (
    <section>
      <h2>Profile Photos</h2>

      <p>Add up to 5 photos. Your first photo is your main profile photo.</p>

      <div
        style={{
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >
        {photos.map((photo, index) => (
          <div key={photo.preview}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.preview}
              alt={`Profile ${index + 1}`}
              width={120}
              height={120}
              style={{
                objectFit: "cover",
                borderRadius: "12px",
              }}
            />

            <div>
              {index === 0 ? (
                <strong>Main Photo</strong>
              ) : (
                <button type="button" onClick={() => makePrimary(index)}>
                  Make Main
                </button>
              )}

              <button type="button" onClick={() => removePhoto(index)}>
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      {photos.length < 5 && (
        <div style={{ marginTop: "16px" }}>
          <button type="button" onClick={() => fileInputRef.current?.click()}>
            Upload Photo
          </button>

          <button type="button" onClick={openCamera}>
            Take Photo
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

      {message && <p>{message}</p>}

      {cameraOpen && (
        <div>
          <h3>Take a Photo</h3>

          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{
              width: "100%",
              maxWidth: "500px",
              borderRadius: "16px",
            }}
          />

          <div>
            <button type="button" onClick={capturePhoto}>
              Capture
            </button>

            <button type="button" onClick={closeCamera}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
