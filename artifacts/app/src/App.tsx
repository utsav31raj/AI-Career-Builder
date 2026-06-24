import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";

import Login from "@/pages/login";
import Register from "@/pages/register";
import Dashboard from "@/pages/dashboard";
import Profile from "@/pages/profile";
import Resume from "@/pages/resume";
import Analysis from "@/pages/analysis";
import Jobs from "@/pages/jobs";
import JobFeed from "@/pages/job-feed";
import SavedSearches from "@/pages/saved-searches";
import Matches from "@/pages/matches";
import Applications from "@/pages/applications";
import ApplicationDetail from "@/pages/application-detail";
import Analytics from "@/pages/analytics";
import AiAssistant from "@/pages/ai-assistant";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={() => <Login />} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      
      <Route path="/dashboard">
        <ProtectedRoute>
          <Dashboard />
        </ProtectedRoute>
      </Route>
      
      <Route path="/profile">
        <ProtectedRoute>
          <Profile />
        </ProtectedRoute>
      </Route>
      
      <Route path="/resume">
        <ProtectedRoute>
          <Resume />
        </ProtectedRoute>
      </Route>

      <Route path="/analysis">
        <ProtectedRoute>
          <Analysis />
        </ProtectedRoute>
      </Route>

      <Route path="/jobs">
        <ProtectedRoute>
          <Jobs />
        </ProtectedRoute>
      </Route>

      <Route path="/job-feed">
        <ProtectedRoute>
          <JobFeed />
        </ProtectedRoute>
      </Route>

      <Route path="/saved-searches">
        <ProtectedRoute>
          <SavedSearches />
        </ProtectedRoute>
      </Route>

      <Route path="/matches">
        <ProtectedRoute>
          <Matches />
        </ProtectedRoute>
      </Route>

      <Route path="/applications">
        <ProtectedRoute>
          <Applications />
        </ProtectedRoute>
      </Route>

      <Route path="/applications/:id">
        <ProtectedRoute>
          <ApplicationDetail />
        </ProtectedRoute>
      </Route>

      <Route path="/analytics">
        <ProtectedRoute>
          <Analytics />
        </ProtectedRoute>
      </Route>

      <Route path="/ai-assistant/:id">
        <ProtectedRoute>
          <AiAssistant />
        </ProtectedRoute>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
