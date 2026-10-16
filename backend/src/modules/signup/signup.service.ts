
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "../../lib/prisma.js";

function isAdult(dateOfBirth: Date): boolean {
  const today = new Date();

  let age = today.getFullYear() - dateOfBirth.getFullYear();

  const birthdayHasNotOccurred =
    today.getMonth() < dateOfBirth.getMonth() ||
    (today.getMonth() === dateOfBirth.getMonth() &&
      today.getDate() < dateOfBirth.getDate());

  if (birthdayHasNotOccurred) {
    age--;
  }

  return age >= 18;
}

export async function createSignup(data: {
  email: string;
  password: string;
  dateOfBirth: string;
}) {
  const email = data.email.trim().toLowerCase();
  const dateOfBirth = new Date(`${data.dateOfBirth}T00:00:00.000Z`);

  if (
    Number.isNaN(dateOfBirth.getTime()) ||
    dateOfBirth.toISOString().slice(0, 10) !== data.dateOfBirth
  ) {
    throw new Error("Enter a valid date of birth");
  }

  if (!isAdult(dateOfBirth)) {
    throw new Error("You must be at least 18 years old to sign up");
  }

  const exists = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (exists) {
    throw new Error("Email already registered");
  }

  const passwordHash = await bcrypt.hash(data.password, 10);
  const otp = crypto.randomInt(100000, 1000000).toString();
  const codeHash = await bcrypt.hash(otp, 10);
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

  try {
    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          email,
          passwordHash,
          dateOfBirth,
        },
      });

      await tx.otpVerification.create({
        data: {
          userId: createdUser.id,
          codeHash,
          expiresAt,
        },
      });

      return createdUser;
    });

    if (process.env.NODE_ENV !== "production") {
      console.info(`[DEV ONLY] OTP for ${user.email}: ${otp}`);
    }

    return {
      message: "Signup successful. Verify OTP.",
      userId: user.id,
    };
  } catch (error) {
    // Prisma unique-constraint violation.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      throw new Error("Email already registered");
    }

    throw error;
  }
}
