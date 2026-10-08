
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

  const activities = await prisma.activity.findMany({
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
                    orderBy: {
                      position: "asc",
                    },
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

        orderBy: {
          createdAt: "desc",
        },
      },
    },

    orderBy: {
      startsAt: "asc",
    },
  });

  // Return the requester's age without exposing their exact birth date.
  return activities.map((activity) => ({
    ...activity,

    joinRequests: activity.joinRequests.map((joinRequest) => {
      const { dateOfBirth, ...requester } = joinRequest.requester;

      return {
        ...joinRequest,
        requester: {
          ...requester,
          age: calculateAge(dateOfBirth),
        },
      };
    }),
  }));
}
