
import type { Request, Response } from "express";
import { createProfile } from "./profile.service.js";

export async function createProfileController(
  req: Request,
  res: Response,
) {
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
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Profile creation failed";

    const status =
      message === "User not found"
        ? 404
        : message === "Please verify your OTP first"
          ? 403
          : message === "Profile already exists"
            ? 409
            : 400;

    return res.status(status).json({ message });
  }
}
