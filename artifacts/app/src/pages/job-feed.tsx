import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Briefcase, Building2, MapPin, Clock, TrendingUp, Sparkles, ExternalLink, Bookmark, RefreshCw, ListFilter as Filter } from "lucide-react";

interface AggregatedJob {
  id: number;
  externalId: string;
  source: string;
  company: string;
  companyLogo?: string;
  title: string;
  description?: string;
  location?: string;
  remote: boolean;
  employmentType?: string;
  experienceLevel?: string;
  salaryMin?: number;
  salaryMax?: number;
  skills: string[];
  technologies: string[];
  benefits: string[];
  postedDate?: string;
  applicationUrl: string;
  companyWebsite?: string;
  isNew: boolean;
  matchScore?: number;
  recommendationCategory?: string;
  strengths?: string[];
  missingSkills?: string[];
  explanation?: string;
}

interface FeedSection {
  id: string;
  title: string;
  description: string;
  jobs: AggregatedJob[];
  totalCount: number;
}

interface FeedStats {
  totalJobs: number;
  newToday: number;
  newThisWeek: number;
  bySource: Record<string, number>;
}

interface FeedResponse {
  sections: FeedSection[];
  stats: FeedStats;
}

const SOURCE_COLORS: Record<string, string> = {
  linkedin: "bg-blue-600",
  indeed: "bg-purple-600",
  naukri: "bg-orange-500",
  internshala: "bg-green-500",
  wellfound: "bg-red-500",
  unstop: "bg-cyan-500",
  glassdoor: "bg-emerald-500",
  foundit: "bg-indigo-500",
  cutshort: "bg-pink-500",
  hirist: "bg-amber-500",
  yc: "bg-orange-600",
};

const SOURCE_LABELS: Record<string, string> = {
  linkedin: "LinkedIn",
  indeed: "Indeed",
  naukri: "Naukri",
  internshala: "Internshala",
  wellfound: "Wellfound",
  unstop: "Unstop",
  glassdoor: "Glassdoor",
  foundit: "Foundit",
  cutshort: "Cutshort",
  hirist: "Hirist",
  yc: "YC",
};

function getSourceBadge(source: string) {
  const color = SOURCE_COLORS[source] || "bg-gray-500";
  const label = SOURCE_LABELS[source] || source;
  return (
    <Badge variant="secondary" className={`${color} text-white text-xs`}>
      {label}
    </Badge>
  );
}

function getMatchScoreColor(score: number): string {
  if (score >= 70) return "text-green-500";
  if (score >= 45) return "text-yellow-500";
  return "text-orange-500";
}

function formatSalary(min?: number, max?: number): string {
  if (!min && !max) return "";
  const formatNum = (n: number) =>
    n >= 1000000 ? `${(n / 1000000).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(0)}K` : `${n}`;
  if (min && max) return `$${formatNum(min)} - $${formatNum(max)}`;
  if (min) return `From $${formatNum(min)}`;
  if (max) return `Up to $${formatNum(max)}`;
  return "";
}

