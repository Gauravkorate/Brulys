
import type { Request, Response } from "express";

import {
  getUserNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "./notifications.service.js";

function handleError(error: unknown, res: Response) {
  const message =
    error instanceof Error ? error.message : "Notification request failed";

  const status =
    message === "Notification not found" ? 404 : 500;

  return res.status(status).json({ message });
}

export async function getNotificationsController(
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
    const result = await getUserNotifications(userId);

    return res.status(200).json(result);
  } catch (error) {
    return handleError(error, res);
  }
}

export async function markNotificationAsReadController(
  req: Request,
  res: Response,
) {
  const userId = req.user?.id;
  const notificationId = req.params.notificationId;

  if (!userId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  if (
    typeof notificationId !== "string" ||
    !notificationId.trim()
  ) {
    return res.status(400).json({
      message: "Valid notification ID is required",
    });
  }

  try {
    const notification = await markNotificationAsRead(
      userId,
      notificationId,
    );

    return res.status(200).json({
      message: "Notification marked as read",
      notification,
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function markAllNotificationsAsReadController(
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
    const result = await markAllNotificationsAsRead(userId);

    return res.status(200).json({
      message: "Notifications marked as read",
      ...result,
    });
  } catch (error) {
    return handleError(error, res);
  }
}
