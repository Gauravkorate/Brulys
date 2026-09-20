import bcrypt from "bcryptjs";
import { prisma } from "../../lib/prisma.js";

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

  const otp = Math.floor(100000 + Math.random() * 900000);
  console.log("DEV OTP:", otp);

  return { message: "Signup successful. Verify OTP.", userId: user.id };
}
