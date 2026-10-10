import type { Request, Response } from "express";
import { getUserConnections, removeConnection } from "./connections.service.js";

export async function getConnectionsController(
  req: Request,
  res: Response
) {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  try {
    const connections = await getUserConnections(userId);

    return res.status(200).json({
      count: connections.length,
      connections,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to load connections";

    const status =
      message === "User not found"
        ? 404
        : message === "Verified account required"
          ? 403
          : 500;

    return res.status(status).json({ message });
  }
}