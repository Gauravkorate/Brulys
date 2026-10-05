import bcrypt from "bcryptjs";
import { prisma } from "../../lib/prisma.js";
import { createSession } from "../auth/auth.service.js";

export async function verifyOtp(userId: string, otp: string) {
  const verification = await prisma.otpVerification.findFirst({
    where: {
      userId,
      consumedAt: null,
    },
    orderBy: { createdAt: "desc" },
  });

  if (!verification) {
    throw new Error("OTP not found");
  }

  if (verification.expiresAt < new Date()) {
    throw new Error("OTP expired");
  }

  if (verification.attempts >= 5) {
    throw new Error("Too many attempts");
  }

  const valid = await bcrypt.compare(otp, verification.codeHash);

  if (!valid) {
    await prisma.otpVerification.update({
      where: { id: verification.id },
      data: { attempts: { increment: 1 } },
    });

    throw new Error("Invalid OTP");
  }

  await prisma.$transaction([
    prisma.otpVerification.update({
      where: { id: verification.id },
      data: { consumedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: userId },
      data: { status: "ACTIVE" },
    }),
  ]);

  const sessionToken = await createSession(userId);

  return {
    message: "OTP verified successfully",
    sessionToken,
  };
}
