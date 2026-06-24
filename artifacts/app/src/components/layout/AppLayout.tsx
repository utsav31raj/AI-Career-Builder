import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { LayoutDashboard, User as UserIcon, FileText, ChartBar as BarChart2, Briefcase, Target, LogOut, FolderKanban, ChartPie as PieChart, Sparkles, Bookmark, Search } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { logout, user } = useAuth();
  const [location] = useLocation();

  return (
    <div className="min-h-screen flex bg-background">
      <aside className="w-64 border-r bg-sidebar flex flex-col hidden md:flex">
        <div className="p-6">
          <h1 className="text-xl font-semibold text-sidebar-foreground">Career Hub</h1>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          <Link
            href="/dashboard"
            className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${location === "/dashboard" ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" : "text-sidebar-foreground hover:bg-sidebar-accent/50"}`}
            data-testid="nav-dashboard"
          >
            <LayoutDashboard size={20} />
            Dashboard
          </Link>
          <Link
            href="/profile"
            className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${location === "/profile" ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" : "text-sidebar-foreground hover:bg-sidebar-accent/50"}`}
            data-testid="nav-profile"
          >
            <UserIcon size={20} />
            Profile
          </Link>
          <Link
            href="/resume"
            className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${location === "/resume" ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" : "text-sidebar-foreground hover:bg-sidebar-accent/50"}`}
            data-testid="nav-resume"
          >
            <FileText size={20} />
            Resume
          </Link>
          <Link
            href="/analysis"
            className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${location === "/analysis" ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" : "text-sidebar-foreground hover:bg-sidebar-accent/50"}`}
            data-testid="nav-analysis"
          >
            <BarChart2 size={20} />
            Analysis
          </Link>
          <Link
            href="/jobs"
            className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${location.startsWith("/jobs") && !location.startsWith("/job-feed") ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" : "text-sidebar-foreground hover:bg-sidebar-accent/50"}`}
            data-testid="nav-jobs"
          >
            <Briefcase size={20} />
            Jobs
          </Link>
          <Link
            href="/job-feed"
            className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${location === "/job-feed" ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" : "text-sidebar-foreground hover:bg-sidebar-accent/50"}`}
            data-testid="nav-job-feed"
          >
            <Sparkles size={20} />
            Job Feed
          </Link>
          <Link
            href="/saved-searches"
            className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${location === "/saved-searches" ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" : "text-sidebar-foreground hover:bg-sidebar-accent/50"}`}
            data-testid="nav-saved-searches"
          >
            <Search size={20} />
            Saved Searches
          </Link>
          <Link
            href="/matches"
            className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${location.startsWith("/matches") ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" : "text-sidebar-foreground hover:bg-sidebar-accent/50"}`}
            data-testid="nav-matches"
          >
            <Target size={20} />
            Match Score
          </Link>
          <Link
            href="/applications"
            className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${location.startsWith("/applications") ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" : "text-sidebar-foreground hover:bg-sidebar-accent/50"}`}
            data-testid="nav-applications"
          >
            <FolderKanban size={20} />
            Applications
          </Link>
          <Link
            href="/analytics"
            className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${location === "/analytics" ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" : "text-sidebar-foreground hover:bg-sidebar-accent/50"}`}
            data-testid="nav-analytics"
          >
            <PieChart size={20} />
            Analytics
          </Link>
        </nav>

        <div className="p-4 border-t border-sidebar-border">
          <div className="mb-4 px-3">
            <p className="text-sm font-medium truncate">{user?.name}</p>
            <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
          </div>
          <Button
            variant="outline"
            className="w-full justify-start text-muted-foreground"
            onClick={logout}
            data-testid="button-logout"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0">
        <div className="flex-1 p-6 lg:p-8 max-w-5xl mx-auto w-full">
          {children}
        </div>
      </main>
    </div>
  );
}
