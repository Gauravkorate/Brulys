
import { prisma } from "../../lib/prisma.js";

export async function blockUser(
  blockerId: string,
  blockedId: string,
) {
  if (blockerId === blockedId) {
    throw new Error("You cannot block yourself");
  }

  const [blocker, blocked] = await Promise.all([
    prisma.user.findUnique({
      where: { id: blockerId },
      select: { id: true, status: true },
    }),
    prisma.user.findUnique({
      where: { id: blockedId },
      select: { id: true },
    }),
  ]);

  if (!blocker || blocker.status !== "ACTIVE") {
    throw new Error("Verified account required");
  }

  if (!blocked) {
    throw new Error("User not found");
  }

  return prisma.$transaction(async (tx) => {
    await tx.userBlock.upsert({
      where: {
        blockerId_blockedId: {
          blockerId,
          blockedId,
        },
      },
      update: {},
      create: {
        blockerId,
        blockedId,
      },
    });

    // Blocking also removes an existing connection between these users.
    await tx.connection.deleteMany({
      where: {
        OR: [
          { userAId: blockerId, userBId: blockedId },
          { userAId: blockedId, userBId: blockerId },
        ],
      },
    });

    return {
      message: "User blocked successfully",
    };
  });
}

export async function unblockUser(
  blockerId: string,
  blockedId: string,
) {
  const result = await prisma.userBlock.deleteMany({
    where: {
      blockerId,
      blockedId,
    },
  });

  if (result.count === 0) {
    throw new Error("Blocked user not found");
  }

  return {
    message: "User unblocked successfully",
  };
}

export async function getBlockedUsers(userId: string) {
  return prisma.userBlock.findMany({
    where: {
      blockerId: userId,
    },
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      createdAt: true,
      blocked: {
        select: {
          id: true,
          profile: {
            select: {
              name: true,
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
  });
}

type SafetyReportInput = {
  reportedUserId?: string;
  activityId?: string;
  reason: string;
  details?: string;
};

export async function createSafetyReport(
  reporterId: string,
  input: SafetyReportInput,
) {
  const reason = input.reason.trim();
  const details = input.details?.trim() || null;

  if (reason.length < 3 || reason.length > 100) {
    throw new Error("Reason must be between 3 and 100 characters");
  }

  if (details && details.length > 2000) {
    throw new Error("Report details cannot exceed 2000 characters");
  }

  if (!input.reportedUserId && !input.activityId) {
    throw new Error("Select a user or activity to report");
  }

  if (input.reportedUserId === reporterId) {
    throw new Error("You cannot report yourself");
  }

  const reporter = await prisma.user.findUnique({
    where: { id: reporterId },
    select: {
      id: true,
      status: true,
    },
  });

  if (!reporter || reporter.status !== "ACTIVE") {
    throw new Error("Verified account required");
  }

  if (input.reportedUserId) {
    const targetUser = await prisma.user.findUnique({
      where: { id: input.reportedUserId },
      select: { id: true },
    });

    if (!targetUser) {
      throw new Error("Reported user not found");
    }
  }

  if (input.activityId) {
    const activity = await prisma.activity.findUnique({
      where: { id: input.activityId },
      select: { id: true },
    });

    if (!activity) {
      throw new Error("Activity not found");
    }
  }

  return prisma.safetyReport.create({
    data: {
      reporterId,
      reportedUserId: input.reportedUserId || null,
      activityId: input.activityId || null,
      reason,
      details,
    },
    select: {
      id: true,
      reportedUserId: true,
      activityId: true,
      reason: true,
      details: true,
      status: true,
      createdAt: true,
    },
  });
}
