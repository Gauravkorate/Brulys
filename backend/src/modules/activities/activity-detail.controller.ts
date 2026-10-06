import type { Request, Response } from "express";
import { getActivityDetails } from "./activity-detail.service.js";

export async function getActivityDetailsController(
  req: Request,
  res: Response,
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
  const activity = await getActivityDetails(activityId, userId);

  if (typeof activityId !== "string" || !activityId.trim()) {
    return res.status(400).json({
      message: "Valid activity ID is required",
    });
  }

  if (userId !== undefined && typeof userId !== "string") {
    return res.status(400).json({
      message: "Invalid user ID",
    });
  }

  try {
    const activity = await getActivityDetails(
      activityId,
      typeof userId === "string" ? userId : undefined,
    );

    return res.status(200).json({
      activity,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to load activity";

    return res.status(message === "Activity not found" ? 404 : 500).json({
      message,
    });
  }
}
