import type { Request, Response } from "express";
import { getUserConnections, removeConnection } from "./connections.service.js";

function getConnectionsErrorStatus(message: string): number {
  if (message === "User not found") {
    return 404;
  }

  if (message === "Verified account required") {
    return 403;
  }

  return 500;
}

function getRemoveConnectionErrorStatus(message: string): number {
  if (message === "Connection not found") {
    return 404;
  }

  return 500;
}

export async function getConnectionsController(req: Request, res: Response) {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  try {
    const overview = await getUserConnections(userId);

    return res.status(200).json({
      count: overview.connections.length,
      connections: overview.connections,
      incomingRequests: overview.incomingRequests,
      sentRequests: overview.sentRequests,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unable to load connections";

    const status = getConnectionsErrorStatus(message);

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
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unable to remove connection";

    const status = getRemoveConnectionErrorStatus(message);

    return res.status(status).json({ message });
  }
}
