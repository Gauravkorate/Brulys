import type { Request, Response } from "express";
import { getChatMessages, sendChatMessage } from "./chat.service.js";

function getChatErrorStatus(message: string): number {
  if (message === "Connection not found") {
    return 404;
  }

  if (message.includes("blocked")) {
    return 403;
  }

  if (message.includes("between 1 and 2000")) {
    return 400;
  }

  return 500;
}

function handleChatError(error: unknown, res: Response) {
  const message =
    error instanceof Error ? error.message : "Chat request failed";

  const status = getChatErrorStatus(message);

  return res.status(status).json({ message });
}

export async function getChatMessagesController(req: Request, res: Response) {
  const userId = req.user?.id;
  const connectionId = req.params.connectionId;

  if (!userId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  if (typeof connectionId !== "string" || !connectionId.trim()) {
    return res.status(400).json({
      message: "Valid connection ID is required",
    });
  }

  try {
    const messages = await getChatMessages(userId, connectionId);

    return res.status(200).json({
      currentUserId: userId,
      count: messages.length,
      messages,
    });
  } catch (error: unknown) {
    return handleChatError(error, res);
  }
}

export async function sendChatMessageController(req: Request, res: Response) {
  const userId = req.user?.id;
  const connectionId = req.params.connectionId;
  const body = req.body?.message;

  if (!userId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  if (typeof connectionId !== "string" || !connectionId.trim()) {
    return res.status(400).json({
      message: "Valid connection ID is required",
    });
  }

  if (typeof body !== "string") {
    return res.status(400).json({
      message: "A message is required",
    });
  }

  try {
    const chatMessage = await sendChatMessage(userId, connectionId, body);

    return res.status(201).json({
      message: "Message sent successfully",
      chatMessage,
    });
  } catch (error: unknown) {
    return handleChatError(error, res);
  }
}
