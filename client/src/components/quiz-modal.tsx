import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { usePractice } from "@/hooks/use-career";
import { Loader2, Send, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface QuizModalProps {
  isOpen: boolean;
  onClose: () => void;
  milestoneId: number | null;
  milestoneTitle: string;
}

export function QuizModal({ isOpen, onClose, milestoneId, milestoneTitle }: QuizModalProps) {
  const [step, setStep] = useState<"loading" | "question" | "submitting" | "result">("loading");
  const [question, setQuestion] = useState<string>("");
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<{ score: number; feedback: string } | null>(null);
  
  const { getQuestion, submitAnswer } = usePractice();

  // Load question when modal opens
  const handleOpenChange = (open: boolean) => {
    if (!open) {
      onClose();
      // Reset state after closing animation
      setTimeout(() => {
        setStep("loading");
        setAnswer("");
        setResult(null);
      }, 300);
    } else if (milestoneId) {
      setStep("loading");
      getQuestion.mutate(
        { milestoneId },
        {
          onSuccess: (data) => {
            setQuestion(data.question);
            setStep("question");
          },
        }
      );
    }
  };

  const handleSubmit = () => {
    if (!milestoneId || !answer.trim()) return;
    
    setStep("submitting");
    submitAnswer.mutate(
      { milestoneId, question, answer },
      {
        onSuccess: (data) => {
          setResult({ score: data.score, feedback: data.feedback });
          setStep("result");
        },
      }
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            Practice: <span className="text-primary">{milestoneTitle}</span>
          </DialogTitle>
          <DialogDescription>
            Test your understanding of this concept with an AI-generated scenario.
          </DialogDescription>
        </DialogHeader>

        <div className="py-6">
          <AnimatePresence mode="wait">
            {step === "loading" && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-12 text-center"
              >
                <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
                <p className="text-muted-foreground">Generating a unique scenario for you...</p>
              </motion.div>
            )}

            {step === "question" && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="bg-secondary/50 p-6 rounded-xl border border-secondary">
                  <h4 className="font-semibold mb-2 text-foreground">Scenario:</h4>
                  <p className="text-lg leading-relaxed">{question}</p>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Your Answer</label>
                  <Textarea
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="Type your response here..."
                    className="min-h-[150px] resize-none text-base p-4"
                  />
                </div>
              </motion.div>
            )}

            {step === "submitting" && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-12 text-center"
              >
                <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
                <p className="text-muted-foreground">Analyzing your response...</p>
              </motion.div>
            )}

            {step === "result" && result && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6"
              >
                <div className="flex flex-col items-center justify-center text-center pb-4">
                  <div className={`
                    w-20 h-20 rounded-full flex items-center justify-center mb-4 text-2xl font-bold border-4
                    ${result.score >= 80 ? 'border-green-500 text-green-600 bg-green-50' : 
                      result.score >= 60 ? 'border-yellow-500 text-yellow-600 bg-yellow-50' : 
                      'border-red-500 text-red-600 bg-red-50'}
                  `}>
                    {result.score}
                  </div>
                  <h3 className="text-2xl font-bold">
                    {result.score >= 80 ? 'Excellent!' : result.score >= 60 ? 'Good Effort!' : 'Keep Practicing'}
                  </h3>
                </div>

                <div className="bg-muted/30 p-6 rounded-xl border">
                  <h4 className="font-semibold mb-3 flex items-center gap-2">
                    <div className="p-1 bg-primary/10 rounded-md">
                      <CheckCircle2 className="w-4 h-4 text-primary" />
                    </div>
                    Feedback
                  </h4>
                  <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">{result.feedback}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          {step === "question" && (
            <Button onClick={handleSubmit} disabled={!answer.trim()} className="w-full sm:w-auto">
              Submit Answer <Send className="w-4 h-4 ml-2" />
            </Button>
          )}
          {step === "result" && (
            <Button onClick={() => handleOpenChange(false)} className="w-full sm:w-auto">
              Close & Continue
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
