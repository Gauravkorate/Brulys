import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "../../lib/prisma.js";

export async function createSignup(data: {
  email: string;
  password: string;
  dateOfBirth: string;
}) {
  const exists = await prisma.user.findUnique({
    where: { email: data.email },
  });

  if (exists) {
    throw new Error("Email already registered");
  }

  const user = await prisma.user.create({
    data: {
      email: data.email,
      passwordHash: await bcrypt.hash(data.password, 10),
      dateOfBirth: new Date(data.dateOfBirth),
    },
  });

  const otp = crypto.randomInt(100000, 1000000).toString();

  await prisma.otpVerification.create({
    data: {
      userId: user.id,
      codeHash: await bcrypt.hash(otp, 10),
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    },
  });

  if (process.env.NODE_ENV !== "production") {
    console.info(`[DEV ONLY] OTP for ${user.email}: ${otp}`);
  }

  return {
    message: "Signup successful. Verify OTP.",
    userId: user.id,
  };
}
