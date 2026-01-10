import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";
import type { QuizResult } from "@shared/schema";

export function useCareer() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // List all career paths
  const pathsQuery = useQuery({
    queryKey: [api.career.list.path],
    queryFn: async () => {
      const res = await fetch(api.career.list.path);
      if (!res.ok) throw new Error("Failed to fetch career paths");
      return api.career.list.responses[200].parse(await res.json());
    },
  });

  // Generate new career paths
  const generatePaths = useMutation({
    mutationFn: async () => {
      const res = await fetch(api.career.generate.path, {
        method: api.career.generate.method,
      });
      if (!res.ok) throw new Error("Failed to generate career paths");
      return api.career.generate.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.career.list.path] });
      toast({
        title: "Career Paths Generated",
        description: "We've analyzed your profile and found some great matches!",
      });
    },
    onError: () => {
      toast({
        title: "Generation Failed",
        description: "Could not generate career paths. Please try again.",
        variant: "destructive",
      });
    },
  });

  return {
    paths: pathsQuery.data || [],
    isLoading: pathsQuery.isLoading,
    generatePaths,
  };
}

export function useCareerPath(id: number) {
  const pathQuery = useQuery({
    queryKey: [api.career.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.career.get.path, { id });
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch career path");
      return api.career.get.responses[200].parse(await res.json());
    },
    enabled: !!id,
  });

  const roadmapQuery = useQuery({
    queryKey: [api.career.roadmap.path, id],
    queryFn: async () => {
      const url = buildUrl(api.career.roadmap.path, { id });
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch roadmap");
      return api.career.roadmap.responses[200].parse(await res.json());
    },
    enabled: !!id,
  });

  return {
    path: pathQuery.data,
    roadmap: roadmapQuery.data || [],
    isLoading: pathQuery.isLoading || roadmapQuery.isLoading,
  };
}

export function usePractice() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const getQuestion = useMutation({
    mutationFn: async ({ milestoneId, context }: { milestoneId: number, context?: string }) => {
      const res = await fetch(api.career.practice.path, {
        method: api.career.practice.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ milestoneId, context }),
      });
      if (!res.ok) throw new Error("Failed to generate question");
      return api.career.practice.responses[200].parse(await res.json());
    },
  });

  const submitAnswer = useMutation({
    mutationFn: async (data: { milestoneId: number, question: string, answer: string }) => {
      const res = await fetch(api.career.submitAnswer.path, {
        method: api.career.submitAnswer.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to submit answer");
      return api.career.submitAnswer.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      // Invalidate roadmap to potentially show progress?
      // For now just show toast
      toast({
        title: "Answer Submitted",
        description: `You scored ${data.score}/100!`,
      });
    },
  });

  return {
    getQuestion,
    submitAnswer,
  };
}

export function usePracticeBySkill() {
  const { toast } = useToast();

  const getQuestion = useMutation({
    mutationFn: async (data: { careerPathId: number; skill: string; level: string }) => {
      const res = await fetch(api.career.practiceBySkill.path, {
        method: api.career.practiceBySkill.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to generate question");
      return api.career.practiceBySkill.responses[200].parse(await res.json());
    },
  });

  return {
    getQuestion,
  };
}
