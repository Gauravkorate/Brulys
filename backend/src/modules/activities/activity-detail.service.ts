
import { prisma } from "../../lib/prisma.js";

function calculateAge(dateOfBirth: Date): number {
  const today = new Date();

  let age =
    today.getUTCFullYear() - dateOfBirth.getUTCFullYear();

  const birthdayNotReached =
    today.getUTCMonth() < dateOfBirth.getUTCMonth() ||
    (today.getUTCMonth() === dateOfBirth.getUTCMonth() &&
      today.getUTCDate() < dateOfBirth.getUTCDate());

  if (birthdayNotReached) {
    age--;
  }

  return age;
}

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
      venueAddress: true,
      status: true,

      host: {
        select: {
          id: true,
          dateOfBirth: true,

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
              languages: true,
              interests: true,
              lookingFor: true,

              photos: {
                select: {
                  url: true,
                  isPrimary: true,
                  position: true,
                },
                orderBy: [
                  { isPrimary: "desc" },
                  { position: "asc" },
                ],
              },

              questions: {
                select: {
                  question: true,
                  answer: true,
                  position: true,
                },
                orderBy: {
                  position: "asc",
                },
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

  if (userId && userId !== activity.host.id) {
    const block = await prisma.userBlock.findFirst({
      where: {
        OR: [
          { blockerId: userId, blockedId: activity.host.id },
          { blockerId: activity.host.id, blockedId: userId },
        ],
      },
      select: { id: true },
    });

    if (block) {
      throw new Error("Activity is unavailable");
    }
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

  const isHost = Boolean(userId && userId === activity.host.id);
  const canSeeExactLocation = isHost || requestStatus === "ACCEPTED";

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

    // Expose exact coordinates and address only to the host or accepted participants.
    latitude: canSeeExactLocation
      ? activity.latitude
      : Number(activity.latitude.toFixed(3)),
    longitude: canSeeExactLocation
      ? activity.longitude
      : Number(activity.longitude.toFixed(3)),

    venueName: activity.venueName,
    venueAddress: canSeeExactLocation ? activity.venueAddress : null,
    canSeeExactLocation,
    isHost,
    status: activity.status,

    host: {
      id: activity.host.id,
      age: calculateAge(activity.host.dateOfBirth),
      profile: activity.host.profile,
    },

    requestStatus,
  };
}
