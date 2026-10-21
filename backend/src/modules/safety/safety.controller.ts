import type { Request, Response } from "express";
import {
  blockUser,
  unblockUser,
  getBlockedUsers,
  createSafetyReport,
} from "./safety.service.js";

const NOT_FOUND_MESSAGES = new Set([
  "User not found",
  "Reported user not found",
  "Activity not found",
  "Blocked user not found",
]);

function getSafetyErrorStatus(message: string): number {
  if (NOT_FOUND_MESSAGES.has(message)) {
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
  try {
    const result = await blockUser(req.user!.userId, req.body.blockedUserId);

    return res.status(201).json(result);
  } catch (error: unknown) {
    return handleSafetyError(error, res);
  }
}

export async function unblockUserController(req: Request, res: Response) {
  try {
    const result = await unblockUser(
      req.user!.userId,
      req.params.userId as string,
    );

    return res.json(result);
  } catch (error: unknown) {
    return handleSafetyError(error, res);
  }
}

export async function getBlockedUsersController(req: Request, res: Response) {
  try {
    const result = await getBlockedUsers(req.user!.userId);

    return res.json(result);
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch blocked users";

    return res.status(500).json({ message });
  }
}

export async function createSafetyReportController(
  req: Request,
  res: Response,
) {
  try {
    const result = await createSafetyReport({
      reporterId: req.user!.userId,
      ...req.body,
    });

    return res.status(201).json(result);
  } catch (error: unknown) {
    return handleSafetyError(error, res);
  }
}
