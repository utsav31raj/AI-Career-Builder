import { useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetJobs,
  useFetchJobs,
  useBookmarkJob,
  useRemoveBookmark,
  useGetBookmarkedJobs,
  getGetJobsQueryKey,
  getGetBookmarkedJobsQueryKey,
} from "@workspace/api-client-react";
import type { Job } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Briefcase, Search, MapPin, RefreshCw, Bookmark, BookmarkCheck, ExternalLink, Building2, CalendarDays, Loader as Loader2, ListFilter as Filter, X, Globe, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";

type RemoteFilter = "all" | "remote" | "hybrid" | "onsite";
type ViewMode = "all" | "bookmarks";

function remoteStatusBadge(status: string | null | undefined) {
  if (!status) return null;
  const colors: Record<string, string> = {
    remote: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
    hybrid: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
    onsite: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium capitalize ${colors[status] ?? colors.onsite}`}>
      {status === "remote" && <Globe className="h-3 w-3 mr-1" />}
      {status}
    </span>
  );
}

const SOURCE_LABELS: Record<string, string> = {
  greenhouse: "Greenhouse",
  lever: "Lever",
  workday: "Workday",
};

function sourceBadge(source: string) {
  return (
    <Badge variant="outline" className="text-xs shrink-0">
      {SOURCE_LABELS[source] ?? source}
    </Badge>
  );
}

function formatDate(d: string | null | undefined): string {
  if (!d) return "";
  const date = new Date(d);
  const now = new Date();
  const days = Math.floor((now.getTime() - date.getTime()) / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function JobCard({
  job,
  onSelect,
  onBookmarkToggle,
}: {
  job: Job;
  onSelect: (job: Job) => void;
  onBookmarkToggle: (job: Job) => void;
}) {
  return (
    <Card
      className="hover:shadow-md transition-shadow cursor-pointer group"
      onClick={() => onSelect(job)}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              {sourceBadge(job.source)}
              {remoteStatusBadge(job.remoteStatus)}
              {typeof job.matchScore === "number" && (
                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                  job.matchScore >= 80 ? "bg-green-100 text-green-800" :
                  job.matchScore >= 50 ? "bg-amber-100 text-amber-800" :
                  "bg-red-100 text-red-800"
                }`}>
                  {job.matchScore} match
                </span>
              )}
              {job.employmentType && (
                <span className="text-xs text-muted-foreground">{job.employmentType}</span>
              )}
            </div>
            <h3 className="font-semibold text-sm leading-snug group-hover:text-primary transition-colors line-clamp-2">
              {job.jobTitle}
            </h3>
            <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground flex-wrap">
              <span className="flex items-center gap-1">
                <Building2 className="h-3 w-3 shrink-0" />
                {job.companyName}
              </span>
              {job.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3 w-3 shrink-0" />
                  {job.location}
                </span>
              )}
              {job.datePosted && (
                <span className="flex items-center gap-1">
                  <CalendarDays className="h-3 w-3 shrink-0" />
                  {formatDate(job.datePosted)}
                </span>
              )}
            </div>
          </div>
          <button
            className="shrink-0 p-1.5 rounded-md hover:bg-accent transition-colors"
            onClick={(e) => { e.stopPropagation(); onBookmarkToggle(job); }}
            title={job.isBookmarked ? "Remove bookmark" : "Save job"}
          >
            {job.isBookmarked
              ? <BookmarkCheck className="h-4 w-4 text-primary" />
              : <Bookmark className="h-4 w-4 text-muted-foreground" />}
          </button>
        </div>
      </CardContent>
    </Card>
  );
}

