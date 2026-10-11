
import type { Request, Response } from "express";
import { prisma } from "../../lib/prisma.js";

export async function getNotificationPreference(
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

    const saved = await prisma.notificationPreference.findUnique({
      where: { userId },
      select: {
        enabled: true,
        activityNotifications: true,
        messageNotifications: true,
      },
    });

    return res.status(200).json({
      preferences: saved ?? {
        enabled: false,
        activityNotifications: true,
        messageNotifications: true,
      },
    });
  } catch (error) {
    console.error("Notification preference retrieval failed:", error);

    return res.status(500).json({
      message: "Unable to load notification preferences",
    });
  }
}

export async function updateNotificationPreference(
  req: Request,
  res: Response,
) {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  const {
    enabled,
    activityNotifications,
    messageNotifications,
  } = req.body ?? {};

  if (
    typeof enabled !== "boolean" ||
    typeof activityNotifications !== "boolean" ||
    typeof messageNotifications !== "boolean"
  ) {
    return res.status(400).json({
      message: "Invalid notification preferences",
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

    const preferences = await prisma.notificationPreference.upsert({
      where: { userId },
      create: {
        userId,
        enabled,
        activityNotifications,
        messageNotifications,
      },
      update: {
        enabled,
        activityNotifications,
        messageNotifications,
      },
      select: {
        enabled: true,
        activityNotifications: true,
        messageNotifications: true,
      },
    });

    return res.status(200).json({
      message: enabled
        ? "Notification preferences saved"
        : "Notifications paused",
      preferences,
    });
  } catch (error) {
    console.error("Notification preference update failed:", error);

    return res.status(500).json({
      message: "Unable to save notification preferences",
    });
  }
}
