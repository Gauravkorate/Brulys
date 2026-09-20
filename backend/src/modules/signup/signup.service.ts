import bcrypt from "bcryptjs";
import { prisma } from "../../lib/prisma.js";

export async function createSignup(data: {
  email: string;
  password: string;
  dateOfBirth: string;
}) {
  const age = new Date().getFullYear() - new Date(data.dateOfBirth).getFullYear();

  if (age < 18) throw new Error("BRULYS is for users 18+ only");

  const passwordHash = await bcrypt.hash(data.password, 10);
  const otp = Math.floor(100000 + Math.random() * 900000);

  console.log("DEV OTP:", otp);

  return { message: "Signup successful. Verify OTP." };
}