function JobDetailDialog({ job, onClose, onBookmarkToggle }: {
  job: Job | null;
  onClose: () => void;
  onBookmarkToggle: (job: Job) => void;
}) {
  if (!job) return null;
  return (
    <Dialog open={!!job} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader className="pb-0">
          <div className="flex items-start gap-3 flex-wrap">
            <div className="flex gap-2 flex-wrap">
              {sourceBadge(job.source)}
              {remoteStatusBadge(job.remoteStatus)}
              {job.employmentType && <Badge variant="secondary" className="text-xs">{job.employmentType}</Badge>}
            </div>
          </div>
          <DialogTitle className="text-xl leading-snug mt-2">{job.jobTitle}</DialogTitle>
          <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap mt-1">
            <span className="flex items-center gap-1.5"><Building2 className="h-4 w-4" />{job.companyName}</span>
            {job.location && <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" />{job.location}</span>}
            {job.datePosted && <span className="flex items-center gap-1.5"><CalendarDays className="h-4 w-4" />{formatDate(job.datePosted)}</span>}
          </div>
        </DialogHeader>

        <div className="flex gap-3 mt-4 pt-4 border-t shrink-0 flex-wrap">
          <Button asChild className="flex-1">
            <a href={job.applyUrl} target="_blank" rel="noreferrer">
              <ExternalLink className="mr-2 h-4 w-4" /> Apply Now
            </a>
          </Button>
          <Button asChild variant="secondary" className="gap-2">
            <a href={`/ai-assistant/${job.id}`}>
              <Sparkles className="h-4 w-4" /> AI Assistant
            </a>
          </Button>
          <Button
            variant="outline"
            onClick={() => onBookmarkToggle(job)}
            className="gap-2"
          >
            {job.isBookmarked
              ? <><BookmarkCheck className="h-4 w-4 text-primary" /> Saved</>
              : <><Bookmark className="h-4 w-4" /> Save</>}
          </Button>
        </div>

        {job.description ? (
          <div className="flex-1 overflow-y-auto mt-4 pt-4 border-t">
            <div
              className="prose prose-sm dark:prose-invert max-w-none text-sm leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mb-1 [&_p]:mb-3 [&_strong]:font-semibold [&_h3]:font-semibold [&_h3]:mt-4 [&_h3]:mb-2"
              dangerouslySetInnerHTML={{ __html: job.description }}
            />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground mt-4">No description available.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function Jobs() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");
  const [company, setCompany] = useState("");
  const [remoteFilter, setRemoteFilter] = useState<RemoteFilter>("all");
  const [sourceFilter, setSourceFilter] = useState<"" | "greenhouse" | "lever" | "workday">("");
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<ViewMode>("all");
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState<"dateCollected" | "matchScore">("dateCollected");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const limit = 20;

  const jobsQuery = useGetJobs(
    {
      keyword: keyword || undefined,
      location: location || undefined,
      company: company || undefined,
      remoteStatus: remoteFilter !== "all" ? remoteFilter : undefined,
      source: sourceFilter || undefined,
      page,
      limit,
      sortBy,
      sortDir,
    },
    { query: { queryKey: ["jobs", keyword, location, company, remoteFilter, sourceFilter, page, sortBy, sortDir] } }
  );

  const bookmarksQuery = useGetBookmarkedJobs({
    query: { queryKey: getGetBookmarkedJobsQueryKey(), enabled: viewMode === "bookmarks" },
  });

  const bookmarkMutation = useBookmarkJob();
  const removeMutation = useRemoveBookmark();
  const fetchMutation = useFetchJobs();

  const handleFetch = () => {
    setIsFetching(true);
    fetchMutation.mutate(undefined, {
      onSuccess: (result) => {
        queryClient.invalidateQueries({ queryKey: ["jobs"] });
        toast({
          title: "Jobs refreshed",
          description: `Fetched ${result.fetched} jobs from Greenhouse & Lever.`,
        });
        setIsFetching(false);
      },
      onError: () => {
        toast({ variant: "destructive", title: "Fetch failed", description: "Could not load jobs. Try again." });
        setIsFetching(false);
      },
    });
  };

  const handleBookmarkToggle = useCallback((job: Job) => {
    if (job.isBookmarked) {
      removeMutation.mutate({ id: job.id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["jobs"] });
          queryClient.invalidateQueries({ queryKey: getGetBookmarkedJobsQueryKey() });
          if (selectedJob?.id === job.id) setSelectedJob({ ...job, isBookmarked: false });
        },
      });
    } else {
      bookmarkMutation.mutate({ id: job.id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["jobs"] });
          queryClient.invalidateQueries({ queryKey: getGetBookmarkedJobsQueryKey() });
          if (selectedJob?.id === job.id) setSelectedJob({ ...job, isBookmarked: true });
        },
      });
    }
  }, [bookmarkMutation, removeMutation, queryClient, selectedJob]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    queryClient.invalidateQueries({ queryKey: ["jobs"] });
  };

  const clearFilters = () => {
    setKeyword(""); setLocation(""); setCompany("");
    setRemoteFilter("all"); setSourceFilter(""); setPage(1);
  };

  const hasFilters = keyword || location || company || remoteFilter !== "all" || sourceFilter;

  const displayJobs = viewMode === "bookmarks"
    ? (bookmarksQuery.data?.jobs ?? [])
    : (jobsQuery.data?.jobs ?? []);

  const isLoading = viewMode === "bookmarks" ? bookmarksQuery.isLoading : jobsQuery.isLoading;
  const total = viewMode === "all" ? (jobsQuery.data?.total ?? 0) : displayJobs.length;
  const hasMore = viewMode === "all" ? (jobsQuery.data?.hasMore ?? false) : false;

  return (
    <AppLayout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
              <Briefcase className="h-8 w-8 text-primary" />
              Job Discovery
            </h1>
            <p className="text-muted-foreground mt-1">
              Browse jobs from Greenhouse and Lever — {total > 0 ? `${total} listings found` : "no jobs yet"}
            </p>
          </div>
          <Button onClick={handleFetch} disabled={isFetching} variant="outline" className="gap-2 shrink-0">
            {isFetching
              ? <><Loader2 className="h-4 w-4 animate-spin" /> Fetching…</>
              : <><RefreshCw className="h-4 w-4" /> Refresh Jobs</>}
          </Button>
        </div>

        {/* View Toggle + Sort */}
        <div className="flex items-center gap-2 border-b pb-3 flex-wrap">
          <button
            onClick={() => setViewMode("all")}
            className={`text-sm font-medium px-3 py-1.5 rounded-md transition-colors ${viewMode === "all" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-accent"}`}
          >
            All Jobs {total > 0 && viewMode === "all" && <span className="ml-1 text-xs opacity-70">({total})</span>}
          </button>
          <button
            onClick={() => setViewMode("bookmarks")}
            className={`text-sm font-medium px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5 ${viewMode === "bookmarks" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-accent"}`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            Saved {viewMode === "bookmarks" && displayJobs.length > 0 && <span className="text-xs opacity-70">({displayJobs.length})</span>}
          </button>
          {viewMode === "all" && (
            <div className="ml-auto">
              <select
                value={`${sortBy}-${sortDir}`}
                onChange={(e) => {
                  const [by, dir] = e.target.value.split("-") as ["dateCollected" | "matchScore", "asc" | "desc"];
                  setSortBy(by);
                  setSortDir(dir);
                  setPage(1);
                }}
                className="text-xs border rounded-md px-2.5 py-1.5 bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="dateCollected-desc">Newest First</option>
                <option value="dateCollected-asc">Oldest First</option>
                <option value="matchScore-desc">Best Match First</option>
                <option value="matchScore-asc">Lowest Match First</option>
              </select>
            </div>
          )}
        </div>

        {/* Search + Filters (only for All Jobs view) */}
        {viewMode === "all" && (
          <div className="space-y-3">
            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="Search job title, company, keywords…"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
              </div>
              <Button type="submit" variant="secondary">Search</Button>
              <Button type="button" variant="outline" onClick={() => setShowFilters(f => !f)} className="gap-2">
                <Filter className="h-4 w-4" />
                Filters
                {hasFilters && <span className="h-2 w-2 rounded-full bg-primary" />}
              </Button>
            </form>

            {showFilters && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 border rounded-lg bg-muted/30">
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Location</label>
                  <Input
                    placeholder="e.g. San Francisco"
                    value={location}
                    onChange={(e) => { setLocation(e.target.value); setPage(1); }}
                    className="h-8 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Company</label>
                  <Input
                    placeholder="e.g. Stripe"
                    value={company}
                    onChange={(e) => { setCompany(e.target.value); setPage(1); }}
                    className="h-8 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Work Type</label>
                  <div className="flex gap-1 flex-wrap">
                    {(["all", "remote", "hybrid", "onsite"] as RemoteFilter[]).map((r) => (
                      <button
                        key={r}
                        onClick={() => { setRemoteFilter(r); setPage(1); }}
                        className={`px-2 py-0.5 rounded text-xs transition-colors capitalize ${remoteFilter === r ? "bg-primary text-primary-foreground" : "bg-background border hover:bg-accent"}`}
                      >
                        {r === "all" ? "Any" : r}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Source</label>
                  <div className="flex gap-1 flex-wrap">
                    {([
                      { value: "", label: "Any" },
                      { value: "greenhouse", label: "Greenhouse" },
                      { value: "lever", label: "Lever" },
                      { value: "workday", label: "Workday" },
                    ] as const).map(({ value, label }) => (
                      <button
                        key={value}
                        onClick={() => { setSourceFilter(value as "" | "greenhouse" | "lever" | "workday"); setPage(1); }}
                        className={`px-2 py-0.5 rounded text-xs transition-colors ${sourceFilter === value ? "bg-primary text-primary-foreground" : "bg-background border hover:bg-accent"}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                {hasFilters && (
                  <div className="col-span-2 md:col-span-4">
                    <button onClick={clearFilters} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
                      <X className="h-3 w-3" /> Clear all filters
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && displayJobs.length === 0 && (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <Briefcase className="h-12 w-12 text-muted-foreground/50 mb-4" />
              {viewMode === "bookmarks" ? (
                <>
                  <h3 className="font-semibold text-lg mb-2">No saved jobs yet</h3>
                  <p className="text-muted-foreground mb-6 max-w-sm">
                    Browse jobs and click the bookmark icon to save ones you're interested in.
                  </p>
                  <Button variant="outline" onClick={() => setViewMode("all")}>Browse Jobs</Button>
                </>
              ) : (
                <>
                  <h3 className="font-semibold text-lg mb-2">No jobs found</h3>
                  <p className="text-muted-foreground mb-6 max-w-sm">
                    {hasFilters
                      ? "Try adjusting your filters, or load a fresh batch of jobs."
                      : "Click Refresh Jobs to load listings from Greenhouse and Lever."}
                  </p>
                  <div className="flex gap-3">
                    {hasFilters && <Button variant="outline" onClick={clearFilters}>Clear filters</Button>}
                    <Button onClick={handleFetch} disabled={isFetching}>
                      {isFetching ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Loading…</> : "Load Jobs"}
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {/* Job cards grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <Card key={i}><CardContent className="p-4">
                <Skeleton className="h-4 w-20 mb-2" />
                <Skeleton className="h-5 w-3/4 mb-2" />
                <Skeleton className="h-4 w-1/2" />
              </CardContent></Card>
            ))}
          </div>
        ) : displayJobs.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {displayJobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  onSelect={setSelectedJob}
                  onBookmarkToggle={handleBookmarkToggle}
                />
              ))}
            </div>

            {/* Pagination */}
            {viewMode === "all" && (jobsQuery.data?.total ?? 0) > limit && (
              <div className="flex items-center justify-between pt-4 border-t">
                <p className="text-sm text-muted-foreground">
                  Showing {(page - 1) * limit + 1}–{Math.min(page * limit, jobsQuery.data?.total ?? 0)} of {jobsQuery.data?.total} jobs
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === 1}
                    onClick={() => setPage(p => p - 1)}
                    className="gap-1"
                  >
                    <ChevronLeft className="h-4 w-4" /> Prev
                  </Button>
                  <span className="text-sm text-muted-foreground px-2">Page {page}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!hasMore}
                    onClick={() => setPage(p => p + 1)}
                    className="gap-1"
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : null}
      </div>

      {/* Job Detail Dialog */}
      <JobDetailDialog
        job={selectedJob}
        onClose={() => setSelectedJob(null)}
        onBookmarkToggle={handleBookmarkToggle}
      />
    </AppLayout>
  );
}
