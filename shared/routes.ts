import { z } from "zod";
import { insertProfileSchema, insertCareerPathSchema, insertMilestoneSchema, insertQuizResultSchema } from "./schema";
import { profiles, careerPaths, milestones, quizResults } from "./schema";

export const api = {
  profiles: {
    create: {
      method: "POST",
      path: "/api/profiles",
      input: insertProfileSchema,
      responses: {
        201: z.custom<typeof profiles.$inferSelect>(),
        400: z.object({ message: z.string() }),
      },
    },
    get: {
      method: "GET",
      path: "/api/profiles/me",
      responses: {
        200: z.custom<typeof profiles.$inferSelect>(),
        404: z.object({ message: z.string() }),
      },
    },
  },
  career: {
    generate: {
      method: "POST",
      path: "/api/career/generate",
      responses: {
        200: z.array(z.custom<typeof careerPaths.$inferSelect>()),
      },
    },
    list: {
      method: "GET",
      path: "/api/career",
      responses: {
        200: z.array(z.custom<typeof careerPaths.$inferSelect>()),
      },
    },
    get: {
      method: "GET",
      path: "/api/career/:id",
      responses: {
        200: z.custom<typeof careerPaths.$inferSelect>(),
        404: z.object({ message: z.string() }),
      },
    },
    roadmap: {
      method: "GET",
      path: "/api/career/:id/roadmap",
      responses: {
        200: z.array(z.custom<typeof milestones.$inferSelect>()),
      },
    },
    practiceBySkill: {
      method: "POST",
      path: "/api/career/practice/skill",
      input: z.object({
        careerPathId: z.number(),
        skill: z.string(),
        level: z.enum(["Beginner", "Intermediate", "Advanced"]),
      }),
      responses: {
        200: z.object({
          question: z.string(),
        }),
      },
    },
    practice: {
      method: "POST",
      path: "/api/career/practice",
      input: z.object({
        milestoneId: z.number(),
        context: z.string().optional(),
      }),
      responses: {
        200: z.object({
          question: z.string(),
        }),
      },
    },
    submitAnswer: {
      method: "POST",
      path: "/api/career/practice/answer",
      input: z.object({
        milestoneId: z.number(),
        question: z.string(),
        answer: z.string(),
      }),
      responses: {
        200: z.custom<typeof quizResults.$inferSelect>(),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
