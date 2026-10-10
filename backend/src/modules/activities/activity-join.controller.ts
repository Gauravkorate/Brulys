import type { Request, Response } from "express";
import {
  getActivityRequests,
  requestToJoinActivity,
  reviewActivityRequest,
  withdrawJoinRequest,
} from "./activity-join.service.js";

function errorResponse(error: unknown, res: Response) {
  const message = error instanceof Error ? error.message : "Request failed";

  const status =
    message === "Activity not found" || message === "Join request not found"
      ? 404
      : message === "Verified account required" ||
          message.includes("Only the host")
        ? 403
        : message.includes("already") ||
            message.includes("Only pending") ||
            message === "Activity is full" ||
            message.includes("blocked") ||
            message.includes("no longer") 
          ? 409
          : 400;

  return res.status(status).json({ message });
}

export async function joinActivityController(req: Request, res: Response) {
  const activityId = req.params.activityId;
  const { message } = req.body ?? {};

  const requesterId = req.user?.id;

  if (!requesterId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  if (
    typeof activityId !== "string" ||
    typeof requesterId !== "string" ||
    !requesterId.trim() ||
    (message !== undefined &&
      message !== null &&
      (typeof message !== "string" || message.length > 500))
  ) {
    return res.status(400).json({
      message: "Invalid activity ID, requester ID or message",
    });
  }

  try {
    const request = await requestToJoinActivity(
      activityId,
      requesterId,
      typeof message === "string" ? message : undefined,
    );

    return res.status(201).json({
      message: "Join request sent successfully",
      request,
    });
  } catch (error) {
    return errorResponse(error, res);
  }
}

export async function getActivityRequestsController(
  req: Request,
  res: Response,
) {
  const activityId = req.params.activityId;
  const hostId = req.query.hostId;

  if (
    typeof activityId !== "string" ||
    typeof hostId !== "string" ||
    !hostId.trim()
  ) {
    return res.status(400).json({
      message: "Activity ID and host ID are required",
    });
  }

  try {
    const requests = await getActivityRequests(activityId, hostId);

    return res.status(200).json({
      count: requests.length,
      requests,
    });
  } catch (error) {
    return errorResponse(error, res);
  }
}

export async function reviewActivityRequestController(
  req: Request,
  res: Response,
) {
  const { activityId, requestId } = req.params;
  const { status } = req.body ?? {};
  const hostId = req.user?.id;

  if (!hostId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  if (
    typeof activityId !== "string" ||
    typeof requestId !== "string" ||
    typeof hostId !== "string" ||
    !hostId.trim() ||
    (status !== "ACCEPTED" && status !== "DECLINED")
  ) {
    return res.status(400).json({
      message: "Valid activity, request, host IDs and decision are required",
    });
  }

  try {
    const request = await reviewActivityRequest(
      activityId,
      requestId,
      hostId,
      status,
    );

    return res.status(200).json({
      message:
        status === "ACCEPTED"
          ? "Participant accepted"
          : "Join request declined",
      request,
    });
  } catch (error) {
    return errorResponse(error, res);
  }
}

export async function withdrawJoinRequestController(
  req: Request,
  res: Response,
) {
  const activityId = req.params.activityId;
  const requesterId = req.user?.id;

  if (!requesterId) {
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
    const request = await withdrawJoinRequest(activityId, requesterId);

    return res.status(200).json({
      message: "Join request withdrawn successfully",
      request,
    });
  } catch (error) {
    return errorResponse(error, res);
  }
}
