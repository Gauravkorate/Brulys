import { prisma } from "../../lib/prisma.js";

type NearbyParams = {
  latitude: number;
  longitude: number;
  radiusKm: number;
  category?: string;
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

export async function findNearbyActivities(params: NearbyParams) {
  const { latitude, longitude, radiusKm, category } = params;

  // Use a bounding box to reduce database results before distance calculation.
  const latitudeDelta = radiusKm / 111;
  const longitudeDelta =
    radiusKm /
    (111 * Math.max(Math.cos((latitude * Math.PI) / 180), 0.01));

  const activities = await prisma.activity.findMany({
    where: {
      status: "OPEN",
      startsAt: { gt: new Date() },
      latitude: {
        gte: latitude - latitudeDelta,
        lte: latitude + latitudeDelta,
      },
      longitude: {
        gte: longitude - longitudeDelta,
        lte: longitude + longitudeDelta,
      },
      ...(category ? { category } : {}),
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
      latitude: true,
      longitude: true,
      host: {
        select: {
          profile: {
            select: { name: true },
          },
        },
      },
      _count: {
        select: { joinRequests: true },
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

      return {
        id: activity.id,
        title: activity.title,
        description: activity.description,
        category: activity.category,
        startsAt: activity.startsAt,
        endsAt: activity.endsAt,
        capacity: activity.capacity,
        city: activity.city,
        country: activity.country,
        // Approximate map location; don't expose exact venue coordinates.
        latitude: Number(activity.latitude.toFixed(3)),
        longitude: Number(activity.longitude.toFixed(3)),
        distanceKm: Number(distanceKm.toFixed(1)),
        hostName: activity.host.profile?.name ?? "BRULYS member",
        joinRequestCount: activity._count.joinRequests,
      };
    })
    .filter((activity) => activity.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}