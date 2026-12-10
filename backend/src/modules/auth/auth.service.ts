import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "../../lib/prisma.js";

export const SESSION_COOKIE = "brulys_session";

export const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

export function getSessionCookieOptions() {
  const isProduction = process.env.NODE_ENV === "production";

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? ("none" as const) : ("lax" as const),
    path: "/",
    maxAge: SESSION_DURATION_MS,
  };
}

function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string) {
  const token = crypto.randomBytes(32).toString("hex");

  await prisma.authSession.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + SESSION_DURATION_MS),
    },
  });

  return token;
}

export async function loginUser(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: {
      email: email.trim().toLowerCase(),
    },
    include: {
      profile: {
        select: { id: true },
      },
    },
  });

  if (!user) {
    throw new Error("Invalid email or password");
  }

  const passwordValid = await bcrypt.compare(password, user.passwordHash);

  if (!passwordValid) {
    throw new Error("Invalid email or password");
  }

  if (user.status !== "ACTIVE") {
    throw new Error("Please verify your account first");
  }

  const sessionToken = await createSession(user.id);

  return {
    sessionToken,
    user: {
      id: user.id,
      email: user.email,
      status: user.status,
      hasProfile: Boolean(user.profile),
    },
  };
}

export async function getAuthenticatedUser(sessionToken: string) {
  const tokenHash = hashToken(sessionToken);

  const session = await prisma.authSession.findUnique({
    where: {
      tokenHash,
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          status: true,
          dateOfBirth: true,
        },
      },
    },
  });

  if (!session) {
    throw new Error("Invalid session");
  }

  if (session.revokedAt) {
    throw new Error("Session has ended");
  }

  if (session.expiresAt <= new Date()) {
    throw new Error("Session expired");
  }

  if (session.user.status !== "ACTIVE") {
    throw new Error("Account is not active");
  }

  return session.user;
}

export async function revokeSession(sessionToken: string) {
  const tokenHash = hashToken(sessionToken);

  await prisma.authSession.updateMany({
    where: {
      tokenHash,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
}
