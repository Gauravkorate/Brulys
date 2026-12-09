import type { NextFunction, Request, Response } from "express";

import { getAuthenticatedUser, SESSION_COOKIE } from "../auth/auth.service.js";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        status: string;
        dateOfBirth: Date;
      };
    }
  }
}

function getCookie(req: Request, name: string) {
  const cookieHeader = req.headers.cookie;

  if (!cookieHeader) {
    return undefined;
  }

  const cookies = cookieHeader.split(";").map((cookie) => cookie.trim());

  const target = cookies.find((cookie) => cookie.startsWith(`${name}=`));

  return target ? decodeURIComponent(target.slice(name.length + 1)) : undefined;
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const sessionToken = getCookie(req, SESSION_COOKIE);

    if (!sessionToken) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    req.user = await getAuthenticatedUser(sessionToken);

    next();
  } catch {
    return res.status(401).json({
      message: "Invalid or expired session",
    });
  }
}

export function getSessionToken(req: Request) {
  return getCookie(req, SESSION_COOKIE);
}

export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  try {
    const sessionToken = getCookie(req, SESSION_COOKIE);

    if (sessionToken) {
      req.user = await getAuthenticatedUser(sessionToken);
    }
  } catch {
    // Unauthenticated or expired session; continue as guest.
  }

  next();
}
