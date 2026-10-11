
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

export async function createProfile(
  userId: string,
  data: CreateProfileInput,
) {
  if (
    !data.name?.trim() ||
    !data.gender?.trim() ||
    !data.bio?.trim() ||
    !data.city?.trim() ||
    !data.country?.trim()
  ) {
    throw new Error("Please complete all required profile fields");
  }

  if (
    !Array.isArray(data.languages) ||
    !Array.isArray(data.interests) ||
    !Array.isArray(data.lookingFor)
  ) {
    throw new Error("Invalid profile selections");
  }

  if (
    data.languages.length === 0 ||
    data.interests.length === 0 ||
    data.lookingFor.length === 0
  ) {
    throw new Error(
      "Select at least one language, interest, and preference",
    );
  }

  if (
    data.questions !== undefined &&
    (!Array.isArray(data.questions) ||
      data.questions.some(
        (item) =>
          typeof item.question !== "string" ||
          typeof item.answer !== "string",
      ))
  ) {
    throw new Error("Invalid profile questions");
  }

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
