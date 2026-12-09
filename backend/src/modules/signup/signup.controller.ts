import type { Request, Response } from "express";
import { createSignup, resendOtp } from "./signup.service.js";

function getSignupErrorStatus(message: string): number {
  if (message === "Email already registered") {
    return 409;
  }

  if (
    message === "Unable to send verification email right now. Please try again."
  ) {
    return 503;
  }

  if (
    message === "Enter a valid date of birth" ||
    message === "You must be at least 18 years old to sign up"
  ) {
    return 400;
  }

  return 500;
}

export async function signup(req: Request, res: Response) {
  try {
    return res.status(201).json(await createSignup(req.body));
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const status = getSignupErrorStatus(message);

    if (status === 500) {
      console.error("Signup error:", error);
      return res.status(500).json({
        message: "Unable to complete signup right now",
      });
    }

    return res.status(status).json({ message });
  }
}

export async function resendOtpController(req: Request, res: Response) {
  try {
    const result = await resendOtp(req.body.userId);
    return res.status(200).json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to resend OTP";
    const status =
      message === "User not found"
        ? 404
        : message === "Account is already verified"
          ? 409
          : message ===
              "Unable to send verification email right now. Please try again."
            ? 503
            : 400;

    return res.status(status).json({ message });
  }
}