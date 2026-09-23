import { prisma } from "../../lib/prisma.js";

export async function createProfile(data: {
  userId: string;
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
}) {
  const user = await prisma.user.findUnique({
    where: { id: data.userId },
  });

  if (!user) {
    throw new Error("User not found");
  }

  if (user.status !== "ACTIVE") {
    throw new Error("Please verify your OTP first");
  }

  const existingProfile = await prisma.profile.findUnique({
    where: { userId: data.userId },
  });

  if (existingProfile) {
    throw new Error("Profile already exists");
  }

  const profile = await prisma.profile.create({
    data: {
      userId: data.userId,
      name: data.name,
      gender: data.gender,
      sexualOrientation: data.sexualOrientation ?? null,
      bio: data.bio,
      city: data.city,
      country: data.country,
      profession: data.profession ?? null,
      university: data.university ?? null,
      company: data.company ?? null,
      languages: data.languages,
      interests: data.interests,
      lookingFor: data.lookingFor,
    },
  });
  if (data.questions?.length) {
    await prisma.profileQuestionAnswer.createMany({
      data: data.questions.map((item, index) => ({
        profileId: profile.id,
        question: item.question,
        answer: item.answer,
        position: index,
      })),
    });
  }

  return profile;
}
