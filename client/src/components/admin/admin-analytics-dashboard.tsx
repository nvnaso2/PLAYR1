import { useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Bot,
  CalendarDays,
  ChartNoAxesCombined,
  Clock3,
  DollarSign,
  MessageSquare,
  Percent,
  Sparkles,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiRequest } from "@/lib/queryClient";
import { StatsCard } from "@/components/stats-card";
import { LeadMagnetAnalyticsSubTab } from "@/components/admin/lead-magnet-analytics";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type MetricOption = {
  label: string;
  value: string;
  icon: ReactNode;
};

type BusinessResponse = {
  users?: { paid?: number };
  revenue?: {
    thisMonth?: number;
    thisYear?: number;
    paidThisMonth?: number;
    paidThisYear?: number;
    monthly?: Array<{
      month: string;
      revenue?: number;
      paidUsers?: number;
      activeSubscriptions?: number;
      activeSubscriptionsAtStart?: number;
      churnedSubscriptions?: number;
    }>;
  };
  ltv?: { averagePaidMonths?: number; estimatedLtv?: number; dataAvailable?: boolean };
  churn?: { churnRate30d?: number | null };
  expenses?: {
    categories?: Array<{ key: string; label: string; amount: number | null; status?: string; note?: string }>;
    monthly?: Array<{ month: string; totalExpenses?: number }>;
  };
  subscriptionMix?: Array<{ interval: string; subscriptions: number }>;
};

type EngagementPeriod = {
  key: "day" | "week" | "month" | "year";
  label: string;
  events: number;
  activeUsers: number;
  estimatedMinutes: number;
  coachPrompts: number;
  coachPromptUsers: number;
  aiRequests: number;
  aiRequestUsers: number;
  aiMessages: number;
  aiMessageUsers: number;
  journalPromptUses: number;
  journalPromptUsers: number;
};

type EngagementOverview = {
  periods: EngagementPeriod[];
  topCoachPrompts: Array<{ prompt: string; selections: number; users: number }>;
  topJournalPrompts: Array<{ promptId: string; question: string; uses: number; users: number }>;
};

type ActivityAnalytics = {
  areas?: Array<{ area: string; events: number; eventShare?: number }>;
  topPages?: Array<{ page: string; views: number; uniqueUsers?: number }>;
};

type RetentionAnalytics = {
  cohort?: {
    maxOffset: number;
    cohorts: Array<{
      cohortWeek: string;
      cohortSize: number;
      retention: Array<{ weekOffset: number; activeUsers: number; pct: number }>;
    }>;
  };
};

const chartColors = {
  orange: "#f97316",
  orangeLight: "#fdba74",
  white: "#f4f4f5",
  zinc: "#71717a",
  red: "#ef4444",
  green: "#22c55e",
  blue: "#38bdf8",
  violet: "#a78bfa",
};

