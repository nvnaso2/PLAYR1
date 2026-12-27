import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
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
import { StatsCard } from "@/components/stats-card";
import { LeadMagnetAnalyticsSubTab } from "@/components/admin/lead-magnet-analytics";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiRequest } from "@/lib/queryClient";

type MetricOption = {
  label: string;
  value: string;
  icon: ReactNode;
};

type BusinessResponse = {
  users?: { total?: number; paid?: number };
  revenue?: {
    currentMrr?: number;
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

type RetentionResponse = {
  cohort?: NonNullable<RetentionAnalytics["cohort"]>;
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
  orangeLight: "#f97316",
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

function readSavedIndexes(key: string, length: number) {
  if (typeof window === "undefined") return Array.from({ length }, () => 0);
  try {
    const saved = JSON.parse(window.localStorage.getItem(key) || "[]");
    return Array.from({ length }, (_, index) => {
      const value = Number(saved[index]);
      return Number.isInteger(value) && value >= 0 ? value : 0;
    });
  } catch {
    return Array.from({ length }, () => 0);
  }
}

function useSavedIndexes(key: string, length: number) {
  const [indexes, setIndexes] = useState(() => readSavedIndexes(key, length));
  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(indexes));
    } catch {
      // Keep the control usable if browser storage is unavailable.
    }
  }, [indexes, key]);
  return [indexes, setIndexes] as const;
}

