import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Search,
  Plus,
  Trash2,
  Play,
  MapPin,
  Briefcase,
  Calendar,
  DollarSign,
} from "lucide-react";

interface SavedSearch {
  id: number;
  name: string;
  keywords?: string;
  locations: string[];
  sources: string[];
  employmentTypes: string[];
  experienceLevels: string[];
  remoteOnly: boolean;
  salaryMin?: number;
  salaryMax?: number;
  skills: string[];
  lastRunAt?: string;
  createdAt: string;
}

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

function SearchCard({
  search,
  onRun,
  onDelete,
}: {
  search: SavedSearch;
  onRun: (id: number) => void;
  onDelete: (id: number) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg">{search.name}</CardTitle>
            {search.keywords && (
              <CardDescription className="flex items-center gap-2 mt-1">
                <Search className="h-4 w-4" />
                {search.keywords}
              </CardDescription>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => onRun(search.id)}>
              <Play className="h-4 w-4 mr-1" />
              Run
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onDelete(search.id)}>
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {search.locations.map((loc, i) => (
            <Badge key={i} variant="secondary" className="gap-1">
              <MapPin className="h-3 w-3" />
              {loc}
            </Badge>
          ))}
          {search.remoteOnly && (
            <Badge variant="outline" className="text-blue-500 border-blue-500">
              Remote Only
            </Badge>
          )}
        </div>

        {search.sources.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {search.sources.map((s, i) => (
              <Badge key={i} variant="secondary" className="text-xs">
                {SOURCE_LABELS[s] || s}
              </Badge>
            ))}
          </div>
        )}

        {search.skills.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {search.skills.map((skill, i) => (
              <Badge key={i} variant="outline" className="text-xs">
                {skill}
              </Badge>
            ))}
          </div>
        )}

        {(search.salaryMin || search.salaryMax) && (
          <div className="flex items-center gap-2 text-sm">
            <DollarSign className="h-4 w-4 text-green-500" />
            <span>
              {search.salaryMin?.toLocaleString() || "Any"} -{" "}
              {search.salaryMax?.toLocaleString() || "Any"}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            <span>Created {new Date(search.createdAt).toLocaleDateString()}</span>
          </div>
          {search.lastRunAt && (
            <span>Last run: {new Date(search.lastRunAt).toLocaleDateString()}</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function CreateSearchDialog({ onCreate }: { onCreate: (data: Partial<SavedSearch>) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [keywords, setKeywords] = useState("");
  const [locations, setLocations] = useState("");
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [skills, setSkills] = useState("");

  const handleSubmit = () => {
    onCreate({
      name,
      keywords: keywords || undefined,
      locations: locations.split(",").map((l) => l.trim()).filter(Boolean),
      remoteOnly,
      skills: skills.split(",").map((s) => s.trim()).filter(Boolean),
    });
    setOpen(false);
    setName("");
    setKeywords("");
    setLocations("");
    setRemoteOnly(false);
    setSkills("");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Save Search
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Save Search</DialogTitle>
          <DialogDescription>Create a saved search to get notified of new matching jobs.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="name">Search Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., React Developer Remote"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="keywords">Keywords</Label>
            <Input
              id="keywords"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="e.g., React, TypeScript, Frontend"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="locations">Locations (comma-separated)</Label>
            <Input
              id="locations"
              value={locations}
              onChange={(e) => setLocations(e.target.value)}
              placeholder="e.g., Remote, San Francisco, Bangalore"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="skills">Skills (comma-separated)</Label>
            <Input
              id="skills"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              placeholder="e.g., React, Node.js, Python"
            />
          </div>
          <div className="flex items-center gap-2">
            <Switch id="remote" checked={remoteOnly} onCheckedChange={setRemoteOnly} />
            <Label htmlFor="remote">Remote Only</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!name}>
            Save Search
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function SavedSearchesPage() {
  const { toast } = useToast();
  const [searches, setSearches] = useState<SavedSearch[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSearches = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/jobs/saved-searches", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to load");
      const data = await res.json();
      setSearches(data.searches);
    } catch {
      toast({ title: "Error", description: "Failed to load saved searches", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSearches();
  }, []);

  const handleCreate = async (data: Partial<SavedSearch>) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/jobs/saved-searches", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed");
      toast({ title: "Success", description: "Search saved successfully" });
      loadSearches();
    } catch {
      toast({ title: "Error", description: "Failed to save search", variant: "destructive" });
    }
  };

  const handleRun = async (id: number) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/jobs/saved-searches/${id}/run`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      toast({ title: "Search Complete", description: `Found ${data.total} matching jobs` });
      loadSearches();
    } catch {
      toast({ title: "Error", description: "Failed to run search", variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const token = localStorage.getItem("token");
      await fetch(`/api/jobs/saved-searches/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      toast({ title: "Deleted", description: "Search removed" });
      loadSearches();
    } catch {
      toast({ title: "Error", description: "Failed to delete", variant: "destructive" });
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto py-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-3/4" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-24 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Saved Searches</h1>
          <p className="text-muted-foreground">
            Save your favorite search criteria and get notified of new matches
          </p>
        </div>
        <CreateSearchDialog onCreate={handleCreate} />
      </div>

      {searches.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <Search className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No saved searches yet</h3>
            <p className="text-muted-foreground mt-2">
              Save search criteria to quickly find matching jobs
            </p>
            <CreateSearchDialog onCreate={handleCreate} />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {searches.map((search) => (
            <SearchCard
              key={search.id}
              search={search}
              onRun={handleRun}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
