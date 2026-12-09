import type { Request, Response } from "express";
import {
  getActivityRequests,
  requestToJoinActivity,
  reviewActivityRequest,
  withdrawJoinRequest,
} from "./activity-join.service.js";

function getErrorStatus(message: string): number {
  if (
    message === "Activity not found" ||
    message === "Join request not found"
  ) {
    return 404;
  }

  if (
    message === "Verified account required" ||
    message.includes("Only the host")
  ) {
    return 403;
  }

  if (
    message.includes("already") ||
    message.includes("Only pending") ||
    message === "Activity is full" ||
    message.includes("blocked") ||
    message.includes("no longer")
  ) {
    return 409;
  }

  return 400;
}

function errorResponse(error: unknown, res: Response) {
  const message = error instanceof Error ? error.message : "Request failed";

  return res.status(getErrorStatus(message)).json({ message });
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
    !activityId.trim() ||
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
  const hostId = req.user?.id;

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
    !activityId.trim() ||
    typeof requestId !== "string" ||
    !requestId.trim() ||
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

    let responseMessage: string;

    if (status === "ACCEPTED") {
      responseMessage = "Participant accepted";
    } else {
      responseMessage = "Join request declined";
    }

    return res.status(200).json({
      message: responseMessage,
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
