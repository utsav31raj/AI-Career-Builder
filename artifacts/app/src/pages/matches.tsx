import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  useGetUserMatches,
  useGetMatchSummary,
  useComputeAllMatches,
  getGetUserMatchesQueryKey,
  getGetMatchSummaryQueryKey,
} from "@workspace/api-client-react";
import type { JobMatchResult } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2, XCircle, Lightbulb, Target, RefreshCw,
  ExternalLink, MapPin, Building2, ChevronRight, Zap,
  TrendingUp, AlertTriangle, BookOpen, Globe,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// ─── Score ring ───────────────────────────────────────────────────────────────

function ScoreRing({ score, size = 72 }: { score: number; size?: number }) {
  const sw = size * 0.1;
  const r = (size - sw) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  const color = score >= 80 ? "#22c55e" : score >= 50 ? "#f59e0b" : "#ef4444";
  const bgFill = score >= 80 ? "#f0fdf4" : score >= 50 ? "#fffbeb" : "#fef2f2";

  return (
    <div className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill={bgFill} stroke="#e5e7eb" strokeWidth={sw * 0.35} />
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none" stroke={color} strokeWidth={sw}
          strokeDasharray={`${circ}`} strokeDashoffset={`${offset}`}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-0">
        <span className="font-bold leading-none" style={{ color, fontSize: size * 0.22 }}>{score}</span>
        <span className="text-muted-foreground leading-none" style={{ fontSize: size * 0.12 }}>/ 100</span>
      </div>
    </div>
  );
}

// ─── Score breakdown bar ──────────────────────────────────────────────────────

function ScoreBar({ label, score, max }: { label: string; score: number; max: number }) {
  const pct = Math.min(100, Math.round((score / max) * 100));
  const color = pct >= 70 ? "bg-green-500" : pct >= 40 ? "bg-amber-500" : "bg-red-400";
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold tabular-nums">
          {score}<span className="text-muted-foreground font-normal text-[10px]">/{max}</span>
        </span>
      </div>
      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ─── Skill chip ───────────────────────────────────────────────────────────────

function Chip({ label, variant }: { label: string; variant: "match" | "missing" | "keyword" | "gap" }) {
  const cls = {
    match: "bg-green-100 text-green-800 border-green-200",
    missing: "bg-red-100 text-red-800 border-red-200",
    keyword: "bg-blue-100 text-blue-800 border-blue-200",
    gap: "bg-orange-100 text-orange-800 border-orange-200",
  }[variant];
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      {label}
    </span>
  );
}

// ─── Tier helpers ─────────────────────────────────────────────────────────────

type Tier = "all" | "top" | "medium" | "low";

function tierMeta(score: number) {
  if (score >= 80) return { label: "Top Match", badge: "bg-green-100 text-green-800", border: "border-green-200", bg: "bg-green-50" };
  if (score >= 50) return { label: "Medium Match", badge: "bg-amber-100 text-amber-800", border: "border-amber-200", bg: "bg-amber-50" };
  return { label: "Low Match", badge: "bg-red-100 text-red-800", border: "border-red-200", bg: "bg-red-50" };
}

// ─── Match card ───────────────────────────────────────────────────────────────

