import { Router } from "express";

import { requireAuth } from "../middleware/auth.js";

import {
  getChatMessagesController,
  sendChatMessageController,
} from "./chat.controller.js";

const router = Router();

router.get(
  "/:connectionId/messages",
  requireAuth,
  getChatMessagesController,
);

router.post(
  "/:connectionId/messages",
  requireAuth,
  sendChatMessageController,
);

export default router;