import type { Request, Response } from "express";
import { verifyOtp } from "./verify-otp.service.js";
import {
  getSessionCookieOptions,
  SESSION_COOKIE,
} from "../auth/auth.service.js";

export async function verifyOtpController(
  req: Request,
  res: Response
) {
  try {
    const { userId, otp } = req.body ?? {};

    if (
      typeof userId !== "string" ||
      !userId.trim() ||
      (typeof otp !== "string" && typeof otp !== "number")
    ) {
      return res.status(400).json({
        message: "User ID and OTP are required",
      });
    }

    const result = await verifyOtp(userId, String(otp));

    res.cookie(
      SESSION_COOKIE,
      result.sessionToken,
      getSessionCookieOptions(),
    );

    return res.status(200).json({
      message: result.message,
    });
  } catch (error) {
    return res.status(400).json({
      message:
        error instanceof Error
          ? error.message
          : "OTP verification failed",
    });
  }
}