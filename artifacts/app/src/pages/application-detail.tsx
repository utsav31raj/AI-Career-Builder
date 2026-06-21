import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetApplication,
  useUpdateApplication,
  useDeleteApplication,
  useCreateApplicationNote,
  useUpdateApplicationNote,
  useDeleteApplicationNote,
  useCreateReminder,
  useDismissReminder,
  useDeleteReminder,
  getGetApplicationQueryKey,
  getGetApplicationsQueryKey,
  getGetApplicationStatsQueryKey,
} from "@workspace/api-client-react";
import type { JobApplication, ApplicationNote, ApplicationReminder, NoteInputNoteType, ReminderInputReminderType } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useParams } from "wouter";
import { Building2, MapPin, Calendar, ExternalLink, ArrowLeft, Pencil, Trash2, Plus, Clock, Bell, FileText, MessageSquare, Loader as Loader2, MoveVertical as MoreVertical, CircleCheck as CheckCircle, CreditCard as Edit2, X } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  saved: { label: "Saved", color: "bg-gray-100 text-gray-700" },
  applied: { label: "Applied", color: "bg-blue-100 text-blue-700" },
  assessment_scheduled: { label: "Assessment", color: "bg-amber-100 text-amber-700" },
  interview_scheduled: { label: "Interview", color: "bg-purple-100 text-purple-700" },
  hr_round: { label: "HR Round", color: "bg-indigo-100 text-indigo-700" },
  technical_round: { label: "Tech Round", color: "bg-cyan-100 text-cyan-700" },
  offer_received: { label: "Offer", color: "bg-green-100 text-green-700" },
  rejected: { label: "Rejected", color: "bg-red-100 text-red-700" },
  withdrawn: { label: "Withdrawn", color: "bg-gray-100 text-gray-500" },
};

const SOURCE_LABELS: Record<string, string> = {
  linkedin: "LinkedIn",
  internshala: "Internshala",
  company_website: "Company Website",
  referral: "Referral",
  job_board: "Job Board",
  other: "Other",
};

const NOTE_TYPE_LABELS: Record<string, { label: string; color: string }> = {
  general: { label: "General", color: "bg-gray-100 text-gray-700" },
  interview_feedback: { label: "Interview Feedback", color: "bg-purple-100 text-purple-700" },
  preparation: { label: "Preparation", color: "bg-blue-100 text-blue-700" },
  follow_up: { label: "Follow Up", color: "bg-amber-100 text-amber-700" },
};

const REMINDER_TYPE_LABELS: Record<string, { label: string }> = {
  assessment: { label: "Assessment" },
  interview: { label: "Interview" },
  deadline: { label: "Deadline" },
  follow_up: { label: "Follow Up" },
};

