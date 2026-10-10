import { prisma } from "../../lib/prisma.js";

export async function requestToJoinActivity(
  activityId: string,
  requesterId: string,
  message?: string,
) {
  const user = await prisma.user.findUnique({
    where: { id: requesterId },
    select: { id: true, status: true },
  });

  if (!user || user.status !== "ACTIVE") {
    throw new Error("Verified account required");
  }

  const activity = await prisma.activity.findUnique({
    where: { id: activityId },
  });

  if (!activity) {
    throw new Error("Activity not found");
  }

  if (activity.hostId === requesterId) {
    throw new Error("You cannot request to join your own activity");
  }
  const block = await prisma.userBlock.findFirst({
    where: {
      OR: [
        {
          blockerId: requesterId,
          blockedId: activity.hostId,
        },
        {
          blockerId: activity.hostId,
          blockedId: requesterId,
        },
      ],
    },
  });

  if (block) {
    throw new Error("Interaction with this user is blocked");
  }

  if (activity.status !== "OPEN" || activity.startsAt <= new Date()) {
    throw new Error("Activity is no longer accepting requests");
  }

  const existing = await prisma.activityJoinRequest.findFirst({
    where: { activityId, requesterId },
  });

  if (existing && existing.status !== "WITHDRAWN") {
    throw new Error("You have already requested to join this activity");
  }

  const joinRequest = existing
    ? await prisma.activityJoinRequest.update({
        where: { id: existing.id },
        data: {
          status: "PENDING",
          message: message?.trim() || null,
          createdAt: new Date(),
        },
      })
    : await prisma.activityJoinRequest.create({
        data: {
          activityId,
          requesterId,
          message: message?.trim() || null,
        },
      });

  // Notify the host.
  await prisma.notification.create({
    data: {
      userId: activity.hostId,
      type: "JOIN_REQUEST",
      title: "New join request",
      message: `Someone has requested to join "${activity.title}".`,
      activityId: activity.id,
      joinRequestId: joinRequest.id,
    },
  });

  return joinRequest;

  return prisma.activityJoinRequest.create({
    data: {
      activityId,
      requesterId,
      message: message?.trim() || null,
    },
  });
}

export async function getActivityRequests(activityId: string, hostId: string) {
  const activity = await prisma.activity.findUnique({
    where: { id: activityId },
    select: { id: true, hostId: true },
  });

  if (!activity) {
    throw new Error("Activity not found");
  }

  if (activity.hostId !== hostId) {
    throw new Error("Only the host can view these requests");
  }

  return prisma.activityJoinRequest.findMany({
    where: { activityId },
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
                where: { isPrimary: true },
                select: { url: true },
                take: 1,
              },
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function reviewActivityRequest(
  activityId: string,
  requestId: string,
  hostId: string,
  decision: "ACCEPTED" | "DECLINED",
) {
  return prisma.$transaction(async (tx) => {
    const activity = await tx.activity.findUnique({
      where: { id: activityId },
    });

    if (!activity) {
      throw new Error("Activity not found");
    }

    if (activity.hostId !== hostId) {
      throw new Error("Only the host can review requests");
    }

    const request = await tx.activityJoinRequest.findFirst({
      where: { id: requestId, activityId },
    });

    if (!request) {
      throw new Error("Join request not found");
    }

    if (request.status !== "PENDING") {
      throw new Error("This request has already been reviewed");
    }

    if (decision === "ACCEPTED") {
      if (activity.status !== "OPEN" || activity.startsAt <= new Date()) {
        throw new Error("Activity is no longer accepting participants");
      }

      // Capacity includes the host, so reserve one place for them.
      const acceptedCount = await tx.activityJoinRequest.count({
        where: {
          activityId,
          status: "ACCEPTED",
        },
      });

      const block = await tx.userBlock.findFirst({
        where: {
          OR: [
            {
              blockerId: hostId,
              blockedId: request.requesterId,
            },
            {
              blockerId: request.requesterId,
              blockedId: hostId,
            },
          ],
        },
      });

      if (block) {
        throw new Error("Interaction with this user is blocked");
      }

      if (acceptedCount >= activity.capacity - 1) {
        throw new Error("Activity is full");
      }
    }

    // Update the request inside the transaction.
    const updatedRequest = await tx.activityJoinRequest.update({
      where: { id: requestId },
      data: { status: decision },
    });

    // Create a connection only when the host accepts.
    if (decision === "ACCEPTED") {
      // Keep IDs in a consistent order to prevent reverse duplicates.
      const userAId =
        activity.hostId < request.requesterId
          ? activity.hostId
          : request.requesterId;

      const userBId =
        activity.hostId < request.requesterId
          ? request.requesterId
          : activity.hostId;

      await tx.connection.upsert({
        where: {
          userAId_userBId: {
            userAId,
            userBId,
          },
        },
        update: {},
        create: {
          userAId,
          userBId,
        },
      });
    }

    await tx.notification.create({
      data: {
        userId: request.requesterId,
        type: decision === "ACCEPTED" ? "REQUEST_ACCEPTED" : "REQUEST_DECLINED",
        title:
          decision === "ACCEPTED"
            ? "Your request was accepted!"
            : "Your request was declined",
        message:
          decision === "ACCEPTED"
            ? `Your request to join "${activity.title}" was accepted.`
            : `Your request to join "${activity.title}" was declined.`,
        activityId: activity.id,
        joinRequestId: request.id,
      },
    });

    // If connection creation fails, the status update rolls back too.
    return updatedRequest;
  });
}

export async function withdrawJoinRequest(
  activityId: string,
  requesterId: string,
) {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: requesterId },
      select: { id: true, status: true },
    });

    if (!user || user.status !== "ACTIVE") {
      throw new Error("Verified account required");
    }

    const activity = await tx.activity.findUnique({
      where: { id: activityId },
      select: { id: true },
    });

    if (!activity) {
      throw new Error("Activity not found");
    }

    const request = await tx.activityJoinRequest.findFirst({
      where: {
        activityId,
        requesterId,
      },
    });

    if (!request) {
      throw new Error("Join request not found");
    }

    if (request.status !== "PENDING") {
      throw new Error("Only pending requests can be withdrawn");
    }

    // Update only if the request is still pending.
    const result = await tx.activityJoinRequest.updateMany({
      where: {
        id: request.id,
        status: "PENDING",
      },
      data: {
        status: "WITHDRAWN",
      },
    });

    if (result.count !== 1) {
      throw new Error("Only pending requests can be withdrawn");
    }

    return tx.activityJoinRequest.findUniqueOrThrow({
      where: { id: request.id },
    });
  });
}