const compactNumber = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const wholeNumber = new Intl.NumberFormat("en-US");
const money = (value: number | null | undefined) =>
  typeof value === "number" && Number.isFinite(value)
    ? `$${value.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
    : "—";
const signedMoney = (value: number | null | undefined) =>
  typeof value === "number" && value < 0 ? `−${money(Math.abs(value))}` : money(value);

async function getJson<T>(path: string): Promise<T> {
  const response = await apiRequest("GET", path);
  return response.json() as Promise<T>;
}

function DashboardMetricCard({
  options,
  index,
  onCycle,
  testId,
}: {
  options: MetricOption[];
  index: number;
  onCycle: () => void;
  testId: string;
}) {
  const current = options[index % options.length];
  const next = options[(index + 1) % options.length];
  return (
    <button
      type="button"
      onClick={onCycle}
      aria-label={`${current.label}: ${current.value}. Click to show ${next.label}.`}
      title={`Click to show ${next.label}`}
      className="min-w-0 rounded-xl text-left transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
      data-testid={testId}
    >
      <StatsCard
        title={current.label}
        value={current.value}
        icon={current.icon}
        testId={`${testId}-card`}
        compact
        iconAccent="white"
        iconBorder="orange"
      />
    </button>
  );
}

function MetricGrid({
  groups,
  indexes,
  onCycle,
  prefix,
}: {
  groups: MetricOption[][];
  indexes: number[];
  onCycle: (index: number) => void;
  prefix: string;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6 sm:gap-3" aria-label="Analytics metrics">
      {groups.map((options, index) => (
        <DashboardMetricCard
          key={`${prefix}-${index}`}
          options={options}
          index={indexes[index] ?? 0}
          onCycle={() => onCycle(index)}
          testId={`analytics-${prefix}-metric-${index + 1}`}
        />
      ))}
    </div>
  );
}

function ChartCard({
  title,
  children,
  testId,
}: {
  title: string;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <section className="min-w-0 border-t border-white/10 py-3 first:border-t-0 first:pt-0" data-testid={testId}>
      <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-white">{title}</h3>
      <div className="min-w-0 bg-gradient-to-r from-orange-400/[0.035] via-white/[0.018] to-transparent px-1 py-1 backdrop-blur-sm sm:px-2">
        {children}
      </div>
    </section>
  );
}

function AnalyticsLoading({ cards = 6 }: { cards?: number }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: cards }, (_, index) => <Skeleton key={index} className="h-[78px] rounded-xl bg-zinc-900" />)}
      </div>
      <Skeleton className="h-[340px] rounded-xl bg-zinc-900" />
    </div>
  );
}

function AnalyticsError({ label, retry }: { label: string; retry: () => void }) {
  return (
    <Card className="border-zinc-800 bg-black">
      <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
        <Activity className="h-6 w-6 text-orange-500" />
        <p className="font-semibold text-white">{label} could not load</p>
        <Button variant="outline" size="sm" onClick={retry} className="border-zinc-700">Retry</Button>
      </CardContent>
    </Card>
  );
}

function EmptyChart({ label }: { label: string }) {
  return <div className="flex h-[250px] items-center justify-center text-center text-sm text-zinc-500">{label}</div>;
}

const firstYearRevenue = [240, 430, 690, 980, 1320, 1680, 2070, 2520, 3010, 3560, 4140, 4780];
const firstYearPaidUsers = [24, 43, 69, 98, 132, 168, 207, 252, 301, 356, 414, 478];
const firstYearSignups = [95, 125, 165, 210, 270, 335, 405, 490, 585, 690, 805, 930];
const firstYearAiCosts = [38, 52, 71, 95, 124, 157, 192, 233, 279, 329, 384, 446];

const FIRST_YEAR_BUSINESS: BusinessResponse = (() => {
  const monthly = firstYearRevenue.map((revenue, index) => {
    const invoices = Math.round(firstYearPaidUsers[index] * 1.12);
    const stripeFees = Number((revenue * 0.029 + invoices * 0.3).toFixed(2));
    const hosting = 95 + index * 18;
    const storage = 12 + index * 6;
    const churnedSubscriptions = Math.max(1, Math.round(firstYearPaidUsers[index] * (0.045 + index * 0.0005)));
    const activeSubscriptionsAtStart = Math.max(1, firstYearPaidUsers[index] - churnedSubscriptions + 2);
    return {
      month: `2026-${String(index + 1).padStart(2, "0")}`,
      revenue,
      invoices,
      paidUsers: firstYearPaidUsers[index],
      activeSubscriptions: firstYearPaidUsers[index],
      activeSubscriptionsAtStart,
      churnedSubscriptions,
      signups: firstYearSignups[index],
      activeUsers: Math.round(firstYearSignups[index] * (4.2 + index * 0.08)),
      aiCalls: firstYearAiCosts[index],
      stripeFees,
      replitCost: hosting,
      storageCost: storage,
      totalExpenses: Number((firstYearAiCosts[index] + stripeFees + hosting + storage).toFixed(2)),
    };
  });
  const totalRevenue = monthly.reduce((sum, row) => sum + row.revenue, 0);
  const expenses = monthly.reduce((sum, row) => sum + row.totalExpenses, 0);
  const paidTenureMonths = 8.4;
  const averageRevenuePerPaidUser = 9.65;

  return {
    users: { total: 4610, paid: 478, infinity: 35, free: 4097 },
    revenue: {
      thisMonth: monthly[11].revenue,
      thisYear: totalRevenue,
      paidThisMonth: monthly[11].paidUsers,
      paidThisYear: 478,
      monthly,
    },
    ltv: {
      averagePaidMonths: paidTenureMonths,
      estimatedLtv: averageRevenuePerPaidUser * paidTenureMonths,
      dataAvailable: true,
    },
    churn: { churnRate30d: 6.2 },
    expenses: {
      categories: [
        { key: "ai", label: "AI / Coach P", amount: firstYearAiCosts.reduce((sum, value) => sum + value, 0), status: "estimated" },
        { key: "stripe", label: "Stripe fees", amount: monthly.reduce((sum, row) => sum + row.stripeFees, 0), status: "estimated" },
        { key: "replit", label: "Hosting", amount: monthly.reduce((sum, row) => sum + Number(row.replitCost), 0), status: "estimated" },
        { key: "storage", label: "Storage / database", amount: monthly.reduce((sum, row) => sum + Number(row.storageCost), 0), status: "estimated" },
      ],
      monthly,
    },
    subscriptionMix: [
      { interval: "month", subscriptions: 382 },
      { interval: "year", subscriptions: 96 },
    ],
  };
})();

const FIRST_YEAR_ENGAGEMENT: EngagementOverview = {
  periods: [
    { key: "day", label: "Today", events: 2340, activeUsers: 190, estimatedMinutes: 3820, coachPrompts: 118, coachPromptUsers: 74, aiRequests: 210, aiRequestUsers: 96, aiMessages: 355, aiMessageUsers: 142, journalPromptUses: 82, journalPromptUsers: 59 },
    { key: "week", label: "This week", events: 15700, activeUsers: 820, estimatedMinutes: 24800, coachPrompts: 760, coachPromptUsers: 360, aiRequests: 1340, aiRequestUsers: 520, aiMessages: 2180, aiMessageUsers: 680, journalPromptUses: 520, journalPromptUsers: 340 },
    { key: "month", label: "This month", events: 64800, activeUsers: 2460, estimatedMinutes: 101200, coachPrompts: 3150, coachPromptUsers: 1180, aiRequests: 5650, aiRequestUsers: 1650, aiMessages: 9180, aiMessageUsers: 2010, journalPromptUses: 2140, journalPromptUsers: 1320 },
    { key: "year", label: "Year 1", events: 586000, activeUsers: 4610, estimatedMinutes: 920000, coachPrompts: 28200, coachPromptUsers: 2890, aiRequests: 51200, aiRequestUsers: 3410, aiMessages: 84600, aiMessageUsers: 3790, journalPromptUses: 19400, journalPromptUsers: 2920 },
  ],
  topCoachPrompts: [
    { prompt: "Build me a workout", selections: 5240, users: 1610 },
    { prompt: "Help me improve my shooting", selections: 4180, users: 1390 },
    { prompt: "What should I work on next?", selections: 2910, users: 1100 },
    { prompt: "Review my recent progress", selections: 1870, users: 760 },
    { prompt: "Help me stay consistent", selections: 1320, users: 610 },
  ],
  topJournalPrompts: [
    { promptId: "confidence", question: "How confident did you feel today?", uses: 3420, users: 2140 },
    { promptId: "win", question: "What went well in training?", uses: 2960, users: 1870 },
    { promptId: "focus", question: "What is one thing to focus on next?", uses: 2480, users: 1630 },
    { promptId: "challenge", question: "What felt difficult today?", uses: 1740, users: 1210 },
  ],
};

const FIRST_YEAR_ACTIVITY: ActivityAnalytics = {
  areas: [
    { area: "Train", events: 184000 },
    { area: "Dashboard", events: 118000 },
    { area: "Hub", events: 97200 },
    { area: "Coach P", events: 84600 },
    { area: "Profile", events: 58600 },
    { area: "Journal", events: 43400 },
  ],
  topPages: [
    { page: "Training", views: 184000 },
    { page: "Dashboard", views: 118000 },
    { page: "Hub", views: 97200 },
    { page: "Coach P", views: 84600 },
    { page: "Profile", views: 58600 },
    { page: "Journal", views: 43400 },
  ],
};

const FIRST_YEAR_RETENTION: RetentionAnalytics = {
  cohort: {
    maxOffset: 12,
    cohorts: Array.from({ length: 12 }, (_, index) => {
      const cohortSize = 310 + index * 28;
      return {
        cohortWeek: `2026-${String(index + 1).padStart(2, "0")}`,
        cohortSize,
        retention: Array.from({ length: 13 }, (_, weekOffset) => {
          const pct = Math.max(10, 100 * Math.exp(-0.19 * weekOffset));
          return { weekOffset, activeUsers: Math.round(cohortSize * pct / 100), pct };
        }),
      };
    }),
  },
};

function BusinessAnalyticsView({ demoMode }: { demoMode: boolean }) {
  const query = useQuery<BusinessResponse>({
    queryKey: ["/api/admin/analytics/business"],
    queryFn: () => getJson("/api/admin/analytics/business"),
  });
  const [metricIndexes, setMetricIndexes] = useState([0, 0, 0, 0, 0, 0]);
  const data = demoMode ? FIRST_YEAR_BUSINESS : query.data;

  const monthlyRows = data?.revenue?.monthly ?? [];
  const expenseByMonth = new Map((data?.expenses?.monthly ?? []).map((row) => [row.month, Number(row.totalExpenses || 0)]));
  const monthRows = monthlyRows.map((row) => {
    const expenses = expenseByMonth.get(row.month) ?? 0;
    const paidUsers = Number(row.paidUsers || 0);
    const ltvMonths = Number(data?.ltv?.averagePaidMonths || 0);
    const activeSubscriptions = Number(row.activeSubscriptionsAtStart || 0);
    const churned = Number(row.churnedSubscriptions || 0);
    return {
      ...row,
      label: demoMode
        ? `M${monthlyRows.indexOf(row) + 1}`
        : new Date(`${row.month}-01T00:00:00`).toLocaleDateString(undefined, { month: "short", year: "2-digit" }),
      expenses,
      expenseOutflow: -expenses,
      profit: Number(row.revenue || 0) - expenses,
      churnRate: activeSubscriptions > 0 ? (churned / activeSubscriptions) * 100 : 0,
      ltv: paidUsers > 0 && ltvMonths > 0 ? (Number(row.revenue || 0) / paidUsers) * ltvMonths : null,
    };
  });
  const currentMonth = monthRows[monthRows.length - 1];
  const yearRows = demoMode ? monthRows : monthRows.filter((row) => row.month.startsWith(new Date().getFullYear().toString()));
  const currentYearExpense = yearRows.reduce((sum, row) => sum + row.expenses, 0);
  const currentYearProfit = Number(data?.revenue?.thisYear ?? 0) - currentYearExpense;
  const yearChurnRetention = yearRows.reduce((retained, row) => {
    const starting = Number(row.activeSubscriptionsAtStart || row.activeSubscriptions || 0);
    const monthlyRate = starting > 0 ? Number(row.churnedSubscriptions || 0) / starting : 0;
    return retained * (1 - Math.min(Math.max(monthlyRate, 0), 1));
  }, 1);
  const yearChurnRate = yearRows.length ? (1 - yearChurnRetention) * 100 : null;
  const monthStartingSubscriptions = Number(currentMonth?.activeSubscriptionsAtStart || currentMonth?.activeSubscriptions || 0);
  const monthChurnRate = monthStartingSubscriptions
    ? (Number(currentMonth?.churnedSubscriptions || 0) / monthStartingSubscriptions) * 100
    : data?.churn?.churnRate30d ?? null;

  const businessOptions: MetricOption[][] = [
    [
      { label: "Revenue · month", value: money(data?.revenue?.thisMonth), icon: <DollarSign /> },
      { label: "Revenue · year", value: money(data?.revenue?.thisYear), icon: <DollarSign /> },
    ],
    [
      { label: "Profit · month", value: money(Number(data?.revenue?.thisMonth || 0) - Number(currentMonth?.expenses || 0)), icon: <ChartNoAxesCombined /> },
      { label: "Profit · year", value: money(currentYearProfit), icon: <ChartNoAxesCombined /> },
    ],
    [
      { label: "Expenses · month", value: money(currentMonth?.expenses), icon: <DollarSign /> },
      { label: "Expenses · year", value: money(currentYearExpense), icon: <DollarSign /> },
    ],
    [
      { label: "Estimated LTV", value: data?.ltv?.dataAvailable ? money(data.ltv.estimatedLtv) : "—", icon: <Users /> },
      { label: "Average paid months", value: data?.ltv?.dataAvailable ? `${Number(data.ltv.averagePaidMonths).toFixed(1)} mo` : "—", icon: <Clock3 /> },
    ],
    [
      { label: "Churn rate · month", value: monthChurnRate == null ? "—" : `${monthChurnRate.toFixed(1)}%`, icon: <Percent /> },
      { label: "Churn rate · year", value: yearChurnRate == null ? "—" : `${yearChurnRate.toFixed(1)}%`, icon: <Percent /> },
    ],
    [
      { label: "Paid users · month", value: wholeNumber.format(Number(data?.revenue?.paidThisMonth || 0)), icon: <Users /> },
      { label: "Paid users · year", value: wholeNumber.format(Number(data?.revenue?.paidThisYear || 0)), icon: <Users /> },
    ],
  ];

  const expenseColors = [chartColors.orange, chartColors.white, chartColors.blue, chartColors.violet];
  const expenseCategories = (data?.expenses?.categories ?? []).map((category) => ({
    name: category.label,
    value: category.amount == null ? null : Number(category.amount),
    status: category.status,
    note: category.note,
  }));
  const expensePieCategories = expenseCategories.filter((category) => category.value != null && category.value > 0);
  const subscriptionMix = (data?.subscriptionMix ?? [])
    .filter((item) => item.interval === "month" || item.interval === "year")
    .map((item) => ({ name: item.interval === "year" ? "Annual" : "Monthly", value: item.subscriptions }));

  if (!demoMode && query.isLoading) return <AnalyticsLoading />;
  if (!demoMode && (query.isError || !query.data)) return <AnalyticsError label="Business analytics" retry={() => void query.refetch()} />;

  return (
    <div className="space-y-3" data-testid="analytics-business-section">
      <MetricGrid
        groups={businessOptions}
        indexes={metricIndexes}
        onCycle={(index) => setMetricIndexes((current) => current.map((value, item) => item === index ? (value + 1) % businessOptions[index].length : value))}
        prefix="business"
      />

      <div className="space-y-1">
        <ChartCard title="Revenue, expenses & profit" testId="chart-business-profit-revenue-expense">
          {monthRows.length === 0 ? <EmptyChart label="No monthly revenue or expense history yet." /> : (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={monthRows} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
                <CartesianGrid stroke="#ffffff18" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "#b4b4bd", fontSize: 10 }} tickLine={false} axisLine={{ stroke: "#ffffff30" }} />
                <YAxis tickFormatter={(value) => signedMoney(Number(value))} tick={{ fill: "#b4b4bd", fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip formatter={(value: unknown, name: string) => [signedMoney(Number(value)), name]} contentStyle={{ background: "rgba(9,9,11,.92)", border: "1px solid rgba(255,255,255,.18)", borderRadius: 14, backdropFilter: "blur(12px)" }} />
                <Legend wrapperStyle={{ fontSize: 10, color: "#d4d4d8" }} />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke={chartColors.orangeLight} fill={chartColors.orange} fillOpacity={0.22} strokeWidth={3} />
                <Area type="monotone" dataKey="expenseOutflow" name="Expenses" stroke={chartColors.red} fill={chartColors.red} fillOpacity={0.14} strokeWidth={2.5} />
                <Area type="monotone" dataKey="profit" name="Profit" stroke={chartColors.green} fill={chartColors.green} fillOpacity={0.14} strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Expense breakdown" testId="chart-business-expense-breakdown">
          {expensePieCategories.length === 0 ? <EmptyChart label="No tracked or estimated expense totals are available." /> : (
            <div className="grid grid-cols-[minmax(110px,0.7fr)_minmax(0,1.3fr)] items-center gap-2 sm:grid-cols-[180px_minmax(0,1fr)]">
              <ResponsiveContainer width="100%" height={170}>
                <PieChart>
                  <Pie data={expensePieCategories} dataKey="value" nameKey="name" innerRadius={42} outerRadius={70} paddingAngle={3} stroke="none">
                    {expensePieCategories.map((item, index) => <Cell key={item.name} fill={expenseColors[index % expenseColors.length]} />)}
                  </Pie>
                  <Tooltip formatter={(value: unknown) => money(Number(value))} contentStyle={{ background: "rgba(9,9,11,.92)", border: "1px solid rgba(255,255,255,.18)", borderRadius: 14 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="min-w-0">
                {expenseCategories.map((item, index) => (
                  <div key={item.name} className="flex min-h-9 items-center justify-between gap-2 border-b border-white/10 py-1.5 text-[11px] last:border-b-0 sm:text-xs">
                    <span className="flex min-w-0 items-center gap-1.5 text-zinc-300">
                      <span className="h-2 w-2 shrink-0 rounded-full shadow-[0_0_10px_currentColor]" style={{ backgroundColor: expenseColors[index % expenseColors.length], color: expenseColors[index % expenseColors.length] }} />
                      <span className="truncate">{item.name}</span>
                      {item.status === "not_connected" && <span className="shrink-0 rounded-full bg-white/[0.08] px-1.5 py-0.5 text-[9px] text-zinc-400">Not connected</span>}
                    </span>
                    <span className="shrink-0 font-bold text-white">{item.value == null ? "—" : money(item.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ChartCard>

        <ChartCard title="Monthly vs annual subscriptions" testId="chart-business-subscription-mix">
          {subscriptionMix.length === 0 ? <EmptyChart label="No active monthly or annual subscriptions are available." /> : (
            <div className="grid grid-cols-[minmax(110px,0.7fr)_minmax(0,1.3fr)] items-center gap-2 sm:grid-cols-[180px_minmax(0,1fr)]">
              <ResponsiveContainer width="100%" height={170}>
                <PieChart>
                  <Pie data={subscriptionMix} dataKey="value" nameKey="name" innerRadius={42} outerRadius={70} paddingAngle={3} stroke="none">
                    {subscriptionMix.map((item) => <Cell key={item.name} fill={item.name === "Monthly" ? chartColors.orange : chartColors.white} />)}
                  </Pie>
                  <Tooltip formatter={(value: unknown) => `${wholeNumber.format(Number(value))} active subscriptions`} contentStyle={{ background: "rgba(9,9,11,.92)", border: "1px solid rgba(255,255,255,.18)", borderRadius: 14 }} />
                </PieChart>
              </ResponsiveContainer>
              <div>
                {subscriptionMix.map((item) => (
                  <div key={item.name} className="flex min-h-9 items-center justify-between border-b border-white/10 py-1.5 text-xs last:border-b-0">
                    <span className="flex items-center gap-2 text-zinc-300"><span className={`h-2.5 w-2.5 rounded-full ${item.name === "Monthly" ? "bg-orange-400 shadow-[0_0_12px_rgba(249,115,22,.8)]" : "bg-zinc-100 shadow-[0_0_12px_rgba(255,255,255,.5)]"}`} />{item.name}</span>
                    <span className="font-black text-white">{wholeNumber.format(item.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ChartCard>

        <ChartCard title="Churn, paid users & LTV" testId="chart-business-churn-paid-ltv">
          {monthRows.length === 0 ? <EmptyChart label="No subscription history is available yet." /> : (
            <ResponsiveContainer width="100%" height={240}>
              <ComposedChart data={monthRows} margin={{ top: 8, right: 34, bottom: 0, left: -12 }}>
                <CartesianGrid stroke="#ffffff18" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "#b4b4bd", fontSize: 10 }} tickLine={false} axisLine={{ stroke: "#ffffff30" }} />
                <YAxis yAxisId="churn" tickFormatter={(value) => `${Number(value).toFixed(0)}%`} tick={{ fill: "#b4b4bd", fontSize: 9 }} tickLine={false} axisLine={false} />
                <YAxis yAxisId="paid" orientation="right" tickFormatter={(value) => compactNumber.format(Number(value))} tick={{ fill: "#b4b4bd", fontSize: 9 }} tickLine={false} axisLine={false} />
                <YAxis yAxisId="ltv" orientation="right" hide />
                <Tooltip formatter={(value: unknown, name: string) => name === "Churn rate" ? [`${Number(value).toFixed(1)}%`, name] : name === "Estimated LTV" ? [money(Number(value)), name] : [wholeNumber.format(Number(value)), name]} contentStyle={{ background: "rgba(9,9,11,.92)", border: "1px solid rgba(255,255,255,.18)", borderRadius: 14 }} />
                <Legend wrapperStyle={{ fontSize: 10, color: "#d4d4d8" }} />
                <Area yAxisId="paid" type="monotone" dataKey="paidUsers" name="Paid users" stroke={chartColors.white} fill={chartColors.white} fillOpacity={0.12} strokeWidth={2.5} />
                <Line yAxisId="churn" type="monotone" dataKey="churnRate" name="Churn rate" stroke={chartColors.orangeLight} strokeWidth={3} dot={{ r: 3, fill: chartColors.orangeLight }} />
                <Line yAxisId="ltv" type="monotone" dataKey="ltv" name="Estimated LTV" stroke={chartColors.green} strokeWidth={2.5} dot={false} connectNulls={false} />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </div>
  );
}

function EngagementAnalyticsView({ additionalContent, demoMode }: { additionalContent?: ReactNode; demoMode: boolean }) {
  const overviewQuery = useQuery<EngagementOverview>({
    queryKey: ["/api/admin/analytics/engagement-overview"],
    queryFn: () => getJson("/api/admin/analytics/engagement-overview"),
  });
  const activityQuery = useQuery<ActivityAnalytics>({
    queryKey: ["/api/admin/analytics/activity", "30d"],
    queryFn: () => getJson("/api/admin/analytics/activity?period=30d"),
  });
  const retentionQuery = useQuery<RetentionAnalytics>({
    queryKey: ["/api/admin/analytics/retention"],
    queryFn: () => getJson("/api/admin/analytics/retention"),
  });
  const [metricIndexes, setMetricIndexes] = useState([0, 0, 0, 0, 0, 0]);
  const [areaView, setAreaView] = useState<"areas" | "pages">("areas");

  const overview = demoMode ? FIRST_YEAR_ENGAGEMENT : overviewQuery.data;
  const activity = demoMode ? FIRST_YEAR_ACTIVITY : activityQuery.data;
  const retention = demoMode ? FIRST_YEAR_RETENTION : retentionQuery.data;
  const periods = overview?.periods ?? [];
  const getPeriod = (key: EngagementPeriod["key"]) => periods.find((period) => period.key === key);
  const periodPairs = [
    ["month", "year"],
    ["day", "week", "month", "year"],
    ["day", "week", "month", "year"],
    ["day", "week", "month", "year"],
    ["day", "week", "month", "year"],
  ] as const;
  const makePeriodOptions = (
    label: string,
    keys: readonly EngagementPeriod["key"][],
    getValue: (period: EngagementPeriod) => string,
    icon: ReactNode,
  ) => keys.map((key) => {
    const period = getPeriod(key);
    return { label: `${label} · ${period?.label ?? key}`, value: period ? getValue(period) : "—", icon };
  });
  const requestMessageOptions = (["day", "week", "month", "year"] as const).flatMap((key) => {
    const period = getPeriod(key);
    const periodLabel = period?.label ?? key;
    const requestsPerUser = period && period.aiRequestUsers > 0 ? period.aiRequests / period.aiRequestUsers : 0;
    const messagesPerUser = period && period.aiMessageUsers > 0 ? period.aiMessages / period.aiMessageUsers : 0;
    return [
      { label: `AI requests/user · ${periodLabel}`, value: period ? `${requestsPerUser.toFixed(1)}` : "—", icon: <Bot /> },
      { label: `AI messages/user · ${periodLabel}`, value: period ? `${messagesPerUser.toFixed(1)}` : "—", icon: <MessageSquare /> },
    ];
  });
  const engagementOptions: MetricOption[][] = [
    makePeriodOptions("Usage minutes", periodPairs[0], (period) => `${wholeNumber.format(period.estimatedMinutes)} min`, <Clock3 />),
    makePeriodOptions("Avg min/active user", periodPairs[1], (period) => `${period.activeUsers > 0 ? (period.estimatedMinutes / period.activeUsers).toFixed(1) : "0.0"} min`, <Users />),
    makePeriodOptions("Events", periodPairs[2], (period) => wholeNumber.format(period.events), <Activity />),
    makePeriodOptions("Coach P prompts", periodPairs[3], (period) => wholeNumber.format(period.coachPrompts), <Bot />),
    makePeriodOptions("Journal prompts", periodPairs[4], (period) => wholeNumber.format(period.journalPromptUses), <CalendarDays />),
    requestMessageOptions,
  ];

  const retentionChart = useMemo(() => {
    const cohorts = retention?.cohort?.cohorts ?? [];
    const maxOffset = Math.min(retention?.cohort?.maxOffset ?? 0, 11);
    return Array.from({ length: maxOffset + 1 }, (_, weekOffset) => {
      const matureCohorts = cohorts.filter((cohort) => cohort.retention.some((point) => point.weekOffset === weekOffset));
      const cohortSize = matureCohorts.reduce((sum, cohort) => sum + cohort.cohortSize, 0);
      const activeUsers = matureCohorts.reduce((sum, cohort) =>
        sum + (cohort.retention.find((point) => point.weekOffset === weekOffset)?.activeUsers ?? 0), 0);
      return {
        label: `Week ${weekOffset}`,
        activeUsers,
        retainedPct: cohortSize > 0 ? (activeUsers / cohortSize) * 100 : 0,
        cohorts: matureCohorts.length,
      };
    });
  }, [retention]);

  const activityChart = useMemo(() => {
    const rows = areaView === "areas"
      ? (activity?.areas ?? []).map((item) => ({ label: item.area, value: item.events }))
      : (activity?.topPages ?? []).slice(0, 10).map((item) => ({ label: item.page, value: item.views }));
    return [...rows].sort((a, b) => b.value - a.value);
  }, [activity, areaView]);

  if (!demoMode && (overviewQuery.isLoading || activityQuery.isLoading || retentionQuery.isLoading)) return <AnalyticsLoading />;
  if (!demoMode && (overviewQuery.isError || !overviewQuery.data)) return <AnalyticsError label="Engagement analytics" retry={() => void overviewQuery.refetch()} />;

  return (
    <div className="space-y-3" data-testid="analytics-engagement-section">
      <MetricGrid
        groups={engagementOptions}
        indexes={metricIndexes}
        onCycle={(index) => setMetricIndexes((current) => current.map((value, item) => item === index ? (value + 1) % engagementOptions[index].length : value))}
        prefix="engagement"
      />

      <div className="space-y-1">
        <ChartCard title="Weekly funnel drop-off" testId="chart-engagement-weekly-retention">
            {!demoMode && retentionQuery.isLoading ? <Skeleton className="h-[240px] w-full bg-zinc-900" /> : !demoMode && retentionQuery.isError ? (
              <div className="flex h-[240px] flex-col items-center justify-center gap-3 text-sm text-zinc-500">
                <span>Weekly retention could not load.</span>
                <Button size="sm" variant="outline" className="border-zinc-700" onClick={() => void retentionQuery.refetch()}>Retry</Button>
              </div>
            ) : retentionChart.length === 0 ? <EmptyChart label="No weekly signup cohorts are available yet." /> : (
                <ResponsiveContainer width="100%" height={240}>
                  <ComposedChart data={retentionChart} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
                    <CartesianGrid stroke="#ffffff18" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: "#b4b4bd", fontSize: 10 }} tickLine={false} axisLine={{ stroke: "#ffffff30" }} />
                    <YAxis yAxisId="users" allowDecimals={false} tick={{ fill: "#b4b4bd", fontSize: 10 }} tickLine={false} axisLine={false} />
                    <YAxis yAxisId="rate" orientation="right" domain={[0, 100]} tickFormatter={(value) => `${value}%`} tick={{ fill: "#b4b4bd", fontSize: 10 }} tickLine={false} axisLine={false} />
                    <Tooltip formatter={(value: unknown, name: string) => name === "Retained" ? [`${Number(value).toFixed(1)}%`, name] : [wholeNumber.format(Number(value)), name]} labelFormatter={(label, payload) => {
                      const row = payload?.[0]?.payload as { cohorts?: number } | undefined;
                      return `${label}${row?.cohorts ? ` · ${row.cohorts} mature cohorts` : ""}`;
                    }} contentStyle={{ background: "rgba(9,9,11,.92)", border: "1px solid rgba(255,255,255,.18)", borderRadius: 14 }} />
                    <Legend wrapperStyle={{ fontSize: 10, color: "#d4d4d8" }} />
                    <Area yAxisId="users" type="monotone" dataKey="activeUsers" name="Active users" stroke={chartColors.orangeLight} fill={chartColors.orange} fillOpacity={0.22} strokeWidth={3} />
                    <Line yAxisId="rate" type="monotone" dataKey="retainedPct" name="Retained" stroke={chartColors.white} strokeWidth={2.5} dot={{ r: 3, fill: chartColors.white }} />
                  </ComposedChart>
                </ResponsiveContainer>
            )}
        </ChartCard>
        <ChartCard title="Activity by app area" testId="chart-engagement-activity-areas">
            <div className="mb-2 flex items-center justify-between gap-3">
              <div className="flex gap-1 rounded-lg border border-zinc-800 p-0.5" role="group" aria-label="Activity breakdown type">
                <Button size="sm" variant={areaView === "areas" ? "secondary" : "ghost"} className="h-7 px-2 text-[10px]" onClick={() => setAreaView("areas")}>App areas</Button>
                <Button size="sm" variant={areaView === "pages" ? "secondary" : "ghost"} className="h-7 px-2 text-[10px]" onClick={() => setAreaView("pages")}>Pages</Button>
              </div>
              <span className="text-[10px] text-zinc-500">{demoMode ? "Year 1" : "Past 30 days"}</span>
            </div>
            {!demoMode && activityQuery.isLoading ? <Skeleton className="h-[240px] w-full bg-zinc-900" /> : !demoMode && activityQuery.isError ? (
              <div className="flex h-[250px] flex-col items-center justify-center gap-3 text-sm text-zinc-500">
                <span>Activity by area could not load.</span>
                <Button size="sm" variant="outline" className="border-zinc-700" onClick={() => void activityQuery.refetch()}>Retry</Button>
              </div>
            ) : activityChart.length === 0 ? <EmptyChart label="No page or feature activity is available yet." /> : (
              <ResponsiveContainer width="100%" height={Math.max(210, activityChart.length * 34)}>
                <BarChart data={activityChart} layout="vertical" margin={{ top: 4, right: 12, bottom: 4, left: 12 }}>
                  <CartesianGrid stroke="#ffffff18" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fill: "#b4b4bd", fontSize: 10 }} tickLine={false} axisLine={{ stroke: "#ffffff30" }} />
                  <YAxis type="category" dataKey="label" width={120} tick={{ fill: "#e4e4e7", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(value: unknown) => wholeNumber.format(Number(value))} contentStyle={{ background: "rgba(9,9,11,.92)", border: "1px solid rgba(255,255,255,.18)", borderRadius: 14 }} />
                  <Bar dataKey="value" name={areaView === "areas" ? "Events" : "Page views"} fill={chartColors.orange} radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
        </ChartCard>
        {
          <PromptUsageChart
            title="Journal prompts used"
            labelKey="question"
            valueKey="uses"
            rows={overview?.topJournalPrompts ?? []}
            loading={false}
            testId="chart-engagement-journal-prompts"
          />
        }
        {
          <PromptUsageChart
            title="Coach P prompts selected"
            labelKey="prompt"
            valueKey="selections"
            rows={overview?.topCoachPrompts ?? []}
            loading={false}
            testId="chart-engagement-coach-prompts"
          />
        }
      </div>
      {additionalContent}
    </div>
  );
}

function PromptUsageChart({
  title,
  rows,
  labelKey,
  valueKey,
  loading,
  testId,
}: {
  title: string;
  rows: Array<Record<string, any>>;
  labelKey: string;
  valueKey: string;
  loading: boolean;
  testId: string;
}) {
  const chartData = rows.map((row) => ({ label: String(row[labelKey] || "Unknown prompt"), uses: Number(row[valueKey] || 0), users: Number(row.users || 0) })).sort((a, b) => b.uses - a.uses);
  return (
    <ChartCard title={title} testId={testId}>
      {loading ? <Skeleton className="h-[280px] w-full bg-zinc-900" /> : chartData.length === 0 ? <EmptyChart label={labelKey === "question" ? "Journal prompt usage will appear when players answer reflection prompts." : "Preset-prompt tracking starts with this update; selections will appear as players choose prompts."} /> : (
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 12, bottom: 4, left: 12 }}>
            <CartesianGrid stroke="#27272a" horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={{ fill: "#a1a1aa", fontSize: 10 }} tickLine={false} axisLine={{ stroke: "#3f3f46" }} />
            <YAxis type="category" dataKey="label" width={190} tick={{ fill: "#d4d4d8", fontSize: 9 }} tickLine={false} axisLine={false} />
            <Tooltip formatter={(value: unknown, name: string) => [wholeNumber.format(Number(value)), name]} contentStyle={{ background: "#09090b", border: "1px solid #3f3f46", borderRadius: 12 }} />
            <Bar dataKey="uses" name={title.startsWith("Journal") ? "Uses" : "Selections"} fill={chartColors.orange} radius={[0, 6, 6, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}

export function AdminAnalyticsDashboard({ additionalContent }: { additionalContent?: ReactNode }) {
  const [section, setSection] = useState<"business" | "engagement">("business");
  const [demoMode, setDemoMode] = useState(true);
  const [leadMagnetOpen, setLeadMagnetOpen] = useState(false);
  const [dataSourcesOpen, setDataSourcesOpen] = useState(false);

  return (
    <div className="space-y-3" data-testid="section-analytics">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setDataSourcesOpen(true)}
          className="h-8 border-white/15 bg-white/[0.04] text-xs text-zinc-200 hover:bg-white/[0.08]"
        >
          Data sources
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={() => setLeadMagnetOpen(true)}
          className="h-8 bg-orange-500 text-xs font-bold text-white shadow-[0_0_18px_rgba(249,115,22,.3)] hover:bg-orange-400"
          data-testid="button-lead-magnet-analytics"
        >
          <Sparkles className="mr-1.5 h-3.5 w-3.5" />
          Lead magnets
        </Button>
      </div>

      <div className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 ${demoMode ? "border-orange-400/30 bg-orange-500/[0.08]" : "border-white/10 bg-white/[0.025]"}`}>
        <div className="flex min-w-0 items-center gap-2">
          <span className={`h-2 w-2 shrink-0 rounded-full ${demoMode ? "bg-orange-400 shadow-[0_0_12px_rgba(249,115,22,.9)]" : "bg-emerald-400"}`} />
          <span className="truncate text-xs font-semibold text-zinc-200">
            {demoMode ? "Year-one estimates · sample preview" : "Live project data"}
          </span>
        </div>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => setDemoMode((enabled) => !enabled)}
          className="h-7 shrink-0 rounded-lg px-2 text-[10px] font-bold uppercase tracking-wide text-white hover:bg-white/10"
          data-testid="button-analytics-preview-toggle"
        >
          {demoMode ? "Show live" : "Show preview"}
        </Button>
      </div>

      <Dialog open={leadMagnetOpen} onOpenChange={setLeadMagnetOpen}>
        <DialogContent className="max-h-[88dvh] max-w-5xl overflow-y-auto border-white/15 bg-black/95 p-4 text-white backdrop-blur-xl sm:p-6">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl font-black uppercase">Lead magnet analytics</DialogTitle>
            <DialogDescription className="sr-only">Review lead magnet starts, responses, and completed results.</DialogDescription>
          </DialogHeader>
          <LeadMagnetAnalyticsSubTab previewMode={demoMode} />
        </DialogContent>
      </Dialog>

      <Dialog open={dataSourcesOpen} onOpenChange={setDataSourcesOpen}>
        <DialogContent className="max-w-lg border-white/15 bg-black/95 text-white backdrop-blur-xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl font-black uppercase">Why some values are unavailable</DialogTitle>
            <DialogDescription className="sr-only">Data sources and steps needed to populate missing business metrics.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 text-sm text-zinc-300">
            <div>
              <p className="font-bold text-white">Lifetime value</p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">This becomes available when Stripe sync has PLAYR1 Pro subscription history and paid invoices. The app then estimates lifetime value from average paid revenue and paid tenure.</p>
            </div>
            <div>
              <p className="font-bold text-white">Replit hosting and storage</p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">The app cannot read workspace billing from its own database. Replit documents a beta Admin API for Enterprise admins to retrieve usage and gross costs by workspace, project, member, and time period; separate storage line items are not documented. Otherwise, actual costs need to be entered from your billing records.</p>
            </div>
            <div>
              <p className="font-bold text-white">What the dashboard already uses</p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">Coach P AI spend comes from tracked request costs. Stripe fees are calculated estimates based on invoice volume and amount. Live infrastructure costs remain blank until a real source is connected.</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Tabs value={section} onValueChange={(value) => {
        if (value === "business" || value === "engagement") setSection(value);
      }}>
        <TabsList className="grid h-9 w-full max-w-[520px] grid-cols-2 gap-1 rounded-xl border border-zinc-800/80 bg-zinc-950/80 p-0.5">
          <TabsTrigger value="business" data-testid="tab-analytics-business" className="h-8 rounded-lg text-[10px] font-bold uppercase tracking-[0.12em] data-[state=active]:bg-white/[0.05] data-[state=active]:text-white data-[state=active]:shadow-[0_0_12px_rgba(255,255,255,0.08)]">Business</TabsTrigger>
          <TabsTrigger value="engagement" data-testid="tab-analytics-engagement" className="h-8 rounded-lg text-[10px] font-bold uppercase tracking-[0.12em] data-[state=active]:bg-white/[0.05] data-[state=active]:text-white data-[state=active]:shadow-[0_0_12px_rgba(255,255,255,0.08)]">Events &amp; Funnel</TabsTrigger>
        </TabsList>

        <div className="mt-3">
          <TabsContent value="business" className="mt-0 focus-visible:outline-none">
            <BusinessAnalyticsView demoMode={demoMode} />
          </TabsContent>
          <TabsContent value="engagement" className="mt-0 focus-visible:outline-none">
            <EngagementAnalyticsView additionalContent={additionalContent} demoMode={demoMode} />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
