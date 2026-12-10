import { v2 as cloudinary } from "cloudinary";

export function isCloudinaryConfigured(): boolean {
  const hasKeySet = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim(),
  );

  return hasKeySet || Boolean(process.env.CLOUDINARY_URL?.trim());
}

function configureCloudinary() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (cloudName && apiKey && apiSecret) {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
  } else {
    cloudinary.config({ secure: true });
  }
}

export async function uploadProfileImageBuffer(
  buffer: Buffer,
): Promise<string> {
  configureCloudinary();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "brulys/profile",
        resource_type: "image",
        format: "webp",
        transformation: [
          {
            width: 1280,
            height: 1280,
            crop: "limit",
            quality: "auto",
          },
        ],
      },
      (error, result) => {
        if (error || !result?.secure_url) {
          reject(error ?? new Error("Cloudinary upload failed"));
          return;
        }
        resolve(result.secure_url);
      },
    );

    stream.end(buffer);
  });
}
