
import { z } from "zod";

const requiredText = (field: string, maxLength: number) =>
  z
    .string()
    .trim()
    .min(1, `${field} is required`)
    .max(maxLength, `${field} cannot exceed ${maxLength} characters`);

const optionalText = (maxLength: number) =>
  z.string().trim().max(maxLength, `Text cannot exceed ${maxLength} characters`).optional();

const selectionArray = (field: string) =>
  z
    .array(
      z.string().trim().min(1, "Selection cannot be empty").max(80, "Selection is too long"),
    )
    .min(1, `Select at least one ${field}`)
    .max(30, `You cannot select more than 30 ${field} options`);

export const profileCreateBodySchema = z.object({
  name: requiredText("Name", 100),
  gender: requiredText("Gender", 50),
  sexualOrientation: optionalText(80),
  bio: requiredText("Bio", 2000),
  city: requiredText("City", 120),
  country: requiredText("Country", 120),
  profession: optionalText(120),
  university: optionalText(200),
  company: optionalText(200),

  languages: selectionArray("language"),
  interests: selectionArray("interest"),
  lookingFor: selectionArray("preference"),

  questions: z
    .array(
      z.object({
        question: requiredText("Question", 300),
        answer: requiredText("Answer", 1000),
      }),
    )
    .max(20, "You cannot submit more than 20 questions")
    .optional(),
});

export const profileUpdateBodySchema = profileCreateBodySchema.partial();
