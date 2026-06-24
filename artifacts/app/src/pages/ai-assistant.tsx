import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useParams } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Brain, FileText, MessageSquare, Circle as HelpCircle, RefreshCw, Download, Copy, CircleCheck as CheckCircle, TriangleAlert as AlertTriangle, Circle as XCircle, ThumbsUp, ThumbsDown, Loader as Loader2, Sparkles, Building2, MapPin } from "lucide-react";

// Types for AI assistant data
interface AiAnalysis {
  id: number;
  userId: number;
  jobId: number;
  readinessScore: number;
  recommendationType: "strongly_recommended" | "recommended_after_improvements" | "not_recommended";
  strengths: string[];
  missingSkills: string[];
  improvementAreas: string[];
  recommendations: string[];
  missingKeywords: string[];
  atsTips: string[];
  createdAt: string;
}

interface CoverLetter {
  id: number;
  userId: number;
  jobId: number;
  content: string;
  editedContent: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

interface InterviewPrep {
  id: number;
  userId: number;
  jobId: number;
  technicalQuestions: string[];
  behavioralQuestions: string[];
  hrQuestions: string[];
  topicsToRevise: string[];
  keyConcepts: string[];
  createdAt: string;
}

// Mock fetch functions (will be replaced with generated hooks after codegen)
async function fetchAnalysis(jobId: number): Promise<AiAnalysis | null> {
  const token = localStorage.getItem("token");
  const res = await fetch(`/api/ai-assistant/jobs/${jobId}/analysis`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Failed to fetch analysis");
  return res.json();
}

async function generateAnalysis(jobId: number): Promise<AiAnalysis> {
  const token = localStorage.getItem("token");
  const res = await fetch(`/api/ai-assistant/jobs/${jobId}/analysis`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to generate analysis");
  return res.json();
}

async function fetchCoverLetter(jobId: number): Promise<CoverLetter | null> {
  const token = localStorage.getItem("token");
  const res = await fetch(`/api/ai-assistant/jobs/${jobId}/cover-letter`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Failed to fetch cover letter");
  return res.json();
}

async function generateCoverLetter(jobId: number): Promise<CoverLetter> {
  const token = localStorage.getItem("token");
  const res = await fetch(`/api/ai-assistant/jobs/${jobId}/cover-letter`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to generate cover letter");
  return res.json();
}

async function saveCoverLetter(jobId: number, editedContent: string): Promise<CoverLetter> {
  const token = localStorage.getItem("token");
  const res = await fetch(`/api/ai-assistant/jobs/${jobId}/cover-letter`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ editedContent }),
  });
  if (!res.ok) throw new Error("Failed to save cover letter");
  return res.json();
}

async function fetchInterviewPrep(jobId: number): Promise<InterviewPrep | null> {
  const token = localStorage.getItem("token");
  const res = await fetch(`/api/ai-assistant/jobs/${jobId}/interview-prep`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Failed to fetch interview prep");
  return res.json();
}

async function generateInterviewPrep(jobId: number): Promise<InterviewPrep> {
  const token = localStorage.getItem("token");
  const res = await fetch(`/api/ai-assistant/jobs/${jobId}/interview-prep`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to generate interview prep");
  return res.json();
}

async function fetchJobDetails(jobId: number) {
  const token = localStorage.getItem("token");
  const res = await fetch(`/api/jobs/${jobId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to fetch job");
  return res.json();
}

function ScoreRing({ score, size = 100 }: { score: number; size?: number }) {
  const sw = size * 0.08;
  const r = (size - sw) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;

  let color = "#22c55e";
  let bgFill = "#f0fdf4";
  if (score < 40) {
    color = "#ef4444";
    bgFill = "#fef2f2";
  } else if (score < 70) {
    color = "#f59e0b";
    bgFill = "#fffbeb";
  }

  return (
    <div className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill={bgFill} stroke="#e5e7eb" strokeWidth={sw * 0.35} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={sw}
          strokeDasharray={`${circ}`}
          strokeDashoffset={`${offset}`}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-bold text-2xl" style={{ color }}>{score}</span>
        <span className="text-muted-foreground text-xs">/ 100</span>
      </div>
    </div>
  );
}

function RecommendationBadge({ type }: { type: string }) {
  const config = {
    strongly_recommended: {
      label: "Strongly Recommended",
      icon: <CheckCircle className="h-4 w-4" />,
      color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
    },
    recommended_after_improvements: {
      label: "Recommended After Improvements",
      icon: <AlertTriangle className="h-4 w-4" />,
      color: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
    },
    not_recommended: {
      label: "Not Recommended",
      icon: <XCircle className="h-4 w-4" />,
      color: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
    },
  };

  const { label, icon, color } = config[type as keyof typeof config] ?? config.not_recommended;

  return (
    <span className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium ${color}`}>
      {icon}
      {label}
    </span>
  );
}

export default function AiAssistant() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const params = useParams();
  const jobId = parseInt(params?.id as string);

  const [job, setJob] = useState<any>(null);
  const [analysis, setAnalysis] = useState<AiAnalysis | null>(null);
  const [coverLetter, setCoverLetter] = useState<CoverLetter | null>(null);
  const [interviewPrep, setInterviewPrep] = useState<InterviewPrep | null>(null);
  const [editedContent, setEditedContent] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingAnalysis, setIsGeneratingAnalysis] = useState(false);
  const [isGeneratingCoverLetter, setIsGeneratingCoverLetter] = useState(false);
  const [isGeneratingPrep, setIsGeneratingPrep] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState("analysis");

  // Load initial data
  useState(() => {
    const loadData = async () => {
      try {
        const jobData = await fetchJobDetails(jobId);
        setJob(jobData);

        const [analysisData, coverLetterData, prepData] = await Promise.all([
          fetchAnalysis(jobId).catch(() => null),
          fetchCoverLetter(jobId).catch(() => null),
          fetchInterviewPrep(jobId).catch(() => null),
        ]);

        setAnalysis(analysisData);
        setCoverLetter(coverLetterData);
        if (coverLetterData?.editedContent) {
          setEditedContent(coverLetterData.editedContent);
        } else if (coverLetterData?.content) {
          setEditedContent(coverLetterData.content);
        }
        setInterviewPrep(prepData);
      } catch (error) {
        toast({ variant: "destructive", title: "Error", description: "Failed to load data" });
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  });

  const handleGenerateAnalysis = async () => {
    setIsGeneratingAnalysis(true);
    try {
      const data = await generateAnalysis(jobId);
      setAnalysis(data);
      toast({ title: "Analysis Complete", description: "AI analysis has been generated." });
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Failed to generate analysis. Make sure your resume is analyzed." });
    } finally {
      setIsGeneratingAnalysis(false);
    }
  };

  const handleGenerateCoverLetter = async () => {
    setIsGeneratingCoverLetter(true);
    try {
      const data = await generateCoverLetter(jobId);
      setCoverLetter(data);
      setEditedContent(data.content);
      toast({ title: "Cover Letter Generated", description: "Your personalized cover letter is ready." });
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Failed to generate cover letter." });
    } finally {
      setIsGeneratingCoverLetter(false);
    }
  };

  const handleSaveCoverLetter = async () => {
    setIsSaving(true);
    try {
      const data = await saveCoverLetter(jobId, editedContent);
      setCoverLetter(data);
      toast({ title: "Saved", description: "Cover letter changes saved." });
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Failed to save cover letter." });
    } finally {
      setIsSaving(false);
    }
  };

  const handleGeneratePrep = async () => {
    setIsGeneratingPrep(true);
    try {
      const data = await generateInterviewPrep(jobId);
      setInterviewPrep(data);
      toast({ title: "Interview Prep Generated", description: "Interview questions are ready." });
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Failed to generate interview prep." });
    } finally {
      setIsGeneratingPrep(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(editedContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: "Copied to clipboard" });
  };

  const handleDownload = () => {
    const blob = new Blob([editedContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cover-letter-${job?.companyName ?? "company"}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="space-y-5">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-64 w-full" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <a href="/jobs" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1 mb-2">
              <ArrowLeft className="h-4 w-4" /> Back to Jobs
            </a>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-3">
              <Sparkles className="h-7 w-7 text-primary" />
              AI Application Assistant
            </h1>
            {job && (
              <div className="flex items-center gap-4 mt-2 text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Building2 className="h-4 w-4" />
                  {job.companyName}
                </span>
                {job.location && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" />
                    {job.location}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-4 w-full max-w-xl">
            <TabsTrigger value="analysis" className="gap-2">
              <Brain className="h-4 w-4" />
              <span className="hidden sm:inline">Analysis</span>
            </TabsTrigger>
            <TabsTrigger value="cover-letter" className="gap-2">
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">Cover Letter</span>
            </TabsTrigger>
            <TabsTrigger value="resume" className="gap-2">
              <ThumbsUp className="h-4 w-4" />
              <span className="hidden sm:inline">Resume Tips</span>
            </TabsTrigger>
            <TabsTrigger value="interview" className="gap-2">
              <HelpCircle className="h-4 w-4" />
              <span className="hidden sm:inline">Interview</span>
            </TabsTrigger>
          </TabsList>

          {/* Analysis Tab */}
          <TabsContent value="analysis" className="mt-4 space-y-4">
            {!analysis ? (
              <Card className="border-dashed">
                <CardContent className="py-16 text-center">
                  <Brain className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
                  <h3 className="font-semibold text-lg mb-2">No Analysis Yet</h3>
                  <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
                    Generate an AI-powered analysis to see your readiness score and recommendations.
                  </p>
                  <Button onClick={handleGenerateAnalysis} disabled={isGeneratingAnalysis}>
                    {isGeneratingAnalysis && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    <Sparkles className="h-4 w-4 mr-2" />
                    Generate Analysis
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Score and Recommendation */}
                <div className="grid gap-4 md:grid-cols-2">
                  <Card>
                    <CardContent className="p-6 flex flex-col items-center justify-center">
                      <ScoreRing score={analysis.readinessScore} size={120} />
                      <p className="text-sm text-muted-foreground mt-3">Application Readiness Score</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-6 flex flex-col items-center justify-center">
                      <RecommendationBadge type={analysis.recommendationType} />
                      <p className="text-sm text-muted-foreground mt-3">Recommendation</p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-4"
                        onClick={handleGenerateAnalysis}
                        disabled={isGeneratingAnalysis}
                      >
                        {isGeneratingAnalysis ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <RefreshCw className="h-4 w-4 mr-2" />
                        )}
                        Refresh
                      </Button>
                    </CardContent>
                  </Card>
                </div>

                {/* Strengths */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <ThumbsUp className="h-4 w-4 text-green-600" />
                      Strengths
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {analysis.strengths.map((s, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <CheckCircle className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />
                          {s}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                {/* Missing Skills */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      Missing Skills
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {analysis.missingSkills.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {analysis.missingSkills.map((skill, i) => (
                          <Badge key={i} variant="outline" className="text-amber-700 border-amber-300">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No major skill gaps identified.</p>
                    )}
                  </CardContent>
                </Card>

                {/* Recommendations */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-blue-600" />
                      Recommendations
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {analysis.recommendations.map((r, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <span className="text-primary font-medium">{i + 1}.</span>
                          {r}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* Cover Letter Tab */}
          <TabsContent value="cover-letter" className="mt-4 space-y-4">
            {!coverLetter ? (
              <Card className="border-dashed">
                <CardContent className="py-16 text-center">
                  <FileText className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
                  <h3 className="font-semibold text-lg mb-2">No Cover Letter Yet</h3>
                  <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
                    Generate a personalized cover letter based on your resume and the job description.
                  </p>
                  <Button onClick={handleGenerateCoverLetter} disabled={isGeneratingCoverLetter}>
                    {isGeneratingCoverLetter && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    <Sparkles className="h-4 w-4 mr-2" />
                    Generate Cover Letter
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <CardTitle className="text-base">Cover Letter (v{coverLetter.version})</CardTitle>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={handleCopy}>
                        {copied ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      </Button>
                      <Button variant="outline" size="sm" onClick={handleDownload}>
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={handleGenerateCoverLetter} disabled={isGeneratingCoverLetter}>
                        {isGeneratingCoverLetter ? (
                          <Loader2 className="h-4 w-4" />
                        ) : (
                          <RefreshCw className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <textarea
                    value={editedContent}
                    onChange={(e) => setEditedContent(e.target.value)}
                    className="w-full min-h-96 border rounded-lg p-4 text-sm font-mono bg-background resize-none"
                  />
                  <div className="flex justify-end mt-4">
                    <Button onClick={handleSaveCoverLetter} disabled={isSaving}>
                      {isSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                      Save Changes
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Resume Tips Tab */}
          <TabsContent value="resume" className="mt-4 space-y-4">
            {!analysis ? (
              <Card className="border-dashed">
                <CardContent className="py-16 text-center">
                  <ThumbsUp className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
                  <h3 className="font-semibold text-lg mb-2">Generate Analysis First</h3>
                  <p className="text-muted-foreground mb-6">
                    Run the AI analysis to get resume improvement suggestions.
                  </p>
                  <Button onClick={() => setActiveTab("analysis")}>Go to Analysis</Button>
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Missing Keywords */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Missing Keywords from Job Description</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {analysis.missingKeywords.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {analysis.missingKeywords.map((kw, i) => (
                          <Badge key={i} variant="outline">
                            {kw}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">Great! Your resume covers most key keywords.</p>
                    )}
                  </CardContent>
                </Card>

                {/* ATS Tips */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">ATS Optimization Tips</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {analysis.atsTips.map((tip, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <CheckCircle className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                {/* Improvement Areas */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Areas to Improve</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {analysis.improvementAreas.map((area, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                          {area}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* Interview Prep Tab */}
          <TabsContent value="interview" className="mt-4 space-y-4">
            {!interviewPrep ? (
              <Card className="border-dashed">
                <CardContent className="py-16 text-center">
                  <HelpCircle className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
                  <h3 className="font-semibold text-lg mb-2">No Interview Prep Yet</h3>
                  <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
                    Generate interview questions and preparation topics based on the job.
                  </p>
                  <Button onClick={handleGeneratePrep} disabled={isGeneratingPrep}>
                    {isGeneratingPrep && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    <Sparkles className="h-4 w-4 mr-2" />
                    Generate Interview Prep
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Topics to Revise */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Topics to Revise</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {interviewPrep.topicsToRevise.map((topic, i) => (
                        <Badge key={i} variant="secondary">
                          {topic}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Technical Questions */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Brain className="h-4 w-4 text-blue-600" />
                      Technical Questions
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {interviewPrep.technicalQuestions.map((q, i) => (
                        <li key={i} className="text-sm">
                          <span className="font-medium text-blue-600 mr-2">{i + 1}.</span>
                          {q}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                {/* Behavioral Questions */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-purple-600" />
                      Behavioral Questions
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {interviewPrep.behavioralQuestions.map((q, i) => (
                        <li key={i} className="text-sm">
                          <span className="font-medium text-purple-600 mr-2">{i + 1}.</span>
                          {q}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                {/* HR Questions */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-green-600" />
                      HR Questions
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {interviewPrep.hrQuestions.map((q, i) => (
                        <li key={i} className="text-sm">
                          <span className="font-medium text-green-600 mr-2">{i + 1}.</span>
                          {q}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                {/* Key Concepts */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Key Concepts to Understand</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {interviewPrep.keyConcepts.map((c, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <CheckCircle className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                          {c}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                <Button
                  variant="outline"
                  onClick={handleGeneratePrep}
                  disabled={isGeneratingPrep}
                  className="w-full"
                >
                  {isGeneratingPrep ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4 mr-2" />
                  )}
                  Regenerate Questions
                </Button>
              </>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
