import type { Request, Response } from "express";

import {
  blockUser,
  unblockUser,
  getBlockedUsers,
  createSafetyReport,
} from "./safety.service.js";

const NOT_FOUND_MESSAGES = [
  "User not found",
  "Reported user not found",
  "Activity not found",
  "Blocked user not found",
];

function getSafetyErrorStatus(message: string): number {
  if (NOT_FOUND_MESSAGES.includes(message)) {
    return 404;
  }

  if (message === "Verified account required") {
    return 403;
  }

  return 400;
}

function handleSafetyError(error: unknown, res: Response) {
  const message =
    error instanceof Error ? error.message : "Safety request failed";

  const status = getSafetyErrorStatus(message);

  return res.status(status).json({ message });
}

export async function blockUserController(req: Request, res: Response) {
  const blockerId = req.user?.id;
  const blockedId = req.params.userId;

  if (!blockerId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  if (typeof blockedId !== "string" || !blockedId.trim()) {
    return res.status(400).json({
      message: "Valid user ID is required",
    });
  }

  try {
    const result = await blockUser(blockerId, blockedId);
    return res.status(200).json(result);
  } catch (error: unknown) {
    return handleSafetyError(error, res);
  }
}

export async function unblockUserController(req: Request, res: Response) {
  const blockerId = req.user?.id;
  const blockedId = req.params.userId;

  if (!blockerId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  if (typeof blockedId !== "string" || !blockedId.trim()) {
    return res.status(400).json({
      message: "Valid user ID is required",
    });
  }

  try {
    const result = await unblockUser(blockerId, blockedId);
    return res.status(200).json(result);
  } catch (error: unknown) {
    return handleSafetyError(error, res);
  }
}

export async function getBlockedUsersController(req: Request, res: Response) {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  try {
    const users = await getBlockedUsers(userId);

    return res.status(200).json({
      count: users.length,
      users,
    });
  } catch (error: unknown) {
    return res.status(500).json({
      message:
        error instanceof Error ? error.message : "Unable to load blocked users",
    });
  }
}

export async function createSafetyReportController(
  req: Request,
  res: Response,
) {
  const reporterId = req.user?.id;

  if (!reporterId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  const { reportedUserId, activityId, reason, details } = req.body ?? {};

  if (
    (reportedUserId !== undefined && typeof reportedUserId !== "string") ||
    (activityId !== undefined && typeof activityId !== "string") ||
    typeof reason !== "string" ||
    (details !== undefined && details !== null && typeof details !== "string")
  ) {
    return res.status(400).json({
      message: "Invalid report information",
    });
  }

  try {
    const reportInput = {
      reason,
      ...(typeof reportedUserId === "string" && reportedUserId.trim()
        ? { reportedUserId: reportedUserId.trim() }
        : {}),
      ...(typeof activityId === "string" && activityId.trim()
        ? { activityId: activityId.trim() }
        : {}),
      ...(typeof details === "string" ? { details } : {}),
    };

    const report = await createSafetyReport(reporterId, reportInput);

    return res.status(201).json({
      message: "Report submitted successfully",
      report,
    });
  } catch (error: unknown) {
    return handleSafetyError(error, res);
  }
}
