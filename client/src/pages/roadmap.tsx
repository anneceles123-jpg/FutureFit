import { useRoute, Link } from "wouter";
import { useCareerPath, usePractice } from "@/hooks/use-career";
import { useProfile } from "@/hooks/use-profile";
import { Loader2, ArrowLeft, CheckCircle2, Circle, PlayCircle, ShieldCheck, ShieldAlert, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useState } from "react";
import { QuizModal } from "@/components/quiz-modal";
import { PageTransition, StaggerContainer, StaggerItem } from "@/components/animated-transition";
import { usePracticeBySkill } from "@/hooks/use-career";

export default function RoadmapPage() {
  const [match, params] = useRoute("/career/:id");
  const id = parseInt(params?.id || "0");
  const { path, roadmap, isLoading: careerLoading } = useCareerPath(id);
  const { profile, isLoading: profileLoading } = useProfile();
  
  const [selectedSkill, setSelectedSkill] = useState<{ skill: string; careerPathId: number } | null>(null);
  const [practiceLevel, setPracticeLevel] = useState<"Foundational Fundamentals" | "Beginner" | "Intermediate" | "Advanced" | null>(null);
  const [answer, setAnswer] = useState("");
  const [step, setStep] = useState<"question" | "submitting" | "result">("question");
  const [result, setResult] = useState<{ score: number; feedback: string } | null>(null);
  
  const practiceMutation = usePracticeBySkill();
  const { submitAnswer } = usePractice();

  const isLoading = careerLoading || profileLoading;

  if (isLoading || !path || !profile) {
    return <div className="h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  const allSkills = Array.from(new Set([...path.missingSkills, ...profile.skills]));
  
  // Separate Tier 0 skills from others
  const tier0Skills = allSkills.filter(s => s.toLowerCase().includes("tier 0") || s.toLowerCase().includes("foundation") || s.toLowerCase().includes("logic") || s.toLowerCase().includes("math"));
  const otherSkills = allSkills.filter(s => !tier0Skills.includes(s));

  const renderSkillRow = (skill: string) => {
    const isGap = path.missingSkills.includes(skill);
    const userHas = profile.skills.includes(skill);
    
    return (
      <TableRow key={skill} className={isGap ? "bg-destructive/5" : ""}>
        <TableCell className="font-medium pl-6">{skill}</TableCell>
        <TableCell>
          <Badge variant="secondary" className="bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300">Yes</Badge>
        </TableCell>
        <TableCell>
          {userHas ? (
            <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
              <CheckCircle2 className="w-4 h-4" />
              <span className="text-sm font-medium">Mastered</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-destructive">
              <ShieldAlert className="w-4 h-4" />
              <span className="text-sm font-medium">Missing</span>
            </div>
          )}
        </TableCell>
        <TableCell className="text-right pr-6">
          {isGap ? (
            <Button 
              size="sm" 
              variant="default" 
              className="gap-2"
              onClick={() => handleStartPractice(skill)}
            >
              <PlayCircle className="w-4 h-4" /> Practice
            </Button>
          ) : (
            <span className="text-xs text-muted-foreground italic">Ready</span>
          )}
        </TableCell>
      </TableRow>
    );
  };

  const handleStartPractice = (skill: string) => {
    setSelectedSkill({ skill, careerPathId: id });
    setPracticeLevel(null);
  };

  const handleLevelSelect = (level: "Foundational Fundamentals" | "Beginner" | "Intermediate" | "Advanced") => {
    setPracticeLevel(level);
    if (selectedSkill) {
      practiceMutation.getQuestion.mutate({
        careerPathId: selectedSkill.careerPathId,
        skill: selectedSkill.skill,
        level
      });
    }
  };

  return (
    <PageTransition>
      <div className="container max-w-5xl mx-auto py-8 px-4">
        {/* Header */}
        <div className="mb-8">
          <Link href="/dashboard">
            <Button variant="ghost" className="pl-0 mb-4 hover:pl-2 transition-all">
              <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
            </Button>
          </Link>
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-display font-bold mb-2">{path.title} Analysis</h1>
              <p className="text-muted-foreground max-w-2xl">Understand your skill gaps and start targeted practice.</p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <Badge variant="outline" className="text-lg px-4 py-1 border-primary/20 bg-primary/5 text-primary">
                {path.fitScore}% Match
              </Badge>
            </div>
          </div>
        </div>

        {/* Step 1: Skill Analysis */}
        <Card className="mb-12 overflow-hidden">
          <CardHeader className="bg-muted/50">
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-primary" />
              Skill Analysis & Gap Detection
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Skill Name</TableHead>
                  <TableHead>Required</TableHead>
                  <TableHead>Your Status</TableHead>
                  <TableHead className="text-right pr-6">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* Tier 0 Section */}
                {tier0Skills.length > 0 && (
                  <>
                    <TableRow className="bg-muted/30">
                      <TableCell colSpan={4} className="font-bold text-primary pl-6 py-2">
                        Tier 0: Absolute Foundations
                      </TableCell>
                    </TableRow>
                    {tier0Skills.map(renderSkillRow)}
                  </>
                )}
                
                {/* Other Skills Section */}
                {otherSkills.length > 0 && (
                  <>
                    <TableRow className="bg-muted/30">
                      <TableCell colSpan={4} className="font-bold text-primary pl-6 py-2">
                        Specialized Skills & Tools
                      </TableCell>
                    </TableRow>
                    {otherSkills.map(renderSkillRow)}
                  </>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Step 2: Practice Section (Conditional) */}
        {selectedSkill && (
          <StaggerContainer>
            <StaggerItem>
              <Card className="border-primary/20 shadow-lg shadow-primary/5 mb-12">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div className="space-y-1">
                    <CardTitle className="flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-primary" />
                      Practice: {selectedSkill.skill}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">Select a difficulty level to generate a practice question.</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setSelectedSkill(null)}>Cancel</Button>
                </CardHeader>
                <CardContent className="space-y-6">
                  {!practiceLevel ? (
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <Button 
                        variant="outline" 
                        className="h-24 flex flex-col gap-2 hover:border-primary hover:bg-primary/5"
                        onClick={() => handleLevelSelect("Foundational Fundamentals")}
                      >
                        <span className="font-bold">Foundations</span>
                        <span className="text-xs text-muted-foreground">Level 0: Absolute Basics</span>
                      </Button>
                      <Button 
                        variant="outline" 
                        className="h-24 flex flex-col gap-2 hover:border-primary hover:bg-primary/5"
                        onClick={() => handleLevelSelect("Beginner")}
                      >
                        <span className="font-bold">Beginner</span>
                        <span className="text-xs text-muted-foreground">Conceptual & Basic</span>
                      </Button>
                      <Button 
                        variant="outline" 
                        className="h-24 flex flex-col gap-2 hover:border-primary hover:bg-primary/5"
                        onClick={() => handleLevelSelect("Intermediate")}
                      >
                        <span className="font-bold">Intermediate</span>
                        <span className="text-xs text-muted-foreground">Application-based</span>
                      </Button>
                      <Button 
                        variant="outline" 
                        className="h-24 flex flex-col gap-2 hover:border-primary hover:bg-primary/5"
                        onClick={() => handleLevelSelect("Advanced")}
                      >
                        <span className="font-bold">Advanced</span>
                        <span className="text-xs text-muted-foreground">Complex Scenarios</span>
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        <Badge>{practiceLevel}</Badge>
                        <span className="text-sm text-muted-foreground">Question generated for {selectedSkill.skill}</span>
                      </div>
                      
                      {practiceMutation.getQuestion.isPending ? (
                        <div className="flex items-center gap-3 py-8">
                          <Loader2 className="w-5 h-5 animate-spin text-primary" />
                          <span>Generating your challenge...</span>
                        </div>
                      ) : practiceMutation.getQuestion.data ? (
                          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <div className="p-4 rounded-lg bg-muted border font-medium leading-relaxed whitespace-pre-wrap">
                              {practiceMutation.getQuestion.data.question}
                            </div>
                            <div className="space-y-2">
                              <label className="text-sm font-medium">Your Response</label>
                              <textarea 
                                className="w-full min-h-32 p-3 rounded-md border bg-background focus:ring-2 focus:ring-primary outline-none resize-none"
                                placeholder="Type your answer here..."
                                value={answer}
                                onChange={(e) => setAnswer(e.target.value)}
                              />
                            <div className="flex justify-end gap-3">
                              {result && result.score >= 80 && (
                                <Button 
                                  variant="outline" 
                                  onClick={() => {
                                    // Move to next level logic
                                    const levels: ("Foundational Fundamentals" | "Beginner" | "Intermediate" | "Advanced")[] = 
                                      ["Foundational Fundamentals", "Beginner", "Intermediate", "Advanced"];
                                    const currentIndex = levels.indexOf(practiceLevel as any);
                                    const nextLevel = levels[currentIndex + 1] || levels[0];
                                    
                                    setPracticeLevel(nextLevel as any);
                                    setResult(null);
                                    setAnswer("");
                                    setStep("question");
                                    
                                    if (selectedSkill) {
                                      practiceMutation.getQuestion.mutate({
                                        careerPathId: selectedSkill.careerPathId,
                                        skill: selectedSkill.skill,
                                        level: nextLevel
                                      });
                                    }
                                  }}
                                >
                                  Try Another Level
                                </Button>
                              )}
                              <Button 
                                onClick={() => {
                                  if (step === "result" && selectedSkill) {
                                    // Next Question logic (same level)
                                    setStep("question");
                                    setAnswer("");
                                    setResult(null);
                                    practiceMutation.getQuestion.mutate({
                                      careerPathId: selectedSkill.careerPathId,
                                      skill: selectedSkill.skill,
                                      level: practiceLevel!
                                    });
                                    return;
                                  }
                                  
                                  if (!answer.trim()) return;
                                  
                                  setStep("submitting");
                                  submitAnswer.mutate(
                                    { milestoneId: 0, question: practiceMutation.getQuestion.data!.question, answer },
                                    {
                                      onSuccess: (data) => {
                                        setResult({ score: data.score, feedback: data.feedback });
                                        setStep("result");
                                        setAnswer(""); 
                                      },
                                    }
                                  );
                                }}
                                disabled={submitAnswer.isPending || (step === "question" && !answer.trim())}
                              >
                                {submitAnswer.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                {step === "result" ? "Next Question" : "Submit Answer"}
                              </Button>
                            </div>
                            </div>

                            {step === "result" && result && (
                              <div className="mt-6 p-6 rounded-xl border bg-card animate-in zoom-in-95 duration-300">
                                <div className="flex items-center gap-4 mb-4">
                                  <div className={`
                                    w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold border-2
                                    ${result.score >= 80 ? 'border-green-500 text-green-600 bg-green-50' : 
                                      result.score >= 60 ? 'border-yellow-500 text-yellow-600 bg-yellow-50' : 
                                      'border-red-500 text-red-600 bg-red-50'}
                                  `}>
                                    {result.score}
                                  </div>
                                  <div>
                                    <h3 className="font-bold text-lg">
                                      {result.score >= 80 ? 'Excellent!' : result.score >= 60 ? 'You\'re on the right track!' : 'Keep Practicing'}
                                    </h3>
                                    <p className="text-sm text-muted-foreground">AI Tutor Evaluation</p>
                                  </div>
                                </div>
                                <div className="space-y-4">
                                  <div className="text-muted-foreground leading-relaxed whitespace-pre-wrap italic">
                                    {result.feedback}
                                  </div>
                                  <Button className="w-full" variant="outline" onClick={() => {
                                    setPracticeLevel(null);
                                    setAnswer("");
                                    setResult(null);
                                    setStep("question");
                                  }}>
                                    Practice Another Topic
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                      ) : null}
                    </div>
                  )}
                </CardContent>
              </Card>
            </StaggerItem>
          </StaggerContainer>
        )}
      </div>
    </PageTransition>
  );
}
