import { useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetApplications,
  useGetApplicationStats,
  useCreateApplication,
  useUpdateApplication,
  useDeleteApplication,
  getGetApplicationsQueryKey,
  getGetApplicationStatsQueryKey,
} from "@workspace/api-client-react";
import type { JobApplication, ApplicationStats, ApplicationInputSource, ApplicationInputStatus } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { Briefcase, Plus, Search, Building2, MapPin, Calendar, MoveVertical as MoreVertical, Pencil, Trash2, ExternalLink, ListFilter as Filter, X, ChevronLeft, ChevronRight, Clock, TrendingUp, CircleCheck as CheckCircle, Circle as XCircle, CircleAlert as AlertCircle, FileText, Loader as Loader2 } from "lucide-react";

type StatusFilter = "all" | JobApplication["status"];
type SortBy = "newest" | "oldest" | "priority";

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  saved: { label: "Saved", color: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300", icon: <FileText className="h-3 w-3" /> },
  applied: { label: "Applied", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400", icon: <CheckCircle className="h-3 w-3" /> },
  assessment_scheduled: { label: "Assessment", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400", icon: <Clock className="h-3 w-3" /> },
  interview_scheduled: { label: "Interview", color: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400", icon: <Calendar className="h-3 w-3" /> },
  hr_round: { label: "HR Round", color: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400", icon: <TrendingUp className="h-3 w-3" /> },
  technical_round: { label: "Tech Round", color: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400", icon: <TrendingUp className="h-3 w-3" /> },
  offer_received: { label: "Offer", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400", icon: <CheckCircle className="h-3 w-3" /> },
  rejected: { label: "Rejected", color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400", icon: <XCircle className="h-3 w-3" /> },
  withdrawn: { label: "Withdrawn", color: "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400", icon: <AlertCircle className="h-3 w-3" /> },
};

const SOURCE_LABELS: Record<string, string> = {
  linkedin: "LinkedIn",
  internshala: "Internshala",
  company_website: "Company Website",
  referral: "Referral",
  job_board: "Job Board",
  other: "Other",
};

function statusBadge(status: string) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.saved;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
      {config.icon}
      {config.label}
    </span>
  );
}

function formatDate(d: string | null | undefined): string {
  if (!d) return "";
  const date = new Date(d);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function ApplicationCard({
  application,
  onSelect,
  onEdit,
  onDelete,
}: {
  application: JobApplication;
  onSelect: (app: JobApplication) => void;
  onEdit: (app: JobApplication) => void;
  onDelete: (app: JobApplication) => void;
}) {
  return (
    <Card
      className="hover:shadow-md transition-shadow cursor-pointer group"
      onClick={() => onSelect(application)}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              {statusBadge(application.status)}
              <Badge variant="outline" className="text-xs shrink-0">
                {SOURCE_LABELS[application.source] ?? application.source}
              </Badge>
            </div>
            <h3 className="font-semibold text-sm leading-snug group-hover:text-primary transition-colors line-clamp-2">
              {application.jobTitle}
            </h3>
            <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground flex-wrap">
              <span className="flex items-center gap-1">
                <Building2 className="h-3 w-3 shrink-0" />
                {application.companyName}
              </span>
              {application.jobLocation && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3 w-3 shrink-0" />
                  {application.jobLocation}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3 shrink-0" />
                {formatDate(application.applicationDate)}
              </span>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <button className="shrink-0 p-1.5 rounded-md hover:bg-accent transition-colors">
                <MoreVertical className="h-4 w-4 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onEdit(application); }}>
                <Pencil className="h-4 w-4 mr-2" /> Edit
              </DropdownMenuItem>
              {application.jobUrl && (
                <DropdownMenuItem asChild>
                  <a href={application.jobUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
                    <ExternalLink className="h-4 w-4 mr-2" /> View Job
                  </a>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={(e) => { e.stopPropagation(); onDelete(application); }}
              >
                <Trash2 className="h-4 w-4 mr-2" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  );
}

function ApplicationFormDialog({
  application,
  onClose,
  onSave,
}: {
  application: JobApplication | null;
  onClose: () => void;
  onSave: () => void;
}) {
  const { toast } = useToast();
  const createMutation = useCreateApplication();
  const updateMutation = useUpdateApplication();

  const isEditing = !!application;
  const [companyName, setCompanyName] = useState(application?.companyName ?? "");
  const [jobTitle, setJobTitle] = useState(application?.jobTitle ?? "");
  const [jobLocation, setJobLocation] = useState(application?.jobLocation ?? "");
  const [jobUrl, setJobUrl] = useState(application?.jobUrl ?? "");
  const [source, setSource] = useState<ApplicationInputSource>((application?.source as ApplicationInputSource) ?? "other");
  const [status, setStatus] = useState<ApplicationInputStatus>((application?.status as ApplicationInputStatus) ?? "saved");
  const [personalNotes, setPersonalNotes] = useState(application?.personalNotes ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName || !jobTitle) {
      toast({ variant: "destructive", title: "Required fields missing", description: "Company name and job title are required." });
      return;
    }

    setIsSubmitting(true);
    const data = {
      companyName,
      jobTitle,
      jobLocation: jobLocation || undefined,
      jobUrl: jobUrl || undefined,
      source,
      status,
      personalNotes: personalNotes || undefined,
    };

    try {
      if (isEditing && application) {
        await updateMutation.mutateAsync({ id: application.id, data });
        toast({ title: "Application updated" });
      } else {
        await createMutation.mutateAsync({ data });
        toast({ title: "Application created" });
      }
      onSave();
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Could not save application." });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Application" : "Add Application"}</DialogTitle>
          <DialogDescription>
            {isEditing ? "Update the details of your job application." : "Track a new job application."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Company Name *</label>
              <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="e.g. Google" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Job Title *</label>
              <Input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="e.g. Software Engineer" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Location</label>
              <Input value={jobLocation} onChange={(e) => setJobLocation(e.target.value)} placeholder="e.g. San Francisco, CA" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Job URL</label>
              <Input value={jobUrl} onChange={(e) => setJobUrl(e.target.value)} placeholder="https://..." type="url" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Source</label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as ApplicationInputSource)}
                className="w-full border rounded-md px-3 py-2 text-sm bg-background"
              >
                {Object.entries(SOURCE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ApplicationInputStatus)}
                className="w-full border rounded-md px-3 py-2 text-sm bg-background"
              >
                {Object.entries(STATUS_CONFIG).map(([value, { label }]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Notes</label>
            <textarea
              value={personalNotes}
              onChange={(e) => setPersonalNotes(e.target.value)}
              placeholder="Any personal notes about this application..."
              className="w-full min-h-24 border rounded-md px-3 py-2 text-sm bg-background resize-none"
            />
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {isEditing ? "Save Changes" : "Add Application"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteConfirmDialog({
  application,
  onClose,
  onConfirm,
}: {
  application: JobApplication | null;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const [isDeleting, setIsDeleting] = useState(false);
  const deleteMutation = useDeleteApplication();

  const handleDelete = async () => {
    if (!application) return;
    setIsDeleting(true);
    try {
      await deleteMutation.mutateAsync({ id: application.id });
      onConfirm();
    } catch {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog open={!!application} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Delete Application</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete the application for <strong>{application?.jobTitle}</strong> at <strong>{application?.companyName}</strong>? This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <div className="flex gap-3 justify-end pt-4">
          <Button variant="outline" onClick={onClose} disabled={isDeleting}>Cancel</Button>
          <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
            {isDeleting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Delete
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function StatCard({ label, value, icon, color }: { label: string; value: number; icon: React.ReactNode; color: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
          </div>
          <div className={`p-2 rounded-lg ${color}`}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Applications() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [companyFilter, setCompanyFilter] = useState("");
  const [sortBy, setSortBy] = useState<SortBy>("newest");
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const limit = 20;

  const [selectedApplication, setSelectedApplication] = useState<JobApplication | null>(null);
  const [editingApplication, setEditingApplication] = useState<JobApplication | null>(null);
  const [deletingApplication, setDeletingApplication] = useState<JobApplication | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const statsQuery = useGetApplicationStats({
    query: { queryKey: getGetApplicationStatsQueryKey() },
  });

  const applicationsQuery = useGetApplications(
    {
      search: search || undefined,
      status: statusFilter !== "all" ? statusFilter : undefined,
      company: companyFilter || undefined,
      sortBy,
      page,
      limit,
    },
    { query: { queryKey: ["applications", search, statusFilter, companyFilter, sortBy, page] } }
  );

  const stats = statsQuery.data as ApplicationStats | undefined;
  const applications = applicationsQuery.data?.applications ?? [];
  const isLoading = applicationsQuery.isLoading;

  const refreshData = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: getGetApplicationsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetApplicationStatsQueryKey() });
  }, [queryClient]);

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setCompanyFilter("");
    setPage(1);
  };

  const hasFilters = search || statusFilter !== "all" || companyFilter;

  return (
    <AppLayout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
              <Briefcase className="h-8 w-8 text-primary" />
              Applications
            </h1>
            <p className="text-muted-foreground mt-1">
              Track and manage your job applications
            </p>
          </div>
          <Button onClick={() => setShowCreateForm(true)} className="gap-2 shrink-0">
            <Plus className="h-4 w-4" /> Add Application
          </Button>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            <StatCard label="Total" value={stats.total} icon={<FileText className="h-4 w-4" />} color="bg-gray-100 dark:bg-gray-800" />
            <StatCard label="Applied" value={stats.applied} icon={<CheckCircle className="h-4 w-4" />} color="bg-blue-100 dark:bg-blue-900/30" />
            <StatCard label="Interviews" value={stats.interviewScheduled + stats.hrRound + stats.technicalRound} icon={<Calendar className="h-4 w-4" />} color="bg-purple-100 dark:bg-purple-900/30" />
            <StatCard label="Assessments" value={stats.assessmentScheduled} icon={<Clock className="h-4 w-4" />} color="bg-amber-100 dark:bg-amber-900/30" />
            <StatCard label="Offers" value={stats.offerReceived} icon={<TrendingUp className="h-4 w-4" />} color="bg-green-100 dark:bg-green-900/30" />
            <StatCard label="Rejections" value={stats.rejected} icon={<XCircle className="h-4 w-4" />} color="bg-red-100 dark:bg-red-900/30" />
          </div>
        )}

        {/* Search + Filters */}
        <div className="space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Search by company or job title..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </div>
            <Button variant="outline" onClick={() => setShowFilters((f) => !f)} className="gap-2">
              <Filter className="h-4 w-4" />
              Filters
              {hasFilters && <span className="h-2 w-2 rounded-full bg-primary" />}
            </Button>
            <select
              value={sortBy}
              onChange={(e) => { setSortBy(e.target.value as SortBy); setPage(1); }}
              className="border rounded-md px-3 py-2 text-sm bg-background"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="priority">Priority</option>
            </select>
          </div>

          {showFilters && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 border rounded-lg bg-muted/30">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => { setStatusFilter(e.target.value as StatusFilter); setPage(1); }}
                  className="w-full border rounded-md px-3 py-2 text-sm bg-background"
                >
                  <option value="all">All Statuses</option>
                  {Object.entries(STATUS_CONFIG).map(([value, { label }]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Company</label>
                <Input
                  placeholder="Filter by company..."
                  value={companyFilter}
                  onChange={(e) => { setCompanyFilter(e.target.value); setPage(1); }}
                  className="h-9 text-sm"
                />
              </div>
              {hasFilters && (
                <div className="col-span-2 flex items-end">
                  <button onClick={clearFilters} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
                    <X className="h-3 w-3" /> Clear all filters
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Loading skeleton */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <Skeleton className="h-4 w-20 mb-2" />
                  <Skeleton className="h-5 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && applications.length === 0 && (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <Briefcase className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <h3 className="font-semibold text-lg mb-2">No applications yet</h3>
              <p className="text-muted-foreground mb-6 max-w-sm">
                {hasFilters
                  ? "No applications match your filters. Try adjusting them."
                  : "Start tracking your job applications by adding your first one."}
              </p>
              <div className="flex gap-3">
                {hasFilters && <Button variant="outline" onClick={clearFilters}>Clear filters</Button>}
                <Button onClick={() => setShowCreateForm(true)}>
                  <Plus className="mr-2 h-4 w-4" /> Add Application
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Application cards grid */}
        {!isLoading && applications.length > 0 && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {applications.map((app) => (
                <ApplicationCard
                  key={app.id}
                  application={app}
                  onSelect={setSelectedApplication}
                  onEdit={setEditingApplication}
                  onDelete={setDeletingApplication}
                />
              ))}
            </div>

            {/* Pagination */}
            {(applicationsQuery.data?.total ?? 0) > limit && (
              <div className="flex items-center justify-between pt-4 border-t">
                <p className="text-sm text-muted-foreground">
                  Showing {(page - 1) * limit + 1}–{Math.min(page * limit, applicationsQuery.data?.total ?? 0)} of {applicationsQuery.data?.total} applications
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="gap-1"
                  >
                    <ChevronLeft className="h-4 w-4" /> Prev
                  </Button>
                  <span className="text-sm text-muted-foreground px-2">Page {page}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!applicationsQuery.data?.hasMore}
                    onClick={() => setPage((p) => p + 1)}
                    className="gap-1"
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Create/Edit Form Dialog */}
      {(showCreateForm || editingApplication) && (
        <ApplicationFormDialog
          application={editingApplication}
          onClose={() => { setShowCreateForm(false); setEditingApplication(null); }}
          onSave={() => { setShowCreateForm(false); setEditingApplication(null); refreshData(); }}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmDialog
        application={deletingApplication}
        onClose={() => setDeletingApplication(null)}
        onConfirm={() => { setDeletingApplication(null); refreshData(); }}
      />
    </AppLayout>
  );
}
