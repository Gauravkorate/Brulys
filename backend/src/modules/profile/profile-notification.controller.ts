import type { Request, Response } from "express";
import { prisma } from "../../lib/prisma.js";

export async function updateNotificationPreference(
  req: Request,
  res: Response
) {
  try {
    const {
      userId,
      enabled,
      activityNotifications,
      messageNotifications,
    } = req.body;

    if (
      typeof userId !== "string" ||
      !userId.trim() ||
      typeof enabled !== "boolean" ||
      typeof activityNotifications !== "boolean" ||
      typeof messageNotifications !== "boolean"
    ) {
      return res.status(400).json({
        message: "Invalid notification preferences",
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, status: true },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    if (user.status !== "ACTIVE") {
      return res.status(403).json({
        message: "Please verify your account first",
      });
    }

    const preferences =
      await prisma.notificationPreference.upsert({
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
      });

    return res.status(200).json({
      message: enabled
        ? "Notification preferences saved"
        : "Notifications paused",
      preferences: {
        enabled: preferences.enabled,
        activityNotifications:
          preferences.activityNotifications,
        messageNotifications:
          preferences.messageNotifications,
      },
    });
  } catch (error) {
    console.error("Notification preference error:", error);

    return res.status(500).json({
      message: "Unable to save notification preferences",
    });
  }
}