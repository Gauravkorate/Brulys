import { prisma } from "../../lib/prisma.js";
import { createNotificationIfAllowed } from "../notifications/notifications.service.js";

async function getAuthorizedConnection(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  userId: string,
  connectionId: string,
) {
  const connection = await tx.connection.findFirst({
    where: {
      id: connectionId,
      OR: [
        { userAId: userId },
        { userBId: userId },
      ],
    },
    select: {
      id: true,
      userAId: true,
      userBId: true,
    },
  });

  if (!connection) {
    throw new Error("Connection not found");
  }

  const block = await tx.userBlock.findFirst({
    where: {
      OR: [
        {
          blockerId: connection.userAId,
          blockedId: connection.userBId,
        },
        {
          blockerId: connection.userBId,
          blockedId: connection.userAId,
        },
      ],
    },
    select: { id: true },
  });

  if (block) {
    throw new Error("Chat is unavailable because a user is blocked");
  }

  return connection;
}

export async function getChatMessages(
  userId: string,
  connectionId: string,
) {
  return prisma.$transaction(async (tx) => {
    await getAuthorizedConnection(tx, userId, connectionId);

    // Mark messages from the other participant as read.
    await tx.chatMessage.updateMany({
      where: {
        connectionId,
        senderId: { not: userId },
        readAt: null,
      },
      data: {
        readAt: new Date(),
      },
    });

    // Retrieve the most recent 100 messages in chronological order.
    const messages = await tx.chatMessage.findMany({
      where: { connectionId },
      orderBy: [
        { createdAt: "desc" },
        { id: "desc" },
      ],
      take: 100,
      select: {
        id: true,
        connectionId: true,
        senderId: true,
        body: true,
        createdAt: true,
        readAt: true,
      },
    });

    return messages.reverse();
  });
}

export async function sendChatMessage(
  userId: string,
  connectionId: string,
  body: string,
) {
  const text = body.trim();

  if (text.length === 0 || text.length > 2000) {
    throw new Error("Message must be between 1 and 2000 characters");
  }

  return prisma.$transaction(async (tx) => {
    const connection = await getAuthorizedConnection(tx, userId, connectionId);

    const chatMessage = await tx.chatMessage.create({
      data: {
        connectionId,
        senderId: userId,
        body: text,
      },
      select: {
        id: true,
        connectionId: true,
        senderId: true,
        body: true,
        createdAt: true,
        readAt: true,
      },
    });

    const recipientId =
      connection.userAId === userId ? connection.userBId : connection.userAId;

    await createNotificationIfAllowed(tx, {
      userId: recipientId,
      category: "message",
      type: "NEW_MESSAGE",
      title: "New message",
      message: "You received a new message in your chat.",
    });

    return chatMessage;
  });
}