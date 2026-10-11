
import type { Request, Response } from "express";
import { prisma } from "../../lib/prisma.js";

export async function getProfileLocation(
  req: Request,
  res: Response,
) {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, status: true },
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.status !== "ACTIVE") {
      return res.status(403).json({
        message: "Please verify your account first",
      });
    }

    const location = await prisma.userLocation.findUnique({
      where: { userId },
      select: {
        latitude: true,
        longitude: true,
        enabled: true,
      },
    });

    return res.status(200).json({
      enabled: location?.enabled ?? false,
      location: location
        ? {
            latitude: location.latitude,
            longitude: location.longitude,
          }
        : null,
    });
  } catch (error) {
    console.error("Location retrieval failed:", error);

    return res.status(500).json({
      message: "Unable to load location settings",
    });
  }
}

export async function updateProfileLocation(
  req: Request,
  res: Response,
) {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  const { latitude, longitude, enabled } = req.body ?? {};

  if (enabled !== undefined && typeof enabled !== "boolean") {
    return res.status(400).json({
      message: "Enabled must be a boolean",
    });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, status: true },
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.status !== "ACTIVE") {
      return res.status(403).json({
        message: "Please verify your account first",
      });
    }

    if (enabled === false) {
      await prisma.userLocation.updateMany({
        where: { userId },
        data: { enabled: false },
      });

      return res.status(200).json({
        message: "Location disabled",
        enabled: false,
      });
    }

    if (
      typeof latitude !== "number" ||
      typeof longitude !== "number" ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return res.status(400).json({
        message: "Valid coordinates are required",
      });
    }

    await prisma.userLocation.upsert({
      where: { userId },
      create: {
        userId,
        latitude,
        longitude,
        enabled: true,
      },
      update: {
        latitude,
        longitude,
        enabled: true,
      },
    });

    return res.status(200).json({
      message: "Nearby location enabled",
      enabled: true,
    });
  } catch (error) {
    console.error("Location update failed:", error);

    return res.status(500).json({
      message: "Unable to update location",
    });
  }
}
