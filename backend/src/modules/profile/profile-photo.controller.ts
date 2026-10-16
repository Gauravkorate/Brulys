import type { Request, Response } from "express";
import { prisma } from "../../lib/prisma.js";

export async function uploadProfilePhotos(req: Request, res: Response) {
  try {
    const profileId = req.params.profileId;

    if (typeof profileId !== "string") {
      return res.status(400).json({
        message: "Invalid profile ID",
      });
    }

    const files = req.files as Express.Multer.File[] | undefined;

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

    if (!profile) {
      return res.status(404).json({
        message: "Profile not found",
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
    return res.status(400).json({
      message: (error as Error).message,
    });
  }
}
