
import { z } from "zod";

export const profileLocationBodySchema = z
  .object({
    enabled: z.boolean().optional(),
    latitude: z.number().finite().min(-90).max(90).optional(),
    longitude: z.number().finite().min(-180).max(180).optional(),
  })
  .superRefine((data, ctx) => {
    // Disabling location does not require coordinates.
    if (data.enabled === false) return;

    // Otherwise, both coordinates must be supplied.
    if (data.latitude === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["latitude"],
        message: "Latitude is required",
      });
    }

    if (data.longitude === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["longitude"],
        message: "Longitude is required",
      });
    }
  });

export const notificationPreferenceBodySchema = z.object({
  enabled: z.boolean(),
  activityNotifications: z.boolean(),
  messageNotifications: z.boolean(),
});
