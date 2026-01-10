import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Export Auth and Chat models (REQUIRED for integrations)
export * from "./models/auth";
export * from "./models/chat";

// Import users for foreign key
import { users } from "./models/auth";

// === PROFILES ===
export const profiles = pgTable("profiles", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id), // users.id is varchar/string
  name: text("name").notNull(),
  education: text("education").notNull(),
  interests: jsonb("interests").notNull().$type<string[]>(),
  skills: jsonb("skills").notNull().$type<string[]>(),
  personality: text("personality").notNull(), // e.g. "Introverted, Analytical"
  learningPace: text("learning_pace").notNull(), // "Slow/Steady" or "Fast/Advanced"
  createdAt: timestamp("created_at").defaultNow(),
});

// === CAREER PATHS ===
export const careerPaths = pgTable("career_paths", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  description: text("description").notNull(),
  fitScore: integer("fit_score").notNull(), // 0-100
  missingSkills: jsonb("missing_skills").notNull().$type<string[]>(),
  salaryRange: text("salary_range"),
  demand: text("demand"),
  selected: boolean("selected").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// === MILESTONES (Roadmap) ===
export const milestones = pgTable("milestones", {
  id: serial("id").primaryKey(),
  careerPathId: integer("career_path_id").notNull().references(() => careerPaths.id),
  level: text("level").notNull(), // "Beginner", "Intermediate", "Advanced"
  title: text("title").notNull(),
  description: text("description").notNull(),
  duration: text("duration"), // e.g. "2 weeks"
  isCompleted: boolean("is_completed").default(false),
});

// === QUIZ RESULTS (Practice) ===
export const quizResults = pgTable("quiz_results", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  milestoneId: integer("milestone_id").references(() => milestones.id),
  question: text("question").notNull(),
  userAnswer: text("user_answer").notNull(),
  feedback: text("feedback").notNull(),
  score: integer("score").notNull(), // 0-100
  createdAt: timestamp("created_at").defaultNow(),
});

// === SCHEMAS ===
export const insertProfileSchema = createInsertSchema(profiles).omit({ id: true, userId: true, createdAt: true });
export const insertCareerPathSchema = createInsertSchema(careerPaths).omit({ id: true, userId: true, createdAt: true, selected: true });
export const insertMilestoneSchema = createInsertSchema(milestones).omit({ id: true, isCompleted: true });
export const insertQuizResultSchema = createInsertSchema(quizResults).omit({ id: true, userId: true, createdAt: true });

// === TYPES ===
export type Profile = typeof profiles.$inferSelect;
export type InsertProfile = z.infer<typeof insertProfileSchema>;

export type CareerPath = typeof careerPaths.$inferSelect;
export type Milestone = typeof milestones.$inferSelect;
export type QuizResult = typeof quizResults.$inferSelect;
