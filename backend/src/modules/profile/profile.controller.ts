import type { Request, Response } from "express";
import { createProfile, getMyProfile, updateMyProfile } from "./profile.service.js";

function getProfileErrorStatus(message: string): number {
  if (message === "User not found" || message === "Profile not found") {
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

export async function getMyProfileController(req: Request, res: Response) {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  try {
    const result = await getMyProfile(userId);
    return res.status(200).json({
      profile: result.profile,
      meta: result.meta,
    });
  } catch (error: unknown) {
    console.error("Profile retrieval failed:", error);
    return res.status(500).json({
      message: "Unable to load profile",
    });
  }
}

export async function updateMyProfileController(req: Request, res: Response) {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  try {
    const profile = await updateMyProfile(userId, req.body);
    return res.status(200).json({
      message: "Profile updated successfully",
      profile,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Profile update failed";
    const status = getProfileErrorStatus(message);
    return res.status(status).json({ message });
  }
}
