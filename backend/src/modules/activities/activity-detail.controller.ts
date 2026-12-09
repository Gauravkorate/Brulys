
import type { Request, Response } from "express";
import { getActivityDetails } from "./activity-detail.service.js";

export async function getActivityDetailsController(
  req: Request,
  res: Response
) {
  const activityId = req.params.activityId;

  if (typeof activityId !== "string" || !activityId.trim()) {
    return res.status(400).json({
      message: "Valid activity ID is required",
    });
  }

  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  try {
    const activity = await getActivityDetails(activityId, userId);

    return res.status(200).json({
      activity,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to load activity";

    const status =
      message === "Activity not found"
        ? 404
        : message === "Activity is unavailable"
          ? 403
          : 500;

    return res.status(status).json({
      message,
    });
  }
}
