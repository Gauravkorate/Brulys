import fs from "node:fs/promises";
import type { Request, Response } from "express";
import { prisma } from "../../lib/prisma.js";

async function cleanupUploadedFiles(files?: Express.Multer.File[]) {
  if (!files?.length) return;

  await Promise.allSettled(
    files.map((file) => fs.unlink(file.path).catch(() => undefined)),
  );
}

export async function uploadProfilePhotos(req: Request, res: Response) {
  const files = req.files as Express.Multer.File[] | undefined;

  try {
    const profileId = req.params.profileId;

    if (typeof profileId !== "string") {
      await cleanupUploadedFiles(files);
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
      await cleanupUploadedFiles(files);
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    const profile = await prisma.profile.findUnique({
      where: { id: profileId },
    });

    if (!profile) {
      await cleanupUploadedFiles(files);
      return res.status(404).json({
        message: "Profile not found",
      });
    }

    if (profile.userId !== userId) {
      await cleanupUploadedFiles(files);
      return res.status(403).json({
        message: "You cannot upload photos to another user's profile",
      });
    }

    const existingCount = await prisma.profilePhoto.count({
      where: { profileId },
    });

    if (existingCount + files.length > 5) {
      await cleanupUploadedFiles(files);
      return res.status(400).json({
        message: "Maximum 5 photos allowed",
      });
    }

    const photos = await prisma.$transaction(
      files.map((file, index) =>
        prisma.profilePhoto.create({
          data: {
            profileId,
            url: `/uploads/profile/${file.filename}`,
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
    await cleanupUploadedFiles(files);
    console.error("Profile photo upload failed:", error);
    return res.status(500).json({
      message: "Unable to upload photos right now",
    });
  }
}
