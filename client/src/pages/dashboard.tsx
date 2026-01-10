import { useState, useEffect } from "react";
import { queryClient } from "@/lib/queryClient";
import { useProfile } from "@/hooks/use-profile";
import { useCareer } from "@/hooks/use-career";
import { Redirect, Link } from "wouter";
import { Loader2, Plus, ArrowRight, Brain, Target, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { PageTransition, StaggerContainer, StaggerItem } from "@/components/animated-transition";

export default function Dashboard() {
  const { profile, isLoading: profileLoading } = useProfile();
  const { paths, isLoading: pathsLoading, generatePaths } = useCareer();
  const [lastSyncKey, setLastSyncKey] = useState("");

  // SYNC LOCK: Trigger generation immediately if profile exists but paths are wiped
  useEffect(() => {
    const currentKey = `${profile?.interests.join(',')}-${profile?.skills.join(',')}`;
    
    if (!profileLoading && !pathsLoading && profile && !generatePaths.isPending) {
      if (paths.length === 0 || (lastSyncKey && lastSyncKey !== currentKey)) {
        console.log("Forcing fresh career generation...");
        // Explicitly clear query cache before mutating to ensure UI wipes old data
        queryClient.setQueryData(["/api/career"], []);
        setLastSyncKey(currentKey);
        generatePaths.mutate();
      }
    }
  }, [profile?.interests.join(','), profile?.skills.join(','), paths.length, profileLoading, pathsLoading, generatePaths, lastSyncKey]);

  const handleManualRefresh = () => {
    queryClient.setQueryData(["/api/career"], []);
    queryClient.invalidateQueries({ queryKey: ["/api/career"] });
  };

  if (profileLoading || (paths.length === 0 && generatePaths.isPending) || pathsLoading || (paths.length === 0 && profile)) {
    return (
      <div className="h-screen flex flex-col items-center justify-center gap-6 bg-background">
        <div className="relative">
          <Loader2 className="w-12 h-12 animate-spin text-primary" />
          <div className="absolute inset-0 blur-xl bg-primary/20 animate-pulse rounded-full" />
        </div>
        <div className="text-center space-y-3 px-4">
          <h2 className="text-2xl font-bold tracking-tight">Syncing Career Profile...</h2>
          <p className="text-muted-foreground text-lg max-w-md mx-auto">
            Wiping old session memory and generating fresh career paths for your updated interests.
          </p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return <Redirect to="/onboarding" />;
  }

  // Chart Data
  const chartData = [
    { name: 'Completed', value: 30, color: 'var(--primary)' },
    { name: 'In Progress', value: 45, color: '#F59E0B' }, // Amber
    { name: 'To Do', value: 25, color: '#E5E7EB' }, // Gray
  ];

  return (
    <PageTransition key={`dashboard-${paths.length}-${lastSyncKey}`}>
      <div className="container py-8 max-w-6xl mx-auto space-y-10">
        {/* Welcome Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold">Welcome back, {profile.name.split(' ')[0]}!</h1>
            <p className="text-muted-foreground mt-1">Ready to close some skill gaps today?</p>
          </div>
          
          <div className="flex gap-3">
            <Button variant="outline" onClick={handleManualRefresh} disabled={generatePaths.isPending || pathsLoading}>
              <Loader2 className={`mr-2 h-4 w-4 ${generatePaths.isPending || pathsLoading ? 'animate-spin' : ''}`} />
              Refresh Path
            </Button>
            <Button onClick={() => generatePaths.mutate()} disabled={generatePaths.isPending} className="shadow-lg shadow-primary/20">
              {generatePaths.isPending ? <Loader2 className="animate-spin mr-2" /> : <Plus className="mr-2 h-4 w-4" />}
              {paths.length > 0 ? "Regenerate Paths" : "Generate Career Paths"}
            </Button>
          </div>
        </div>

        {/* Analytics Overview */}
        <div className="grid md:grid-cols-3 gap-6">
          <Card className="md:col-span-2 bg-gradient-to-br from-primary/5 to-transparent border-primary/10">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-primary" />
                Current Focus
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap gap-2">
                  {profile.skills.slice(0, 5).map(skill => (
                    <Badge key={skill} variant="secondary" className="bg-white/50 backdrop-blur-sm">{skill}</Badge>
                  ))}
                </div>
                <div className="mt-4 p-4 bg-white/60 dark:bg-black/40 rounded-xl border border-border/50">
                  <p className="text-sm font-medium">Daily Tip:</p>
                  <p className="text-sm text-muted-foreground mt-1">Based on your "Steady" learning pace, try focusing on one milestone for at least 45 minutes today without distractions.</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Progress Overview</CardTitle>
            </CardHeader>
            <CardContent className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Career Paths Grid */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold font-display">Recommended Career Paths</h2>
            {pathsLoading && <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />}
          </div>

          {!pathsLoading && paths.length === 0 ? (
            <div className="text-center py-20 border-2 border-dashed rounded-3xl bg-muted/20">
              <Target className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium">No paths generated yet</h3>
              <p className="text-muted-foreground mb-6">Let AI analyze your profile and suggest the best roles.</p>
              <Button onClick={() => generatePaths.mutate()} disabled={generatePaths.isPending}>
                Generate Now
              </Button>
            </div>
          ) : (
            <StaggerContainer className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {paths.map((path) => (
                <StaggerItem key={path.id} className="h-full">
                  <Link href={`/career/${path.id}`} className="block h-full group">
                    <Card className="h-full hover:shadow-xl hover:border-primary/50 transition-all duration-300 group-hover:-translate-y-1 relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-accent opacity-0 group-hover:opacity-100 transition-opacity" />
                      
                      <CardHeader>
                        <div className="flex justify-between items-start mb-2">
                          <Badge variant={path.fitScore > 85 ? "default" : "secondary"} className={path.fitScore > 85 ? "bg-green-500 hover:bg-green-600" : ""}>
                            {path.fitScore}% Match
                          </Badge>
                          {path.selected && <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />}
                        </div>
                        <CardTitle className="text-xl group-hover:text-primary transition-colors">{path.title}</CardTitle>
                      </CardHeader>
                      
                      <CardContent className="space-y-4">
                        <p className="text-sm text-muted-foreground line-clamp-3">{path.description}</p>
                        
                        <div className="space-y-2">
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Salary Range</p>
                          <p className="text-sm font-medium">{path.salaryRange}</p>
                        </div>

                        <div className="space-y-2">
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Missing Skills</p>
                          <div className="flex flex-wrap gap-1.5">
                            {path.missingSkills.slice(0, 3).map((skill: string) => (
                              <Badge key={skill} variant="outline" className="text-xs border-dashed text-muted-foreground">
                                {skill}
                              </Badge>
                            ))}
                            {path.missingSkills.length > 3 && (
                              <Badge variant="outline" className="text-xs border-dashed text-muted-foreground">
                                +{path.missingSkills.length - 3} more
                              </Badge>
                            )}
                          </div>
                        </div>
                      </CardContent>

                      <CardFooter className="pt-4 mt-auto border-t bg-muted/20">
                        <div className="w-full flex items-center justify-between text-sm font-medium text-primary">
                          View Roadmap <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </CardFooter>
                    </Card>
                  </Link>
                </StaggerItem>
              ))}
            </StaggerContainer>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
