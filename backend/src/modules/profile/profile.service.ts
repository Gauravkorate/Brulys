import { prisma } from "../../lib/prisma.js";

type CreateProfileInput = {
  name: string;
  gender: string;
  sexualOrientation?: string;
  bio: string;
  city: string;
  country: string;
  profession?: string;
  university?: string;
  company?: string;
  languages: string[];
  interests: string[];
  lookingFor: string[];
  questions?: {
    question: string;
    answer: string;
  }[];
};

function validateRequiredFields(data: CreateProfileInput): void {
  if (
    !data.name?.trim() ||
    !data.gender?.trim() ||
    !data.bio?.trim() ||
    !data.city?.trim() ||
    !data.country?.trim()
  ) {
    throw new TypeError("Please complete all required profile fields");
  }
}

function validateSelections(data: CreateProfileInput): void {
  if (
    !Array.isArray(data.languages) ||
    !Array.isArray(data.interests) ||
    !Array.isArray(data.lookingFor)
  ) {
    throw new TypeError("Invalid profile selections");
  }

  if (
    data.languages.length === 0 ||
    data.interests.length === 0 ||
    data.lookingFor.length === 0
  ) {
    throw new TypeError(
      "Select at least one language, interest, and preference",
    );
  }
}

function validateQuestions(data: CreateProfileInput): void {
  if (data.questions === undefined) {
    return;
  }

  if (
    !Array.isArray(data.questions) ||
    data.questions.some(
      (item) =>
        typeof item.question !== "string" || typeof item.answer !== "string",
    )
  ) {
    throw new TypeError("Invalid profile questions");
  }
}

export async function createProfile(userId: string, data: CreateProfileInput) {
  validateRequiredFields(data);
  validateSelections(data);
  validateQuestions(data);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, status: true },
  });

  if (!user) {
    throw new Error("User not found");
  }

  if (user.status !== "ACTIVE") {
    throw new Error("Please verify your OTP first");
  }

  const existingProfile = await prisma.profile.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (existingProfile) {
    throw new Error("Profile already exists");
  }

  return prisma.profile.create({
    data: {
      userId,
      name: data.name.trim(),
      gender: data.gender.trim(),
      sexualOrientation: data.sexualOrientation?.trim() || null,
      bio: data.bio.trim(),
      city: data.city.trim(),
      country: data.country.trim(),
      profession: data.profession?.trim() || null,
      university: data.university?.trim() || null,
      company: data.company?.trim() || null,
      languages: data.languages,
      interests: data.interests,
      lookingFor: data.lookingFor,
      questions: {
        create: (data.questions ?? []).map((item, index) => ({
          question: item.question.trim(),
          answer: item.answer.trim(),
          position: index,
        })),
      },
    },
  });
}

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

export async function getMyProfile(userId: string) {
  const [profile, user, hostedCount, connectionsCount] = await Promise.all([
    prisma.profile.findUnique({
      where: { userId },
      include: {
        photos: {
          orderBy: [{ isPrimary: "desc" }, { position: "asc" }],
        },
        questions: {
          orderBy: { position: "asc" },
        },
      },
    }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, dateOfBirth: true },
    }),
    prisma.activity.count({
      where: { hostId: userId },
    }),
    prisma.connection.count({
      where: { OR: [{ userAId: userId }, { userBId: userId }] },
    }),
  ]);

  return {
    profile,
    meta: user
      ? {
          email: user.email,
          age: calculateAge(user.dateOfBirth),
          hostedCount,
          connectionsCount,
        }
      : null,
  };
}

export type UpdateProfileInput = Partial<CreateProfileInput>;

export async function updateMyProfile(userId: string, data: UpdateProfileInput) {
  const existing = await prisma.profile.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!existing) {
    throw new Error("Profile not found");
  }

  return prisma.$transaction(async (tx) => {
    if (data.questions !== undefined) {
      await tx.profileQuestionAnswer.deleteMany({
        where: { profileId: existing.id },
      });
    }

    return tx.profile.update({
      where: { userId },
      data: {
        ...(data.name !== undefined ? { name: data.name.trim() } : {}),
        ...(data.gender !== undefined ? { gender: data.gender.trim() } : {}),
        ...(data.sexualOrientation !== undefined
          ? { sexualOrientation: data.sexualOrientation.trim() || null }
          : {}),
        ...(data.bio !== undefined ? { bio: data.bio.trim() } : {}),
        ...(data.city !== undefined ? { city: data.city.trim() } : {}),
        ...(data.country !== undefined ? { country: data.country.trim() } : {}),
        ...(data.profession !== undefined
          ? { profession: data.profession.trim() || null }
          : {}),
        ...(data.university !== undefined
          ? { university: data.university.trim() || null }
          : {}),
        ...(data.company !== undefined
          ? { company: data.company.trim() || null }
          : {}),
        ...(data.languages !== undefined ? { languages: data.languages } : {}),
        ...(data.interests !== undefined ? { interests: data.interests } : {}),
        ...(data.lookingFor !== undefined ? { lookingFor: data.lookingFor } : {}),
        ...(data.questions !== undefined
          ? {
              questions: {
                create: data.questions.map((item, index) => ({
                  question: item.question.trim(),
                  answer: item.answer.trim(),
                  position: index,
                })),
              },
            }
          : {}),
      },
      include: {
        photos: {
          orderBy: [{ isPrimary: "desc" }, { position: "asc" }],
        },
        questions: {
          orderBy: { position: "asc" },
        },
      },
    });
  });
}
