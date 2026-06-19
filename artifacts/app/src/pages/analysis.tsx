import { useState } from "react";
import { useGetResumeAnalysis, useAnalyzeResume } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { getGetResumeAnalysisQueryKey } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import {
  BarChart2, User, Mail, Phone, GraduationCap, Briefcase,
  FolderGit2, Award, Lightbulb, CheckCircle2, AlertCircle, Loader2,
} from "lucide-react";

function CompletenessRing({ score }: { score: number }) {
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const filled = circumference - (score / 100) * circumference;
  const color = score >= 80 ? "#22c55e" : score >= 50 ? "#f59e0b" : "#ef4444";

  return (
    <div className="relative flex items-center justify-center w-36 h-36">
      <svg width="144" height="144" className="-rotate-90">
        <circle cx="72" cy="72" r={radius} fill="none" stroke="#e5e7eb" strokeWidth="10" />
        <circle
          cx="72" cy="72" r={radius} fill="none"
          stroke={color} strokeWidth="10"
          strokeDasharray={circumference}
          strokeDashoffset={filled}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.8s ease" }}
        />
      </svg>
      <div className="absolute text-center">
        <span className="text-3xl font-bold" style={{ color }}>{score}%</span>
        <p className="text-xs text-muted-foreground mt-0.5">Complete</p>
      </div>
    </div>
  );
}

