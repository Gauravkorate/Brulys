import type { Request, Response } from "express";
import { getHostDashboard } from "./host-dashboard.service.js";

function getHostDashboardErrorStatus(message: string): number {
  if (message === "Host not found") {
    return 404;
  }

  if (message === "Verified account required") {
    return 403;
  }

  return 500;
}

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
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unable to load host dashboard";

    const status = getHostDashboardErrorStatus(message);

    return res.status(status).json({ message });
  }
}
