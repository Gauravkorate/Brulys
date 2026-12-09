import { prisma } from "../../lib/prisma.js";

type NearbyTimeframe = "all" | "today" | "tomorrow" | "weekend";

type NearbyParams = {
  latitude: number;
  longitude: number;
  radiusKm: number;
  category?: string;
  timeframe?: NearbyTimeframe;
  viewerId?: string;
};

function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) {
  const toRad = (degrees: number) => (degrees * Math.PI) / 180;
  const earthRadiusKm = 6371;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) ** 2;

  return earthRadiusKm * 2 * Math.atan2(
    Math.sqrt(a),
    Math.sqrt(1 - a)
  );
}

function getTimeframeBounds(
  timeframe: NearbyTimeframe | undefined,
  now: Date,
): { gt: Date; lte?: Date } {
  if (!timeframe || timeframe === "all") {
    return { gt: now };
  }

  if (timeframe === "today") {
    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);
    return { gt: now, lte: endOfDay };
  }

  if (timeframe === "tomorrow") {
    const startOfTomorrow = new Date(now);
    startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);
    startOfTomorrow.setHours(0, 0, 0, 0);

    const endOfTomorrow = new Date(startOfTomorrow);
    endOfTomorrow.setHours(23, 59, 59, 999);
    return {
      gt: startOfTomorrow > now ? startOfTomorrow : now,
      lte: endOfTomorrow,
    };
  }

  // Weekend: upcoming Saturday 00:00 through Sunday 23:59:59 (or now through Sunday if already Sat/Sun).
  const day = now.getDay(); // 0=Sun .. 6=Sat
  const daysUntilSaturday = day === 6 ? 0 : day === 0 ? -1 : 6 - day;
  const weekendStart = new Date(now);
  weekendStart.setDate(weekendStart.getDate() + daysUntilSaturday);
  weekendStart.setHours(0, 0, 0, 0);

  const weekendEnd = new Date(weekendStart);
  weekendEnd.setDate(weekendStart.getDate() + 1);
  weekendEnd.setHours(23, 59, 59, 999);

  return {
    gt: weekendStart > now ? weekendStart : now,
    lte: weekendEnd,
  };
}

export async function findNearbyActivities(params: NearbyParams) {
  const { latitude, longitude, radiusKm, category, timeframe, viewerId } =
    params;

  let blockedHostIds: string[] = [];

  if (viewerId) {
    const blocks = await prisma.userBlock.findMany({
      where: {
        OR: [{ blockerId: viewerId }, { blockedId: viewerId }],
      },
      select: {
        blockerId: true,
        blockedId: true,
      },
    });

    blockedHostIds = blocks.map((b) =>
      b.blockerId === viewerId ? b.blockedId : b.blockerId,
    );
  }

  // Use a bounding box to reduce database results before distance calculation.
  const latitudeDelta = radiusKm / 111;
  const longitudeDelta =
    radiusKm /
    (111 * Math.max(Math.cos((latitude * Math.PI) / 180), 0.01));

  const startsAtFilter = getTimeframeBounds(timeframe, new Date());

  const activities = await prisma.activity.findMany({
    where: {
      status: "OPEN",
      startsAt: startsAtFilter,
      latitude: {
        gte: latitude - latitudeDelta,
        lte: latitude + latitudeDelta,
      },
      longitude: {
        gte: longitude - longitudeDelta,
        lte: longitude + longitudeDelta,
      },
      ...(blockedHostIds.length > 0
        ? { hostId: { notIn: blockedHostIds } }
        : {}),
      ...(category
        ? {
            category: {
              contains: category,
              mode: "insensitive",
            },
          }
        : {}),
    },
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
      venueName: true,
      latitude: true,
      longitude: true,
      host: {
        select: {
          profile: {
            select: { name: true },
          },
        },
      },
      joinRequests: {
        where: { status: "ACCEPTED" },
        select: { id: true },
      },
    },
    orderBy: { startsAt: "asc" },
    take: 100,
  });

  return activities
    .map((activity) => {
      const distanceKm = calculateDistance(
        latitude,
        longitude,
        activity.latitude,
        activity.longitude
      );
      const acceptedCount = activity.joinRequests.length;
      const availableSpots = Math.max(0, activity.capacity - 1 - acceptedCount);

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
        venueName: activity.venueName,
        // Approximate map location; don't expose exact venue coordinates.
        latitude: Number(activity.latitude.toFixed(3)),
        longitude: Number(activity.longitude.toFixed(3)),
        distanceKm: Number(distanceKm.toFixed(1)),
        hostName: activity.host.profile?.name ?? "BRULYS member",
        joinRequestCount: acceptedCount,
      };
    })
    .filter((activity) => activity.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}