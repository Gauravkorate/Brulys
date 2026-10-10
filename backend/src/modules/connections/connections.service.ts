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

  const connections = await prisma.connection.findMany({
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
                orderBy: [{ isPrimary: "desc" }, { position: "asc" }],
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

      userB: {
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
                orderBy: [{ isPrimary: "desc" }, { position: "asc" }],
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
    },
  });

  return connections.map((connection) => {
    const otherUser =
      connection.userAId === userId ? connection.userB : connection.userA;

    const { dateOfBirth, ...profileUser } = otherUser;

    return {
      id: connection.id,
      connectedAt: connection.createdAt,
      user: {
        ...profileUser,
        age: calculateAge(dateOfBirth),
      },
    };
  });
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