function formatDate(d: string | Date | null | undefined): string {
  if (!d) return "";
  const date = new Date(d);
  return date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

function formatDateTime(d: string | Date | null | undefined): string {
  if (!d) return "";
  const date = new Date(d);
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function NoteCard({
  note,
  onEdit,
  onDelete,
}: {
  note: ApplicationNote;
  onEdit: (note: ApplicationNote) => void;
  onDelete: (note: ApplicationNote) => void;
}) {
  const typeConfig = NOTE_TYPE_LABELS[note.noteType] ?? NOTE_TYPE_LABELS.general;
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${typeConfig.color}`}>
                {typeConfig.label}
              </span>
              <span className="text-xs text-muted-foreground">{formatDateTime(note.createdAt)}</span>
            </div>
            <p className="text-sm whitespace-pre-wrap">{note.content}</p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="shrink-0 p-1.5 rounded-md hover:bg-accent transition-colors">
                <MoreVertical className="h-4 w-4 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onEdit(note)}>
                <Edit2 className="h-4 w-4 mr-2" /> Edit
              </DropdownMenuItem>
              <DropdownMenuItem className="text-destructive" onClick={() => onDelete(note)}>
                <Trash2 className="h-4 w-4 mr-2" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  );
}

function ReminderCard({
  reminder,
  onDismiss,
  onDelete,
}: {
  reminder: ApplicationReminder;
  onDismiss: (reminder: ApplicationReminder) => void;
  onDelete: (reminder: ApplicationReminder) => void;
}) {
  const typeConfig = REMINDER_TYPE_LABELS[reminder.reminderType] ?? REMINDER_TYPE_LABELS.deadline;
  const isPast = new Date(reminder.reminderDate) < new Date();
  return (
    <Card className={reminder.isDismissed ? "opacity-50" : ""}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className={`p-2 rounded-lg ${isPast ? "bg-red-100 dark:bg-red-900/30" : "bg-amber-100 dark:bg-amber-900/30"}`}>
              <Bell className={`h-4 w-4 ${isPast ? "text-red-600" : "text-amber-600"}`} />
            </div>
            <div>
              <p className="font-medium text-sm">{reminder.title}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {typeConfig.label} • {formatDateTime(reminder.reminderDate)}
              </p>
            </div>
          </div>
          {!reminder.isDismissed && (
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" onClick={() => onDismiss(reminder)}>
                <CheckCircle className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="ghost" onClick={() => onDelete(reminder)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function NoteFormDialog({
  note,
  onClose,
  onSave,
  isSubmitting,
}: {
  note: ApplicationNote | null;
  onClose: () => void;
  onSave: (content: string, noteType: NoteInputNoteType) => void;
  isSubmitting: boolean;
}) {
  const [content, setContent] = useState(note?.content ?? "");
  const [noteType, setNoteType] = useState<NoteInputNoteType>((note?.noteType as NoteInputNoteType) ?? "general");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    onSave(content, noteType);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{note ? "Edit Note" : "Add Note"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div>
            <label className="text-sm font-medium mb-1 block">Note Type</label>
            <select
              value={noteType}
              onChange={(e) => setNoteType(e.target.value as NoteInputNoteType)}
              className="w-full border rounded-md px-3 py-2 text-sm bg-background"
            >
              {Object.entries(NOTE_TYPE_LABELS).map(([value, { label }]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Content</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your note..."
              className="w-full min-h-32 border rounded-md px-3 py-2 text-sm bg-background resize-none"
            />
          </div>
          <div className="flex gap-3 justify-end">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting || !content.trim()}>
              {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {note ? "Save" : "Add"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ReminderFormDialog({
  onClose,
  onSave,
  isSubmitting,
}: {
  onClose: () => void;
  onSave: (title: string, reminderDate: string, reminderType: ReminderInputReminderType) => void;
  isSubmitting: boolean;
}) {
  const [title, setTitle] = useState("");
  const [reminderDate, setReminderDate] = useState("");
  const [reminderType, setReminderType] = useState<ReminderInputReminderType>("deadline");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !reminderDate) return;
    onSave(title, reminderDate, reminderType);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Reminder</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div>
            <label className="text-sm font-medium mb-1 block">Title</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Submit coding test"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium mb-1 block">Date & Time</label>
              <Input
                type="datetime-local"
                value={reminderDate}
                onChange={(e) => setReminderDate(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Type</label>
              <select
                value={reminderType}
                onChange={(e) => setReminderType(e.target.value as ReminderInputReminderType)}
                className="w-full border rounded-md px-3 py-2 text-sm bg-background"
              >
                {Object.entries(REMINDER_TYPE_LABELS).map(([value, { label }]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex gap-3 justify-end">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting || !title.trim() || !reminderDate}>
              {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Add Reminder
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function ApplicationDetail() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const params = useParams();
  const applicationId = parseInt(params?.id as string);

  const [editingNote, setEditingNote] = useState<ApplicationNote | null>(null);
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [showReminderForm, setShowReminderForm] = useState(false);
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);
  const [isSubmittingReminder, setIsSubmittingReminder] = useState(false);

  const { data: application, isLoading, error } = useGetApplication(
    applicationId,
    { query: { queryKey: getGetApplicationQueryKey(applicationId) } }
  );

  const createNoteMutation = useCreateApplicationNote();
  const updateNoteMutation = useUpdateApplicationNote();
  const deleteNoteMutation = useDeleteApplicationNote();
  const createReminderMutation = useCreateReminder();
  const dismissReminderMutation = useDismissReminder();
  const deleteReminderMutation = useDeleteReminder();

  const notes = (application as unknown as { notes?: ApplicationNote[] })?.notes ?? [];
  const reminders = (application as unknown as { reminders?: ApplicationReminder[] })?.reminders ?? [];

  const refreshData = () => {
    queryClient.invalidateQueries({ queryKey: getGetApplicationQueryKey(applicationId) });
    queryClient.invalidateQueries({ queryKey: getGetApplicationsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetApplicationStatsQueryKey() });
  };

  const handleCreateNote = async (content: string, noteType: NoteInputNoteType) => {
    setIsSubmittingNote(true);
    try {
      await createNoteMutation.mutateAsync({
        id: applicationId,
        data: { content, noteType },
      });
      toast({ title: "Note added" });
      setShowNoteForm(false);
      refreshData();
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Could not add note." });
    } finally {
      setIsSubmittingNote(false);
    }
  };

  const handleUpdateNote = async (content: string, noteType: string) => {
    if (!editingNote) return;
    setIsSubmittingNote(true);
    try {
      await updateNoteMutation.mutateAsync({
        noteId: editingNote.id,
        data: { content, noteType: noteType as NoteInputNoteType },
      });
      toast({ title: "Note updated" });
      setEditingNote(null);
      refreshData();
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Could not update note." });
    } finally {
      setIsSubmittingNote(false);
    }
  };

  const handleDeleteNote = async (note: ApplicationNote) => {
    try {
      await deleteNoteMutation.mutateAsync({ noteId: note.id });
      toast({ title: "Note deleted" });
      refreshData();
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Could not delete note." });
    }
  };

  const handleCreateReminder = async (title: string, reminderDate: string, reminderType: ReminderInputReminderType) => {
    setIsSubmittingReminder(true);
    try {
      await createReminderMutation.mutateAsync({
        data: { applicationId, title, reminderDate, reminderType },
      });
      toast({ title: "Reminder added" });
      setShowReminderForm(false);
      refreshData();
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Could not add reminder." });
    } finally {
      setIsSubmittingReminder(false);
    }
  };

  const handleDismissReminder = async (reminder: ApplicationReminder) => {
    try {
      await dismissReminderMutation.mutateAsync({ reminderId: reminder.id });
      toast({ title: "Reminder dismissed" });
      refreshData();
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Could not dismiss reminder." });
    }
  };

  const handleDeleteReminder = async (reminder: ApplicationReminder) => {
    try {
      await deleteReminderMutation.mutateAsync({ reminderId: reminder.id });
      toast({ title: "Reminder deleted" });
      refreshData();
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Could not delete reminder." });
    }
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="space-y-5">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </AppLayout>
    );
  }

  if (error || !application) {
    return (
      <AppLayout>
        <div className="text-center py-20">
          <h2 className="text-xl font-semibold mb-2">Application not found</h2>
          <p className="text-muted-foreground mb-4">This application may have been deleted or doesn't exist.</p>
          <Button asChild>
            <a href="/applications"><ArrowLeft className="h-4 w-4 mr-2" /> Back to Applications</a>
          </Button>
        </div>
      </AppLayout>
    );
  }

  const statusConfig = STATUS_CONFIG[application.status] ?? STATUS_CONFIG.saved;

  return (
    <AppLayout>
      <div className="space-y-5">
        {/* Back link */}
        <div>
          <a href="/applications" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors">
            <ArrowLeft className="h-4 w-4" /> Back to Applications
          </a>
        </div>

        {/* Header Card */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${statusConfig.color}`}>
                    {statusConfig.label}
                  </span>
                  <Badge variant="outline">
                    {SOURCE_LABELS[application.source] ?? application.source}
                  </Badge>
                </div>
                <h1 className="text-2xl font-bold mb-2">{application.jobTitle}</h1>
                <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Building2 className="h-4 w-4" />
                    {application.companyName}
                  </span>
                  {application.jobLocation && (
                    <span className="flex items-center gap-1.5">
                      <MapPin className="h-4 w-4" />
                      {application.jobLocation}
                    </span>
                  )}
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4" />
                    Applied {formatDate(application.applicationDate)}
                  </span>
                </div>
                {application.jobUrl && (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <a href={application.jobUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-4 w-4 mr-2" />
                      View Job Posting
                    </a>
                  </Button>
                )}
              </div>
            </div>
            {application.personalNotes && (
              <div className="mt-6 pt-6 border-t">
                <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
                  <FileText className="h-4 w-4" /> Personal Notes
                </h3>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{application.personalNotes}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tabs for Notes and Reminders */}
        <Tabs defaultValue="notes">
          <TabsList>
            <TabsTrigger value="notes" className="gap-2">
              <MessageSquare className="h-4 w-4" />
              Notes ({notes.length})
            </TabsTrigger>
            <TabsTrigger value="reminders" className="gap-2">
              <Bell className="h-4 w-4" />
              Reminders ({reminders.filter((r) => !r.isDismissed).length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="notes" className="mt-4 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold">Notes</h3>
              <Button size="sm" onClick={() => setShowNoteForm(true)}>
                <Plus className="h-4 w-4 mr-2" /> Add Note
              </Button>
            </div>
            {notes.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="py-8 text-center text-muted-foreground">
                  <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No notes yet. Add interview feedback, preparation notes, or general thoughts.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {notes.map((note) => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    onEdit={setEditingNote}
                    onDelete={handleDeleteNote}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="reminders" className="mt-4 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold">Reminders</h3>
              <Button size="sm" onClick={() => setShowReminderForm(true)}>
                <Plus className="h-4 w-4 mr-2" /> Add Reminder
              </Button>
            </div>
            {reminders.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="py-8 text-center text-muted-foreground">
                  <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No reminders set. Add reminders for assessments, interviews, or deadlines.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {reminders.map((reminder) => (
                  <ReminderCard
                    key={reminder.id}
                    reminder={reminder}
                    onDismiss={handleDismissReminder}
                    onDelete={handleDeleteReminder}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Note Form Dialog */}
      {(showNoteForm || editingNote) && (
        <NoteFormDialog
          note={editingNote}
          onClose={() => { setShowNoteForm(false); setEditingNote(null); }}
          onSave={editingNote ? handleUpdateNote : handleCreateNote}
          isSubmitting={isSubmittingNote}
        />
      )}

      {/* Reminder Form Dialog */}
      {showReminderForm && (
        <ReminderFormDialog
          onClose={() => setShowReminderForm(false)}
          onSave={handleCreateReminder}
          isSubmitting={isSubmittingReminder}
        />
      )}
    </AppLayout>
  );
}
