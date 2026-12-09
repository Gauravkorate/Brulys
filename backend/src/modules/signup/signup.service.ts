
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "../../lib/prisma.js";
import { sendSignupOtpEmail } from "../../lib/mailer.js";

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
          adultConfirmed: true,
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

    let delivery;
    try {
      delivery = await sendSignupOtpEmail({
        to: user.email,
        otp,
        expiresInMinutes: 5,
      });
    } catch (mailError) {
      await prisma.user.delete({ where: { id: user.id } }).catch(() => undefined);
      console.error("Signup OTP email error:", mailError);
      throw new Error(
        "Unable to send verification email right now. Please try again.",
      );
    }

    return {
      message: delivery.delivered
        ? "Signup successful. We sent a 6-digit verification code to your email."
        : "Signup successful. Verify OTP (check server logs in dev mode).",
      userId: user.id,
      delivery: delivery.mode,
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

export async function resendOtp(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      status: true,
    },
  });

  if (!user) {
    throw new Error("User not found");
  }

  if (user.status !== "PENDING_VERIFICATION") {
    throw new Error("Account is already verified");
  }

  const otp = crypto.randomInt(100000, 1000000).toString();
  const codeHash = await bcrypt.hash(otp, 10);
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

  await prisma.$transaction([
    prisma.otpVerification.updateMany({
      where: {
        userId: user.id,
        consumedAt: null,
      },
      data: {
        consumedAt: new Date(),
      },
    }),
    prisma.otpVerification.create({
      data: {
        userId: user.id,
        codeHash,
        expiresAt,
      },
    }),
  ]);

  let delivery;
  try {
    delivery = await sendSignupOtpEmail({
      to: user.email,
      otp,
      expiresInMinutes: 5,
    });
  } catch (mailError) {
    console.error("Resend OTP email error:", mailError);
    throw new Error(
      "Unable to send verification email right now. Please try again.",
    );
  }

  return {
    message: delivery.delivered
      ? "A new verification code has been sent to your email."
      : "A new verification code has been generated (check server logs in dev mode).",
    delivery: delivery.mode,
  };
}
