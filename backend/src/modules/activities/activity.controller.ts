
import type { Request, Response } from "express";
import {
  cancelActivity,
  createActivity,
  getMyPlans,
  type CreateActivityInput,
} from "./activity.service.js";

function getRequiredText(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmedValue = value.trim();
  return trimmedValue.length > 0 ? trimmedValue : null;
}

function isOptionalText(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    typeof value === "string"
  );
}

function isValidCapacity(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 2 &&
    value <= 100
  );
}

function isValidCoordinate(
  value: unknown,
  min: number,
  max: number,
): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
  );
}

function getCreateActivityErrorStatus(message: string): number {
  if (message === "Host not found") {
    return 404;
  }

  if (message.includes("verify your account")) {
    return 403;
  }

  return 400;
}

export async function createActivityController(
  req: Request,
  res: Response,
) {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const hostId = req.user?.id;

  if (!hostId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  const title = getRequiredText(body.title);
  const description = getRequiredText(body.description);
  const category = getRequiredText(body.category);
  const startsAt = getRequiredText(body.startsAt);
  const city = getRequiredText(body.city);
  const country = getRequiredText(body.country);

  if (
    !title ||
    !description ||
    !category ||
    !startsAt ||
    !city ||
    !country ||
    !hostId.trim()
  ) {
    return res.status(400).json({
      message: "Please provide all required activity details",
    });
  }

  const {
    endsAt,
    capacity,
    latitude,
    longitude,
    venueName,
    venueAddress,
  } = body;

  if (!isValidCapacity(capacity)) {
    return res.status(400).json({
      message: "Capacity must be a whole number between 2 and 100",
    });
  }

  if (
    !isValidCoordinate(latitude, -90, 90) ||
    !isValidCoordinate(longitude, -180, 180)
  ) {
    return res.status(400).json({
      message: "Please provide valid location coordinates",
    });
  }

  if (
    !isOptionalText(endsAt) ||
    !isOptionalText(venueName) ||
    !isOptionalText(venueAddress)
  ) {
    return res.status(400).json({
      message: "Optional activity details must be text",
    });
  }

  const activityData: CreateActivityInput = {
    hostId: hostId.trim(),
    title,
    description,
    category,
    startsAt,
    endsAt:
      typeof endsAt === "string" && endsAt.trim()
        ? endsAt
        : null,
    capacity,
    city,
    country,
    latitude,
    longitude,
    venueName:
      typeof venueName === "string" && venueName.trim()
        ? venueName.trim()
        : null,
    venueAddress:
      typeof venueAddress === "string" && venueAddress.trim()
        ? venueAddress.trim()
        : null,
  };

  try {
    const activity = await createActivity(activityData);

    return res.status(201).json({
      message: "Activity created successfully",
      activity,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to create activity";

    const status = getCreateActivityErrorStatus(message);

    return res.status(status).json({ message });
  }
}

export async function cancelActivityController(req: Request, res: Response) {
  const hostId = req.user?.id;
  const activityId = req.params.activityId;

  if (!hostId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  if (typeof activityId !== "string" || !activityId.trim()) {
    return res.status(400).json({
      message: "Valid activity ID is required",
    });
  }

  try {
    const activity = await cancelActivity(activityId, hostId);
    return res.status(200).json({
      message: "Activity cancelled successfully",
      activity,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unable to cancel activity";
    const status =
      message === "Activity not found"
        ? 404
        : message.includes("Only the host")
          ? 403
          : message.includes("already cancelled")
            ? 409
            : 400;

    return res.status(status).json({ message });
  }
}

export async function getMyPlansController(req: Request, res: Response) {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  try {
    const plans = await getMyPlans(userId);
    return res.status(200).json({
      count: plans.length,
      plans,
    });
  } catch (error: unknown) {
    console.error("My plans error:", error);
    return res.status(500).json({
      message: "Unable to load your plans",
    });
  }
}
