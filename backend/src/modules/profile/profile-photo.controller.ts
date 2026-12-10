import { randomBytes } from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import type { Request, Response } from "express";
import { prisma } from "../../lib/prisma.js";
import {
  isCloudinaryConfigured,
  uploadProfileImageBuffer,
} from "../../lib/cloudinary.js";

const extensionByMime: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

async function storeLocalDevFile(file: Express.Multer.File): Promise<string> {
  const uploadDir = path.resolve("uploads/profile");
  fs.mkdirSync(uploadDir, { recursive: true });

  const ext = extensionByMime[file.mimetype] ?? ".webp";
  const filename = `${randomBytes(16).toString("hex")}${ext}`;
  const fullPath = path.join(uploadDir, filename);

  await fsp.writeFile(fullPath, file.buffer);
  return `/uploads/profile/${filename}`;
}

export async function uploadProfilePhotos(req: Request, res: Response) {
  const files = req.files as Express.Multer.File[] | undefined;

  try {
    const profileId = req.params.profileId;

    if (typeof profileId !== "string") {
      return res.status(400).json({
        message: "Invalid profile ID",
      });
    }

    if (!files?.length) {
      return res.status(400).json({
        message: "No photos uploaded",
      });
    }

    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    const profile = await prisma.profile.findUnique({
      where: { id: profileId },
    });

    if (!profile) {
      return res.status(404).json({
        message: "Profile not found",
      });
    }

    if (profile.userId !== userId) {
      return res.status(403).json({
        message: "You cannot upload photos to another user's profile",
      });
    }

    const existingCount = await prisma.profilePhoto.count({
      where: { profileId },
    });

    if (existingCount + files.length > 5) {
      return res.status(400).json({
        message: "Maximum 5 photos allowed",
      });
    }

    const useCloudinary = isCloudinaryConfigured();

    if (!useCloudinary && process.env.NODE_ENV === "production") {
      return res.status(503).json({
        message: "Image storage is not configured",
      });
    }

    const uploadedUrls = await Promise.all(
      files.map((file) =>
        useCloudinary
          ? uploadProfileImageBuffer(file.buffer)
          : storeLocalDevFile(file),
      ),
    );

    const photos = await prisma.$transaction(
      uploadedUrls.map((url, index) =>
        prisma.profilePhoto.create({
          data: {
            profileId,
            url,
            isPrimary: existingCount === 0 && index === 0,
            position: existingCount + index,
          },
        }),
      ),
    );

    return res.status(201).json({
      message: "Photos uploaded successfully",
      photos,
    });
  } catch (error) {
    console.error("Profile photo upload failed:", error);
    return res.status(500).json({
      message: "Unable to upload photos right now",
    });
  }
}
