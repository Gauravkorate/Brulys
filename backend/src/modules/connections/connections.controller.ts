import type { Request, Response } from "express";
import { getUserConnections, removeConnection } from "./connections.service.js";

export async function getConnectionsController(req: Request, res: Response) {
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
      error instanceof Error ? error.message : "Unable to load connections";

    const status =
      message === "User not found"
        ? 404
        : message === "Verified account required"
          ? 403
          : 500;

    return res.status(status).json({ message });
  }
}

export async function removeConnectionController(req: Request, res: Response) {
  const userId = req.user?.id;
  const connectionId = req.params.connectionId;

  if (!userId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  if (typeof connectionId !== "string" || !connectionId.trim()) {
    return res.status(400).json({
      message: "Valid connection ID is required",
    });
  }

  try {
    const result = await removeConnection(userId, connectionId);

    return res.status(200).json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to remove connection";

    const status = message === "Connection not found" ? 404 : 500;

    return res.status(status).json({ message });
  }
}
