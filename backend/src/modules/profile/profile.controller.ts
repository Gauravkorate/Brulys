import type { Request, Response } from "express";
import { createProfile } from "./profile.service.js";

export async function createProfileController(
  req: Request,
  res: Response
) {
  try {
    const profile = await createProfile(req.body);

    res.status(201).json({
      message: "Profile created successfully",
      profile,
    });
  } catch (error) {
    res.status(400).json({
      message: (error as Error).message,
    });
  }
}