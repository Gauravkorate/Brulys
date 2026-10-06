import type { Request, Response } from "express";
import { getHostDashboard } from "./host-dashboard.service.js";

export async function getHostDashboardController(req: Request, res: Response) {
  const hostId = req.user?.id;

  if (!hostId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  if (typeof hostId !== "string" || !hostId.trim()) {
    return res.status(400).json({
      message: "Host ID is required",
    });
  }

  try {
    const activities = await getHostDashboard(hostId);

    return res.status(200).json({
      count: activities.length,
      activities,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to load host dashboard";

    const status =
      message === "Host not found"
        ? 404
        : message === "Verified account required"
          ? 403
          : 500;

    return res.status(status).json({
      message,
    });
  }
}
