import type { Request, Response } from "express";
import { verifyOtp } from "./verify-otp.service.js";

const isProduction =
  process.env.NODE_ENV === "production";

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
      "brulys_session",
      result.sessionToken,
      {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        path: "/",
        maxAge: 30 * 24 * 60 * 60 * 1000,
      }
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