import { z } from "zod";

export const chatConnectionParamsSchema = z.object({
  connectionId: z
    .string()
    .trim()
    .min(1, "Connection ID is required")
    .max(128, "Invalid connection ID"),
});

export const sendChatMessageBodySchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Message must be between 1 and 2000 characters")
    .max(2000, "Message must be between 1 and 2000 characters"),
});
