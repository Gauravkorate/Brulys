import { prisma } from "../../lib/prisma.js";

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