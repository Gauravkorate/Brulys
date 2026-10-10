
import { prisma } from "../../lib/prisma.js";

const notificationSelect = {
  id: true,
  type: true,
  title: true,
  message: true,
  activityId: true,
  joinRequestId: true,
  readAt: true,
  createdAt: true,
} as const;

export async function getUserNotifications(userId: string) {
  const [notifications, count, unreadCount] = await prisma.$transaction([
    prisma.notification.findMany({
      where: { userId },
      select: notificationSelect,
      orderBy: { createdAt: "desc" },
      take: 50,
    }),

    prisma.notification.count({
      where: { userId },
    }),

    prisma.notification.count({
      where: {
        userId,
        readAt: null,
      },
    }),
  ]);

  return {
    count,
    unreadCount,
    notifications,
  };
}

export async function markNotificationAsRead(
  userId: string,
  notificationId: string,
) {
  const existing = await prisma.notification.findFirst({
    where: {
      id: notificationId,
      userId,
    },
    select: notificationSelect,
  });

  if (!existing) {
    throw new Error("Notification not found");
  }

  if (existing.readAt) {
    return existing;
  }

  return prisma.notification.update({
    where: { id: notificationId },
    data: { readAt: new Date() },
    select: notificationSelect,
  });
}

export async function markAllNotificationsAsRead(userId: string) {
  const result = await prisma.notification.updateMany({
    where: {
      userId,
      readAt: null,
    },
    data: {
      readAt: new Date(),
    },
  });

  return {
    updatedCount: result.count,
  };
}
