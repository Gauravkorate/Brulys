import type { Request, Response } from "express";
import {
  createActivity,
  type CreateActivityInput,
} from "./activity.service.js";

export async function createActivityController(req: Request, res: Response) {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const hostId = req.user?.id;

  if (!hostId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  const {
    title,
    description,
    category,
    startsAt,
    endsAt,
    capacity,
    city,
    country,
    latitude,
    longitude,
    venueName,
    venueAddress,
  } = body;

  if (
    typeof hostId !== "string" ||
    !hostId.trim() ||
    typeof title !== "string" ||
    !title.trim() ||
    typeof description !== "string" ||
    !description.trim() ||
    typeof category !== "string" ||
    !category.trim() ||
    typeof startsAt !== "string" ||
    !startsAt.trim() ||
    typeof city !== "string" ||
    !city.trim() ||
    typeof country !== "string" ||
    !country.trim()
  ) {
    return res.status(400).json({
      message: "Please provide all required activity details",
    });
  }

  if (
    typeof capacity !== "number" ||
    !Number.isInteger(capacity) ||
    capacity < 1 ||
    capacity > 100
  ) {
    return res.status(400).json({
      message: "Capacity must be a whole number between 1 and 100",
    });
  }

  if (
    typeof latitude !== "number" ||
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90 ||
    typeof longitude !== "number" ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    return res.status(400).json({
      message: "Please provide valid location coordinates",
    });
  }

  for (const value of [endsAt, venueName, venueAddress]) {
    if (value !== undefined && value !== null && typeof value !== "string") {
      return res.status(400).json({
        message: "Optional activity details must be text",
      });
    }
  }

  const activityData: CreateActivityInput = {
    hostId: hostId.trim(),
    title: title.trim(),
    description: description.trim(),
    category: category.trim(),
    startsAt,
    endsAt: typeof endsAt === "string" && endsAt.trim() ? endsAt : null,
    capacity,
    city: city.trim(),
    country: country.trim(),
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
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to create activity";

    const status =
      message === "Host not found"
        ? 404
        : message.includes("verify your account")
          ? 403
          : 400;

    return res.status(status).json({ message });
  }
}
