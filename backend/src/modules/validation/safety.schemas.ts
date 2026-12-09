import { z } from "zod";

const idSchema = z
  .string()
  .trim()
  .min(1, "ID is required")
  .max(128, "Invalid ID");

export const blockUserParamsSchema = z.object({
  userId: idSchema,
});

export const safetyReportBodySchema = z
  .object({
    reportedUserId: idSchema.optional(),
    activityId: idSchema.optional(),
    reason: z
      .string()
      .trim()
      .min(3, "Reason must be between 3 and 100 characters")
      .max(100, "Reason must be between 3 and 100 characters"),
    details: z
      .string()
      .trim()
      .max(2000, "Report details cannot exceed 2000 characters")
      .optional(),
  })
  .refine((data) => Boolean(data.reportedUserId || data.activityId), {
    message: "Select a user or activity to report",
  });