function JobCard({ job, onBookmark }: { job: AggregatedJob; onBookmark: (jobId: number) => void }) {
  const [isBookmarked, setIsBookmarked] = useState(false);

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              {getSourceBadge(job.source)}
              {job.isNew && (
                <Badge variant="outline" className="text-green-500 border-green-500">
                  New
                </Badge>
              )}
              {job.remote && (
                <Badge variant="outline" className="text-blue-500 border-blue-500">
                  Remote
                </Badge>
              )}
            </div>
            <CardTitle className="text-lg line-clamp-1">{job.title}</CardTitle>
            <CardDescription className="flex items-center gap-2 mt-1">
              <Building2 className="h-4 w-4" />
              <span className="truncate">{job.company}</span>
            </CardDescription>
          </div>
          {job.matchScore !== undefined && (
            <div className="text-right">
              <div className={`text-2xl font-bold ${getMatchScoreColor(job.matchScore)}`}>
                {job.matchScore}%
              </div>
              <p className="text-xs text-muted-foreground">Match</p>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-3">
          {job.location && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" />
              <span>{job.location}</span>
            </div>
          )}

          {(job.salaryMin || job.salaryMax) && (
            <div className="text-sm font-medium text-green-600">
              {formatSalary(job.salaryMin, job.salaryMax)}
            </div>
          )}

          {job.technologies.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {job.technologies.slice(0, 5).map((tech, i) => (
                <Badge key={i} variant="secondary" className="text-xs">
                  {tech}
                </Badge>
              ))}
              {job.technologies.length > 5 && (
                <Badge variant="outline" className="text-xs">
                  +{job.technologies.length - 5}
                </Badge>
              )}
            </div>
          )}

          {job.explanation && (
            <p className="text-sm text-muted-foreground line-clamp-2">{job.explanation}</p>
          )}

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              {job.postedDate && (
                <>
                  <Clock className="h-3 w-3" />
                  <span>{new Date(job.postedDate).toLocaleDateString()}</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setIsBookmarked(!isBookmarked);
                  onBookmark(job.id);
                }}
              >
                <Bookmark
                  className={`h-4 w-4 ${isBookmarked ? "fill-current text-yellow-500" : ""}`}
                />
              </Button>
              <Button asChild size="sm">
                <a href={job.applicationUrl} target="_blank" rel="noopener noreferrer">
                  Apply <ExternalLink className="h-3 w-3 ml-1" />
                </a>
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SectionCard({
  section,
  onBookmark,
}: {
  section: FeedSection;
  onBookmark: (jobId: number) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">{section.title}</CardTitle>
            <CardDescription>{section.description}</CardDescription>
          </div>
          <Badge variant="outline">{section.totalCount} jobs</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {section.jobs.map((job) => (
            <JobCard key={job.id} job={job} onBookmark={onBookmark} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function StatCard({ title, value, icon: Icon }: { title: string; value: number; icon?: React.ComponentType<{ className?: string }> }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center gap-4">
          {Icon && (
            <div className="p-2 bg-primary/10 rounded-lg">
              <Icon className="h-5 w-5 text-primary" />
            </div>
          )}
          <div>
            <p className="text-2xl font-bold">{value.toLocaleString()}</p>
            <p className="text-sm text-muted-foreground">{title}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i}>
            <CardContent className="pt-6">
              <Skeleton className="h-8 w-16 mb-2" />
              <Skeleton className="h-4 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-16 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function JobFeed() {
  const { toast } = useToast();
  const [feed, setFeed] = useState<FeedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadFeed = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/jobs/feed", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to load feed");
      const data = await res.json();
      setFeed(data);
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to load job feed",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadFeed();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadFeed();
  };

  const handleBookmark = async (jobId: number) => {
    try {
      const token = localStorage.getItem("token");
      await fetch("/api/jobs/aggregated/bookmarks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ aggregatedJobId: jobId }),
      });
      toast({ title: "Bookmarked", description: "Job saved to bookmarks" });
    } catch {
      toast({ title: "Error", description: "Failed to bookmark job", variant: "destructive" });
    }
  };

  if (loading) return <LoadingSkeleton />;

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Job Feed</h1>
          <p className="text-muted-foreground">Personalized recommendations from multiple sources</p>
        </div>
        <Button onClick={handleRefresh} disabled={refreshing}>
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Stats */}
      {feed?.stats && (
        <div className="grid gap-4 md:grid-cols-4">
          <StatCard title="Total Jobs" value={feed.stats.totalJobs} icon={Briefcase} />
          <StatCard title="New Today" value={feed.stats.newToday} icon={Clock} />
          <StatCard title="This Week" value={feed.stats.newThisWeek} icon={TrendingUp} />
          <StatCard title="Sources" value={Object.keys(feed.stats.bySource).length} icon={Filter} />
        </div>
      )}

      {/* Sections */}
      {feed?.sections.map((section) => (
        <SectionCard key={section.id} section={section} onBookmark={handleBookmark} />
      ))}
    </div>
  );
}
