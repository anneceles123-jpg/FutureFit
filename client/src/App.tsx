import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AnimatePresence } from "framer-motion";

// Pages
import LandingPage from "@/pages/landing";
import Onboarding from "@/pages/onboarding";
import Dashboard from "@/pages/dashboard";
import RoadmapPage from "@/pages/roadmap";
import NotFound from "@/pages/not-found";
import LayoutShell from "@/components/layout-shell";

// Protected Route Wrapper could be added here if strict client-side checks needed
// But handled inside components via useAuth redirection for smoother UX

function Router() {
  return (
    <LayoutShell>
      <Switch>
        <Route path="/" component={LandingPage} />
        <Route path="/onboarding" component={Onboarding} />
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/career/:id" component={RoadmapPage} />
        <Route component={NotFound} />
      </Switch>
    </LayoutShell>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
