import type { Request, Response } from "express";
import { findNearbyActivities } from "./nearby-activities.service.js";

export async function nearbyActivitiesController(
  req: Request,
  res: Response
) {
  const { latitude, longitude, radiusKm, category } = req.query;

  if (
    typeof latitude !== "string" ||
    typeof longitude !== "string" ||
    !latitude.trim() ||
    !longitude.trim()
  ) {
    return res.status(400).json({
      message: "Latitude and longitude are required",
    });
  }

  const lat = Number(latitude);
  const lon = Number(longitude);
  const radius = radiusKm === undefined ? 25 : Number(radiusKm);

  if (
    !Number.isFinite(lat) ||
    lat < -90 ||
    lat > 90 ||
    !Number.isFinite(lon) ||
    lon < -180 ||
    lon > 180 ||
    !Number.isFinite(radius) ||
    radius <= 0 ||
    radius > 100 ||
    (category !== undefined && typeof category !== "string")
  ) {
    return res.status(400).json({
      message: "Invalid location, radius, or category",
    });
  }

  try {
    const activities = await findNearbyActivities({
      latitude: lat,
      longitude: lon,
      radiusKm: radius,
      ...(typeof category === "string" && category.trim()
        ? { category: category.trim() }
        : {}),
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