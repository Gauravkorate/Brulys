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

  return prisma.profile.create({
    data: {
      userId: data.userId,
      name: data.name,
      gender: data.gender,
      bio: data.bio,
      city: data.city,
      country: data.country,
      sexualOrientation: data.sexualOrientation ?? null,
      profession: data.profession ?? null,
      university: data.university ?? null,
      company: data.company ?? null,
      languages: data.languages,
      interests: data.interests,
      lookingFor: data.lookingFor,
    },
  });
}
