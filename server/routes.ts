import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth, registerAuthRoutes } from "./replit_integrations/auth";
import { registerChatRoutes } from "./replit_integrations/chat";
import { registerImageRoutes } from "./replit_integrations/image";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { ai } from "./replit_integrations/image/client";
import { isAuthenticated } from "./replit_integrations/auth";

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);
  registerChatRoutes(app);
  registerImageRoutes(app);

  // === PROFILES ===
  app.post(api.profiles.create.path, isAuthenticated, async (req, res) => {
    try {
      const input = api.profiles.create.input.parse(req.body);
      const userId = (req.user as any).claims.sub;
      
      // MANDATORY SESSION WIPE: Delete all old career data to prevent mismatch
      await storage.clearCareerPaths(userId);
      
      const profile = await storage.createProfile({ ...input, userId });
      res.status(201).json(profile);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        console.error("Profile creation error:", err);
        res.status(500).json({ message: "Internal Server Error" });
      }
    }
  });

  app.get(api.profiles.get.path, isAuthenticated, async (req, res) => {
    const userId = (req.user as any).claims.sub;
    const profile = await storage.getProfile(userId);
    if (!profile) {
      return res.status(404).json({ message: "Profile not found" });
    }
    res.json(profile);
  });

  // === CAREER ===
  app.post(api.career.generate.path, isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any).claims.sub;
      const profile = await storage.getProfile(userId);
      if (!profile) return res.status(404).json({ message: "Profile not found" });

      const prompt = `
        Act as a Universal Career Architect.
        Based on this student profile, suggest 3 career paths.
        
        CRITICAL RULES:
        1. "Tier 0: Absolute Foundations": Every job recommendation MUST start with this mandatory category. It must list skills for an absolute beginner (e.g., Logic, Basic Math, Hardware Basics, How Computers Work) BEFORE showing specialized tools like C++ or Unity.
        2. Nuanced Skill Analysis: Compare user skills against requirements. If a skill is a partial match (e.g. user knows Python but job needs C++), include it in missingSkills but with a specific note like "Partial Match: Your Python logic helps, but you must learn C++ syntax and memory management."
        
        Profile:
        Name: ${profile.name}
        Education: ${profile.education}
        Interests: ${profile.interests.join(", ")}
        Skills: ${profile.skills.join(", ")}
        Personality: ${profile.personality}
        Learning Pace: ${profile.learningPace}

        Return a JSON array of objects with these fields:
        - title (string)
        - description (string)
        - fitScore (number 0-100)
        - missingSkills (array of strings, e.g. ["Python", "Partial Match: C++ (Needs syntax/memory focus)"])
        - salaryRange (string)
        - demand (string)
        
        Strictly return ONLY the JSON array.
      `;

      const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      });
      
      const text = result.candidates?.[0]?.content?.parts?.[0]?.text?.replace(/```json|```/g, "").trim() || "[]";
      const paths = JSON.parse(text);

      const savedPaths = await Promise.all(paths.map((p: any) => 
        storage.createCareerPath({ ...p, userId })
      ));

      res.json(savedPaths);
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Failed to generate career paths" });
    }
  });

  app.get(api.career.list.path, isAuthenticated, async (req, res) => {
    const userId = (req.user as any).claims.sub;
    const paths = await storage.getCareerPaths(userId);
    res.json(paths);
  });

  app.get(api.career.get.path, isAuthenticated, async (req, res) => {
    const path = await storage.getCareerPath(Number(req.params.id));
    if (!path) return res.status(404).json({ message: "Career path not found" });
    res.json(path);
  });

  app.get(api.career.roadmap.path, isAuthenticated, async (req, res) => {
    const careerPathId = Number(req.params.id);
    let milestones = await storage.getMilestones(careerPathId);

    if (milestones.length === 0) {
      const path = await storage.getCareerPath(careerPathId);
      if (!path) return res.status(404).json({ message: "Career path not found" });

      const userId = (req.user as any).claims.sub;
      const profile = await storage.getProfile(userId);
      if (!profile) return res.status(404).json({ message: "Profile not found" });

      // Generate roadmap
      const prompt = `
        Create a mandatory "From Scratch" roadmap for a ${path.title}.
        User Background: ${profile.education}.
        New Interests: ${profile.interests.join(", ")}.
        
        CRITICAL ZERO-BASE STRUCTURE: 
        1. Phase 0: "Absolute Foundations". This is mandatory. You MUST list skills for someone starting from zero in this specific field (e.g., if Climate Tech: Environmental Science Basics, Carbon Cycle, Renewable Energy Fundamentals).
        2. Phase 1: "Industry Core Skills"
        3. Phase 2: "Advanced Specialization"
        
        Return a JSON array of objects with:
        - level (string: "Foundational Fundamentals", "Beginner", or "Advanced")
        - title (string)
        - description (string)
        - duration (string)
        
        Strictly return ONLY the JSON array.
      `;

      const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      });
      const text = result.candidates?.[0]?.content?.parts?.[0]?.text?.replace(/```json|```/g, "").trim() || "[]";
      let generatedMilestones;
      try {
        generatedMilestones = JSON.parse(text);
      } catch (e) {
        console.error("Failed to parse roadmap JSON:", text);
        return res.status(500).json({ message: "Failed to parse career roadmap" });
      }

      milestones = await Promise.all(generatedMilestones.map((m: any) => 
        storage.createMilestone({ ...m, careerPathId })
      ));
    }

    res.json(milestones);
  });

  // === PRACTICE ===
  app.post(api.career.practiceBySkill.path, isAuthenticated, async (req, res) => {
    try {
      const { careerPathId, skill, level } = req.body;
      const path = await storage.getCareerPath(careerPathId);
      if (!path) return res.status(404).json({ message: "Career path not found" });

      const prompt = `
        Act as a Career Mentor.
        The student wants to practice the skill: "${skill}" for the job role: "${path.title}".
        Difficulty Level: ${level}
        
        Generate a practice question that matches the level:
        - Beginner: Conceptual/Basic
        - Intermediate: Application-based
        - Advanced: Scenario/Complex problem-solving
        
        Return a JSON object with:
        - question (string)
        
        Strictly return ONLY the JSON object.
      `;

      const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      });
      const text = result.candidates?.[0]?.content?.parts?.[0]?.text?.replace(/```json|```/g, "").trim() || "{}";
      const data = JSON.parse(text);

      res.json(data);
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Failed to generate practice question" });
    }
  });

  app.post(api.career.practice.path, isAuthenticated, async (req, res) => {
    const { milestoneId, context } = req.body;
    
    // In a real app, fetch milestone details. For now, trust context or fetch it.
    // Let's assume context passes the milestone title/desc.
    
    const prompt = `
      Generate a practice question for a student learning about: ${context || "this topic"}.
      Return a JSON object with:
      - question (string)
    `;

    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    });
    const text = result.candidates?.[0]?.content?.parts?.[0]?.text?.replace(/```json|```/g, "").trim() || "{}";
    const data = JSON.parse(text);

    res.json(data);
  });

  app.post(api.career.submitAnswer.path, isAuthenticated, async (req, res) => {
    const { milestoneId, question, answer } = req.body;
    const userId = (req.user as any).claims.sub;

    const prompt = `
      Act as an AI Tutor.
      Question: ${question}
      Student Answer: ${answer}
      
      Analyze Accuracy: Compare their answer to the correct one.
      Response Style:
      - If Correct: Respond with "Excellent!" and a brief "Why" it was correct.
      - If Partially Correct: Say "You're on the right track!" and point out the specific missing piece.
      - If Wrong: Provide the correct answer, a clear explanation, and a "Bridge to Learning" (a tip on what specific topic they should read next).
      
      Return a JSON object with:
      - feedback (string)
      - score (number 0-100)
      
      Strictly return ONLY the JSON object.
    `;

    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    });
    const text = result.candidates?.[0]?.content?.parts?.[0]?.text?.replace(/```json|```/g, "").trim() || "{}";
    const evaluation = JSON.parse(text);

    const quizResult = await storage.createQuizResult({
      userId,
      milestoneId: milestoneId || null,
      question,
      userAnswer: answer,
      feedback: evaluation.feedback,
      score: evaluation.score
    });

    res.json(quizResult);
  });

  return httpServer;
}