function MatchCard({ match, onInsights }: { match: JobMatchResult; onInsights: (m: JobMatchResult) => void }) {
  const meta = tierMeta(match.totalScore);
  const tech = (match.matchedTech ?? []) as string[];
  const skills = (match.matchedSkills ?? []) as string[];
  const missingTech = (match.missingTech ?? []) as string[];
  const recs = (match.recommendations ?? []) as string[];
  const allMatched = [...new Set([...tech, ...skills])];

  return (
    <div className={`border ${meta.border} ${meta.bg} rounded-xl p-4 flex flex-col gap-3 hover:shadow-md transition-all`}>
      <div className="flex items-start gap-3">
        <ScoreRing score={match.totalScore} size={64} />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm leading-tight line-clamp-2">{match.job.jobTitle}</p>
          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5 truncate">
            <Building2 className="h-3 w-3 shrink-0" />
            {match.job.companyName}
          </p>
          {match.job.location && (
            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5 truncate">
              {match.job.remoteStatus === "remote"
                ? <Globe className="h-3 w-3 shrink-0" />
                : <MapPin className="h-3 w-3 shrink-0" />}
              {match.job.location}
            </p>
          )}
          <span className={`inline-block mt-1.5 text-xs px-2 py-0.5 rounded-full font-medium ${meta.badge}`}>
            {meta.label}
          </span>
        </div>
      </div>

      {/* Matched skills */}
      {allMatched.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {allMatched.slice(0, 4).map((s) => <Chip key={s} label={s} variant="match" />)}
          {allMatched.length > 4 && (
            <span className="text-xs text-muted-foreground self-center">+{allMatched.length - 4}</span>
          )}
        </div>
      ) : missingTech.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {missingTech.slice(0, 3).map((s) => <Chip key={s} label={s} variant="missing" />)}
        </div>
      ) : null}

      {/* Top recommendation */}
      {recs.length > 0 && (
        <p className="text-xs text-muted-foreground italic line-clamp-2 flex gap-1">
          <Lightbulb className="h-3.5 w-3.5 shrink-0 text-amber-500 mt-0.5" />
          {recs[0]}
        </p>
      )}

      {/* Actions */}
      <div className="flex gap-2 mt-auto pt-1">
        <Button size="sm" variant="secondary" className="flex-1 text-xs h-8 gap-1" onClick={() => onInsights(match)}>
          <ChevronRight className="h-3.5 w-3.5" />
          View Insights
        </Button>
        <Button size="sm" variant="ghost" className="h-8 px-2" asChild>
          <a href={match.job.applyUrl} target="_blank" rel="noopener noreferrer" title="Apply">
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </Button>
      </div>
    </div>
  );
}

// ─── Insights Dialog ──────────────────────────────────────────────────────────