function readSavedIndex(key: string, max: number) {
  if (typeof window === "undefined") return 0;
  try {
    const value = Number(window.localStorage.getItem(key));
    return Number.isInteger(value) && value >= 0 && value < max ? value : 0;
  } catch {
    return 0;
  }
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

function ChartCarousel({
  titles,
  children,
  testId,
}: {
  titles: string[];
  children: ReactNode;
  testId: string;
}) {
  const storageKey = `playr1.admin.analytics.chart.${testId}`;
  const [index, setIndex] = useState(() => readSavedIndex(storageKey, titles.length));
  const pointerStart = useRef<number | null>(null);
  const wheelAt = useRef(0);
  const charts = Array.isArray(children) ? children : [children];
  const cycle = (direction: number) => setIndex((current) => (current + direction + charts.length) % charts.length);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, String(index));
    } catch {
      // Keep chart navigation usable when browser storage is unavailable.
    }
  }, [index, storageKey]);

  return (
    <div
      className="min-w-0 touch-pan-y select-none"
      data-testid={testId}
      role="region"
      aria-roledescription="carousel"
      aria-label="Analytics charts"
      onPointerDown={(event) => {
        if (event.button !== 0 || (event.target instanceof HTMLElement && event.target.closest("button,input,select,[data-no-chart-swipe]"))) return;
        pointerStart.current = event.clientX;
      }}
      onPointerUp={(event) => {
        const start = pointerStart.current;
        pointerStart.current = null;
        if (start !== null && Math.abs(event.clientX - start) >= 48) cycle(event.clientX < start ? 1 : -1);
      }}
      onPointerCancel={() => { pointerStart.current = null; }}
      onWheel={(event) => {
        if (Math.abs(event.deltaX) < 20 || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
        if (Date.now() - wheelAt.current < 450) return;
        wheelAt.current = Date.now();
        cycle(event.deltaX > 0 ? 1 : -1);
      }}
    >
      <div aria-live="polite">{charts[index]}</div>
      <div className="mt-2 flex justify-center pt-1">
        <div className="flex items-center justify-center gap-2" role="group" aria-label="Choose analytics chart">
          {titles.map((title, dotIndex) => (
            <button
              key={title}
              type="button"
              onClick={() => setIndex(dotIndex)}
              aria-label={`Show ${title}`}
              aria-current={dotIndex === index ? "step" : undefined}
              className={`h-1.5 rounded-full transition-all ${dotIndex === index ? "w-6 bg-orange-600 shadow-[0_0_12px_rgba(249,115,22,.55)]" : "w-1.5 bg-white/25 hover:bg-white/55"}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function EmptyChart({ label }: { label: string }) {
  return <div className="flex h-[250px] items-center justify-center text-center text-sm text-zinc-500">{label}</div>;
}

function AnalyticsQueryNotice({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="flex items-center justify-between gap-3 border-y border-white/10 py-2 text-xs text-zinc-400">
      <span>Analytics unavailable</span>
      <Button type="button" variant="ghost" size="sm" onClick={onRetry} className="h-7 px-2 text-xs text-white hover:bg-white/10">
        Retry
      </Button>
    </div>
  );
}

function BusinessAnalyticsView() {
  const [metricIndexes, setMetricIndexes] = useSavedIndexes("playr1.admin.analytics.business.metrics", 6);
  const businessQuery = useQuery<BusinessResponse>({
    queryKey: ["/api/admin/analytics/business", "exclude-demo"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/admin/analytics/business?excludeDemo=true");
      return response.json();
    },
  });
  const data = businessQuery.data;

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
      label: new Date(`${row.month}-01T00:00:00`).toLocaleDateString(undefined, { month: "short", year: "2-digit" }),
      expenses,
      expenseOutflow: -expenses,
      profit: Number(row.revenue || 0) - expenses,
      churnRate: activeSubscriptions > 0 ? (churned / activeSubscriptions) * 100 : 0,
      ltv: paidUsers > 0 && ltvMonths > 0 ? (Number(row.revenue || 0) / paidUsers) * ltvMonths : null,
    };
  });
  const currentMonth = monthRows[monthRows.length - 1];
  const yearRows = monthRows;
  const currentYearExpense = yearRows.reduce((sum, row) => sum + row.expenses, 0);
  const currentYearProfit = Number(data?.revenue?.thisYear ?? 0) - currentYearExpense;
  const hasMonthlyHistory = monthRows.some((row) =>
    Number(row.revenue || 0) > 0 ||
    row.expenses > 0 ||
    Number(row.paidUsers || 0) > 0 ||
    Number(row.activeSubscriptions || 0) > 0 ||
    Number(row.activeSubscriptionsAtStart || 0) > 0 ||
    Number(row.churnedSubscriptions || 0) > 0,
  );
  const hasSubscriptionHistory = monthRows.some((row) =>
    Number(row.paidUsers || 0) > 0 ||
    Number(row.activeSubscriptions || 0) > 0 ||
    Number(row.activeSubscriptionsAtStart || 0) > 0 ||
    Number(row.churnedSubscriptions || 0) > 0,
  );
  const yearChurnRetention = yearRows.reduce((retained, row) => {
    const starting = Number(row.activeSubscriptionsAtStart || row.activeSubscriptions || 0);
    const monthlyRate = starting > 0 ? Number(row.churnedSubscriptions || 0) / starting : 0;
    return retained * (1 - Math.min(Math.max(monthlyRate, 0), 1));
  }, 1);
  const yearChurnRate = hasSubscriptionHistory ? (1 - yearChurnRetention) * 100 : null;
  const monthStartingSubscriptions = Number(currentMonth?.activeSubscriptionsAtStart || currentMonth?.activeSubscriptions || 0);
  const monthChurnRate = monthStartingSubscriptions
    ? (Number(currentMonth?.churnedSubscriptions || 0) / monthStartingSubscriptions) * 100
    : data?.churn?.churnRate30d ?? null;
  const chartEmptyLabel = (emptyLabel: string) => (
    businessQuery.isLoading ? "Loading" : businessQuery.isError ? "Unavailable" : emptyLabel
  );

  const businessOptions: MetricOption[][] = [
    [
      { label: "Revenue · month", value: money(data?.revenue?.thisMonth), icon: <DollarSign /> },
      { label: "Revenue · year", value: money(data?.revenue?.thisYear), icon: <DollarSign /> },
    ],
    [
      { label: "Profit · month", value: data && currentMonth ? money(Number(data.revenue?.thisMonth || 0) - Number(currentMonth.expenses || 0)) : "—", icon: <ChartNoAxesCombined /> },
      { label: "Profit · year", value: data && monthRows.length > 0 ? money(currentYearProfit) : "—", icon: <ChartNoAxesCombined /> },
    ],
    [
      { label: "Expenses · month", value: data && currentMonth ? money(currentMonth.expenses) : "—", icon: <DollarSign /> },
      { label: "Expenses · year", value: data && monthRows.length > 0 ? money(currentYearExpense) : "—", icon: <DollarSign /> },
    ],
    [
      { label: "LTV", value: data?.ltv?.dataAvailable ? money(data.ltv.estimatedLtv) : "—", icon: <Users /> },
      { label: "Average paid months", value: data?.ltv?.dataAvailable ? `${Number(data.ltv.averagePaidMonths).toFixed(1)} mo` : "—", icon: <Clock3 /> },
    ],
    [
      { label: "Churn rate · month", value: monthChurnRate == null ? "—" : `${monthChurnRate.toFixed(1)}%`, icon: <Percent /> },
      { label: "Churn rate · year", value: yearChurnRate == null ? "—" : `${yearChurnRate.toFixed(1)}%`, icon: <Percent /> },
    ],
    [
      { label: "Paid users · month", value: data?.revenue?.paidThisMonth == null ? "—" : wholeNumber.format(data.revenue.paidThisMonth), icon: <Users /> },
      { label: "Paid users · year", value: data?.revenue?.paidThisYear == null ? "—" : wholeNumber.format(data.revenue.paidThisYear), icon: <Users /> },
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
  const chartTitles = ["Revenue, expenses & profit", "Expense breakdown", "Monthly vs annual subscriptions", "Churn, paid users & LTV"];

  return (
    <div className="space-y-3" data-testid="analytics-business-section">
      {businessQuery.isError && <AnalyticsQueryNotice onRetry={() => businessQuery.refetch()} />}
      <MetricGrid
        groups={businessOptions}
        indexes={metricIndexes}
        onCycle={(index) => setMetricIndexes((current) => current.map((value, item) => item === index ? (value + 1) % businessOptions[index].length : value))}
        prefix="business"
      />

      <ChartCarousel titles={chartTitles} testId="analytics-business-chart-carousel">
        <ChartCard key="profit" title={chartTitles[0]} testId="chart-business-profit-revenue-expense">
          {!hasMonthlyHistory ? <EmptyChart label={chartEmptyLabel("No data")} /> : (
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

        <ChartCard key="expenses" title={chartTitles[1]} testId="chart-business-expense-breakdown">
          {expensePieCategories.length === 0 ? <EmptyChart label={chartEmptyLabel("No data")} /> : (
            <div className="space-y-2">
              <ResponsiveContainer width="100%" height={156}>
                <PieChart>
                  <defs>
                    <linearGradient id="businessExpenseOrangeGlass" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#f97316" stopOpacity={0.92} />
                      <stop offset="100%" stopColor="#9a3412" stopOpacity={0.8} />
                    </linearGradient>
                    <linearGradient id="businessExpenseWhiteGlass" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#ffffff" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="#71717a" stopOpacity={0.72} />
                    </linearGradient>
                    <linearGradient id="businessExpenseBlueGlass" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#7dd3fc" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="#0369a1" stopOpacity={0.76} />
                    </linearGradient>
                    <linearGradient id="businessExpenseVioletGlass" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#c4b5fd" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="#6d28d9" stopOpacity={0.76} />
                    </linearGradient>
                  </defs>
                  <Pie data={expensePieCategories} dataKey="value" nameKey="name" innerRadius={40} outerRadius={66} paddingAngle={3} stroke="none">
                    {expensePieCategories.map((item, index) => <Cell key={item.name} fill={`url(#${["businessExpenseOrangeGlass", "businessExpenseWhiteGlass", "businessExpenseBlueGlass", "businessExpenseVioletGlass"][index % 4]})`} stroke="rgba(255,255,255,.36)" strokeWidth={0.8} />)}
                  </Pie>
                  <Tooltip formatter={(value: unknown) => money(Number(value))} contentStyle={{ background: "rgba(9,9,11,.92)", border: "1px solid rgba(255,255,255,.18)", borderRadius: 14 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="grid grid-cols-2 gap-x-4">
                {expenseCategories.map((item, index) => (
                  <div key={item.name} className="flex min-h-9 items-center justify-between gap-2 border-b border-white/10 py-1.5 text-[10px] last:border-b-0 sm:text-xs">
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

        <ChartCard key="subscriptions" title={chartTitles[2]} testId="chart-business-subscription-mix">
          {subscriptionMix.length === 0 ? <EmptyChart label={chartEmptyLabel("No data")} /> : (
            <div className="space-y-2">
              <ResponsiveContainer width="100%" height={156}>
                <PieChart>
                  <defs>
                    <linearGradient id="businessPlanOrangeGlass" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#f97316" stopOpacity={0.92} />
                      <stop offset="100%" stopColor="#9a3412" stopOpacity={0.8} />
                    </linearGradient>
                    <linearGradient id="businessPlanWhiteGlass" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#ffffff" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="#71717a" stopOpacity={0.72} />
                    </linearGradient>
                  </defs>
                  <Pie data={subscriptionMix} dataKey="value" nameKey="name" innerRadius={40} outerRadius={66} paddingAngle={3} stroke="none">
                    {subscriptionMix.map((item) => <Cell key={item.name} fill={`url(#${item.name === "Monthly" ? "businessPlanOrangeGlass" : "businessPlanWhiteGlass"})`} stroke="rgba(255,255,255,.36)" strokeWidth={0.8} />)}
                  </Pie>
                  <Tooltip formatter={(value: unknown) => `${wholeNumber.format(Number(value))} active subscriptions`} contentStyle={{ background: "rgba(9,9,11,.92)", border: "1px solid rgba(255,255,255,.18)", borderRadius: 14 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="grid grid-cols-2 gap-x-4">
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

        <ChartCard key="churn" title={chartTitles[3]} testId="chart-business-churn-paid-ltv">
          {!hasSubscriptionHistory ? <EmptyChart label={chartEmptyLabel("No data")} /> : (
            <ResponsiveContainer width="100%" height={240}>
              <ComposedChart data={monthRows} margin={{ top: 8, right: 34, bottom: 0, left: -12 }}>
                <CartesianGrid stroke="#ffffff18" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "#b4b4bd", fontSize: 10 }} tickLine={false} axisLine={{ stroke: "#ffffff30" }} />
                <YAxis yAxisId="churn" tickFormatter={(value) => `${Number(value).toFixed(0)}%`} tick={{ fill: "#b4b4bd", fontSize: 9 }} tickLine={false} axisLine={false} />
                <YAxis yAxisId="paid" orientation="right" tickFormatter={(value) => compactNumber.format(Number(value))} tick={{ fill: "#b4b4bd", fontSize: 9 }} tickLine={false} axisLine={false} />
                <YAxis yAxisId="ltv" orientation="right" hide />
                <Tooltip formatter={(value: unknown, name: string) => name === "Churn rate" ? [`${Number(value).toFixed(1)}%`, name] : name === "LTV" ? [money(Number(value)), name] : [wholeNumber.format(Number(value)), name]} contentStyle={{ background: "rgba(9,9,11,.92)", border: "1px solid rgba(255,255,255,.18)", borderRadius: 14 }} />
                <Legend wrapperStyle={{ fontSize: 10, color: "#d4d4d8" }} />
                <Area yAxisId="paid" type="monotone" dataKey="paidUsers" name="Paid users" stroke={chartColors.white} fill={chartColors.white} fillOpacity={0.12} strokeWidth={2.5} />
                <Line yAxisId="churn" type="monotone" dataKey="churnRate" name="Churn rate" stroke={chartColors.orangeLight} strokeWidth={3} dot={{ r: 3, fill: chartColors.orangeLight }} />
                <Line yAxisId="ltv" type="monotone" dataKey="ltv" name="LTV" stroke={chartColors.green} strokeWidth={2.5} dot={false} connectNulls={false} />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </ChartCarousel>
    </div>
  );
}

function WeeklyCohortHeatmap({ cohorts, maxOffset }: NonNullable<RetentionAnalytics["cohort"]>) {
  const [showAll, setShowAll] = useState(false);
  if (!cohorts.length) return <EmptyChart label="Not enough weekly cohort data yet." />;

  const colors = (pct: number) => {
    if (pct <= 0) return "border-white/10 bg-white/[0.04] text-zinc-500";
    if (pct < 25) return "border-red-200/25 bg-gradient-to-br from-red-500/80 to-red-800/70 text-white shadow-[inset_0_1px_0_rgba(255,255,255,.25),0_0_14px_rgba(239,68,68,.15)]";
    if (pct < 50) return "border-amber-200/25 bg-gradient-to-br from-amber-300/85 to-amber-600/70 text-zinc-950 shadow-[inset_0_1px_0_rgba(255,255,255,.3),0_0_14px_rgba(245,158,11,.13)]";
    if (pct < 75) return "border-lime-200/25 bg-gradient-to-br from-lime-300/85 to-lime-600/70 text-zinc-950 shadow-[inset_0_1px_0_rgba(255,255,255,.3),0_0_14px_rgba(163,230,53,.13)]";
    return "border-emerald-100/30 bg-gradient-to-br from-emerald-300/90 to-emerald-600/75 text-emerald-950 shadow-[inset_0_1px_0_rgba(255,255,255,.38),0_0_14px_rgba(16,185,129,.17)]";
  };
  const ordered = [...cohorts].sort((a, b) => b.cohortWeek.localeCompare(a.cohortWeek));
  const visible = showAll ? ordered : ordered.slice(0, 3);
  const cohortDate = (value: string) => {
    const date = new Date(`${value.slice(0, 10)}T12:00:00`);
    return `${date.getMonth() + 1}/${date.getDate()}`;
  };

  return (
    <div>
      <div className="overflow-x-auto pb-1" data-no-chart-swipe>
        <table className="w-full min-w-[590px] border-separate border-spacing-0 text-[10px]">
          <thead>
            <tr className="text-zinc-500">
              <th className="pb-2 pr-2 text-left font-semibold">Signup cohort</th>
              <th className="pb-2 pr-2 text-right font-semibold">Users</th>
              {Array.from({ length: maxOffset + 1 }, (_, week) => (
                <th key={week} className="min-w-[54px] px-0.5 pb-2 text-center font-semibold">Week {week}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((cohort) => (
              <tr key={cohort.cohortWeek}>
                <td className="border-t border-white/10 py-1.5 pr-2 font-medium text-zinc-200">Week of {cohortDate(cohort.cohortWeek)}</td>
                <td className="border-t border-white/10 py-1.5 pr-2 text-right tabular-nums text-zinc-400">{cohort.cohortSize}</td>
                {Array.from({ length: maxOffset + 1 }, (_, week) => {
                  const cell = cohort.retention.find((point) => point.weekOffset === week);
                  return (
                    <td key={week} className="border-t border-white/10 px-0.5 py-1.5">
                      {cell ? (
                        <div
                          className={`flex h-9 min-w-[48px] flex-col items-center justify-center rounded-lg border backdrop-blur-sm ${colors(cell.pct)}`}
                          title={`${cell.activeUsers} of ${cohort.cohortSize} active`}
                        >
                          <span className="text-[10px] font-black tabular-nums">{Math.round(cell.pct)}%</span>
                          <span className="text-[8px] opacity-80">{cell.activeUsers} active</span>
                        </div>
                      ) : <div className="h-9 min-w-[48px] rounded-lg border border-transparent" />}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {ordered.length > 3 && (
        <div className="mt-3 flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowAll((current) => !current)}
            className="h-8 rounded-xl border-white/15 bg-white/[0.035] text-xs text-zinc-200 backdrop-blur-md hover:bg-white/[0.08]"
          >
            {showAll ? "Show recent weeks" : `View all ${ordered.length} weeks`}
          </Button>
        </div>
      )}
    </div>
  );
}

function EngagementAnalyticsView() {
  const [metricIndexes, setMetricIndexes] = useSavedIndexes("playr1.admin.analytics.engagement.metrics", 6);
  const [areaView, setAreaView] = useState<"areas" | "pages">("areas");
  const engagementQuery = useQuery<EngagementOverview>({
    queryKey: ["/api/admin/analytics/engagement-overview", "exclude-demo"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/admin/analytics/engagement-overview?excludeDemo=true");
      return response.json();
    },
  });
  const activityQuery = useQuery<ActivityAnalytics>({
    queryKey: ["/api/admin/analytics/activity", "lifetime", "exclude-demo"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/admin/analytics/activity?period=lifetime&excludeDemo=true");
      return response.json();
    },
  });
  const retentionQuery = useQuery<RetentionResponse>({
    queryKey: ["/api/admin/analytics/retention", "exclude-demo"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/admin/analytics/retention?excludeDemo=true");
      return response.json();
    },
  });
  const periods = engagementQuery.data?.periods ?? [];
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
    const requestsPerUser = period && period.aiRequestUsers > 0 ? `${(period.aiRequests / period.aiRequestUsers).toFixed(1)}` : "—";
    const messagesPerUser = period && period.aiMessageUsers > 0 ? `${(period.aiMessages / period.aiMessageUsers).toFixed(1)}` : "—";
    return [
      { label: `AI requests/user · ${periodLabel}`, value: requestsPerUser, icon: <Bot /> },
      { label: `AI messages/user · ${periodLabel}`, value: messagesPerUser, icon: <MessageSquare /> },
    ];
  });
  const engagementOptions: MetricOption[][] = [
    makePeriodOptions("Usage minutes", periodPairs[0], (period) => `${wholeNumber.format(period.estimatedMinutes)} min`, <Clock3 />),
    makePeriodOptions("Avg min/active user", periodPairs[1], (period) => period.activeUsers > 0 ? `${(period.estimatedMinutes / period.activeUsers).toFixed(1)} min` : "—", <Users />),
    makePeriodOptions("Events", periodPairs[2], (period) => wholeNumber.format(period.events), <Activity />),
    makePeriodOptions("Coach P prompts", periodPairs[3], (period) => wholeNumber.format(period.coachPrompts), <Bot />),
    makePeriodOptions("Journal prompts", periodPairs[4], (period) => wholeNumber.format(period.journalPromptUses), <CalendarDays />),
    requestMessageOptions,
  ];

  const activityChart = useMemo(() => {
    const rows = areaView === "areas"
      ? (activityQuery.data?.areas ?? []).map((item) => ({ label: item.area, value: item.events }))
      : (activityQuery.data?.topPages ?? []).slice(0, 10).map((item) => ({ label: item.page, value: item.views }));
    return [...rows].sort((a, b) => b.value - a.value);
  }, [activityQuery.data, areaView]);

  const weeklyCohorts = retentionQuery.data?.cohort;
  const promptRows = engagementQuery.data;
  const cohortEmptyLabel = retentionQuery.isLoading ? "Loading" : retentionQuery.isError ? "Unavailable" : "No data";
  const promptEmptyLabel = engagementQuery.isLoading ? "Loading" : engagementQuery.isError ? "Unavailable" : "No data";
  const activityEmptyLabel = (
    activityQuery.isLoading ? "Loading" : activityQuery.isError ? "Unavailable" : "No data"
  );
  const chartTitles = ["Weekly cohorts", "Activity by app area", "Journal prompts used", "Coach P prompts selected"];

  return (
    <div className="space-y-3" data-testid="analytics-engagement-section">
      {(engagementQuery.isError || activityQuery.isError || retentionQuery.isError) && (
        <AnalyticsQueryNotice onRetry={() => {
          void Promise.all([engagementQuery.refetch(), activityQuery.refetch(), retentionQuery.refetch()]);
        }} />
      )}
      <MetricGrid
        groups={engagementOptions}
        indexes={metricIndexes}
        onCycle={(index) => setMetricIndexes((current) => current.map((value, item) => item === index ? (value + 1) % engagementOptions[index].length : value))}
        prefix="engagement"
      />

      <ChartCarousel titles={chartTitles} testId="analytics-engagement-chart-carousel">
        <ChartCard key="weekly-cohorts" title="Cohort activity over time" testId="chart-engagement-weekly-retention">
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-300">Weekly cohorts</span>
            <div className="flex items-center gap-1.5 text-[10px] text-zinc-500">
              <span>Low</span><span className="h-2.5 w-6 rounded-full bg-gradient-to-r from-red-500 to-red-700" />
              <span className="h-2.5 w-6 rounded-full bg-gradient-to-r from-amber-300 to-amber-600" />
              <span className="h-2.5 w-6 rounded-full bg-gradient-to-r from-emerald-300 to-emerald-600" /><span>High</span>
            </div>
          </div>
          {weeklyCohorts?.cohorts.length ? (
            <WeeklyCohortHeatmap cohorts={weeklyCohorts.cohorts} maxOffset={weeklyCohorts.maxOffset} />
          ) : <EmptyChart label={cohortEmptyLabel} />}
        </ChartCard>
        <ChartCard key="activity" title="Activity by app area" testId="chart-engagement-activity-areas">
          <div className="mb-2 flex items-center justify-between gap-3">
            <div className="flex gap-1 rounded-xl border border-white/10 bg-white/[0.025] p-0.5 backdrop-blur-md" role="group" aria-label="Activity breakdown type">
              <Button size="sm" variant={areaView === "areas" ? "secondary" : "ghost"} className={`h-7 rounded-lg px-2 text-[10px] ${areaView === "areas" ? "bg-white/[0.11] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.15)]" : "text-zinc-400"}`} onClick={() => setAreaView("areas")}>App areas</Button>
              <Button size="sm" variant={areaView === "pages" ? "secondary" : "ghost"} className={`h-7 rounded-lg px-2 text-[10px] ${areaView === "pages" ? "bg-white/[0.11] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.15)]" : "text-zinc-400"}`} onClick={() => setAreaView("pages")}>Pages</Button>
            </div>
          </div>
          {activityChart.length === 0 ? <EmptyChart label={activityEmptyLabel} /> : (
            <ResponsiveContainer width="100%" height={Math.max(210, activityChart.length * 34)}>
              <BarChart data={activityChart} layout="vertical" margin={{ top: 4, right: 12, bottom: 4, left: 12 }}>
                <defs>
                  <linearGradient id="analyticsAreaGlass" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#c2410c" stopOpacity={0.96} />
                    <stop offset="72%" stopColor="#ea580c" stopOpacity={0.82} />
                    <stop offset="100%" stopColor="#f97316" stopOpacity={0.7} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#ffffff14" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fill: "#a1a1aa", fontSize: 10 }} tickLine={false} axisLine={{ stroke: "#ffffff20" }} />
                <YAxis type="category" dataKey="label" width={120} tick={{ fill: "#e4e4e7", fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip formatter={(value: unknown) => wholeNumber.format(Number(value))} contentStyle={{ background: "rgba(9,9,11,.94)", border: "1px solid rgba(255,255,255,.18)", borderRadius: 14, backdropFilter: "blur(14px)" }} />
                <Bar dataKey="value" name={areaView === "areas" ? "Events" : "Page views"} fill="url(#analyticsAreaGlass)" stroke="#f97316" strokeOpacity={0.56} strokeWidth={0.8} radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
        <PromptUsageChart
          key="journal-prompts"
          title="Journal prompts used"
          labelKey="question"
          valueKey="uses"
          rows={promptRows?.topJournalPrompts ?? []}
          emptyLabel={promptEmptyLabel}
          testId="chart-engagement-journal-prompts"
        />
        <PromptUsageChart
          key="coach-p-prompts"
          title="Coach P prompts selected"
          labelKey="prompt"
          valueKey="selections"
          rows={promptRows?.topCoachPrompts ?? []}
          emptyLabel={promptEmptyLabel}
          testId="chart-engagement-coach-prompts"
        />
      </ChartCarousel>
    </div>
  );
}

function PromptUsageChart({
  title,
  rows,
  labelKey,
  valueKey,
  emptyLabel,
  testId,
}: {
  title: string;
  rows: Array<Record<string, any>>;
  labelKey: string;
  valueKey: string;
  emptyLabel: string;
  testId: string;
}) {
  const chartData = rows.map((row) => ({ label: String(row[labelKey] || "Unknown prompt"), uses: Number(row[valueKey] || 0), users: Number(row.users || 0) })).sort((a, b) => b.uses - a.uses);
  return (
    <ChartCard title={title} testId={testId}>
      {chartData.length === 0 ? <EmptyChart label={emptyLabel} /> : (
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 12, bottom: 4, left: 12 }}>
            <defs>
              <linearGradient id={`${testId}-glass-fill`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#9a3412" stopOpacity={0.9} />
                <stop offset="68%" stopColor="#ea580c" stopOpacity={0.78} />
                <stop offset="100%" stopColor="#f97316" stopOpacity={0.7} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#ffffff14" horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={{ fill: "#a1a1aa", fontSize: 10 }} tickLine={false} axisLine={{ stroke: "#ffffff20" }} />
            <YAxis type="category" dataKey="label" width={190} tick={{ fill: "#e4e4e7", fontSize: 9 }} tickLine={false} axisLine={false} />
            <Tooltip formatter={(value: unknown, name: string) => [wholeNumber.format(Number(value)), name]} contentStyle={{ background: "rgba(9,9,11,.94)", border: "1px solid rgba(255,255,255,.18)", borderRadius: 14, backdropFilter: "blur(14px)" }} />
            <Bar dataKey="uses" name={title.startsWith("Journal") ? "Uses" : "Selections"} fill={`url(#${testId}-glass-fill)`} stroke="#f97316" strokeOpacity={0.52} strokeWidth={0.8} radius={[0, 8, 8, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}

export function AdminAnalyticsDashboard() {
  const sectionStorageKey = "playr1.admin.analytics.section";
  const threeForThreeAnalytics = useQuery<{
    challengeStarts: number;
    workoutCompletions: { baseline: number; builder: number; personalized: number };
    completedAllWithinSevenDays: number;
    completionSharePercent: number;
  }>({
    queryKey: ["/api/admin/analytics/three-for-three"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/admin/analytics/three-for-three");
      return response.json();
    },
  });
  const [section, setSection] = useState<"business" | "engagement">(() => {
    if (typeof window === "undefined") return "business";
    try {
      return window.localStorage.getItem(sectionStorageKey) === "engagement" ? "engagement" : "business";
    } catch {
      return "business";
    }
  });
  const [leadMagnetOpen, setLeadMagnetOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(sectionStorageKey, section);
    } catch {
      // Keep section tabs usable if browser storage is unavailable.
    }
  }, [section]);

  return (
    <div className="space-y-3" data-testid="section-analytics">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-black uppercase tracking-wide text-white sm:text-3xl" data-testid="text-analytics-title">Analytics</h1>
        <Button
          type="button"
          size="sm"
          onClick={() => setLeadMagnetOpen(true)}
          className="h-9 shrink-0 rounded-full border border-orange-300/65 bg-gradient-to-br from-orange-400 via-orange-600 to-orange-800 px-4 text-xs font-black tracking-wide text-white shadow-[inset_0_1px_2px_rgba(255,255,255,.35),0_0_0_1px_rgba(249,115,22,.2),0_0_18px_rgba(194,65,12,.28)] transition hover:brightness-110 sm:h-10 sm:px-5 sm:text-sm"
          data-testid="button-lead-magnet-analytics"
        >
          <Sparkles className="mr-1.5 h-3.5 w-3.5" />
          Lead magnets
        </Button>
      </div>

      <section className="space-y-2" data-testid="section-three-for-three-analytics">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-orange-300">3 for 3 Challenge</p>
          <p className="mt-1 text-xs text-zinc-500">Starts and completed workouts across all challenge cohorts.</p>
        </div>
        {threeForThreeAnalytics.isLoading ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">{[1, 2, 3, 4, 5].map((item) => <div key={item} className="h-[76px] animate-pulse rounded-xl border border-zinc-800 bg-zinc-900/50" />)}</div>
        ) : threeForThreeAnalytics.isError ? (
          <p className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-400">Challenge reporting is unavailable.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            <StatsCard title="Challenge starts" value={threeForThreeAnalytics.data?.challengeStarts ?? 0} icon={<Users />} testId="stat-three-for-three-starts" compact />
            <StatsCard title="Baseline complete" value={threeForThreeAnalytics.data?.workoutCompletions.baseline ?? 0} icon={<Activity />} testId="stat-three-for-three-baseline" compact />
            <StatsCard title="Builder complete" value={threeForThreeAnalytics.data?.workoutCompletions.builder ?? 0} icon={<Activity />} testId="stat-three-for-three-builder" compact />
            <StatsCard title="Personal workout complete" value={threeForThreeAnalytics.data?.workoutCompletions.personalized ?? 0} icon={<Activity />} testId="stat-three-for-three-personalized" compact />
            <StatsCard title="Finished within seven days" value={`${threeForThreeAnalytics.data?.completionSharePercent ?? 0}%`} icon={<Percent />} testId="stat-three-for-three-finished" compact />
          </div>
        )}
      </section>

      <Dialog open={leadMagnetOpen} onOpenChange={setLeadMagnetOpen}>
        <DialogContent className="flex h-[88dvh] max-h-[calc(100dvh-24px)] w-[calc(100vw-24px)] max-w-5xl flex-col gap-3 overflow-hidden border-white/15 bg-black/95 p-4 text-white backdrop-blur-xl sm:gap-4 sm:p-6">
          <DialogHeader className="shrink-0">
            <DialogTitle className="font-heading text-xl font-black uppercase">Lead magnet analytics</DialogTitle>
            <DialogDescription className="sr-only">Review lead magnet starts, responses, and completed results.</DialogDescription>
          </DialogHeader>
          <LeadMagnetAnalyticsSubTab />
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
            <BusinessAnalyticsView />
          </TabsContent>
          <TabsContent value="engagement" className="mt-0 focus-visible:outline-none">
            <EngagementAnalyticsView />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
