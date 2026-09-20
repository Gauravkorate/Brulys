import bcrypt from "bcryptjs";
import { prisma } from "../../lib/prisma.js";
import crypto from "node:crypto";

export async function createSignup(data: {
  email: string;
  password: string;
  dateOfBirth: string;
}) {
  const dob = new Date(data.dateOfBirth);
  const age = new Date().getFullYear() - dob.getFullYear();

  if (age < 18) throw new Error("BRULYS is for users 18+ only");
  const exists = await prisma.user.findUnique({ where: { email: data.email } });
  if (exists) throw new Error("Email already registered");
  const passwordHash = await bcrypt.hash(data.password, 10);

  const user = await prisma.user.create({
    data: {
      email: data.email,
      passwordHash,
      dateOfBirth: dob,
      adultConfirmed: true,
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
  console.log("DEV OTP:", otp);

  return { message: "Signup successful. Verify OTP.", userId: user.id };
}
