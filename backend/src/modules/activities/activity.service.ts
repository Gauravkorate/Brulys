import { prisma } from "../../lib/prisma.js";
import { createNotificationIfAllowed } from "../notifications/notifications.service.js";

export type CreateActivityInput = {
  hostId: string;
  title: string;
  description: string;
  category: string;
  startsAt: string;
  endsAt: string | null;
  capacity: number;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  venueName: string | null;
  venueAddress: string | null;
};

export async function createActivity(data: CreateActivityInput) {
  const host = await prisma.user.findUnique({
    where: { id: data.hostId },
    select: { id: true, status: true },
  });

  if (!host) {
    throw new Error("Host not found");
  }

  if (host.status !== "ACTIVE") {
    throw new Error("Please verify your account before hosting");
  }

  const startsAt = new Date(data.startsAt);

  if (
    Number.isNaN(startsAt.getTime()) ||
    startsAt <= new Date()
  ) {
    throw new Error("Activity must have a valid future start time");
  }

  let endsAt: Date | null = null;

  if (data.endsAt) {
    endsAt = new Date(data.endsAt);

    if (
      Number.isNaN(endsAt.getTime()) ||
      endsAt <= startsAt
    ) {
      throw new Error("End time must be after start time");
    }
  }

  return prisma.activity.create({
    data: {
      hostId: data.hostId,
      title: data.title.trim(),
      description: data.description.trim(),
      category: data.category.trim(),
      startsAt,
      endsAt,
      capacity: data.capacity,
      city: data.city.trim(),
      country: data.country.trim(),
      latitude: data.latitude,
      longitude: data.longitude,
      venueName: data.venueName,
      venueAddress: data.venueAddress,
    },
  });
}

export async function cancelActivity(activityId: string, hostId: string) {
  return prisma.$transaction(async (tx) => {
    const activity = await tx.activity.findUnique({
      where: { id: activityId },
      select: {
        id: true,
        hostId: true,
        title: true,
        status: true,
        joinRequests: {
          where: {
            status: { in: ["ACCEPTED", "PENDING"] },
          },
          select: {
            id: true,
            requesterId: true,
          },
        },
      },
    });

    if (!activity) {
      throw new Error("Activity not found");
    }

    if (activity.hostId !== hostId) {
      throw new Error("Only the host can cancel this activity");
    }

    if (activity.status === "CANCELLED") {
      throw new Error("Activity is already cancelled");
    }

    const updated = await tx.activity.update({
      where: { id: activityId },
      data: { status: "CANCELLED" },
    });

    for (const req of activity.joinRequests) {
      await createNotificationIfAllowed(tx, {
        userId: req.requesterId,
        category: "activity",
        type: "ACTIVITY_CANCELLED",
        title: "Activity cancelled",
        message: `"${activity.title}" was cancelled by the host.`,
        activityId: activity.id,
        joinRequestId: req.id,
      });
    }

    return updated;
  });
}

export async function getMyPlans(userId: string) {
  const requests = await prisma.activityJoinRequest.findMany({
    where: { requesterId: userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      status: true,
      message: true,
      createdAt: true,
      activity: {
        select: {
          id: true,
          title: true,
          category: true,
          startsAt: true,
          endsAt: true,
          city: true,
          country: true,
          venueName: true,
          venueAddress: true,
          latitude: true,
          longitude: true,
          status: true,
          host: {
            select: {
              id: true,
              profile: {
                select: { name: true },
              },
            },
          },
        },
      },
    },
  });

  return requests.map((item) => {
    const isAccepted = item.status === "ACCEPTED";

    return {
      id: item.id,
      status: item.status,
      message: item.message,
      createdAt: item.createdAt,
      activity: {
        id: item.activity.id,
        title: item.activity.title,
        category: item.activity.category,
        startsAt: item.activity.startsAt,
        endsAt: item.activity.endsAt,
        city: item.activity.city,
        country: item.activity.country,
        venueName: item.activity.venueName,
        venueAddress: isAccepted ? item.activity.venueAddress : null,
        latitude: isAccepted
          ? item.activity.latitude
          : Number(item.activity.latitude.toFixed(3)),
        longitude: isAccepted
          ? item.activity.longitude
          : Number(item.activity.longitude.toFixed(3)),
        status: item.activity.status,
        hostName: item.activity.host.profile?.name ?? "BRULYS member",
      },
    };
  });
}