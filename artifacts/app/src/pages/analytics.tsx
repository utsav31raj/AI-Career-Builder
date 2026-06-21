import { useMemo } from "react";
import {
  useGetApplicationAnalytics,
  getGetApplicationAnalyticsQueryKey,
} from "@workspace/api-client-react";
import type { ApplicationAnalytics } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend,
} from "recharts";
import { ChartBar as BarChart3, TrendingUp, TrendingDown, Target, Percent, Calendar, Briefcase } from "lucide-react";

const COLORS: Record<string, string> = {
  saved: "#6b7280",
  applied: "#3b82f6",
  assessment_scheduled: "#f59e0b",
  interview_scheduled: "#8b5cf6",
  hr_round: "#6366f1",
  technical_round: "#06b6d4",
  offer_received: "#22c55e",
  rejected: "#ef4444",
  withdrawn: "#9ca3af",
};

const STATUS_LABELS: Record<string, string> = {
  saved: "Saved",
  applied: "Applied",
  assessment_scheduled: "Assessment",
  interview_scheduled: "Interview",
  hr_round: "HR Round",
  technical_round: "Tech Round",
  offer_received: "Offer",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

type StatusKey = keyof typeof STATUS_LABELS;

function StatCard({
  title,
  value,
  subtitle,
  icon,
  trend,
  color = "text-primary",
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: "up" | "down" | "neutral";
  color?: string;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
            {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
          </div>
          <div className={`p-2 rounded-lg bg-muted ${color}`}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; name: string; color: string }>; label?: string }) {
  if (!active || !payload) return null;
  return (
    <div className="bg-background border rounded-lg shadow-lg p-3 text-sm">
      <p className="font-medium mb-1">{label}</p>
      {payload.map((entry, index) => (
        <p key={index} style={{ color: entry.color }}>
          {entry.name}: {entry.value}
        </p>
      ))}
    </div>
  );
}

function MonthLabel({ month, year }: { month: number; year: number }) {
  const date = new Date(year, month - 1);
  return date.toLocaleDateString("en-US", { month: "short" });
}

export default function Analytics() {
  const { data: analytics, isLoading, error } = useGetApplicationAnalytics({
    query: { queryKey: getGetApplicationAnalyticsQueryKey() },
  });

  const typedAnalytics = analytics as ApplicationAnalytics | undefined;

  // Transform monthly data for chart
  const monthlyChartData = useMemo(() => {
    if (!typedAnalytics?.applicationsPerMonth) return [];
    return typedAnalytics.applicationsPerMonth.map((m) => ({
      name: `${MonthLabel({ month: m.month, year: m.year })} ${m.year}`,
      month: m.month,
      year: m.year,
      applications: m.count,
    }));
  }, [typedAnalytics?.applicationsPerMonth]);

  // Transform status breakdown for pie chart
  const statusPieData = useMemo(() => {
    if (!typedAnalytics?.statusBreakdown) return [];
    return typedAnalytics.statusBreakdown.map((s) => ({
      name: STATUS_LABELS[s.status as StatusKey] ?? s.status,
      value: s.count,
      color: COLORS[s.status as StatusKey] ?? "#6b7280",
    }));
  }, [typedAnalytics?.statusBreakdown]);

  if (isLoading) {
    return (
      <AppLayout>
        <div className="space-y-5">
          <Skeleton className="h-8 w-40" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </AppLayout>
    );
  }

  if (error || !typedAnalytics) {
    return (
      <AppLayout>
        <div className="text-center py-20">
          <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
          <h2 className="text-xl font-semibold mb-2">Unable to load analytics</h2>
          <p className="text-muted-foreground">Something went wrong while loading your application analytics.</p>
        </div>
      </AppLayout>
    );
  }

  const hasData = typedAnalytics.statusBreakdown.length > 0;

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <BarChart3 className="h-8 w-8 text-primary" />
            Application Analytics
          </h1>
          <p className="text-muted-foreground mt-1">
            Insights into your job application journey
          </p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard
            title="Interview Rate"
            value={`${typedAnalytics.interviewConversionRate.toFixed(1)}%`}
            subtitle="Interviews / Applications"
            icon={<Target className="h-4 w-4" />}
            color="text-purple-600"
          />
          <StatCard
            title="Offer Rate"
            value={`${typedAnalytics.offerRate.toFixed(1)}%`}
            subtitle="Offers / Total Apps"
            icon={<TrendingUp className="h-4 w-4" />}
            color="text-green-600"
          />
          <StatCard
            title="Rejection Rate"
            value={`${typedAnalytics.rejectionRate.toFixed(1)}%`}
            subtitle="Rejections / Total Apps"
            icon={<TrendingDown className="h-4 w-4" />}
            color="text-red-600"
          />
          <StatCard
            title="Success Ratio"
            value={`${typedAnalytics.successRatio.toFixed(1)}%`}
            subtitle="Offers / (Offers + Rejections)"
            icon={<Percent className="h-4 w-4" />}
            color="text-blue-600"
          />
        </div>

        {/* Empty state */}
        {!hasData && (
          <Card className="border-dashed">
            <CardContent className="py-16 text-center">
              <Briefcase className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
              <h3 className="font-semibold text-lg mb-2">No application data yet</h3>
              <p className="text-muted-foreground max-w-sm mx-auto">
                Start tracking your job applications to see analytics and insights about your job search progress.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Charts */}
        {hasData && (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Applications per Month */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Applications Over Time
                </CardTitle>
              </CardHeader>
              <CardContent>
                {monthlyChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={monthlyChartData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11 }}
                        className="text-muted-foreground"
                      />
                      <YAxis tick={{ fontSize: 11 }} className="text-muted-foreground" />
                      <Tooltip content={<CustomTooltip />} />
                      <Line
                        type="monotone"
                        dataKey="applications"
                        stroke="#3b82f6"
                        strokeWidth={2}
                        dot={{ fill: "#3b82f6", strokeWidth: 2, r: 4 }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
                    No data available for the last 12 months
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Status Breakdown Pie Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Target className="h-4 w-4" />
                  Status Distribution
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={statusPieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={2}
                      dataKey="value"
                      label={({ name, percent }) =>
                        `${name} (${(percent * 100).toFixed(0)}%)`
                      }
                      labelLine={false}
                      fontSize={11}
                    >
                      {statusPieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap justify-center gap-4 mt-4">
                  {statusPieData.map((entry) => (
                    <div key={entry.name} className="flex items-center gap-1.5 text-xs">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: entry.color }}
                      />
                      <span>{entry.name}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Status Bar Chart */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <BarChart3 className="h-4 w-4" />
                  Application Status Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={typedAnalytics.statusBreakdown} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis type="number" tick={{ fontSize: 11 }} className="text-muted-foreground" />
                    <YAxis
                      type="category"
                      dataKey="status"
                      tick={{ fontSize: 11 }}
                      className="text-muted-foreground"
                      tickFormatter={(value) => STATUS_LABELS[value] ?? value}
                      width={100}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const data = payload[0].payload;
                        return (
                          <div className="bg-background border rounded-lg shadow-lg p-2 text-sm">
                            <p className="font-medium">{STATUS_LABELS[data.status] ?? data.status}</p>
                            <p className="text-muted-foreground">{data.count} applications</p>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                      {typedAnalytics.statusBreakdown.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[entry.status as StatusKey] ?? "#6b7280"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
