
import type { Request, Response } from "express";
import { findNearbyActivities } from "./nearby-activities.service.js";
import type { z } from "zod";

import { nearbyActivitiesQuerySchema } from "../validation/nearby-activities.schemas.js";

type NearbyActivitiesQuery = z.infer<
  typeof nearbyActivitiesQuerySchema
>;

export async function nearbyActivitiesController(
  req: Request,
  res: Response
) {
  const {
    latitude,
    longitude,
    radiusKm,
    category,
    timeframe,
  } = res.locals.validatedQuery as NearbyActivitiesQuery;

  try {
    const activities = await findNearbyActivities({
      latitude,
      longitude,
      radiusKm,
      ...(category?.trim() ? { category: category.trim() } : {}),
      timeframe,
      ...(req.user?.id ? { viewerId: req.user.id } : {}),
    });

    return res.status(200).json({
      message: "Nearby activities retrieved",
      count: activities.length,
      activities,
    });
  } catch (error) {
    console.error("Nearby activities error:", error);

    return res.status(500).json({
      message: "Unable to retrieve nearby activities",
    });
  }
}
