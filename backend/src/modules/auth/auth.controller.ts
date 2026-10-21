import type { Request, Response } from "express";
import {
  loginUser,
  revokeSession,
  SESSION_COOKIE,
  SESSION_DURATION_MS,
} from "./auth.service.js";
import { getSessionToken } from "../middleware/auth.js";

const isProduction = process.env.NODE_ENV === "production";

const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_DURATION_MS,
};

function getLoginErrorStatus(message: string): number {
  if (
    message === "Invalid email or password" ||
    message === "Please verify your account first"
  ) {
    return 401;
  }

  return 500;
}

export async function loginController(req: Request, res: Response) {
  try {
    const { email, password } = req.body ?? {};

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const result = await loginUser(email, password);

    res.cookie(SESSION_COOKIE, result.sessionToken, cookieOptions);

    return res.status(200).json({
      message: "Login successful",
      user: result.user,
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      const status = getLoginErrorStatus(error.message);

      if (status === 401) {
        return res.status(status).json({
          message: error.message,
        });
      }
    }

    console.error("Login error:", error);

    return res.status(500).json({
      message: "Unable to log in right now",
    });
  }
}

export function meController(req: Request, res: Response) {
  return res.status(200).json({
    user: req.user,
  });
}

export async function logoutController(req: Request, res: Response) {
  const sessionToken = getSessionToken(req);

  if (sessionToken) {
    await revokeSession(sessionToken);
  }

  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
  });

  return res.status(200).json({
    message: "Logged out successfully",
  });
}
