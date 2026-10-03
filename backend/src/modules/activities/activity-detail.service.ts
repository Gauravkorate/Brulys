import { prisma } from "../../lib/prisma.js";

export async function getActivityDetails(
  activityId: string,
  userId?: string
) {
  const activity = await prisma.activity.findUnique({
    where: { id: activityId },
    select: {
      id: true,
      title: true,
      description: true,
      category: true,
      startsAt: true,
      endsAt: true,
      capacity: true,
      city: true,
      country: true,
      latitude: true,
      longitude: true,
      venueName: true,
      status: true,
      host: {
        select: {
          id: true,
          profile: {
            select: {
              name: true,
              gender: true,
              sexualOrientation: true,
              bio: true,
              city: true,
              country: true,
              profession: true,
              university: true,
              company: true,
              photos: {
                where: {
                  isPrimary: true,
                },
                select: {
                  url: true,
                },
                take: 1,
              },
            },
          },
        },
      },
      joinRequests: {
        where: {
          status: "ACCEPTED",
        },
        select: {
          requesterId: true,
        },
      },
    },
  });

  if (!activity) {
    throw new Error("Activity not found");
  }

  const acceptedCount = activity.joinRequests.length;
  const availableSpots = Math.max(
    0,
    activity.capacity - 1 - acceptedCount
  );

  let requestStatus: string | null = null;

  if (userId) {
    const request = await prisma.activityJoinRequest.findFirst({
      where: {
        activityId,
        requesterId: userId,
      },
      select: {
        status: true,
      },
    });

    requestStatus = request?.status ?? null;
  }

  return {
    id: activity.id,
    title: activity.title,
    description: activity.description,
    category: activity.category,
    startsAt: activity.startsAt,
    endsAt: activity.endsAt,
    capacity: activity.capacity,
    acceptedCount,
    availableSpots,
    city: activity.city,
    country: activity.country,

    // Approximate location only.
    latitude: Number(activity.latitude.toFixed(3)),
    longitude: Number(activity.longitude.toFixed(3)),

    venueName: activity.venueName,
    status: activity.status,

    host: activity.host,

    requestStatus,
  };
}