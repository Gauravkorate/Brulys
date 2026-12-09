import { z } from "zod";

const requiredText = (maxLength: number, fieldName: string) =>
  z
    .string()
    .trim()
    .min(1, `${fieldName} is required`)
    .max(maxLength, `${fieldName} is too long`);

const dateTimeSchema = z
  .string()
  .trim()
  .min(1, "Date and time are required")
  .refine(
    (value) => !Number.isNaN(Date.parse(value)),
    "Enter a valid date and time",
  );

const optionalDateTimeSchema = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? null : value),
  z.union([dateTimeSchema, z.null()]).optional(),
);

const optionalText = (maxLength: number) =>
  z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? null : value,
    z
      .union([z.string().trim().max(maxLength, "Text is too long"), z.null()])
      .optional(),
  );

const idSchema = z
  .string()
  .trim()
  .min(1, "ID is required")
  .max(128, "Invalid ID");

export const activityCreateBodySchema = z
  .object({
    title: requiredText(120, "Title"),
    description: requiredText(3000, "Description"),
    category: requiredText(80, "Category"),

    startsAt: dateTimeSchema,
    endsAt: optionalDateTimeSchema,

    capacity: z
      .number()
      .int("Capacity must be a whole number")
      .min(2, "Capacity must be at least 2 (including the host)")
      .max(100, "Capacity cannot exceed 100"),

    city: requiredText(120, "City"),
    country: requiredText(120, "Country"),

    latitude: z
      .number()
      .min(-90, "Latitude must be at least -90")
      .max(90, "Latitude cannot exceed 90"),

    longitude: z
      .number()
      .min(-180, "Longitude must be at least -180")
      .max(180, "Longitude cannot exceed 180"),

    venueName: optionalText(200),
    venueAddress: optionalText(400),
  })
  .superRefine((data, ctx) => {
    if (
      typeof data.endsAt === "string" &&
      Date.parse(data.endsAt) <= Date.parse(data.startsAt)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["endsAt"],
        message: "End time must be later than start time",
      });
    }
  });

export const activityIdParamsSchema = z.object({
  activityId: idSchema,
});

export const activityRequestParamsSchema = z.object({
  activityId: idSchema,
  requestId: idSchema,
});

export const joinActivityBodySchema = z.object({
  message: z
    .string()
    .trim()
    .max(500, "Message cannot exceed 500 characters")
    .optional(),
});

export const reviewRequestBodySchema = z.object({
  status: z.enum(["ACCEPTED", "DECLINED"]),
});
