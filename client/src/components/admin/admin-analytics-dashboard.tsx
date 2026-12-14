import { useMemo, useRef, useState, type ReactNode } from "react";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
};

const compactNumber = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const wholeNumber = new Intl.NumberFormat("en-US");
const money = (value: number | null | undefined) =>
  typeof value === "number" && Number.isFinite(value)
    ? `$${value.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
    : "—";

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
    <Card className="min-w-0 overflow-hidden border-zinc-800 bg-black shadow-none" data-testid={testId}>
      <CardHeader className="border-b border-zinc-800 px-3 py-2.5 sm:px-4">
        <CardTitle className="text-sm font-bold uppercase tracking-wide text-white">{title}</CardTitle>
      </CardHeader>
      <CardContent className="p-3 sm:p-4">{children}</CardContent>
    </Card>
  );
}

function ChartCarousel({
  titles,
  index,
  onIndexChange,
  children,
  testId,
}: {
  titles: string[];
  index: number;
  onIndexChange: (index: number) => void;
  children: ReactNode;
  testId: string;
}) {
  const pointerStart = useRef<number | null>(null);
  const wheelAt = useRef(0);
  const cycle = (direction: number) => onIndexChange((index + direction + titles.length) % titles.length);

  return (
    <div
      className="min-w-0 touch-pan-y select-none"
      data-chart-carousel={testId}
      data-testid={testId}
      onPointerDown={(event) => {
        if (event.button !== 0 || (event.target instanceof HTMLElement && event.target.closest("button,input,select"))) return;
        pointerStart.current = event.clientX;
      }}
      onPointerUp={(event) => {
        const start = pointerStart.current;
        pointerStart.current = null;
        if (start !== null && Math.abs(event.clientX - start) >= 48) {
          cycle(event.clientX < start ? 1 : -1);
        }
      }}
      onPointerCancel={() => { pointerStart.current = null; }}
      onWheel={(event) => {
        if (Math.abs(event.deltaX) < 20 || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
        if (Date.now() - wheelAt.current < 450) return;
        wheelAt.current = Date.now();
        cycle(event.deltaX > 0 ? 1 : -1);
      }}
    >
      {children}
      <div className="mt-3 flex justify-center gap-1.5" role="group" aria-label={`${titles[index]} chart ${index + 1} of ${titles.length}`}>
        {titles.map((title, dotIndex) => (
          <button
            key={title}
            type="button"
            onClick={() => onIndexChange(dotIndex)}
            aria-label={`Show ${title}`}
            aria-current={dotIndex === index ? "step" : undefined}
            className={`h-1.5 rounded-full transition-all ${dotIndex === index ? "w-5 bg-orange-500" : "w-1.5 bg-orange-500/30 hover:bg-orange-500/60"}`}
          />
        ))}
      </div>
    </div>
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

function BusinessAnalyticsView() {
  const query = useQuery<BusinessResponse>({
    queryKey: ["/api/admin/analytics/business"],
    queryFn: () => getJson("/api/admin/analytics/business"),
  });
  const [metricIndexes, setMetricIndexes] = useState([0, 0, 0, 0, 0, 0]);
  const [chartIndex, setChartIndex] = useState(0);
  const chartTitles = ["Revenue, expenses & profit", "Expense breakdown", "Subscription mix", "Churn, paid users & LTV"];

  const monthlyRows = query.data?.revenue?.monthly ?? [];
  const expenseByMonth = new Map((query.data?.expenses?.monthly ?? []).map((row) => [row.month, Number(row.totalExpenses || 0)]));
  const nowYear = new Date().getFullYear().toString();
  const monthRows = monthlyRows.map((row) => {
    const expenses = expenseByMonth.get(row.month) ?? 0;
    const paidUsers = Number(row.paidUsers || 0);
    const ltvMonths = Number(query.data?.ltv?.averagePaidMonths || 0);
    const activeSubscriptions = Number(row.activeSubscriptionsAtStart || 0);
    const churned = Number(row.churnedSubscriptions || 0);
    return {
      ...row,
      label: new Date(`${row.month}-01T00:00:00`).toLocaleDateString(undefined, { month: "short", year: "2-digit" }),
      expenses,
      profit: Number(row.revenue || 0) - expenses,
      churnRate: activeSubscriptions > 0 ? (churned / activeSubscriptions) * 100 : 0,
      ltv: paidUsers > 0 && ltvMonths > 0 ? (Number(row.revenue || 0) / paidUsers) * ltvMonths : null,
    };
  });
  const currentMonth = monthRows[monthRows.length - 1];
  const yearRows = monthRows.filter((row) => row.month.startsWith(nowYear));
  const currentYearExpense = yearRows.reduce((sum, row) => sum + row.expenses, 0);
  const currentYearProfit = Number(query.data?.revenue?.thisYear ?? 0) - currentYearExpense;
  const yearStartingSubscriptions = yearRows[0]?.activeSubscriptions ?? 0;
  const yearChurnCount = yearRows.reduce((sum, row) => sum + Number(row.churnedSubscriptions || 0), 0);
  const yearChurnRate = yearStartingSubscriptions > 0 ? (yearChurnCount / yearStartingSubscriptions) * 100 : null;
  const monthChurnRate = currentMonth?.activeSubscriptions
    ? (Number(currentMonth.churnedSubscriptions || 0) / currentMonth.activeSubscriptions) * 100
    : query.data?.churn?.churnRate30d ?? null;

  const businessOptions: MetricOption[][] = [
    [
      { label: "Revenue · month", value: money(query.data?.revenue?.thisMonth), icon: <DollarSign /> },
      { label: "Revenue · year", value: money(query.data?.revenue?.thisYear), icon: <DollarSign /> },
    ],
    [
      { label: "Profit · month", value: money(Number(query.data?.revenue?.thisMonth || 0) - Number(currentMonth?.expenses || 0)), icon: <ChartNoAxesCombined /> },
      { label: "Profit · year", value: money(currentYearProfit), icon: <ChartNoAxesCombined /> },
    ],
    [
      { label: "Expenses · month", value: money(currentMonth?.expenses), icon: <DollarSign /> },
      { label: "Expenses · year", value: money(currentYearExpense), icon: <DollarSign /> },
    ],
    [
      { label: "Estimated LTV", value: query.data?.ltv?.dataAvailable ? money(query.data.ltv.estimatedLtv) : "—", icon: <Users /> },
      { label: "Average paid months", value: query.data?.ltv?.dataAvailable ? `${Number(query.data.ltv.averagePaidMonths).toFixed(1)} mo` : "—", icon: <Clock3 /> },
    ],
    [
      { label: "Churn rate · month", value: monthChurnRate == null ? "—" : `${monthChurnRate.toFixed(1)}%`, icon: <Percent /> },
      { label: "Churn rate · year", value: yearChurnRate == null ? "—" : `${yearChurnRate.toFixed(1)}%`, icon: <Percent /> },
    ],
    [
      { label: "Paid users · month", value: wholeNumber.format(Number(query.data?.revenue?.paidThisMonth || 0)), icon: <Users /> },
      { label: "Paid users · year", value: wholeNumber.format(Number(query.data?.revenue?.paidThisYear || 0)), icon: <Users /> },
    ],
  ];

  const expenseCategories = (query.data?.expenses?.categories ?? []).map((category) => ({
    name: category.label,
    value: category.amount == null ? null : Number(category.amount),
    status: category.status,
    note: category.note,
  }));
  const expensePieCategories = expenseCategories.filter((category) => category.value != null && category.value > 0);
  const subscriptionMix = (query.data?.subscriptionMix ?? [])
    .filter((item) => item.interval === "month" || item.interval === "year")
    .map((item) => ({ name: item.interval === "year" ? "Annual" : "Monthly", value: item.subscriptions }));

  if (query.isLoading) return <AnalyticsLoading />;
  if (query.isError || !query.data) return <AnalyticsError label="Business analytics" retry={() => void query.refetch()} />;

  return (
    <div className="space-y-3" data-testid="analytics-business-section">
      <MetricGrid
        groups={businessOptions}
        indexes={metricIndexes}
        onCycle={(index) => setMetricIndexes((current) => current.map((value, item) => item === index ? (value + 1) % businessOptions[index].length : value))}
        prefix="business"
      />

      <ChartCarousel titles={chartTitles} index={chartIndex} onIndexChange={setChartIndex} testId="analytics-business-chart-carousel">
        {chartIndex === 0 && (
          <ChartCard title={chartTitles[0]} testId="chart-business-profit-revenue-expense">
            {monthRows.length === 0 ? <EmptyChart label="No monthly revenue or expense history yet." /> : (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={monthRows} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
                  <CartesianGrid stroke="#27272a" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: "#a1a1aa", fontSize: 10 }} tickLine={false} axisLine={{ stroke: "#3f3f46" }} />
                  <YAxis tickFormatter={(value) => `$${compactNumber.format(Number(value))}`} tick={{ fill: "#a1a1aa", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(value: unknown, name: string) => [money(Number(value)), name]} contentStyle={{ background: "#09090b", border: "1px solid #3f3f46", borderRadius: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 10, color: "#a1a1aa" }} />
                  <Area type="monotone" dataKey="revenue" name="Revenue" stroke={chartColors.orange} fill={chartColors.orange} fillOpacity={0.12} strokeWidth={2.5} />
                  <Area type="monotone" dataKey="expenses" name="Expenses" stroke={chartColors.red} fill={chartColors.red} fillOpacity={0.08} strokeWidth={2} />
                  <Area type="monotone" dataKey="profit" name="Profit" stroke={chartColors.green} fill={chartColors.green} fillOpacity={0.08} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        )}
        {chartIndex === 1 && (
          <ChartCard title={chartTitles[1]} testId="chart-business-expense-breakdown">
            {expensePieCategories.length === 0 ? <EmptyChart label="No tracked or estimated expense totals are available." /> : (
              <div className="grid items-center gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(180px,.8fr)]">
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={expensePieCategories} dataKey="value" nameKey="name" innerRadius={58} outerRadius={96} paddingAngle={3} stroke="none">
                      {expensePieCategories.map((item, index) => <Cell key={item.name} fill={[chartColors.orange, chartColors.white, chartColors.zinc, chartColors.red][index % 4]} />)}
                    </Pie>
                    <Tooltip formatter={(value: unknown) => money(Number(value))} contentStyle={{ background: "#09090b", border: "1px solid #3f3f46", borderRadius: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2">
                  {expenseCategories.map((item, index) => (
                    <div key={item.name} className="flex items-center justify-between gap-3 border-b border-zinc-800 py-2 text-xs last:border-b-0">
                      <span className="flex min-w-0 items-center gap-2 text-zinc-300"><span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: [chartColors.orange, chartColors.white, chartColors.zinc, chartColors.red][index % 4] }} />{item.name}<span className="text-zinc-500">{item.status === "tracked" ? "tracked estimate" : item.status === "estimated" ? "estimated" : item.status === "not_connected" ? "unavailable" : ""}</span></span>
                      <span className="shrink-0 font-bold text-white">{item.value == null ? "—" : money(item.value)}</span>
                    </div>
                  ))}
                </div>
                <p className="text-[10px] text-zinc-500 sm:col-span-2">Hosting and storage costs are not connected. Tracked AI costs and estimated Stripe fees are shown separately.</p>
              </div>
            )}
          </ChartCard>
        )}
        {chartIndex === 2 && (
          <ChartCard title={chartTitles[2]} testId="chart-business-subscription-mix">
            {subscriptionMix.length === 0 ? <EmptyChart label="No active monthly or annual subscriptions are available." /> : (
              <div className="grid items-center gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(180px,.8fr)]">
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={subscriptionMix} dataKey="value" nameKey="name" innerRadius={58} outerRadius={96} paddingAngle={3} stroke="none">
                      {subscriptionMix.map((item) => <Cell key={item.name} fill={item.name === "Monthly" ? chartColors.orange : chartColors.white} />)}
                    </Pie>
                    <Tooltip formatter={(value: unknown) => `${wholeNumber.format(Number(value))} active subscriptions`} contentStyle={{ background: "#09090b", border: "1px solid #3f3f46", borderRadius: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-3">
                  {subscriptionMix.map((item) => (
                    <div key={item.name} className="flex items-center justify-between border-b border-zinc-800 py-2 text-sm last:border-b-0">
                      <span className="flex items-center gap-2 text-zinc-300"><span className={`h-2.5 w-2.5 rounded-full ${item.name === "Monthly" ? "bg-orange-500" : "bg-zinc-100"}`} />{item.name}</span>
                      <span className="font-black text-white">{wholeNumber.format(item.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </ChartCard>
        )}
        {chartIndex === 3 && (
          <ChartCard title={chartTitles[3]} testId="chart-business-churn-paid-ltv">
            {monthRows.length === 0 ? <EmptyChart label="No subscription history is available yet." /> : (
              <>
                <ResponsiveContainer width="100%" height={280}>
                  <ComposedChart data={monthRows} margin={{ top: 8, right: 42, bottom: 0, left: -12 }}>
                    <CartesianGrid stroke="#27272a" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: "#a1a1aa", fontSize: 10 }} tickLine={false} axisLine={{ stroke: "#3f3f46" }} />
                    <YAxis yAxisId="churn" tickFormatter={(value) => `${Number(value).toFixed(0)}%`} tick={{ fill: "#a1a1aa", fontSize: 9 }} tickLine={false} axisLine={false} />
                    <YAxis yAxisId="paid" orientation="right" tickFormatter={(value) => compactNumber.format(Number(value))} tick={{ fill: "#a1a1aa", fontSize: 9 }} tickLine={false} axisLine={false} />
                    <YAxis yAxisId="ltv" orientation="right" hide />
                    <Tooltip formatter={(value: unknown, name: string) => {
                      if (name === "Churn rate") return [`${Number(value).toFixed(1)}%`, name];
                      if (name === "Estimated LTV") return [money(Number(value)), name];
                      return [wholeNumber.format(Number(value)), name];
                    }} contentStyle={{ background: "#09090b", border: "1px solid #3f3f46", borderRadius: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 10, color: "#a1a1aa" }} />
                    <Area yAxisId="paid" type="monotone" dataKey="paidUsers" name="Paid users" stroke={chartColors.white} fill={chartColors.white} fillOpacity={0.08} strokeWidth={2} />
                    <Line yAxisId="churn" type="monotone" dataKey="churnRate" name="Churn rate" stroke={chartColors.orange} strokeWidth={2.5} dot={{ r: 2 }} />
                    <Line yAxisId="ltv" type="monotone" dataKey="ltv" name="Estimated LTV" stroke={chartColors.green} strokeWidth={2} dot={false} connectNulls={false} />
                  </ComposedChart>
                </ResponsiveContainer>
                <p className="mt-2 text-[10px] text-zinc-500">Estimated LTV uses each month’s revenue per paying customer multiplied by current average paid tenure. Churn uses cancellations divided by subscriptions active at the start of each month.</p>
              </>
            )}
          </ChartCard>
        )}
      </ChartCarousel>
    </div>
  );
}

function EngagementAnalyticsView({ additionalContent }: { additionalContent?: ReactNode }) {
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
  const [chartIndex, setChartIndex] = useState(0);
  const [areaView, setAreaView] = useState<"areas" | "pages">("areas");
  const chartTitles = ["Weekly funnel drop-off", "Activity by app area", "Journal prompts used", "Coach P prompts selected"];

  const periods = overviewQuery.data?.periods ?? [];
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
    const cohorts = retentionQuery.data?.cohort?.cohorts ?? [];
    const maxOffset = Math.min(retentionQuery.data?.cohort?.maxOffset ?? 0, 11);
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
  }, [retentionQuery.data]);

  const activityChart = useMemo(() => {
    const rows = areaView === "areas"
      ? (activityQuery.data?.areas ?? []).map((item) => ({ label: item.area, value: item.events }))
      : (activityQuery.data?.topPages ?? []).slice(0, 10).map((item) => ({ label: item.page, value: item.views }));
    return [...rows].sort((a, b) => a.value - b.value);
  }, [activityQuery.data, areaView]);

  if (overviewQuery.isLoading) return <AnalyticsLoading />;
  if (overviewQuery.isError || !overviewQuery.data) return <AnalyticsError label="Engagement analytics" retry={() => void overviewQuery.refetch()} />;

  return (
    <div className="space-y-3" data-testid="analytics-engagement-section">
      <MetricGrid
        groups={engagementOptions}
        indexes={metricIndexes}
        onCycle={(index) => setMetricIndexes((current) => current.map((value, item) => item === index ? (value + 1) % engagementOptions[index].length : value))}
        prefix="engagement"
      />

      <ChartCarousel titles={chartTitles} index={chartIndex} onIndexChange={setChartIndex} testId="analytics-engagement-chart-carousel">
        {chartIndex === 0 && (
          <ChartCard title={chartTitles[0]} testId="chart-engagement-weekly-retention">
            {retentionQuery.isLoading ? <Skeleton className="h-[280px] w-full bg-zinc-900" /> : retentionQuery.isError ? (
              <div className="flex h-[280px] flex-col items-center justify-center gap-3 text-sm text-zinc-500">
                <span>Weekly retention could not load.</span>
                <Button size="sm" variant="outline" className="border-zinc-700" onClick={() => void retentionQuery.refetch()}>Retry</Button>
              </div>
            ) : retentionChart.length === 0 ? <EmptyChart label="No weekly signup cohorts are available yet." /> : (
              <>
                <ResponsiveContainer width="100%" height={280}>
                  <ComposedChart data={retentionChart} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
                    <CartesianGrid stroke="#27272a" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: "#a1a1aa", fontSize: 10 }} tickLine={false} axisLine={{ stroke: "#3f3f46" }} />
                    <YAxis yAxisId="users" allowDecimals={false} tick={{ fill: "#a1a1aa", fontSize: 10 }} tickLine={false} axisLine={false} />
                    <YAxis yAxisId="rate" orientation="right" domain={[0, 100]} tickFormatter={(value) => `${value}%`} tick={{ fill: "#a1a1aa", fontSize: 10 }} tickLine={false} axisLine={false} />
                    <Tooltip formatter={(value: unknown, name: string) => name === "Retained" ? [`${Number(value).toFixed(1)}%`, name] : [wholeNumber.format(Number(value)), name]} labelFormatter={(label, payload) => {
                      const row = payload?.[0]?.payload as { cohorts?: number } | undefined;
                      return `${label}${row?.cohorts ? ` · ${row.cohorts} mature cohorts` : ""}`;
                    }} contentStyle={{ background: "#09090b", border: "1px solid #3f3f46", borderRadius: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 10, color: "#a1a1aa" }} />
                    <Area yAxisId="users" type="monotone" dataKey="activeUsers" name="Active users" stroke={chartColors.orange} fill={chartColors.orange} fillOpacity={0.14} strokeWidth={2.5} />
                    <Line yAxisId="rate" type="monotone" dataKey="retainedPct" name="Retained" stroke={chartColors.white} strokeWidth={2} dot={{ r: 2 }} />
                  </ComposedChart>
                </ResponsiveContainer>
                <p className="mt-2 text-[10px] text-zinc-500">Weekly activity by signup cohort. Each point includes only cohorts old enough to reach that week.</p>
              </>
            )}
          </ChartCard>
        )}
        {chartIndex === 1 && (
          <ChartCard title={chartTitles[1]} testId="chart-engagement-activity-areas">
            <div className="mb-2 flex items-center justify-between gap-3">
              <div className="flex gap-1 rounded-lg border border-zinc-800 p-0.5" role="group" aria-label="Activity breakdown type">
                <Button size="sm" variant={areaView === "areas" ? "secondary" : "ghost"} className="h-7 px-2 text-[10px]" onClick={() => setAreaView("areas")}>App areas</Button>
                <Button size="sm" variant={areaView === "pages" ? "secondary" : "ghost"} className="h-7 px-2 text-[10px]" onClick={() => setAreaView("pages")}>Pages</Button>
              </div>
              <span className="text-[10px] text-zinc-500">Past 30 days</span>
            </div>
            {activityQuery.isLoading ? <Skeleton className="h-[250px] w-full bg-zinc-900" /> : activityQuery.isError ? (
              <div className="flex h-[250px] flex-col items-center justify-center gap-3 text-sm text-zinc-500">
                <span>Activity by area could not load.</span>
                <Button size="sm" variant="outline" className="border-zinc-700" onClick={() => void activityQuery.refetch()}>Retry</Button>
              </div>
            ) : activityChart.length === 0 ? <EmptyChart label="No page or feature activity is available yet." /> : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={activityChart} layout="vertical" margin={{ top: 4, right: 12, bottom: 4, left: 12 }}>
                  <CartesianGrid stroke="#27272a" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fill: "#a1a1aa", fontSize: 10 }} tickLine={false} axisLine={{ stroke: "#3f3f46" }} />
                  <YAxis type="category" dataKey="label" width={120} tick={{ fill: "#d4d4d8", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(value: unknown) => wholeNumber.format(Number(value))} contentStyle={{ background: "#09090b", border: "1px solid #3f3f46", borderRadius: 12 }} />
                  <Bar dataKey="value" name={areaView === "areas" ? "Events" : "Page views"} fill={chartColors.orange} radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        )}
        {chartIndex === 2 && (
          <PromptUsageChart
            title={chartTitles[2]}
            labelKey="question"
            valueKey="uses"
            rows={overviewQuery.data.topJournalPrompts}
            loading={false}
            testId="chart-engagement-journal-prompts"
          />
        )}
        {chartIndex === 3 && (
          <PromptUsageChart
            title={chartTitles[3]}
            labelKey="prompt"
            valueKey="selections"
            rows={overviewQuery.data.topCoachPrompts}
            loading={false}
            testId="chart-engagement-coach-prompts"
          />
        )}
      </ChartCarousel>

      <section className="space-y-2 pt-1" aria-label="Acquisition analytics" data-testid="analytics-lead-magnets">
        <h2 className="font-heading text-lg font-black uppercase tracking-wide text-white">Acquisition · Lead magnets</h2>
        <LeadMagnetAnalyticsSubTab />
      </section>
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
  const chartData = rows.map((row) => ({ label: String(row[labelKey] || "Unknown prompt"), uses: Number(row[valueKey] || 0), users: Number(row.users || 0) })).sort((a, b) => a.uses - b.uses);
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
  const pointerStart = useRef<number | null>(null);
  const wheelAt = useRef(0);
  const goToAdjacentSection = (direction: number) => {
    setSection((current) => current === "business"
      ? (direction > 0 ? "engagement" : "business")
      : (direction > 0 ? "engagement" : "business"));
  };

  return (
    <div className="space-y-3" data-testid="section-analytics">
      <Tabs value={section} onValueChange={(value) => {
        if (value === "business" || value === "engagement") setSection(value);
      }}>
        <TabsList className="grid h-9 w-full max-w-[520px] grid-cols-2 gap-1 rounded-xl border border-zinc-800/80 bg-zinc-950/80 p-0.5">
          <TabsTrigger value="business" data-testid="tab-analytics-business" className="h-8 rounded-lg text-[10px] font-bold uppercase tracking-[0.12em] data-[state=active]:bg-white/[0.05] data-[state=active]:text-white data-[state=active]:shadow-[0_0_12px_rgba(255,255,255,0.08)]">Business</TabsTrigger>
          <TabsTrigger value="engagement" data-testid="tab-analytics-engagement" className="h-8 rounded-lg text-[10px] font-bold uppercase tracking-[0.12em] data-[state=active]:bg-white/[0.05] data-[state=active]:text-white data-[state=active]:shadow-[0_0_12px_rgba(255,255,255,0.08)]">Events &amp; Funnel</TabsTrigger>
        </TabsList>

        <div
          className="mt-3 touch-pan-y"
          onPointerDown={(event) => {
            if (event.button !== 0 || (event.target instanceof HTMLElement && event.target.closest("[data-chart-carousel],select,input"))) return;
            pointerStart.current = event.clientX;
          }}
          onPointerUp={(event) => {
            const start = pointerStart.current;
            pointerStart.current = null;
            if (start !== null && Math.abs(event.clientX - start) >= 56) goToAdjacentSection(event.clientX < start ? 1 : -1);
          }}
          onPointerCancel={() => { pointerStart.current = null; }}
          onWheel={(event) => {
            if (event.target instanceof HTMLElement && event.target.closest("[data-chart-carousel]")) return;
            if (Math.abs(event.deltaX) < 25 || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
            if (Date.now() - wheelAt.current < 500) return;
            wheelAt.current = Date.now();
            goToAdjacentSection(event.deltaX > 0 ? 1 : -1);
          }}
        >
          <TabsContent value="business" className="mt-0 focus-visible:outline-none">
            <BusinessAnalyticsView />
          </TabsContent>
          <TabsContent value="engagement" className="mt-0 focus-visible:outline-none">
            <EngagementAnalyticsView additionalContent={additionalContent} />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
