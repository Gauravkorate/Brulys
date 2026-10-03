import { prisma } from "../../lib/prisma.js";

export async function getHostDashboard(hostId: string) {
  const host = await prisma.user.findUnique({
    where: { id: hostId },
    select: { id: true, status: true },
  });

  if (!host) {
    throw new Error("Host not found");
  }

  if (host.status !== "ACTIVE") {
    throw new Error("Verified account required");
  }

  return prisma.activity.findMany({
    where: {
      hostId,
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
      status: true,
      createdAt: true,

      joinRequests: {
        select: {
          id: true,
          message: true,
          status: true,
          createdAt: true,
          requester: {
            select: {
              id: true,
              profile: {
                select: {
                  name: true,
                  gender: true,
                  city: true,
                  country: true,
                  profession: true,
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
        },
        orderBy: {
          createdAt: "desc",
        },
      },
    },
    orderBy: {
      startsAt: "asc",
    },
  });
}