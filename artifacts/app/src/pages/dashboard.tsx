import { useGetDashboardSummary } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, XCircle, FileText, User as UserIcon, Briefcase, MapPin, GraduationCap, Github, Linkedin, Globe } from "lucide-react";
import { Link } from "wouter";

export default function Dashboard() {
  const { data: summary, isLoading, isError } = useGetDashboardSummary();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <Skeleton className="h-4 w-[100px]" />
                <Skeleton className="h-4 w-4" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-[60px]" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-[200px]" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-[80%]" />
            <Skeleton className="h-4 w-[90%]" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isError || !summary) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <p className="text-muted-foreground">Failed to load dashboard summary.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Welcome, {summary.name}</h1>
        <p className="text-muted-foreground mt-2">Here's a quick overview of your professional profile.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className={summary.profileComplete ? "border-primary/20 bg-primary/5" : ""}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Profile Status</CardTitle>
            <UserIcon className={`h-4 w-4 ${summary.profileComplete ? "text-primary" : "text-muted-foreground"}`} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold mb-2">
              {summary.profileComplete ? "Complete" : "Incomplete"}
            </div>
            {!summary.profileComplete && (
              <Link href="/profile">
                <a className="text-xs text-primary hover:underline flex items-center gap-1">
                  Complete your profile <CheckCircle2 className="h-3 w-3" />
                </a>
              </Link>
            )}
          </CardContent>
        </Card>

        <Card className={summary.hasResume ? "border-primary/20 bg-primary/5" : ""}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Resume</CardTitle>
            <FileText className={`h-4 w-4 ${summary.hasResume ? "text-primary" : "text-muted-foreground"}`} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold mb-2">
              {summary.hasResume ? "Uploaded" : "Missing"}
            </div>
            {summary.hasResume ? (
              <p className="text-xs text-muted-foreground truncate" title={summary.resumeFilename || ""}>
                {summary.resumeFilename}
              </p>
            ) : (
              <Link href="/resume">
                <a className="text-xs text-primary hover:underline flex items-center gap-1">
                  Upload resume <FileText className="h-3 w-3" />
                </a>
              </Link>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Skills</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold mb-2">{summary.skillCount}</div>
            <p className="text-xs text-muted-foreground">
              Total skills added
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Profile Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <UserIcon className="h-4 w-4" /> Name
                </p>
                <p className="font-medium">{summary.name}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Globe className="h-4 w-4" /> Email
                </p>
                <p className="font-medium">{summary.email}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <MapPin className="h-4 w-4" /> Location
                </p>
                <p className="font-medium">{summary.location || "Not specified"}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <GraduationCap className="h-4 w-4" /> Graduation Year
                </p>
                <p className="font-medium">{summary.graduationYear || "Not specified"}</p>
              </div>
            </div>

            <div className="pt-4 border-t">
              <h3 className="text-sm font-medium text-muted-foreground mb-3">Links</h3>
              <div className="flex flex-col gap-3">
                {summary.linkedinUrl ? (
                  <a href={summary.linkedinUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-primary hover:underline">
                    <Linkedin className="h-4 w-4" /> {summary.linkedinUrl}
                  </a>
                ) : (
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Linkedin className="h-4 w-4" /> LinkedIn not linked
                  </span>
                )}
                
                {summary.githubUrl ? (
                  <a href={summary.githubUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-primary hover:underline">
                    <Github className="h-4 w-4" /> {summary.githubUrl}
                  </a>
                ) : (
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Github className="h-4 w-4" /> GitHub not linked
                  </span>
                )}

                {summary.portfolioUrl ? (
                  <a href={summary.portfolioUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-primary hover:underline">
                    <Globe className="h-4 w-4" /> {summary.portfolioUrl}
                  </a>
                ) : (
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Globe className="h-4 w-4" /> Portfolio not linked
                  </span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Skills</CardTitle>
          </CardHeader>
          <CardContent>
            {summary.skills && summary.skills.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {summary.skills.map((skill, index) => (
                  <Badge key={index} variant="secondary">{skill}</Badge>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-sm text-muted-foreground mb-4">No skills added yet.</p>
                <Link href="/profile">
                  <a className="text-sm text-primary hover:underline font-medium">Add Skills</a>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
