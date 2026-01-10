import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { ArrowRight, Brain, Target, TrendingUp, ShieldCheck } from "lucide-react";
import { Redirect } from "wouter";
import { PageTransition } from "@/components/animated-transition";

export default function LandingPage() {
  const { user, isLoading } = useAuth();

  if (!isLoading && user) {
    return <Redirect to="/dashboard" />;
  }

  return (
    <PageTransition>
      <div className="min-h-screen flex flex-col bg-background relative overflow-hidden">
        {/* Background Gradients */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
          <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] bg-primary/10 rounded-full blur-3xl opacity-50"></div>
          <div className="absolute bottom-[-10%] left-[-10%] w-[600px] h-[600px] bg-accent/10 rounded-full blur-3xl opacity-50"></div>
        </div>

        {/* Navbar */}
        <nav className="relative z-10 w-full px-6 py-6 flex justify-between items-center max-w-7xl mx-auto">
          <div className="flex items-center gap-2">
            <div className="h-10 w-10 bg-primary rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-primary/20">
              N
            </div>
            <span className="text-2xl font-bold tracking-tight font-display">Navigator</span>
          </div>
          <Button variant="ghost" onClick={() => window.location.href = "/api/login"}>
            Log In
          </Button>
        </nav>

        {/* Hero Section */}
        <main className="relative z-10 flex-1 flex flex-col justify-center items-center text-center px-4 py-20 lg:py-32 max-w-5xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/5 border border-primary/10 text-primary text-sm font-medium mb-8 animate-in">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
            AI-Powered Career Guidance
          </div>
          
          <h1 className="text-5xl md:text-7xl font-display font-bold tracking-tight mb-6 animate-in delay-100">
            Close the <span className="gradient-text">Skills Gap</span>. <br />
            Accelerate Your Career.
          </h1>
          
          <p className="text-xl text-muted-foreground max-w-2xl mb-10 animate-in delay-200">
            Your personal AI mentor that builds a custom roadmap, identifies missing skills, and helps you practice for your dream job.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 animate-in delay-300">
            <Button size="lg" className="h-14 px-8 text-lg rounded-full shadow-xl shadow-primary/20 hover:shadow-2xl hover:shadow-primary/30 transition-all hover:-translate-y-1" onClick={() => window.location.href = "/api/login"}>
              Get Started Free <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <Button size="lg" variant="outline" className="h-14 px-8 text-lg rounded-full border-2">
              How it Works
            </Button>
          </div>

          {/* Feature Grid */}
          <div className="grid md:grid-cols-3 gap-8 mt-24 w-full animate-in delay-300">
            {[
              {
                icon: Brain,
                title: "AI Analysis",
                desc: "Analyzes your profile to find your perfect career match."
              },
              {
                icon: Target,
                title: "Skill Gaps",
                desc: "Identifies exactly what skills you're missing for the job."
              },
              {
                icon: TrendingUp,
                title: "Smart Roadmap",
                desc: "Generates a step-by-step plan with interactive practice."
              }
            ].map((feature, i) => (
              <div key={i} className="bg-white/50 dark:bg-black/50 backdrop-blur-sm p-8 rounded-3xl border border-white/20 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary mb-6 mx-auto">
                  <feature.icon className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                <p className="text-muted-foreground">{feature.desc}</p>
              </div>
            ))}
          </div>
        </main>
        
        <footer className="py-8 text-center text-sm text-muted-foreground relative z-10">
          <p>© 2024 Navigator AI. Built for the future of work.</p>
        </footer>
      </div>
    </PageTransition>
  );
}
