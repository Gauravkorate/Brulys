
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

type NotificationClient = Pick<
  typeof prisma,
  "notificationPreference" | "notification"
>;

export type CreateNotificationInput = {
  userId: string;
  category: "activity" | "message";
  type: string;
  title: string;
  message: string;
  activityId?: string | null;
  joinRequestId?: string | null;
};

export async function createNotificationIfAllowed(
  db: NotificationClient,
  params: CreateNotificationInput,
) {
  const pref = await db.notificationPreference.findUnique({
    where: { userId: params.userId },
    select: {
      enabled: true,
      activityNotifications: true,
      messageNotifications: true,
    },
  });

  if (pref) {
    if (!pref.enabled) {
      return null;
    }

    if (params.category === "activity" && !pref.activityNotifications) {
      return null;
    }

    if (params.category === "message" && !pref.messageNotifications) {
      return null;
    }
  }

  return db.notification.create({
    data: {
      userId: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      activityId: params.activityId ?? null,
      joinRequestId: params.joinRequestId ?? null,
    },
  });
}
