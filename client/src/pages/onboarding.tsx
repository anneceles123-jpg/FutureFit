import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertProfileSchema } from "@shared/schema";
import { z } from "zod";
import { useProfile } from "@/hooks/use-profile";
import { Redirect, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Check, ChevronRight, Loader2, User, BookOpen, Heart, Zap } from "lucide-react";
import { queryClient } from "@/lib/queryClient";

// Multi-step form configuration
const STEPS = [
  { id: 'basics', title: 'The Basics', icon: User },
  { id: 'education', title: 'Background', icon: BookOpen },
  { id: 'interests', title: 'Interests & Skills', icon: Heart },
  { id: 'style', title: 'Learning Style', icon: Zap },
];

// Helper for tag inputs
function TagInput({ label, placeholder, value, onChange }: { label: string, placeholder: string, value: string[], onChange: (tags: string[]) => void }) {
  const [input, setInput] = useState("");

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const tag = input.trim();
      if (tag && !value.includes(tag)) {
        onChange([...value, tag]);
        setInput("");
      }
    }
  };

  const removeTag = (tagToRemove: string) => {
    onChange(value.filter(tag => tag !== tagToRemove));
  };

  return (
    <div className="space-y-3">
      <Label>{label}</Label>
      <div className="flex flex-wrap gap-2 mb-2 min-h-[40px]">
        <AnimatePresence>
          {value.map(tag => (
            <motion.div
              key={tag}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="bg-primary/10 text-primary px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2 border border-primary/20"
            >
              {tag}
              <button onClick={() => removeTag(tag)} className="hover:text-primary/70">×</button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <Input
        value={input}
        onChange={e => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className="bg-background"
      />
      <p className="text-xs text-muted-foreground">Press enter or comma to add</p>
    </div>
  );
}

export default function Onboarding() {
  const [currentStep, setCurrentStep] = useState(0);
  const [tags, setTags] = useState<{ interests: string[], skills: string[] }>({ interests: [], skills: [] });
  const { createProfile, profile } = useProfile();
  const [_, setLocation] = useLocation();

  const form = useForm<z.infer<typeof insertProfileSchema>>({
    resolver: zodResolver(insertProfileSchema),
    defaultValues: {
      name: "",
      education: "",
      personality: "",
      learningPace: "Steady",
      interests: [],
      skills: [],
    }
  });

  // Prefill form if profile exists
  useEffect(() => {
    if (profile) {
      form.reset({
        name: profile.name,
        education: profile.education,
        personality: profile.personality,
        learningPace: profile.learningPace as any,
        interests: profile.interests,
        skills: profile.skills,
      });
      setTags({
        interests: profile.interests,
        skills: profile.skills
      });
    }
  }, [profile, form]);

  const nextStep = async () => {
    const fields = getFieldsForStep(currentStep);
    const valid = await form.trigger(fields as any);
    
    if (valid) {
      if (currentStep === STEPS.length - 1) {
        // Final submit
        const data = form.getValues();
        data.interests = tags.interests;
        data.skills = tags.skills;
        createProfile.mutate(data, {
          onSuccess: () => {
            // FORCE RE-SYNC: Wipe all career and profile caches to guarantee dynamic re-render
            queryClient.invalidateQueries({ queryKey: ["/api/profiles/me"] });
            queryClient.invalidateQueries({ queryKey: ["/api/career"] });
            setLocation("/dashboard");
          }
        });
      } else {
        setCurrentStep(prev => prev + 1);
      }
    }
  };

  const getFieldsForStep = (step: number) => {
    switch (step) {
      case 0: return ['name'];
      case 1: return ['education'];
      case 2: return []; // Tags are managed separately
      case 3: return ['personality', 'learningPace'];
      default: return [];
    }
  };

  const StepIcon = STEPS[currentStep].icon;

  return (
    <div className="min-h-screen bg-secondary/30 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl bg-card border-none shadow-2xl rounded-3xl overflow-hidden flex flex-col md:flex-row min-h-[600px]">
        {/* Sidebar / Progress */}
        <div className="bg-primary/5 p-8 md:w-1/3 flex flex-col justify-between border-b md:border-b-0 md:border-r border-border/50">
          <div>
            <div className="mb-8">
              <h1 className="font-display font-bold text-2xl text-primary mb-2">Setup Profile</h1>
              <p className="text-sm text-muted-foreground">Let's personalize your AI mentor.</p>
            </div>
            
            <div className="space-y-4">
              {STEPS.map((step, index) => (
                <div key={step.id} className={`flex items-center gap-3 transition-colors ${index === currentStep ? 'text-primary' : index < currentStep ? 'text-green-600' : 'text-muted-foreground'}`}>
                  <div className={`
                    w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2
                    ${index === currentStep ? 'border-primary bg-primary/10' : 
                      index < currentStep ? 'border-green-600 bg-green-100 text-green-600' : 
                      'border-muted-foreground/30'}
                  `}>
                    {index < currentStep ? <Check className="w-4 h-4" /> : index + 1}
                  </div>
                  <span className="font-medium text-sm">{step.title}</span>
                </div>
              ))}
            </div>
          </div>
          
          <div className="hidden md:block text-xs text-muted-foreground">
            Takes about 2 minutes
          </div>
        </div>

        {/* Form Area */}
        <div className="p-8 md:w-2/3 flex flex-col">
          <div className="flex-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="h-full flex flex-col"
              >
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-3 bg-primary/10 rounded-xl text-primary">
                    <StepIcon className="w-6 h-6" />
                  </div>
                  <h2 className="text-2xl font-bold font-display">{STEPS[currentStep].title}</h2>
                </div>

                <div className="space-y-6 flex-1">
                  {currentStep === 0 && (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>Full Name</Label>
                        <Input 
                          {...form.register("name")} 
                          placeholder="e.g. Alex Morgan" 
                          className="h-12 text-lg"
                          autoFocus
                        />
                        {form.formState.errors.name && <p className="text-red-500 text-sm">{form.formState.errors.name.message}</p>}
                      </div>
                    </div>
                  )}

                  {currentStep === 1 && (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>Highest Education & Major</Label>
                        <Input 
                          {...form.register("education")} 
                          placeholder="e.g. BS Computer Science, Stanford" 
                          className="h-12 text-lg"
                          autoFocus
                        />
                         <p className="text-sm text-muted-foreground">Or your current role if self-taught.</p>
                      </div>
                    </div>
                  )}

                  {currentStep === 2 && (
                    <div className="space-y-6">
                      <TagInput 
                        label="Interests & Passions" 
                        placeholder="e.g. AI, Design, Climate Tech..." 
                        value={tags.interests}
                        onChange={(newTags) => {
                          setTags(prev => ({...prev, interests: newTags}));
                          form.setValue("interests", newTags);
                        }}
                      />
                      <TagInput 
                        label="Current Skills" 
                        placeholder="e.g. Python, React, Writing..." 
                        value={tags.skills}
                        onChange={(newTags) => {
                          setTags(prev => ({...prev, skills: newTags}));
                          form.setValue("skills", newTags);
                        }}
                      />
                    </div>
                  )}

                  {currentStep === 3 && (
                    <div className="space-y-6">
                      <div className="space-y-3">
                        <Label>Learning Pace</Label>
                        <RadioGroup 
                          onValueChange={(val) => form.setValue("learningPace", val)}
                          defaultValue={form.getValues("learningPace")}
                          className="grid grid-cols-2 gap-4"
                        >
                          <div>
                            <RadioGroupItem value="Steady" id="steady" className="peer sr-only" />
                            <Label
                              htmlFor="steady"
                              className="flex flex-col items-center justify-between rounded-xl border-2 border-muted bg-transparent p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary peer-data-[state=checked]:text-primary cursor-pointer transition-all h-full text-center"
                            >
                              <span className="text-2xl mb-2">🐢</span>
                              <span className="font-semibold">Steady & Thorough</span>
                              <span className="text-xs font-normal mt-1 opacity-70">I like to take my time and master basics.</span>
                            </Label>
                          </div>
                          <div>
                            <RadioGroupItem value="Fast" id="fast" className="peer sr-only" />
                            <Label
                              htmlFor="fast"
                              className="flex flex-col items-center justify-between rounded-xl border-2 border-muted bg-transparent p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary peer-data-[state=checked]:text-primary cursor-pointer transition-all h-full text-center"
                            >
                              <span className="text-2xl mb-2">🚀</span>
                              <span className="font-semibold">Fast & Advanced</span>
                              <span className="text-xs font-normal mt-1 opacity-70">Push me to the limit with tough challenges.</span>
                            </Label>
                          </div>
                        </RadioGroup>
                      </div>

                      <div className="space-y-2">
                        <Label>Personality Traits</Label>
                        <Input 
                          {...form.register("personality")} 
                          placeholder="e.g. Introverted, Analytical, Creative..." 
                        />
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-8 flex justify-end">
            <Button onClick={nextStep} disabled={createProfile.isPending} size="lg" className="rounded-full px-8">
              {createProfile.isPending ? <Loader2 className="animate-spin mr-2" /> : null}
              {currentStep === STEPS.length - 1 ? 'Finish Setup' : 'Continue'} 
              {!createProfile.isPending && <ChevronRight className="ml-2 w-4 h-4" />}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