function InsightsDialog({ match, onClose }: { match: JobMatchResult | null; onClose: () => void }) {
  if (!match) return null;
  const matchedTech = (match.matchedTech ?? []) as string[];
  const matchedSkills = (match.matchedSkills ?? []) as string[];
  const matchedKw = (match.matchedKeywords ?? []) as string[];
  const missingTech = (match.missingTech ?? []) as string[];
  const missingSkills = (match.missingSkills ?? []) as string[];
  const strengths = (match.strengths ?? []) as string[];
  const weaknesses = (match.weaknesses ?? []) as string[];
  const recs = (match.recommendations ?? []) as string[];
  const onlySkills = matchedSkills.filter((s) => !matchedTech.includes(s));

  return (
    <Dialog open={!!match} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold leading-tight pr-6">{match.job.jobTitle}</DialogTitle>
          <DialogDescription className="flex items-center gap-1.5 text-sm flex-wrap">
            <Building2 className="h-3.5 w-3.5 shrink-0" />
            {match.job.companyName}
            {match.job.location && (
              <>
                <span className="text-muted-foreground">·</span>
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                {match.job.location}
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        {/* Score breakdown */}
        <div className="flex items-center gap-5 p-4 border rounded-xl bg-muted/20">
          <ScoreRing score={match.totalScore} size={80} />
          <div className="flex-1 space-y-2.5">
            <ScoreBar label="Skills Match" score={match.skillsScore} max={40} />
            <ScoreBar label="Technologies" score={match.techScore} max={25} />
            <ScoreBar label="Experience Level" score={match.experienceScore} max={15} />
            <ScoreBar label="Education" score={match.educationScore} max={10} />
            <ScoreBar label="Keyword Relevance" score={match.keywordScore} max={10} />
          </div>
        </div>

        <div className="space-y-5">
          {/* Matching tech */}
          {matchedTech.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5 text-green-700">
                <CheckCircle2 className="h-4 w-4" /> Matching Technologies
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {matchedTech.map((s) => <Chip key={s} label={s} variant="match" />)}
              </div>
            </div>
          )}

          {/* Matching skills (non-tech) */}
          {onlySkills.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5 text-green-700">
                <CheckCircle2 className="h-4 w-4" /> Matching Skills
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {onlySkills.map((s) => <Chip key={s} label={s} variant="match" />)}
              </div>
            </div>
          )}

          {/* Missing tech */}
          {missingTech.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5 text-red-700">
                <XCircle className="h-4 w-4" /> Missing Technologies
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {missingTech.map((s) => <Chip key={s} label={s} variant="missing" />)}
              </div>
            </div>
          )}

          {/* Skill gaps */}
          {missingSkills.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5 text-orange-700">
                <AlertTriangle className="h-4 w-4" /> Skill Gaps
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {missingSkills.map((s) => <Chip key={s} label={s} variant="gap" />)}
              </div>
            </div>
          )}

          {/* Matching keywords */}
          {matchedKw.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5 text-blue-700">
                <BookOpen className="h-4 w-4" /> Matching Keywords
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {matchedKw.slice(0, 14).map((s) => <Chip key={s} label={s} variant="keyword" />)}
              </div>
            </div>
          )}

          {/* Why it matches */}
          {strengths.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5 text-green-700">
                <TrendingUp className="h-4 w-4" /> Why This Matches
              </h4>
              <ul className="space-y-1.5">
                {strengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Why it's not strong */}
          {weaknesses.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5 text-red-700">
                <XCircle className="h-4 w-4" /> Gaps to Address
              </h4>
              <ul className="space-y-1.5">
                {weaknesses.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <XCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Recommendations */}
          {recs.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5 text-primary">
                <Lightbulb className="h-4 w-4" /> Recommendations
              </h4>
              <ul className="space-y-1.5">
                {recs.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <Lightbulb className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="pt-2 border-t flex justify-end">
          <Button asChild>
            <a href={match.job.applyUrl} target="_blank" rel="noopener noreferrer" className="gap-2">
              <ExternalLink className="h-4 w-4" />
              Apply Now
            </a>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Matches() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTier, setActiveTier] = useState<Tier>("all");
  const [insights, setInsights] = useState<JobMatchResult | null>(null);

  const { data: summary, isLoading: summaryLoading } = useGetMatchSummary({
    query: { queryKey: getGetMatchSummaryQueryKey() },
  });

  const { data: matchesData, isLoading: matchesLoading } = useGetUserMatches(
    { limit: 100, sortDir: "desc" },
    { query: { queryKey: getGetUserMatchesQueryKey({ limit: 100, sortDir: "desc" }) } }
  );

  const { mutate: computeAll, isPending: isComputing } = useComputeAllMatches({
    mutation: {
      onSuccess: (data) => {
        toast({
          title: "Matches computed",
          description: `Scored ${data.matched} jobs${data.skipped > 0 ? `, ${data.skipped} already cached` : ""}.`,
        });
        queryClient.invalidateQueries({ queryKey: getGetUserMatchesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMatchSummaryQueryKey() });
      },
      onError: () => {
        toast({
          title: "Could not compute matches",
          description: "Make sure you have analyzed your resume first.",
          variant: "destructive",
        });
      },
    },
  });

  const allMatches = (matchesData?.matches ?? []) as JobMatchResult[];
  const filteredMatches = allMatches.filter((m) => {
    if (activeTier === "top") return m.totalScore >= 80;
    if (activeTier === "medium") return m.totalScore >= 50 && m.totalScore < 80;
    if (activeTier === "low") return m.totalScore < 50;
    return true;
  });

  const hasMatches = allMatches.length > 0;
  const isLoading = summaryLoading || matchesLoading;

  const TIERS: { id: Tier; label: string }[] = [
    { id: "all", label: "All" },
    { id: "top", label: "Top (80+)" },
    { id: "medium", label: "Medium (50–79)" },
    { id: "low", label: "Low (<50)" },
  ];

  const STATS = [
    { label: "Top Matches", value: summary?.top ?? 0, color: "text-green-600", bg: "bg-green-50 border-green-200", tier: "top" as Tier },
    { label: "Medium Matches", value: summary?.medium ?? 0, color: "text-amber-600", bg: "bg-amber-50 border-amber-200", tier: "medium" as Tier },
    { label: "Low Matches", value: summary?.low ?? 0, color: "text-red-600", bg: "bg-red-50 border-red-200", tier: "low" as Tier },
    { label: "Avg Score", value: summary?.averageScore ?? 0, color: "text-primary", bg: "bg-primary/5 border-primary/20", tier: "all" as Tier },
  ];

  return (
    <AppLayout>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Target className="h-6 w-6 text-primary" />
            Match Dashboard
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Your resume scored against every job — ranked by compatibility
          </p>
        </div>
        <Button
          onClick={() => computeAll()}
          disabled={isComputing}
          className="gap-2 self-start"
        >
          {isComputing
            ? <><RefreshCw className="h-4 w-4 animate-spin" />Computing…</>
            : <><Zap className="h-4 w-4" />Compute All Matches</>}
        </Button>
      </div>

      {/* Summary stat cards */}
      {(hasMatches || summaryLoading) && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {STATS.map(({ label, value, color, bg, tier }) => (
            <button
              key={label}
              onClick={() => setActiveTier(tier)}
              className={`${bg} border rounded-xl p-4 text-left transition-all hover:shadow-sm ${activeTier === tier ? "ring-2 ring-primary ring-offset-1" : ""}`}
            >
              <div className={`text-2xl font-bold ${color}`}>{value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{label}</div>
            </button>
          ))}
        </div>
      )}

      {/* Tier tabs */}
      {hasMatches && (
        <div className="flex gap-1 mb-4 p-1 bg-muted rounded-lg w-fit flex-wrap">
          {TIERS.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setActiveTier(id)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                activeTier === id
                  ? "bg-background shadow text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Loading skeleton */}
      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="border rounded-xl p-4 space-y-3 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 rounded-full bg-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                  <div className="h-3 bg-muted rounded w-1/3" />
                </div>
              </div>
              <div className="flex gap-1.5">
                <div className="h-5 bg-muted rounded-full w-14" />
                <div className="h-5 bg-muted rounded-full w-16" />
                <div className="h-5 bg-muted rounded-full w-12" />
              </div>
              <div className="h-8 bg-muted rounded-lg" />
            </div>
          ))}
        </div>
      )}

      {/* Empty state — no matches */}
      {!isLoading && !hasMatches && (
        <div className="text-center py-20 border rounded-xl bg-muted/20">
          <Target className="h-14 w-14 text-muted-foreground mx-auto mb-4 opacity-40" />
          <h3 className="font-semibold text-lg mb-2">No matches yet</h3>
          <p className="text-muted-foreground text-sm max-w-xs mx-auto mb-6">
            Click "Compute All Matches" to score your resume against every available job. Make sure you have analyzed your resume first.
          </p>
          <Button onClick={() => computeAll()} disabled={isComputing} className="gap-2">
            <Zap className="h-4 w-4" />
            {isComputing ? "Computing…" : "Compute All Matches"}
          </Button>
        </div>
      )}

      {/* Empty tier */}
      {!isLoading && hasMatches && filteredMatches.length === 0 && (
        <div className="text-center py-12 text-muted-foreground text-sm">
          No {activeTier === "all" ? "" : `${activeTier} `}matches in this category.
        </div>
      )}

      {/* Match cards */}
      {!isLoading && filteredMatches.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredMatches.map((match) => (
            <MatchCard key={match.id} match={match} onInsights={setInsights} />
          ))}
        </div>
      )}

      <InsightsDialog match={insights} onClose={() => setInsights(null)} />
    </AppLayout>
  );
}
