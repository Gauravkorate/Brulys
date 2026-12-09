import { prisma } from "../../lib/prisma.js";

function calculateAge(dateOfBirth: Date): number {
  const today = new Date();

  let age = today.getUTCFullYear() - dateOfBirth.getUTCFullYear();

  const birthdayNotReached =
    today.getUTCMonth() < dateOfBirth.getUTCMonth() ||
    (today.getUTCMonth() === dateOfBirth.getUTCMonth() &&
      today.getUTCDate() < dateOfBirth.getUTCDate());

  if (birthdayNotReached) {
    age--;
  }

  return age;
}

export async function getUserConnections(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      status: true,
    },
  });

  if (!user) {
    throw new Error("User not found");
  }

  if (user.status !== "ACTIVE") {
    throw new Error("Verified account required");
  }

  const profileSelect = {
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
      orderBy: [{ isPrimary: "desc" as const }, { position: "asc" as const }],
    },

    questions: {
      select: {
        question: true,
        answer: true,
        position: true,
      },
      orderBy: {
        position: "asc" as const,
      },
    },
  };

  const [connections, incomingRequestsRaw, sentRequestsRaw] =
    await Promise.all([
      prisma.connection.findMany({
        where: {
          OR: [{ userAId: userId }, { userBId: userId }],
        },
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          createdAt: true,
          userAId: true,
          userBId: true,
          userA: {
            select: {
              id: true,
              dateOfBirth: true,
              profile: { select: profileSelect },
            },
          },
          userB: {
            select: {
              id: true,
              dateOfBirth: true,
              profile: { select: profileSelect },
            },
          },
          messages: {
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: 1,
            select: {
              id: true,
              body: true,
              senderId: true,
              createdAt: true,
            },
          },
        },
      }),

      prisma.activityJoinRequest.findMany({
        where: {
          activity: {
            hostId: userId,
          },
        },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          status: true,
          message: true,
          createdAt: true,
          updatedAt: true,
          activity: {
            select: {
              id: true,
              title: true,
              category: true,
              startsAt: true,
              city: true,
            },
          },
          requester: {
            select: {
              id: true,
              dateOfBirth: true,
              profile: {
                select: {
                  name: true,
                  city: true,
                  country: true,
                  profession: true,
                  bio: true,
                  photos: {
                    where: { isPrimary: true },
                    select: { url: true },
                    take: 1,
                  },
                },
              },
            },
          },
        },
      }),

      prisma.activityJoinRequest.findMany({
        where: { requesterId: userId },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          status: true,
          message: true,
          createdAt: true,
          updatedAt: true,
          activity: {
            select: {
              id: true,
              title: true,
              category: true,
              startsAt: true,
              city: true,
              status: true,
              hostId: true,
              host: {
                select: {
                  profile: {
                    select: {
                      name: true,
                      photos: {
                        where: { isPrimary: true },
                        select: { url: true },
                        take: 1,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }),
    ]);

  const connectionIds = connections.map((c) => c.id);

  const unreadGroups =
    connectionIds.length > 0
      ? await prisma.chatMessage.groupBy({
          by: ["connectionId"],
          where: {
            connectionId: { in: connectionIds },
            senderId: { not: userId },
            readAt: null,
          },
          _count: { _all: true },
        })
      : [];

  const unreadMap = new Map(
    unreadGroups.map((group) => [group.connectionId, group._count._all]),
  );

  // Build shared accepted activity history per connected user.
  const sharedByOtherUserId = new Map<
    string,
    {
      requestId: string;
      activityId: string;
      title: string;
      category: string;
      startsAt: Date;
      city: string;
      role: "HOST" | "GUEST";
      connectedAt: Date;
    }[]
  >();

  for (const req of incomingRequestsRaw) {
    if (req.status !== "ACCEPTED") continue;
    const list = sharedByOtherUserId.get(req.requester.id) ?? [];
    list.push({
      requestId: req.id,
      activityId: req.activity.id,
      title: req.activity.title,
      category: req.activity.category,
      startsAt: req.activity.startsAt,
      city: req.activity.city,
      role: "HOST",
      connectedAt: req.updatedAt,
    });
    sharedByOtherUserId.set(req.requester.id, list);
  }

  for (const req of sentRequestsRaw) {
    if (req.status !== "ACCEPTED") continue;
    const list = sharedByOtherUserId.get(req.activity.hostId) ?? [];
    list.push({
      requestId: req.id,
      activityId: req.activity.id,
      title: req.activity.title,
      category: req.activity.category,
      startsAt: req.activity.startsAt,
      city: req.activity.city,
      role: "GUEST",
      connectedAt: req.updatedAt,
    });
    sharedByOtherUserId.set(req.activity.hostId, list);
  }

  const enrichedConnections = connections.map((connection) => {
    const otherUser =
      connection.userAId === userId ? connection.userB : connection.userA;

    const { dateOfBirth, ...profileUser } = otherUser;
    const sharedActivities = (sharedByOtherUserId.get(otherUser.id) ?? []).sort(
      (a, b) => b.connectedAt.getTime() - a.connectedAt.getTime(),
    );

    return {
      id: connection.id,
      connectedAt: connection.createdAt,
      user: {
        ...profileUser,
        age: calculateAge(dateOfBirth),
      },
      sharedActivities,
      lastMessage: connection.messages[0] ?? null,
      unreadCount: unreadMap.get(connection.id) ?? 0,
    };
  });

  const incomingRequests = incomingRequestsRaw.map((item) => ({
    id: item.id,
    status: item.status,
    message: item.message,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    activity: item.activity,
    requester: {
      id: item.requester.id,
      age: calculateAge(item.requester.dateOfBirth),
      profile: item.requester.profile
        ? {
            name: item.requester.profile.name,
            city: item.requester.profile.city,
            country: item.requester.profile.country,
            profession: item.requester.profile.profession,
            bio: item.requester.profile.bio,
            primaryPhotoUrl: item.requester.profile.photos[0]?.url ?? null,
          }
        : null,
    },
  }));

  const sentRequests = sentRequestsRaw.map((item) => ({
    id: item.id,
    status: item.status,
    message: item.message,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    activity: {
      id: item.activity.id,
      title: item.activity.title,
      category: item.activity.category,
      startsAt: item.activity.startsAt,
      city: item.activity.city,
      status: item.activity.status,
      hostId: item.activity.hostId,
      hostName: item.activity.host.profile?.name ?? "BRULYS member",
      hostPhotoUrl: item.activity.host.profile?.photos[0]?.url ?? null,
    },
  }));

  return {
    connections: enrichedConnections,
    incomingRequests,
    sentRequests,
  };
}

export async function removeConnection(userId: string, connectionId: string) {
  const result = await prisma.connection.deleteMany({
    where: {
      id: connectionId,
      OR: [{ userAId: userId }, { userBId: userId }],
    },
  });

  if (result.count === 0) {
    throw new Error("Connection not found");
  }

  return {
    message: "Connection removed successfully",
  };
}
