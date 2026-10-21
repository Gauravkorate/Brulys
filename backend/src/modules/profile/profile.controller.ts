import type { Request, Response } from "express";
import { createProfile } from "./profile.service.js";

function getProfileErrorStatus(message: string): number {
  if (message === "User not found") {
    return 404;
  }

  if (message === "Please verify your OTP first") {
    return 403;
  }

  if (message === "Profile already exists") {
    return 409;
  }

  return 400;
}

export async function createProfileController(req: Request, res: Response) {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  try {
    const profile = await createProfile(userId, req.body);

    return res.status(201).json({
      message: "Profile created successfully",
      profile,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Profile creation failed";

    const status = getProfileErrorStatus(message);

    return res.status(status).json({ message });
  }
}
