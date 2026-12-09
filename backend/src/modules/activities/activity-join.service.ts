import { prisma } from "../../lib/prisma.js";
import { createNotificationIfAllowed } from "../notifications/notifications.service.js";

const ACTIVE_STATUS = "ACTIVE";
const PENDING_STATUS = "PENDING";
const ACCEPTED_STATUS = "ACCEPTED";
const DECLINED_STATUS = "DECLINED";
const WITHDRAWN_STATUS = "WITHDRAWN";

function getDecisionDetails(decision: "ACCEPTED" | "DECLINED") {
  if (decision === ACCEPTED_STATUS) {
    return {
      type: "REQUEST_ACCEPTED",
      title: "Your request was accepted!",
      messageSuffix: "was accepted.",
    };
  }

  return {
    type: "REQUEST_DECLINED",
    title: "Your request was declined",
    messageSuffix: "was declined.",
  };
}

export async function requestToJoinActivity(
  activityId: string,
  requesterId: string,
  message?: string,
) {
  const user = await prisma.user.findUnique({
    where: { id: requesterId },
    select: { id: true, status: true },
  });

  if (user?.status !== ACTIVE_STATUS) {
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
    select: { id: true },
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

  if (existing && existing.status !== WITHDRAWN_STATUS) {
    throw new Error("You have already requested to join this activity");
  }

  let joinRequest;

  if (existing) {
    joinRequest = await prisma.activityJoinRequest.update({
      where: { id: existing.id },
      data: {
        status: PENDING_STATUS,
        message: message?.trim() || null,
        createdAt: new Date(),
      },
    });
  } else {
    joinRequest = await prisma.activityJoinRequest.create({
      data: {
        activityId,
        requesterId,
        message: message?.trim() || null,
      },
    });
  }

  await createNotificationIfAllowed(prisma, {
    userId: activity.hostId,
    category: "activity",
    type: "JOIN_REQUEST",
    title: "New join request",
    message: `Someone has requested to join "${activity.title}".`,
    activityId: activity.id,
    joinRequestId: joinRequest.id,
  });

  return joinRequest;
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
    await tx.$queryRaw`SELECT id FROM "Activity" WHERE id = ${activityId} FOR UPDATE`;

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

    if (request.status !== PENDING_STATUS) {
      throw new Error("This request has already been reviewed");
    }
    // Keep non-null references for the nested helper functions.
    const currentActivity = activity;
    const currentRequest = request;

    const isAccepted = decision === ACCEPTED_STATUS;

    async function validateAcceptance() {
      if (!isAccepted) {
        return;
      }

      if (
        currentActivity.status !== "OPEN" ||
        currentActivity.startsAt <= new Date()
      ) {
        throw new Error("Activity is no longer accepting participants");
      }

      const [acceptedCount, block] = await Promise.all([
        tx.activityJoinRequest.count({
          where: {
            activityId,
            status: ACCEPTED_STATUS,
          },
        }),
        tx.userBlock.findFirst({
          where: {
            OR: [
              {
                blockerId: hostId,
                blockedId: currentRequest.requesterId,
              },
              {
                blockerId: currentRequest.requesterId,
                blockedId: hostId,
              },
            ],
          },
          select: { id: true },
        }),
      ]);

      if (block) {
        throw new Error("Interaction with this user is blocked");
      }

      // Capacity includes the host, so reserve one place for them.
      if (acceptedCount >= currentActivity.capacity - 1) {
        throw new Error("Activity is full");
      }

      return acceptedCount;
    }

    async function createConnection() {
      if (!isAccepted) {
        return;
      }

      const userAId =
        currentActivity.hostId < currentRequest.requesterId
          ? currentActivity.hostId
          : currentRequest.requesterId;

      const userBId =
        currentActivity.hostId < currentRequest.requesterId
          ? currentRequest.requesterId
          : currentActivity.hostId;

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

    async function createDecisionNotification() {
      const details = getDecisionDetails(decision);

      await createNotificationIfAllowed(tx, {
        userId: currentRequest.requesterId,
        category: "activity",
        type: details.type,
        title: details.title,
        message: `Your request to join "${currentActivity.title}" ${details.messageSuffix}`,
        activityId: currentActivity.id,
        joinRequestId: currentRequest.id,
      });
    }

    const previousAcceptedCount = await validateAcceptance();

    const updatedRequest = await tx.activityJoinRequest.update({
      where: { id: request.id },
      data: { status: decision },
    });

    if (
      isAccepted &&
      typeof previousAcceptedCount === "number" &&
      previousAcceptedCount + 1 >= currentActivity.capacity - 1
    ) {
      await tx.activity.update({
        where: { id: currentActivity.id },
        data: { status: "FULL" },
      });
    }

    await createConnection();
    await createDecisionNotification();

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

    if (user?.status !== ACTIVE_STATUS) {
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

    if (request.status !== PENDING_STATUS) {
      throw new Error("Only pending requests can be withdrawn");
    }

    const result = await tx.activityJoinRequest.updateMany({
      where: {
        id: request.id,
        status: PENDING_STATUS,
      },
      data: {
        status: WITHDRAWN_STATUS,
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
