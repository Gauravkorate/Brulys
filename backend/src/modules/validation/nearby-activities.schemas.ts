
import { z } from "zod";

const queryCoordinate = (minimum: number, maximum: number) =>
  z
    .string()
    .trim()
    .min(1, "Coordinate is required")
    .refine((value) => Number.isFinite(Number(value)), "Must be a valid number")
    .transform(Number)
    .pipe(z.number().min(minimum).max(maximum));

const radiusSchema = z
  .string()
  .trim()
  .min(1, "Radius cannot be empty")
  .refine((value) => Number.isFinite(Number(value)), "Radius must be a number")
  .transform(Number)
  .pipe(
    z
      .number()
      .gt(0, "Radius must be greater than 0")
      .max(100, "Radius cannot exceed 100 km")
  );

export const nearbyActivitiesQuerySchema = z.object({
  latitude: queryCoordinate(-90, 90),
  longitude: queryCoordinate(-180, 180),
  radiusKm: radiusSchema.optional().transform((value) => value ?? 25),
  category: z
    .string()
    .trim()
    .max(80, "Category is too long")
    .optional(),
  timeframe: z
    .enum(["all", "today", "tomorrow", "weekend"])
    .optional()
    .transform((value) => value ?? "all"),
});
