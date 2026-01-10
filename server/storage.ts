import { db } from "./db";
import { eq, inArray } from "drizzle-orm";
// Export Auth and Chat models (REQUIRED for integrations)
export * from "@shared/models/auth";
export * from "@shared/models/chat";

import { profiles, careerPaths, milestones, quizResults, type Profile, type InsertProfile, type CareerPath, type Milestone, type QuizResult } from "@shared/schema";

export interface IStorage {
  // Profiles
  getProfile(userId: string): Promise<Profile | undefined>;
  createProfile(profile: InsertProfile & { userId: string }): Promise<Profile>;
  
  // Career Paths
  getCareerPaths(userId: string): Promise<CareerPath[]>;
  getCareerPath(id: number): Promise<CareerPath | undefined>;
  createCareerPath(path: InsertCareerPath & { userId: string }): Promise<CareerPath>;
  
  // Milestones
  getMilestones(careerPathId: number): Promise<Milestone[]>;
  createMilestone(milestone: InsertMilestone & { careerPathId: number }): Promise<Milestone>;
  updateMilestone(id: number, updates: Partial<Milestone>): Promise<Milestone>;
  
  // Quiz
  createQuizResult(result: any & { userId: string }): Promise<QuizResult>;

  // Cleanup
  clearCareerPaths(userId: string): Promise<void>;
}

// Helper types for inserts with partials
type InsertCareerPath = typeof careerPaths.$inferInsert;
type InsertMilestone = typeof milestones.$inferInsert;
type InsertQuizResult = typeof quizResults.$inferInsert;

export class DatabaseStorage implements IStorage {
  async getProfile(userId: string): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
    return profile;
  }

  async createProfile(profile: InsertProfile & { userId: string }): Promise<Profile> {
    const [newProfile] = await db.insert(profiles).values(profile).returning();
    return newProfile;
  }

  async getCareerPaths(userId: string): Promise<CareerPath[]> {
    return await db.select().from(careerPaths).where(eq(careerPaths.userId, userId));
  }

  async getCareerPath(id: number): Promise<CareerPath | undefined> {
    const [path] = await db.select().from(careerPaths).where(eq(careerPaths.id, id));
    return path;
  }

  async createCareerPath(path: InsertCareerPath & { userId: string }): Promise<CareerPath> {
    const [newPath] = await db.insert(careerPaths).values(path).returning();
    return newPath;
  }

  async getMilestones(careerPathId: number): Promise<Milestone[]> {
    return await db.select().from(milestones).where(eq(milestones.careerPathId, careerPathId));
  }

  async createMilestone(milestone: InsertMilestone & { careerPathId: number }): Promise<Milestone> {
    const [newMilestone] = await db.insert(milestones).values(milestone).returning();
    return newMilestone;
  }

  async updateMilestone(id: number, updates: Partial<Milestone>): Promise<Milestone> {
    const [updated] = await db.update(milestones).set(updates).where(eq(milestones.id, id)).returning();
    return updated;
  }

  async createQuizResult(result: any & { userId: string }): Promise<QuizResult> {
    const [newResult] = await db.insert(quizResults).values(result).returning();
    return newResult;
  }

  async clearCareerPaths(userId: string): Promise<void> {
    const userPaths = await db.select().from(careerPaths).where(eq(careerPaths.userId, userId));
    const pathIds = userPaths.map(p => p.id);
    
    if (pathIds.length > 0) {
      // 1. Clear quiz results associated with milestones of these paths
      const userMilestones = await db.select().from(milestones).where(inArray(milestones.careerPathId, pathIds));
      const milestoneIds = userMilestones.map(m => m.id);
      
      if (milestoneIds.length > 0) {
        await db.delete(quizResults).where(inArray(quizResults.milestoneId, milestoneIds));
        await db.delete(milestones).where(inArray(milestones.careerPathId, pathIds));
      }
      
      // Also clear quiz results with null milestoneId for this user
      await db.delete(quizResults).where(eq(quizResults.userId, userId));
      
      // 2. Finally clear the career paths
      await db.delete(careerPaths).where(eq(careerPaths.userId, userId));
    }
  }
}

export const storage = new DatabaseStorage();
