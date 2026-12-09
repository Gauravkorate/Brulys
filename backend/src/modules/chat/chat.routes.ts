import { Router } from "express";

import { requireAuth } from "../middleware/auth.js";
import { validateBody, validateParams } from "../middleware/validate.js";
import {
  chatConnectionParamsSchema,
  sendChatMessageBodySchema,
} from "../validation/chat.schemas.js";

import {
  getChatMessagesController,
  sendChatMessageController,
} from "./chat.controller.js";

const router = Router();

router.get(
  "/:connectionId/messages",
  requireAuth,
  validateParams(chatConnectionParamsSchema),
  getChatMessagesController,
);

router.post(
  "/:connectionId/messages",
  requireAuth,
  validateParams(chatConnectionParamsSchema),
  validateBody(sendChatMessageBodySchema),
  sendChatMessageController,
);

export default router;