function SectionCard({ icon, title, empty, children }: {
  icon: React.ReactNode;
  title: string;
  empty: boolean;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          {icon}
          {title}
          {empty && <Badge variant="outline" className="ml-auto text-muted-foreground">Not found</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export default function Analysis() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const { data: analysis, isLoading, isError } = useGetResumeAnalysis();
  const analyzeMutation = useAnalyzeResume();

  const handleAnalyze = () => {
    setIsAnalyzing(true);
    analyzeMutation.mutate(undefined, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetResumeAnalysisQueryKey() });
        toast({ title: "Resume analyzed!", description: "Your resume has been parsed and analyzed." });
        setIsAnalyzing(false);
      },
      onError: (err) => {
        toast({
          variant: "destructive",
          title: "Analysis failed",
          description: err.data?.error || "Could not analyze resume.",
        });
        setIsAnalyzing(false);
      },
    });
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
              <BarChart2 className="h-8 w-8 text-primary" />
              Resume Analysis
            </h1>
            <p className="text-muted-foreground mt-1">
              Automatically extract and review information from your uploaded resume.
            </p>
          </div>
          <Button onClick={handleAnalyze} disabled={isAnalyzing} className="shrink-0">
            {isAnalyzing ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing…</> : "Analyze Resume"}
          </Button>
        </div>

        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i}><CardHeader><Skeleton className="h-5 w-32" /></CardHeader><CardContent><Skeleton className="h-20 w-full" /></CardContent></Card>
            ))}
          </div>
        )}

        {!isLoading && (isError || !analysis) && (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <BarChart2 className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <h3 className="font-semibold text-lg mb-2">No Analysis Yet</h3>
              <p className="text-muted-foreground mb-6 max-w-sm">
                Upload a PDF resume on the Resume page, then click "Analyze Resume" to extract your details automatically.
              </p>
              <Button onClick={handleAnalyze} disabled={isAnalyzing}>
                {isAnalyzing ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing…</> : "Analyze Resume"}
              </Button>
            </CardContent>
          </Card>
        )}

        {!isLoading && analysis && (
          <>
            {/* Completeness Score + Suggestions */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Completeness Score</CardTitle>
                  <CardDescription>Based on key resume sections detected</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center gap-8">
                  <CompletenessRing score={analysis.completenessScore} />
                  <div className="space-y-2 text-sm flex-1">
                    {[
                      { label: "Name", ok: !!analysis.name },
                      { label: "Email", ok: !!analysis.email },
                      { label: "Phone", ok: !!analysis.phone },
                      { label: "Skills (3+)", ok: (analysis.skills?.length ?? 0) >= 3 },
                      { label: "Education", ok: (analysis.education as unknown[])?.length > 0 },
                      { label: "Experience", ok: (analysis.experience as unknown[])?.length > 0 },
                      { label: "Projects", ok: (analysis.projects as unknown[])?.length > 0 },
                      { label: "Certifications", ok: (analysis.certifications?.length ?? 0) > 0 },
                    ].map(({ label, ok }) => (
                      <div key={label} className="flex items-center gap-2">
                        {ok
                          ? <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                          : <AlertCircle className="h-4 w-4 text-amber-400 shrink-0" />}
                        <span className={ok ? "text-foreground" : "text-muted-foreground"}>{label}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Lightbulb className="h-5 w-5 text-amber-500" /> Suggestions</CardTitle>
                  <CardDescription>Improvements to strengthen your resume</CardDescription>
                </CardHeader>
                <CardContent>
                  {(analysis.suggestions?.length ?? 0) === 0 ? (
                    <div className="flex items-center gap-3 text-green-600">
                      <CheckCircle2 className="h-5 w-5" />
                      <span className="font-medium">Your resume looks comprehensive!</span>
                    </div>
                  ) : (
                    <ul className="space-y-3">
                      {analysis.suggestions.map((s, i) => (
                        <li key={i}>
                          <Alert className="border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800">
                            <AlertDescription className="text-sm">{s}</AlertDescription>
                          </Alert>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Extracted Contact Info */}
            <SectionCard
              icon={<User className="h-5 w-5 text-primary" />}
              title="Contact Information"
              empty={!analysis.name && !analysis.email && !analysis.phone}
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground flex items-center gap-1"><User className="h-3 w-3" /> Name</p>
                  <p className="font-medium">{analysis.name ?? <span className="text-muted-foreground italic">Not detected</span>}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground flex items-center gap-1"><Mail className="h-3 w-3" /> Email</p>
                  <p className="font-medium">{analysis.email ?? <span className="text-muted-foreground italic">Not detected</span>}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground flex items-center gap-1"><Phone className="h-3 w-3" /> Phone</p>
                  <p className="font-medium">{analysis.phone ?? <span className="text-muted-foreground italic">Not detected</span>}</p>
                </div>
              </div>
            </SectionCard>

            {/* Skills */}
            <SectionCard
              icon={<Briefcase className="h-5 w-5 text-primary" />}
              title={`Skills (${analysis.skills?.length ?? 0} detected)`}
              empty={(analysis.skills?.length ?? 0) === 0}
            >
              {(analysis.skills?.length ?? 0) > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {analysis.skills.map((skill, i) => (
                    <Badge key={i} variant="secondary">{skill}</Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No skills were detected in your resume's Skills section.</p>
              )}
            </SectionCard>

            {/* Education */}
            <SectionCard
              icon={<GraduationCap className="h-5 w-5 text-primary" />}
              title="Education"
              empty={(analysis.education as unknown[])?.length === 0}
            >
              {(analysis.education as unknown[])?.length > 0 ? (
                <div className="space-y-4">
                  {(analysis.education as Array<{ institution: string; degree: string; field?: string; year?: string }>).map((edu, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-muted/40">
                      <GraduationCap className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                      <div>
                        <p className="font-medium">{edu.institution || edu.degree}</p>
                        {edu.institution && edu.degree && edu.institution !== edu.degree && (
                          <p className="text-sm text-muted-foreground">{edu.degree}{edu.field ? ` in ${edu.field}` : ""}</p>
                        )}
                        {edu.year && <p className="text-xs text-muted-foreground mt-1">{edu.year}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No education entries detected. Ensure your resume has an "Education" section.</p>
              )}
            </SectionCard>

            {/* Experience */}
            <SectionCard
              icon={<Briefcase className="h-5 w-5 text-primary" />}
              title="Work Experience"
              empty={(analysis.experience as unknown[])?.length === 0}
            >
              {(analysis.experience as unknown[])?.length > 0 ? (
                <div className="space-y-5">
                  {(analysis.experience as Array<{ company: string; title: string; duration?: string; bullets: string[] }>).map((exp, i) => (
                    <div key={i} className="border-l-2 border-primary/30 pl-4">
                      <p className="font-semibold">{exp.title || exp.company}</p>
                      {exp.title && exp.company && (
                        <p className="text-sm text-primary font-medium">{exp.company}</p>
                      )}
                      {exp.duration && <p className="text-xs text-muted-foreground mt-0.5">{exp.duration}</p>}
                      {exp.bullets.length > 0 && (
                        <ul className="mt-2 space-y-1">
                          {exp.bullets.map((b, j) => (
                            <li key={j} className="text-sm text-muted-foreground flex items-start gap-2">
                              <span className="text-primary mt-1.5 shrink-0">•</span>{b}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No experience entries detected. Ensure your resume has a "Work Experience" section.</p>
              )}
            </SectionCard>

            {/* Projects */}
            <SectionCard
              icon={<FolderGit2 className="h-5 w-5 text-primary" />}
              title="Projects"
              empty={(analysis.projects as unknown[])?.length === 0}
            >
              {(analysis.projects as unknown[])?.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(analysis.projects as Array<{ name: string; description: string; technologies: string[] }>).map((proj, i) => (
                    <div key={i} className="p-3 rounded-lg border bg-card">
                      <p className="font-semibold">{proj.name}</p>
                      {proj.description && <p className="text-sm text-muted-foreground mt-1">{proj.description}</p>}
                      {proj.technologies.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {proj.technologies.map((t, j) => <Badge key={j} variant="outline" className="text-xs">{t}</Badge>)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No projects detected. Add a "Projects" section to your resume.</p>
              )}
            </SectionCard>

            {/* Certifications */}
            <SectionCard
              icon={<Award className="h-5 w-5 text-primary" />}
              title="Certifications"
              empty={(analysis.certifications?.length ?? 0) === 0}
            >
              {(analysis.certifications?.length ?? 0) > 0 ? (
                <ul className="space-y-2">
                  {analysis.certifications.map((cert, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm">
                      <Award className="h-4 w-4 text-primary shrink-0" />
                      {cert}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No certifications detected.</p>
              )}
            </SectionCard>

            <p className="text-xs text-muted-foreground text-right">
              Last analyzed: {new Date(analysis.analyzedAt).toLocaleString()}
            </p>
          </>
        )}
      </div>
    </AppLayout>
  );
}
