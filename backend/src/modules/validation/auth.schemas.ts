
import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required")
  .max(254, "Email is too long")
  .pipe(z.email("Enter a valid email address"))
  .transform((email) => email.toLowerCase());

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters long")
  .max(256, "Password must not exceed 256 characters");

const dateOfBirthSchema = z
  .string()
  .regex(
    /^\d{4}-\d{2}-\d{2}$/,
    "Date of birth must use YYYY-MM-DD format",
  )
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);

    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, "Enter a valid date of birth")
  .refine(
    (value) => value <= new Date().toISOString().slice(0, 10),
    "Date of birth cannot be in the future",
  );

export const signupBodySchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  dateOfBirth: dateOfBirthSchema,
});

export const verifyOtpBodySchema = z.object({
  userId: z
    .string()
    .trim()
    .min(1, "User ID is required")
    .max(128, "Invalid user ID"),

  otp: z
    .string()
    .regex(/^\d{6}$/, "OTP must contain exactly 6 digits"),
});

export const resendOtpBodySchema = z.object({
  userId: z
    .string()
    .trim()
    .min(1, "User ID is required")
    .max(128, "Invalid user ID"),
});

export const loginBodySchema = z.object({
  email: emailSchema,

  // Login checks that the password is present without changing it.
  password: z
    .string()
    .min(1, "Password is required")
    .max(256, "Invalid password"),
});
