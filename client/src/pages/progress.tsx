import { useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useSearch } from "wouter";
import { nativeFetch, statsUrl } from "@/lib/queryClient";
import { QueryError } from "@/components/query-error";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  buildDashboardShootingProjection,
  createSampleShootingBaselineHistory,
  SHOOTING_PROJECTION_SERIES,
  type ShootingBaselineHistoryEntry,
} from "@/lib/dashboard-shooting-projection";
import { StatsCard } from "@/components/stats-card";
import { RetainedDashboardStatIcon } from "@/components/retained-dashboard-stat-icon";
import dribbleBounceDrawnIcon from "@/assets/stat-icons/dribble-bounce-drawn.svg";
import netIcon from "@/assets/stat-icons/net.svg";
import threeFingersIcon from "@/assets/stat-icons/three-fingers.svg";
import { ShootingHeatmap, type ShotData } from "@/components/shooting-heatmap";
import { DashboardShareDialog } from "@/components/dashboard-share-dialog";
import { GiBasketballBall, GiBasketballBasket, GiWhistle } from "react-icons/gi";
import {
  EMPTY_SHOT_HEATMAP_BASELINES,
  type ShotHeatmapBaselineResponse,
} from "@shared/shot-heatmap";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Area,
  AreaChart,
} from "recharts";
import {
  TrendingUp,
  Clock,
  Target,
  Zap,
  Crosshair,
  CircleDot,
  Flame,
  HandMetal,
  BarChart3,
  Activity,
  PlayCircle,
  BookOpen,
  Dumbbell,
  ClipboardCheck,
  TrendingDown,
  LineChart,
  ChevronLeft,
  Share2,
  ChevronDown,
  Plus,
} from "lucide-react";

const CHART_COLORS = ["#f97316", "#22c55e", "#3b82f6", "#8b5cf6", "#ec4899", "#14b8a6", "#ef4444"];

const categoryLabels: Record<string, string> = {
  "ball-handling": "Ball Handling",
  "shooting": "Shooting",
  "passing": "Passing",
  "finishing": "Finishing",
  "defense": "Defense",
  "film-session": "Film Session",
  "workouts": "Workouts",
  "basketball-iq": "Basketball IQ",
};

type TimePeriod = "daily" | "weekly" | "monthly" | "annual";
const TIME_PERIODS: TimePeriod[] = ["daily", "weekly", "monthly", "annual"];

type TrainingStatDef = {
  key: string;
  title: string;
  icon: React.ReactNode;
  format?: (val: number) => string;
  testId: string;
  skillType: string;
};

const TRAINING_STAT_DEFS: TrainingStatDef[] = [
  { key: "totalShotsMade", title: "Total Shots Made", icon: <img src={netIcon} alt="" className="h-5 w-5 brightness-0 invert" />, testId: "stats-total-shots", skillType: "shooting" },
  { key: "threePointersMade", title: "3-Pointers Made", icon: <img src={threeFingersIcon} alt="" className="h-5 w-5 brightness-0 invert" />, testId: "stats-three-pointers", skillType: "shooting" },
  { key: "freeThrowsMade", title: "Free Throws Made", icon: <Activity className="h-5 w-5" />, testId: "stats-free-throws", skillType: "shooting" },
  { key: "fgPct", title: "Field Goal %", icon: <Crosshair className="h-5 w-5" />, format: (v) => `${v}%`, testId: "stats-field-goal-pct", skillType: "shooting" },
  { key: "midRangeMade", title: "Mid-Range Shots", icon: <RetainedDashboardStatIcon name="mid-range" className="h-7 w-7" />, testId: "stats-mid-range", skillType: "shooting" },
  { key: "layupsMade", title: "Layups Made", icon: <GiBasketballBasket className="h-5 w-5" />, testId: "stats-layups", skillType: "finishing" },
  { key: "timeBallHandling", title: "Ball Handling", icon: <HandMetal className="h-7 w-7" />, testId: "stats-ball-handling", skillType: "ball-handling" },
  { key: "leftHandBallHandling", title: "Left-Hand Handling", icon: <HandMetal className="h-7 w-7" />, testId: "stats-left-hand", skillType: "ball-handling" },
  { key: "rightHandBallHandling", title: "Right-Hand Handling", icon: <HandMetal className="h-7 w-7" />, testId: "stats-right-hand", skillType: "ball-handling" },
  { key: "passesMade", title: "Passes Made", icon: <Crosshair className="h-7 w-7" />, testId: "stats-passes", skillType: "passing" },
];

type SkillTab = { key: string; label: string };

const SKILL_TABS: SkillTab[] = [
  { key: "all", label: "All" },
  { key: "shooting", label: "Shooting" },
  { key: "ball-handling", label: "Ball Handling" },
  { key: "passing", label: "Passing" },
  { key: "finishing", label: "Finishing" },
  { key: "defense", label: "Defense" },
  { key: "basketball-iq", label: "Basketball IQ" },
  { key: "workouts", label: "Workouts" },
];

const TIME_PERIOD_LABELS: Record<TimePeriod, string> = {
  daily: "Today",
  weekly: "This Week",
  monthly: "This Month",
  annual: "This Year",
};
const TIME_PERIOD_BUTTON_LABELS: Record<TimePeriod, string> = {
  daily: "Today",
  weekly: "Week",
  monthly: "Month",
  annual: "Year",
};

type TrendPoint = {
  label: string;
  shotsMade: number; shotsAttempted: number; workouts: number;
  fieldGoalsMade: number; fieldGoalsAttempted: number;
  threesMade: number; threesAttempted: number;
  freeThrowsMade: number; freeThrowsAttempted: number;
  layupsMade: number; layupsAttempted: number;
  midRangeMade: number; midRangeAttempted: number;
  minutes: number; sessions: number;
};

type MetricKey =
  | "shotsMade" | "shotsAttempted" | "threesMade"
  | "freeThrowsMade" | "layupsMade" | "midRangeMade"
  | "minutes" | "sessions"
  | "fgPct" | "threePct" | "midRangePct";

type MetricDef = {
  key: MetricKey;
  label: string;
  color: string;
  isPercent?: boolean;
  getValue: (p: TrendPoint) => number;
  formatTooltip: (v: number) => string;
};

const METRIC_DEFS: MetricDef[] = [
  {
    key: "shotsMade", label: "Shots Made", color: "#f97316",
    getValue: p => p.shotsMade,
    formatTooltip: v => `${v} shots made`,
  },
  {
    key: "shotsAttempted", label: "Shots Taken", color: "#fb923c",
    getValue: p => p.shotsAttempted,
    formatTooltip: v => `${v} shots taken`,
  },
  {
    key: "threesMade", label: "3's Made", color: "#22c55e",
    getValue: p => p.threesMade,
    formatTooltip: v => `${v} 3-pointers made`,
  },
  {
    key: "freeThrowsMade", label: "Free Throws Made", color: "#3b82f6",
    getValue: p => p.freeThrowsMade,
    formatTooltip: v => `${v} free throws made`,
  },
  {
    key: "layupsMade", label: "Layups Made", color: "#8b5cf6",
    getValue: p => p.layupsMade,
    formatTooltip: v => `${v} layups made`,
  },
  {
    key: "midRangeMade", label: "Mid-Range Made", color: "#ec4899",
    getValue: p => p.midRangeMade,
    formatTooltip: v => `${v} mid-range shots made`,
  },
  {
    key: "minutes", label: "Minutes Trained", color: "#14b8a6",
    getValue: p => p.minutes,
    formatTooltip: v => `${v} min`,
  },
  {
    key: "sessions", label: "Drills Completed", color: "#f59e0b",
    getValue: p => p.sessions,
    formatTooltip: v => `${v} drills`,
  },
  {
    key: "fgPct", label: "FG%", color: "#70f06a", isPercent: true,
    getValue: p => p.fieldGoalsAttempted > 0 ? Math.round((p.fieldGoalsMade / p.fieldGoalsAttempted) * 100) : 0,
    formatTooltip: v => `${v}%`,
  },
  {
    key: "threePct", label: "3-Point %", color: "#ffd84d", isPercent: true,
    getValue: p => p.threesAttempted > 0 ? Math.round((p.threesMade / p.threesAttempted) * 100) : 0,
    formatTooltip: v => `${v}%`,
  },
  {
    key: "midRangePct", label: "Mid-Range %", color: "#ff5364", isPercent: true,
    getValue: p => p.midRangeAttempted > 0 ? Math.round((p.midRangeMade / p.midRangeAttempted) * 100) : 0,
    formatTooltip: v => `${v}%`,
  },
];

type SvgPoint = { x: number; y: number };
type DashboardPage = "completion" | "shooting";

const DASHBOARD_PAGE_STORAGE_KEY = "playr1-dashboard-page";
const DASHBOARD_CHART_INDEX_STORAGE_KEY = "playr1-dashboard-chart-indexes";
const DASHBOARD_TIME_PERIOD_STORAGE_KEY = "playr1-dashboard-time-period";
type DashboardChartIndexes = Record<DashboardPage, number>;

function readSavedDashboardTimePeriod(defaultPeriod: TimePeriod): TimePeriod {
  if (typeof window === "undefined") return defaultPeriod;
  try {
    const savedPeriod = window.localStorage.getItem(DASHBOARD_TIME_PERIOD_STORAGE_KEY);
    return savedPeriod && TIME_PERIODS.includes(savedPeriod as TimePeriod)
      ? savedPeriod as TimePeriod
      : defaultPeriod;
  } catch (error) {
    console.warn("Could not read the saved dashboard time range.", error);
    return defaultPeriod;
  }
}

function saveDashboardTimePeriod(period: TimePeriod): void {
  try {
    window.localStorage.setItem(DASHBOARD_TIME_PERIOD_STORAGE_KEY, period);
  } catch (error) {
    console.warn("Could not save the dashboard time range.", error);
  }
}

function readSavedDashboardChartIndexes(): DashboardChartIndexes {
  if (typeof window === "undefined") return { completion: 0, shooting: 0 };
  try {
    const raw = window.localStorage.getItem(DASHBOARD_CHART_INDEX_STORAGE_KEY);
    if (!raw) return { completion: 0, shooting: 0 };
    const saved = JSON.parse(raw) as Partial<DashboardChartIndexes>;
    return {
      completion: Number.isInteger(saved.completion) && saved.completion! >= 0 && saved.completion! < 3 ? saved.completion! : 0,
      shooting: Number.isInteger(saved.shooting) && saved.shooting! >= 0 && saved.shooting! < 2 ? saved.shooting! : 0,
    };
  } catch (error) {
    console.warn("Could not read the saved dashboard chart pages.", error);
    return { completion: 0, shooting: 0 };
  }
}

function saveDashboardChartIndex(page: DashboardPage, index: number): void {
  try {
    const raw = window.localStorage.getItem(DASHBOARD_CHART_INDEX_STORAGE_KEY);
    const saved = raw ? JSON.parse(raw) as Partial<DashboardChartIndexes> : {};
    window.localStorage.setItem(
      DASHBOARD_CHART_INDEX_STORAGE_KEY,
      JSON.stringify({ ...saved, [page]: index }),
    );
  } catch (error) {
    console.warn("Could not save the dashboard chart page.", error);
  }
}

function readSavedDashboardPage(): DashboardPage | null {
  if (typeof window === "undefined") return null;
  try {
    const savedPage = window.localStorage.getItem(DASHBOARD_PAGE_STORAGE_KEY);
    return savedPage === "completion" || savedPage === "shooting" ? savedPage : null;
  } catch (error) {
    console.warn("Could not read the saved dashboard view.", error);
    return null;
  }
}

function saveDashboardPage(page: DashboardPage): void {
  try {
    window.localStorage.setItem(DASHBOARD_PAGE_STORAGE_KEY, page);
  } catch (error) {
    console.warn("Could not save the dashboard view.", error);
  }
}

function smoothSvgPath(points: SvgPoint[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M${points[0].x},${points[0].y}`;

  let path = `M${points[0].x},${points[0].y}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const previous = points[Math.max(0, index - 1)];
    const current = points[index];
    const next = points[index + 1];
    const following = points[Math.min(points.length - 1, index + 2)];
    const minY = Math.min(current.y, next.y) - 2;
    const maxY = Math.max(current.y, next.y) + 2;
    const control1 = {
      x: current.x + (next.x - previous.x) / 6,
      y: Math.max(minY, Math.min(maxY, current.y + (next.y - previous.y) / 6)),
    };
    const control2 = {
      x: next.x - (following.x - current.x) / 6,
      y: Math.max(minY, Math.min(maxY, next.y - (following.y - current.y) / 6)),
    };
    path += ` C${control1.x},${control1.y} ${control2.x},${control2.y} ${next.x},${next.y}`;
  }
  return path;
}

function createSampleTrainingTrends(period: TimePeriod, now: Date = new Date()): TrendPoint[] {
  const bucketDates: Date[] = [];
  if (period === "annual") {
    for (let month = 0; month < 12; month += 1) {
      bucketDates.push(new Date(now.getFullYear(), month, 1));
    }
  } else if (period === "monthly") {
    for (let day = 1; day <= now.getDate(); day += 1) {
      bucketDates.push(new Date(now.getFullYear(), now.getMonth(), day));
    }
  } else {
    for (let daysAgo = 6; daysAgo >= 0; daysAgo -= 1) {
      const date = new Date(now);
      date.setDate(now.getDate() - daysAgo);
      bucketDates.push(date);
    }
  }

  return bucketDates.map((date, index) => {
    const rhythm = Math.sin(index * 1.37) * 0.17 + Math.cos(index * 0.63) * 0.1;
    const shotsAttempted = Math.max(18, Math.round((period === "annual" ? 390 : period === "monthly" ? 52 : 38) * (1 + rhythm)));
    const shotsMade = Math.round(shotsAttempted * (0.48 + Math.sin(index * 0.82) * 0.045));
    const threesAttempted = Math.round(shotsAttempted * 0.38);
    const threesMade = Math.round(threesAttempted * (0.34 + Math.cos(index * 0.71) * 0.04));
    const freeThrowsAttempted = Math.round(shotsAttempted * 0.15);
    const freeThrowsMade = Math.round(freeThrowsAttempted * 0.76);
    const fieldGoalsAttempted = shotsAttempted - freeThrowsAttempted;
    const fieldGoalsMade = shotsMade - freeThrowsMade;
    const sessions = Math.max(1, Math.round((period === "annual" ? 18 : period === "monthly" ? 4 : 2) * (1 + rhythm * 0.65)));
    const workouts = Math.max(1, Math.round(sessions * 0.34));
    const minutes = Math.round(sessions * (period === "annual" ? 42 : 34));
    const label = period === "annual"
      ? date.toLocaleDateString("en-US", { month: "short" })
      : period === "monthly"
        ? date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
        : date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

    return {
      label,
      shotsMade,
      shotsAttempted,
      workouts,
      fieldGoalsMade,
      fieldGoalsAttempted,
      threesMade,
      threesAttempted,
      freeThrowsMade,
      freeThrowsAttempted,
      layupsMade: Math.round(shotsMade * 0.2),
      layupsAttempted: Math.round(shotsAttempted * 0.22),
      midRangeMade: Math.round(shotsMade * 0.3),
      midRangeAttempted: Math.round(shotsAttempted * 0.32),
      minutes,
      sessions,
    };
  });
}

export default function ProgressPage() {
  const [timePeriod, setTimePeriod] = useState<TimePeriod>(() =>
    readSavedDashboardTimePeriod(import.meta.env.DEV ? "annual" : "weekly"),
  );
  const nextTimePeriod = TIME_PERIODS[(TIME_PERIODS.indexOf(timePeriod) + 1) % TIME_PERIODS.length];
  const [selectedDashboardPage, setSelectedDashboardPage] = useState<DashboardPage | null>(readSavedDashboardPage);
  const [savedChartIndexes, setSavedChartIndexes] = useState<DashboardChartIndexes>(readSavedDashboardChartIndexes);
  const [selectedMetric, setSelectedMetric] = useState<MetricKey>("shotsMade");
  const [selectedTrainingSummaryBar, setSelectedTrainingSummaryBar] = useState<{ metric: string; index: number } | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [showShootingSample, setShowShootingSample] = useState(() => import.meta.env.DEV);
  const [selectedShootingGuide, setSelectedShootingGuide] = useState<number | null>(null);
  const [selectedShootingGuideColor, setSelectedShootingGuideColor] = useState("#a1a1aa");
  const [isDraggingShootingGuide, setIsDraggingShootingGuide] = useState(false);
  const shootingChartSvgRef = useRef<SVGSVGElement | null>(null);
  const [, setLocation] = useLocation();
  const search = useSearch();
  const { data: accountProfile } = useQuery<{ preferredWorkoutLoggingMode?: "complete" | "track" | null }>({ queryKey: ["/api/profile"] });
  const {
    data: playerSetup,
    isLoading: playerSetupLoading,
    isError: playerSetupError,
    refetch: refetchPlayerSetup,
  } = useQuery<{
    answers?: {
      shootingBaselineHistory?: ShootingBaselineHistoryEntry[];
      trainingDaysPerUnit?: number;
      trainingPeriodUnit?: "week" | "month";
    };
  }>({ queryKey: ["/api/player-setup"] });
  const sampleShootingHistory = useMemo(() => createSampleShootingBaselineHistory(), []);
  const baselineHistoryForChart = import.meta.env.DEV && showShootingSample
    ? sampleShootingHistory
    : playerSetup?.answers?.shootingBaselineHistory;
  const baselineProjectionData = buildDashboardShootingProjection(
    baselineHistoryForChart,
    timePeriod,
    playerSetup?.answers?.trainingDaysPerUnit,
    playerSetup?.answers?.trainingPeriodUnit,
  );
  const baselineSeries = SHOOTING_PROJECTION_SERIES;
  const baselineValues = [
    ...baselineProjectionData.actualPoints.flatMap((point) =>
      baselineSeries.map((series) => point.values[series.key]),
    ),
    ...baselineProjectionData.projectionPoints.flatMap((point) =>
      baselineSeries.map((series) => point.values[series.key]?.expected),
    ),
  ].filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  const baselineMinValue = baselineValues.length ? Math.min(...baselineValues) : 0;
  const baselineMaxValue = baselineValues.length ? Math.max(...baselineValues) : 100;
  const baselineChartMin = baselineValues.length ? Math.max(0, Math.floor((baselineMinValue - 4) / 5) * 5) : 0;
  const baselineTickStep = baselineValues.length && baselineMaxValue - baselineChartMin <= 40 ? 5 : 10;
  const baselineChartMax = baselineValues.length
    ? Math.min(100, Math.max(baselineChartMin + baselineTickStep, Math.ceil((baselineMaxValue + 4) / baselineTickStep) * baselineTickStep))
    : 100;
  const baselineTicks = Array.from({ length: Math.floor((baselineChartMax - baselineChartMin) / baselineTickStep) + 1 }, (_, index) => baselineChartMin + index * baselineTickStep);
  const baselineRangeDays = Math.max(1, baselineProjectionData.rangeEndOffsetDays - baselineProjectionData.rangeStartOffsetDays);
  const baselineX = (offsetDays: number) => 68 + ((offsetDays - baselineProjectionData.rangeStartOffsetDays) * 590) / baselineRangeDays;
  const baselineY = (percent: number) => {
    const visiblePercent = Math.max(baselineChartMin, Math.min(baselineChartMax, percent));
    return 470 - ((visiblePercent - baselineChartMin) * 430) / (baselineChartMax - baselineChartMin);
  };
  const findNearestLoggedShootingResult = (percent: number) => {
    let closest: { value: number; color: string; distance: number } | null = null;
    for (const series of baselineSeries) {
      for (const point of baselineProjectionData.actualPoints) {
        const value = point.values[series.key];
        if (value === undefined) continue;
        const distance = Math.abs(value - percent);
        if (!closest || distance < closest.distance) {
          closest = { value, color: series.color, distance };
        }
      }
    }
    return closest && closest.distance <= 1.5 ? closest : null;
  };
  const setShootingGuideAt = (percent: number, preferredColor?: string) => {
    const nearest = findNearestLoggedShootingResult(percent);
    setSelectedShootingGuide(preferredColor ? percent : nearest?.value ?? percent);
    setSelectedShootingGuideColor(preferredColor ?? nearest?.color ?? "#a1a1aa");
  };
  const shootingGuideValueFromPointer = (event: React.PointerEvent<SVGElement>) => {
    const svg = shootingChartSvgRef.current;
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return null;
    const screenPoint = svg.createSVGPoint();
    screenPoint.x = event.clientX;
    screenPoint.y = event.clientY;
    const chartPoint = screenPoint.matrixTransform(matrix.inverse());
    const y = Math.max(40, Math.min(470, chartPoint.y));
    const value = baselineChartMin + ((470 - y) * (baselineChartMax - baselineChartMin)) / 430;
    return Math.round(value * 10) / 10;
  };
  const beginShootingGuideDrag = (event: React.PointerEvent<SVGElement>, value?: number, color?: string) => {
    event.preventDefault();
    event.stopPropagation();
    const initialValue = value ?? shootingGuideValueFromPointer(event);
    if (initialValue !== null && initialValue !== undefined) {
      setShootingGuideAt(initialValue, color);
    }
    setIsDraggingShootingGuide(true);
    shootingChartSvgRef.current?.setPointerCapture(event.pointerId);
  };
  const moveShootingGuide = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!isDraggingShootingGuide) return;
    const value = shootingGuideValueFromPointer(event);
    if (value !== null) {
      const nearest = findNearestLoggedShootingResult(value);
      setSelectedShootingGuide(nearest?.value ?? value);
      setSelectedShootingGuideColor(nearest?.color ?? "#a1a1aa");
    }
  };
  const endShootingGuideDrag = (event: React.PointerEvent<SVGSVGElement>) => {
    setIsDraggingShootingGuide(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };
  const activeDashboardPage = selectedDashboardPage ?? (accountProfile?.preferredWorkoutLoggingMode === "track" ? "shooting" : "completion");
  const chartIndex = savedChartIndexes[activeDashboardPage];
  const setChartIndex = (requestedIndex: number) => {
    const chartCount = activeDashboardPage === "completion" ? 3 : 2;
    const nextIndex = ((requestedIndex % chartCount) + chartCount) % chartCount;
    setSavedChartIndexes((current) => ({ ...current, [activeDashboardPage]: nextIndex }));
    saveDashboardChartIndex(activeDashboardPage, nextIndex);
  };
  const chartDragStart = useRef<number | null>(null);
  const chartWheelAt = useRef(0);
  const shootingChartMetrics = METRIC_DEFS.filter((metric) => metric.key !== "minutes" && metric.key !== "sessions");
  const dashboardChartCount = activeDashboardPage === "completion" ? 3 : 2;
  const renderShootingChartDots = () => (
    <div className="flex shrink-0 items-center gap-1.5" role="group" aria-label={`Shooting chart ${chartIndex + 1} of 2`}>
      {[0, 1].map((index) => (
        <button
          key={index}
          type="button"
          aria-label={`Show ${index === 0 ? "Shooting Heatmap" : "Shooting Trends"}`}
          aria-current={index === chartIndex ? "step" : undefined}
          onClick={() => setChartIndex(index)}
          className={`h-1.5 rounded-full transition-all ${index === chartIndex ? "w-5 bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.55)]" : "w-1.5 bg-orange-500/30 hover:bg-orange-500/60"}`}
        />
      ))}
    </div>
  );
  const handleChartPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    if (event.target instanceof HTMLElement && event.target.closest("select,button,input")) return;
    chartDragStart.current = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const handleChartPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = chartDragStart.current;
    chartDragStart.current = null;
    if (start === null || Math.abs(event.clientX - start) < 48) return;
    const direction = event.clientX < start ? 1 : -1;
    const next = (chartIndex + direction + dashboardChartCount) % dashboardChartCount;
    setChartIndex(next);
  };
  const handleChartWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(event.deltaX) < 20 || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    const now = Date.now();
    if (now - chartWheelAt.current < 450) return;
    chartWheelAt.current = now;
    const direction = event.deltaX > 0 ? 1 : -1;
    const next = (chartIndex + direction + dashboardChartCount) % dashboardChartCount;
    setChartIndex(next);
  };
  const dayThreeTrainingLogId = new URLSearchParams(search).get("day3TrainingLogId");

  const { data: weeklyStats } = useQuery<{ date: string; minutes: number; sessions: number }[]>({
    queryKey: ['/api/stats/weekly', timePeriod],
    queryFn: async () => {
      const res = await nativeFetch(statsUrl(`/api/stats/weekly`, timePeriod));
      if (!res.ok) throw new Error("Failed to fetch stats");
      return res.json();
    }
  });

  const { data: categoryStats } = useQuery<{ category: string; minutes: number; sessions: number }[]>({
    queryKey: ['/api/stats/by-category', timePeriod],
    queryFn: async () => {
      const res = await nativeFetch(statsUrl(`/api/stats/by-category`, timePeriod));
      if (!res.ok) throw new Error("Failed to fetch stats");
      return res.json();
    }
  });

  const { data: overviewStats, isLoading: overviewLoading, isError: overviewError, refetch: refetchOverview } = useQuery<{
    totalSessions: number;
    totalMinutes: number;
    avgScore: number;
    streak: number;
  }>({
    queryKey: ['/api/stats/overview', timePeriod],
    queryFn: async () => {
      const res = await nativeFetch(statsUrl(`/api/stats/overview`, timePeriod));
      if (!res.ok) throw new Error("Failed to fetch stats");
      return res.json();
    }
  });

  const { data: shotStats } = useQuery<Array<{ location: string; made: number; missed: number }>>({
    queryKey: ['/api/stats/shots', timePeriod],
    queryFn: async () => {
      const res = await nativeFetch(statsUrl(`/api/stats/shots`, timePeriod));
      if (!res.ok) throw new Error("Failed to fetch stats");
      return res.json();
    }
  });

  const {
    data: shotHeatmapBaselines,
    isLoading: shotHeatmapBaselinesLoading,
    isError: shotHeatmapBaselinesError,
  } = useQuery<ShotHeatmapBaselineResponse>({
    queryKey: ["/api/stats/shot-heatmap-baselines"],
    queryFn: async () => {
      const res = await nativeFetch("/api/stats/shot-heatmap-baselines");
      if (!res.ok) throw new Error("Failed to fetch recent shooting averages");
      return res.json();
    },
  });

  const { data: trainingStats, isLoading: trainingLoading } = useQuery<Record<string, number>>({
    queryKey: ['/api/stats/dashboard-training', timePeriod],
    queryFn: async () => {
      const res = await nativeFetch(statsUrl(`/api/stats/dashboard-training`, timePeriod));
      if (!res.ok) throw new Error("Failed to fetch training stats");
      return res.json();
    }
  });

  const { data: trendsData } = useQuery<TrendPoint[]>({
    queryKey: ['/api/stats/trends', timePeriod],
    queryFn: async () => {
      const res = await nativeFetch(statsUrl(`/api/stats/trends`, timePeriod));
      if (!res.ok) throw new Error("Failed to fetch trends");
      return res.json();
    }
  });

  const shotHeatmapData: ShotData[] = shotStats?.map(s => ({
    location: s.location,
    made: s.made,
    attempted: s.made + s.missed
  })) || [];

  const totalMinutes = overviewStats?.totalMinutes || 0;
  const streak = overviewStats?.streak || 0;
  const sampleTrainingTrends = useMemo(() => createSampleTrainingTrends(timePeriod), [timePeriod]);
  const displayTrendsData = import.meta.env.DEV && showShootingSample ? sampleTrainingTrends : trendsData;
  const sampleTrainingTotals = useMemo(() => sampleTrainingTrends.reduce((totals, point) => ({
    drillsCompleted: totals.drillsCompleted + point.sessions,
    workoutsCompleted: totals.workoutsCompleted + point.workouts,
    totalShotsMade: totals.totalShotsMade + point.shotsMade,
    totalDribbles: totals.totalDribbles + point.sessions * 28,
    threePointersMade: totals.threePointersMade + point.threesMade,
    freeThrowsMade: totals.freeThrowsMade + point.freeThrowsMade,
    fieldGoalsMade: totals.fieldGoalsMade + point.fieldGoalsMade,
    fieldGoalsAttempted: totals.fieldGoalsAttempted + point.fieldGoalsAttempted,
    midRangeMade: totals.midRangeMade + point.midRangeMade,
    layupsMade: totals.layupsMade + point.layupsMade,
  }), {
    drillsCompleted: 0,
    workoutsCompleted: 0,
    totalShotsMade: 0,
    totalDribbles: 0,
    threePointersMade: 0,
    freeThrowsMade: 0,
    fieldGoalsMade: 0,
    fieldGoalsAttempted: 0,
    midRangeMade: 0,
    layupsMade: 0,
  }), [sampleTrainingTrends]);
  const displayTrainingStats = import.meta.env.DEV && showShootingSample ? {
    ...sampleTrainingTotals,
    fgPct: sampleTrainingTotals.fieldGoalsAttempted > 0
      ? Math.round((sampleTrainingTotals.fieldGoalsMade / sampleTrainingTotals.fieldGoalsAttempted) * 100)
      : 0,
  } : trainingStats;
  const displayTotalMinutes = import.meta.env.DEV && showShootingSample
    ? sampleTrainingTrends.reduce((total, point) => total + point.minutes, 0)
    : totalMinutes;

  const pieData = categoryStats?.map((cat, index) => ({
    name: categoryLabels[cat.category] || cat.category,
    value: cat.minutes,
    color: CHART_COLORS[index % CHART_COLORS.length],
  })) || [];

  const activeDef = METRIC_DEFS.find(m => m.key === selectedMetric) || METRIC_DEFS[0];
  const chartData = displayTrendsData?.map(p => ({
    label: p.label,
    value: activeDef.getValue(p),
  }));
  const currentDate = new Date();
  const currentBucketLabel = timePeriod === "annual"
    ? currentDate.toLocaleDateString("en-US", { month: "short" })
    : currentDate.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const currentBucketIndex = chartData?.findIndex((point) =>
    timePeriod === "annual"
      ? point.label === currentBucketLabel
      : point.label.endsWith(currentBucketLabel),
  ) ?? -1;
  const hasTrendData = chartData?.some(p => p.value > 0);

  const periodChartTitle: Record<TimePeriod, string> = {
    daily: "Last 7 Days",
    weekly: "This Week",
    monthly: "This Month",
    annual: "This Year",
  };

  if (overviewError) {
    return (
      <div className="w-full min-w-0 overflow-x-clip p-4 sm:p-6 max-w-7xl mx-auto">
        <QueryError message="Unable to load your stats. Check your connection and try again." onRetry={refetchOverview} />
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden bg-[#090909] p-3 sm:p-5 max-w-7xl mx-auto gap-3">
      {dayThreeTrainingLogId && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-400/25 bg-orange-500/10 p-4" data-testid="day-three-dashboard-journal-next-step">
          <div>
            <p className="font-heading font-black uppercase text-white">Your Volume Workout is on the Dashboard</p>
            <p className="text-sm text-zinc-400">Review your results, then capture how the session felt in your Journal.</p>
          </div>
          <Button onClick={() => setLocation(`/journal?type=post-workout&trainingLogId=${encodeURIComponent(dayThreeTrainingLogId)}`)} className="bg-orange-500 font-bold text-black hover:bg-orange-400" data-testid="button-day-three-journal-next">Continue to Journal</Button>
        </div>
      )}
      <header className="shrink-0 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-xl font-heading uppercase tracking-wide text-white sm:text-4xl" data-testid="text-page-title">Dashboard</h1>
          <div className="flex shrink-0 items-center justify-end gap-2">
            <Button
              size="icon"
              onClick={() => setShareOpen(true)}
              className="h-9 w-9 rounded-full border border-[#464741] bg-transparent p-0 text-[#c0bfb6] transition hover:border-white/40 hover:bg-transparent hover:text-white"
              data-testid="button-share-dashboard"
              aria-label="Share dashboard"
            >
              <Share2 className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setTimePeriod(nextTimePeriod);
                saveDashboardTimePeriod(nextTimePeriod);
              }}
              className="h-9 gap-2 rounded-full border border-[#464741] bg-transparent px-3 text-xs font-semibold text-[#d2d0c7] transition hover:border-white/40 hover:bg-transparent hover:text-white"
              data-testid="button-cycle-time-period"
              aria-label={`Time range: ${TIME_PERIOD_BUTTON_LABELS[timePeriod]}. Click to switch to ${TIME_PERIOD_BUTTON_LABELS[nextTimePeriod]}.`}
              title={`Switch to ${TIME_PERIOD_BUTTON_LABELS[nextTimePeriod]}`}
            >
              <span className="text-[11px] font-semibold">{TIME_PERIOD_BUTTON_LABELS[timePeriod]}</span>
            </Button>
          </div>
        </div>
      </header>

      <Tabs
        value={activeDashboardPage}
        onValueChange={(value) => {
          if (value !== "completion" && value !== "shooting") return;
          setSelectedDashboardPage(value);
          saveDashboardPage(value);
        }}
        className="shrink-0"
      >
        <div className="sticky top-0 z-20 -mx-3 border-b border-white/[0.06] bg-[#090909]/95 px-3 py-1 backdrop-blur sm:-mx-5 sm:px-5">
          <TabsList className="grid h-8 w-full max-w-[560px] grid-cols-2 gap-1 rounded-xl border border-zinc-800/80 bg-zinc-950/80 p-0.5" aria-label="Dashboard statistic categories">
            <TabsTrigger
              value="completion"
              data-testid="tab-dashboard-training"
              className="group h-7 rounded-lg px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500 transition-colors hover:bg-white/[0.03] hover:text-white data-[state=active]:bg-white/[0.05] data-[state=active]:text-white data-[state=active]:shadow-[0_0_12px_rgba(255,255,255,0.08)]"
            >
              <span className="transition-all group-data-[state=active]:drop-shadow-[0_0_8px_rgba(255,255,255,0.9)]">Training</span>
            </TabsTrigger>
            <TabsTrigger
              value="shooting"
              data-testid="tab-dashboard-shooting"
              className="group h-7 rounded-lg px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500 transition-colors hover:bg-white/[0.03] hover:text-white data-[state=active]:bg-white/[0.05] data-[state=active]:text-white data-[state=active]:shadow-[0_0_12px_rgba(255,255,255,0.08)]"
            >
              <span className="transition-all group-data-[state=active]:drop-shadow-[0_0_8px_rgba(255,255,255,0.9)]">Shooting</span>
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="completion" className="mt-5 shrink-0">
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <StatsCard title="Drills Completed" value={displayTrainingStats?.drillsCompleted ?? 0} icon={<GiWhistle className="h-5 w-5" />} testId="stats-sessions" compact iconAccent="white" iconBorder="orange" />
              <StatsCard title="Hours Trained" value={Math.round((displayTotalMinutes / 60) * 10) / 10} icon={<RetainedDashboardStatIcon name="clock" className="h-5 w-5" />} testId="stats-hours" compact iconAccent="white" iconBorder="orange" />
              <StatsCard title="Workouts" value={displayTrainingStats?.workoutsCompleted ?? 0} icon={<RetainedDashboardStatIcon name="workout" className="h-5 w-5" />} testId="stats-workouts-completed" compact iconAccent="white" iconBorder="orange" />
              <StatsCard title="Shots Taken" value={(displayTrendsData ?? []).reduce((sum, point) => sum + point.shotsAttempted, 0).toLocaleString()} icon={<GiBasketballBall className="h-5 w-5" />} testId="stats-shots-taken" compact iconAccent="white" iconBorder="orange" />
              <StatsCard title="Dribble Taken" value={(displayTrainingStats?.totalDribbles ?? 0).toLocaleString()} icon={<img src={dribbleBounceDrawnIcon} alt="" className="h-5 w-5 brightness-0 invert" />} testId="stats-ball-handling-total" compact iconAccent="white" iconBorder="orange" />
              <StatsCard title="Day Streak" value={streak} icon={<RetainedDashboardStatIcon name="streak" className="h-5 w-5" />} testId="stats-streak" compact iconAccent="white" iconBorder="orange" />
          </div>
        </TabsContent>
        <TabsContent value="shooting" className="mt-5 shrink-0">
          <div className="grid grid-cols-3 gap-2 sm:gap-3" data-testid="shooting-stat-breakdown">
            {TRAINING_STAT_DEFS.filter((stat) => ["totalShotsMade", "threePointersMade", "freeThrowsMade", "fgPct", "midRangeMade", "layupsMade"].includes(stat.key)).map((stat) => {
              const value = displayTrainingStats?.[stat.key] ?? 0;
              return <StatsCard key={stat.key} title={stat.title} value={stat.format ? stat.format(value) : value.toLocaleString()} icon={stat.icon} testId={stat.testId} compact iconAccent="white" iconBorder="orange" />;
            })}
          </div>
        </TabsContent>
      </Tabs>

      {activeDashboardPage === "completion" ? (
        <div
          className="flex min-h-0 flex-1 flex-col touch-pan-y select-none"
          data-testid="completion-chart-carousel"
          onPointerDown={handleChartPointerDown}
          onPointerUp={handleChartPointerUp}
          onPointerCancel={() => { chartDragStart.current = null; }}
          onWheel={handleChartWheel}
        >
          <Card className="flex min-h-0 flex-1 flex-col border-0 bg-transparent shadow-none">
            <CardHeader className="shrink-0 px-0 pt-0 pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  {chartIndex === 1 ? <BarChart3 className="h-5 w-5 text-primary" /> : chartIndex === 2 ? <Activity className="h-5 w-5 text-primary" /> : null}
                  {["Road to Elite Shooting", "Training Activity", "Training Summary"][chartIndex]}
                </CardTitle>
                <div className="flex items-center gap-2">
                  {chartIndex === 0 && <Button size="icon" variant="outline" onClick={() => setLocation("/hub?baseline=1")} className="h-10 w-10 rounded-full border border-zinc-500 bg-zinc-900 text-white shadow-md transition hover:border-zinc-300 hover:bg-zinc-800" aria-label="Log shooting baseline again" title="Log baseline again" data-testid="button-log-baseline-again"><Plus className="h-5 w-5" /></Button>}
                  <div className="flex items-center gap-1.5" role="group" aria-label={`Training chart ${chartIndex + 1} of 3`}>
                    {[0, 1, 2].map((index) => (
                      <button
                        key={index}
                        type="button"
                        aria-label={`Show ${["Road to Elite Shooting", "Training Activity", "Training Summary"][index]}`}
                        aria-current={index === chartIndex ? "step" : undefined}
                        onClick={() => setChartIndex(index)}
                        className={`h-1.5 rounded-full transition-all ${index === chartIndex ? "w-5 bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.55)]" : "w-1.5 bg-orange-500/30 hover:bg-orange-500/60"}`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="min-h-0 flex-1 px-0 pb-3">
              {chartIndex === 0 && (
                playerSetupLoading && !showShootingSample ? (
                  <div className="space-y-3 py-4" data-testid="shooting-baseline-loading">
                    <Skeleton className="h-8 w-2/3 bg-zinc-900" />
                    <Skeleton className="h-[220px] w-full bg-zinc-900" />
                  </div>
                ) : playerSetupError && !showShootingSample ? (
                  <div className="flex h-full min-h-[240px] flex-col items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-950/40 px-5 py-8 text-center">
                    <p className="font-heading text-base font-black uppercase tracking-wide text-white">Baseline history unavailable</p>
                    <p className="mt-2 max-w-xs text-xs leading-relaxed text-zinc-400">We could not load your saved shooting results.</p>
                    <Button
                      variant="outline"
                      onClick={() => refetchPlayerSetup()}
                      className="mt-4 rounded-full border-zinc-700 bg-zinc-900 text-white hover:border-zinc-500 hover:bg-zinc-800"
                      data-testid="button-retry-shooting-baseline-history"
                    >
                      Try again
                    </Button>
                  </div>
                ) : baselineProjectionData.baselineCount === 0 ? (
                  <div className="relative flex h-full min-h-[300px] items-center justify-center overflow-hidden rounded-2xl border border-zinc-800/80 bg-[#090909] px-4 py-6">
                    <svg viewBox="0 0 680 540" className="absolute inset-0 h-full w-full" aria-hidden="true">
                      <defs>
                        <linearGradient id="empty-shooting-chart-wash" x1="0" x2="1" y1="0" y2="1">
                          <stop offset="0%" stopColor="#70f06a" stopOpacity="0.12" />
                          <stop offset="52%" stopColor="#ffd84d" stopOpacity="0.07" />
                          <stop offset="100%" stopColor="#ff5364" stopOpacity="0.12" />
                        </linearGradient>
                      </defs>
                      <rect width="680" height="540" fill="url(#empty-shooting-chart-wash)" />
                      {[20, 40, 60, 80].map((tick) => {
                        const y = 470 - ((tick - 10) * 430) / 80;
                        return (
                          <g key={tick}>
                            <line x1="68" x2="658" y1={y} y2={y} stroke="rgba(255,255,255,0.12)" strokeDasharray="4 8" />
                            <text x="56" y={y + 5} textAnchor="end" fill="#a1a1aa" fontSize="16" fontWeight="700">{tick}%</text>
                          </g>
                        );
                      })}
                      <line x1="68" x2="68" y1="40" y2="470" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
                      <line x1="68" x2="658" y1="470" y2="470" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
                      <path d="M68 368 C145 354 195 342 270 326 C360 306 412 317 490 282 C560 252 612 252 658 228 L658 292 C590 300 548 314 484 332 C402 356 340 347 270 361 C190 376 135 385 68 400 Z" fill="#ffd84d" fillOpacity="0.13" />
                      <path d="M68 368 C145 354 195 342 270 326 C360 306 412 317 490 282 C560 252 612 252 658 228" fill="none" stroke="#ffd84d" strokeWidth="4" strokeDasharray="8 7" strokeLinecap="round" opacity="0.62" />
                      <path d="M68 290 C142 284 206 270 276 250 C350 230 422 253 496 222 C562 194 611 197 658 174 L658 232 C600 244 550 252 496 270 C418 296 352 279 276 295 C204 310 140 319 68 325 Z" fill="#ff5364" fillOpacity="0.12" />
                      <path d="M68 290 C142 284 206 270 276 250 C350 230 422 253 496 222 C562 194 611 197 658 174" fill="none" stroke="#ff5364" strokeWidth="4" strokeDasharray="8 7" strokeLinecap="round" opacity="0.6" />
                      <path d="M68 216 C148 208 211 190 282 174 C358 156 422 177 497 148 C566 122 616 125 658 104 L658 160 C606 173 553 180 497 198 C421 222 358 205 282 220 C209 235 144 245 68 250 Z" fill="#70f06a" fillOpacity="0.12" />
                      <path d="M68 216 C148 208 211 190 282 174 C358 156 422 177 497 148 C566 122 616 125 658 104" fill="none" stroke="#70f06a" strokeWidth="4" strokeDasharray="8 7" strokeLinecap="round" opacity="0.6" />
                    </svg>
                    <div className="relative z-10 flex max-w-sm flex-col items-center rounded-2xl border border-white/10 bg-black/65 px-5 py-5 text-center shadow-2xl backdrop-blur-md">
                      <Crosshair className="mb-2 h-7 w-7 text-zinc-300" />
                      <p className="font-heading text-base font-black uppercase tracking-wide text-white">Your shooting story starts here</p>
                      <p className="mt-2 text-xs leading-relaxed text-zinc-300">The colored paths are illustrative. Log a baseline to replace them with your own results and projection.</p>
                      <div className="mt-4 flex flex-wrap justify-center gap-2">
                        <Button
                          variant="outline"
                          onClick={() => setLocation("/hub?baseline=1")}
                          className="rounded-full border-zinc-600 bg-zinc-900 text-white hover:border-zinc-400 hover:bg-zinc-800"
                          data-testid="button-log-first-shooting-baseline"
                        >
                          <Plus className="mr-1.5 h-4 w-4" />
                          Log first baseline
                        </Button>
                        {import.meta.env.DEV && (
                          <Button
                            variant="ghost"
                            onClick={() => setShowShootingSample(true)}
                            className="rounded-full border border-orange-400/30 bg-orange-500/10 text-orange-200 hover:bg-orange-500/20"
                            data-testid="button-preview-shooting-sample"
                          >
                            Preview sample
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex h-full min-h-0 flex-col">
                    <div className="mb-1 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 text-[9px] font-black tracking-wide">
                      {baselineSeries.map((line) => (
                        <span key={line.key} className="inline-flex items-center gap-1.5" style={{ color: line.color }}>
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: line.color, boxShadow: `0 0 9px ${line.color}` }} />
                          {line.label}
                        </span>
                      ))}
                      <span className="inline-flex items-center gap-1.5 text-[8px] uppercase text-zinc-300">
                        <span className="h-2 w-2 rounded-full border border-white bg-white/30" />Measured
                      </span>
                    </div>
                    <svg
                      ref={shootingChartSvgRef}
                      viewBox="0 0 680 540"
                      role="group"
                      aria-label={`Shooting baseline history and ${TIME_PERIOD_LABELS[timePeriod].toLowerCase()} projection for three-pointers, mid-range, and free throws`}
                      className="block h-full min-h-0 w-full"
                      onPointerDown={(event) => beginShootingGuideDrag(event)}
                      onPointerMove={moveShootingGuide}
                      onPointerUp={endShootingGuideDrag}
                      onPointerCancel={endShootingGuideDrag}
                      onKeyDown={(event) => {
                        if (event.key === "Escape") {
                          setSelectedShootingGuide(null);
                          setSelectedShootingGuideColor("#a1a1aa");
                        }
                      }}
                    >
                      <defs>
                        <radialGradient id="dashboard-shot-chart-wash" cx="50%" cy="48%" r="72%">
                          <stop offset="0%" stopColor="#ffd84d" stopOpacity="0.035" />
                          <stop offset="55%" stopColor="#ff5364" stopOpacity="0.018" />
                          <stop offset="100%" stopColor="#090909" stopOpacity="0" />
                        </radialGradient>
                        {baselineSeries.map((series) => (
                          <linearGradient key={series.key} id={`dashboard-${series.key}-projection-range`} x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stopColor={series.color} stopOpacity="0.3" />
                            <stop offset="100%" stopColor={series.color} stopOpacity="0.1" />
                          </linearGradient>
                        ))}
                      </defs>
                      <rect width="680" height="540" fill="url(#dashboard-shot-chart-wash)" />
                      {baselineTicks.map((tick) => {
                        const y = baselineY(tick);
                        return (
                          <g key={tick}>
                            {tick !== baselineChartMin && (
                              <line
                                x1="68"
                                x2="658"
                                y1={y}
                                y2={y}
                                stroke={tick % 10 === 0 ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.07)"}
                                strokeDasharray="3 7"
                              />
                            )}
                            <text x="58" y={y + 5} textAnchor="end" fill="#c3c7cd" fontSize="18" fontWeight="700">{tick}%</text>
                          </g>
                        );
                      })}
                      {baselineProjectionData.ticks.map((tick) => {
                        const x = baselineX(tick.offsetDays);
                        return (
                          <g key={`${tick.offsetDays}-${tick.label}`}>
                            <line
                              x1={x}
                              x2={x}
                              y1="40"
                              y2="470"
                              stroke={tick.offsetDays === 0 ? "rgba(255,255,255,0.38)" : "rgba(255,255,255,0.07)"}
                              strokeDasharray={tick.offsetDays === 0 ? undefined : "3 7"}
                            />
                            <text
                              x={x}
                              y="520"
                              textAnchor="middle"
                              fill={tick.offsetDays === 0 || tick.offsetDays === baselineProjectionData.rangeStartOffsetDays ? "#fff" : "#b5bac2"}
                              fontSize="14"
                              fontWeight="800"
                            >
                              {tick.label}
                            </text>
                          </g>
                        );
                      })}
                      <line x1="68" x2="68" y1="40" y2="470" stroke="rgba(255,255,255,0.72)" strokeWidth="2" />
                      <line x1="68" x2="658" y1="470" y2="470" stroke="rgba(255,255,255,0.72)" strokeWidth="2" />
                      {baselineSeries.map((series) => {
                        const actualPoints = baselineProjectionData.actualPoints.flatMap((point) => {
                          const value = point.values[series.key];
                          return value === undefined ? [] : [{ x: baselineX(point.offsetDays), y: baselineY(value), value, key: point.recordedAt }];
                        });
                        const projectionPoints = baselineProjectionData.projectionPoints.flatMap((point) => {
                          const value = point.values[series.key];
                          return value === undefined
                            ? []
                            : [{ x: baselineX(point.offsetDays), expected: value.expected, low: value.low, high: value.high }];
                        });
                        const actualPath = smoothSvgPath(actualPoints.map(({ x, y }) => ({ x, y })));
                        const upperPoints = projectionPoints.map((point) => ({ x: point.x, y: baselineY(point.high) }));
                        const lowerPoints = projectionPoints.map((point) => ({ x: point.x, y: baselineY(point.low) })).reverse();
                        const projectionPath = smoothSvgPath(projectionPoints.map((point) => ({ x: point.x, y: baselineY(point.expected) })));
                        const upperPath = smoothSvgPath(upperPoints);
                        const lowerPath = smoothSvgPath(lowerPoints).replace(/^M/, "L");
                        const rangePath = projectionPoints.length > 1
                          ? `${upperPath} ${lowerPath} Z`
                          : "";
                        return (
                          <g key={series.key}>
                            {rangePath && <path d={rangePath} fill={`url(#dashboard-${series.key}-projection-range)`} />}
                            {actualPoints.length > 1 && (
                              <path d={actualPath} fill="none" stroke={series.color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                            )}
                            {projectionPath && (
                              <path d={projectionPath} fill="none" stroke={series.color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="8 6" opacity="0.95" />
                            )}
                            {actualPoints.map((point) => (
                              <g
                                key={`${series.key}-${point.key}`}
                                role="button"
                                tabIndex={0}
                                aria-label={`${series.label} result ${point.value.toFixed(1)} percent. Select to add a draggable percentage guide.`}
                                className="cursor-crosshair"
                                style={{ touchAction: "none" }}
                                onPointerDown={(event) => beginShootingGuideDrag(event, point.value, series.color)}
                                onKeyDown={(event) => {
                                  if (event.key === "Enter" || event.key === " ") {
                                    event.preventDefault();
                                    setShootingGuideAt(point.value, series.color);
                                  }
                                }}
                              >
                                <circle cx={point.x} cy={point.y} r="9" fill={series.color} fillOpacity="0.18" stroke={series.color} strokeWidth="2" />
                                <circle cx={point.x} cy={point.y} r="4.5" fill={series.color} stroke={series.color} strokeWidth="1.5" />
                              </g>
                            ))}
                          </g>
                        );
                      })}
                      {selectedShootingGuide !== null && (
                        <g
                          data-testid="shooting-percentage-guide"
                          onPointerDown={(event) => beginShootingGuideDrag(event)}
                          style={{ cursor: "ns-resize", touchAction: "none" }}
                        >
                          <line
                            x1="68"
                            x2="658"
                            y1={baselineY(selectedShootingGuide)}
                            y2={baselineY(selectedShootingGuide)}
                            stroke={selectedShootingGuideColor}
                            strokeOpacity="0.28"
                            strokeWidth="1.5"
                            strokeDasharray="3 7"
                          />
                          <circle cx="658" cy={baselineY(selectedShootingGuide)} r="4" fill={selectedShootingGuideColor} fillOpacity="0.42" />
                          <text
                            x="654"
                            y={Math.max(48, Math.min(462, baselineY(selectedShootingGuide) - 7))}
                            textAnchor="end"
                            fill={selectedShootingGuideColor}
                            fillOpacity="0.68"
                            fontSize="12"
                            fontWeight="700"
                            pointerEvents="none"
                          >
                            {selectedShootingGuide.toFixed(1)}%
                          </text>
                        </g>
                      )}
                    </svg>
                  </div>
                )
              )}
              {chartIndex === 1 && (
                <div className="relative h-full min-h-[220px] min-w-0 overflow-hidden pt-8">
                  <span className="absolute right-3 top-2 z-10 rounded-full border border-zinc-700/80 bg-black/80 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-zinc-300">
                    {(displayTrendsData ?? []).reduce((total, point) => total + point.shotsAttempted, 0).toLocaleString()} shots · {TIME_PERIOD_LABELS[timePeriod]}
                  </span>
                  {displayTrendsData?.length && !displayTrendsData.some((point) => point.shotsAttempted > 0) ? (
                    <span className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border border-zinc-800 bg-black/80 px-3 py-1.5 text-[10px] font-medium text-zinc-500">
                      No shots logged in this period
                    </span>
                  ) : null}
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={displayTrendsData ?? []} margin={{ left: 0, right: 0, top: 6, bottom: 0 }} barCategoryGap="8%">
                      <defs>
                        <linearGradient id="shotsActivityBarGradient" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="0%" stopColor="#fafafa" stopOpacity={0.95} />
                          <stop offset="100%" stopColor="#71717a" stopOpacity={0.48} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical strokeDasharray="3 5" stroke="rgba(255,255,255,0.1)" />
                      <XAxis dataKey="label" tick={{ fontSize: 9, fill: "#a1a1aa" }} axisLine={false} tickLine={false} tickMargin={8} />
                      <YAxis domain={[0, (dataMax: number) => Math.max(100, Math.ceil((dataMax * 1.12) / 100) * 100)]} allowDecimals={false} tick={{ fontSize: 9, fill: "#a1a1aa" }} axisLine={false} tickLine={false} tickMargin={4} width={42} />
                      <Tooltip cursor={false} formatter={(value: number) => [`${value} shots`, "Taken"]} contentStyle={{ backgroundColor: "#111", borderColor: "#3f3f46", borderRadius: 10, color: "#fff" }} />
                      <Bar dataKey="shotsAttempted" name="Shots taken" fill="url(#shotsActivityBarGradient)" radius={[4, 4, 0, 0]} maxBarSize={42} activeBar={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
              {chartIndex === 2 && (
                <div className="flex h-full min-h-0 flex-col">
                  {[
                    { label: "Hours", value: (Math.round((displayTotalMinutes / 60) * 10) / 10).toLocaleString(), icon: <Clock className="h-5 w-5" />, color: "#e4e4e7", hint: "trained", values: (displayTrendsData ?? []).map((point) => point.minutes / 60) },
                    { label: "Workouts", value: (displayTrainingStats?.workoutsCompleted ?? 0).toLocaleString(), icon: <Dumbbell className="h-5 w-5" />, color: "#a1a1aa", hint: "completed", values: (displayTrendsData ?? []).map((point) => point.workouts) },
                    { label: "Drills", value: (displayTrainingStats?.drillsCompleted ?? 0).toLocaleString(), icon: <ClipboardCheck className="h-5 w-5" />, color: "#71717a", hint: "completed", values: (displayTrendsData ?? []).map((point) => point.sessions) },
                  ].map((metric) => (
                    <div key={metric.label} className="min-w-0 border-b border-zinc-800/70 py-2 last:border-b-0" data-testid={`training-summary-${metric.label.toLowerCase()}`}>
                      <div className="mb-1 flex items-center justify-between gap-3 px-1">
                        <div className="flex min-w-0 items-center gap-2.5 text-zinc-400">
                          <span className="shrink-0" style={{ color: metric.color }}>{metric.icon}</span>
                          <span className="truncate text-[10px] font-bold uppercase tracking-wider sm:text-xs">{metric.label}</span>
                        </div>
                        <div className="flex shrink-0 items-baseline gap-1.5">
                          <p className="font-heading text-xl font-black tabular-nums text-white sm:text-2xl">{metric.value}</p>
                          <p className="text-[9px] text-zinc-500 sm:text-[10px]">{metric.hint}</p>
                        </div>
                      </div>
                      <div className="pb-0.5">
                        <div
                          className="grid h-[58px] w-full gap-0.5"
                          style={{ gridTemplateColumns: `repeat(${Math.max(1, metric.values.length)}, minmax(0, 1fr))` }}
                          role="group"
                          aria-label={`${metric.label} by ${TIME_PERIOD_LABELS[timePeriod].toLowerCase()}`}
                        >
                          {metric.values.map((value, index) => {
                            const maxValue = Math.max(1, ...metric.values);
                            const height = value > 0 ? Math.max(10, (value / maxValue) * 34) : 2;
                            const selected = selectedTrainingSummaryBar?.metric === metric.label && selectedTrainingSummaryBar.index === index;
                            const periodLabel = displayTrendsData?.[index]?.label ?? `Period ${index + 1}`;
                            return (
                              <button
                                key={`${metric.label}-${index}`}
                                type="button"
                                title={`${periodLabel}: ${value} ${metric.hint}`}
                                aria-label={`${metric.label}, ${periodLabel}: ${value} ${metric.hint}`}
                                aria-pressed={selected}
                                onClick={() => setSelectedTrainingSummaryBar({ metric: metric.label, index })}
                                className="group flex min-w-0 flex-col items-center justify-end gap-0.5 rounded px-0.5 pb-0.5 outline-none transition-colors hover:bg-zinc-800/45 focus-visible:ring-1 focus-visible:ring-orange-400"
                              >
                                <span className="flex h-[38px] w-full items-end justify-center">
                                  <span
                                    className="w-3 max-w-full rounded-t-sm transition-all group-hover:brightness-125"
                                    style={{
                                      height: `${height}px`,
                                      background: selected
                                        ? "linear-gradient(180deg, #fdba74 0%, #f97316 52%, #c2410c 100%)"
                                        : "linear-gradient(180deg, rgba(250,250,252,0.82) 0%, rgba(212,212,220,0.55) 48%, rgba(113,113,122,0.32) 100%)",
                                      border: selected ? "1px solid rgba(255,237,213,0.8)" : "1px solid rgba(255,255,255,0.28)",
                                      opacity: selected ? 1 : value > 0 ? 0.9 : 0.3,
                                      boxShadow: selected
                                        ? "0 0 10px rgba(249,115,22,0.55), inset 0 1px 2px rgba(255,255,255,0.38)"
                                        : "inset 0 1px 2px rgba(255,255,255,0.5), 0 0 5px rgba(255,255,255,0.12)",
                                    }}
                                  />
                                </span>
                                <span className={`max-w-full truncate text-[7px] leading-none sm:text-[8px] ${selected ? "font-bold text-white" : "text-zinc-500"}`}>
                                  {periodLabel.slice(0, 3)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      {selectedTrainingSummaryBar?.metric === metric.label && (
                        <p className="mt-0.5 px-1 text-[9px] text-zinc-400" aria-live="polite">
                          {displayTrendsData?.[selectedTrainingSummaryBar.index]?.label ?? "Selected period"} · {metric.values[selectedTrainingSummaryBar.index]?.toLocaleString() ?? 0} {metric.hint}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : activeDashboardPage === "shooting" ? (
        <div
          className="flex min-h-0 flex-1 flex-col touch-pan-y select-none overflow-hidden"
          data-testid="shooting-chart-carousel"
          onPointerDown={handleChartPointerDown}
          onPointerUp={handleChartPointerUp}
          onPointerCancel={() => { chartDragStart.current = null; }}
          onWheel={handleChartWheel}
        >
          <div className={chartIndex === 0 ? "flex min-h-0 flex-1 flex-col" : "hidden"}>
            {(
              shotHeatmapData.length > 0 ? (
                <ShootingHeatmap
                    shotData={shotHeatmapData}
                    title="Shooting Heatmap"
                    className="min-h-0 flex-1"
                    compact
                    frameless
                    fitToParent
                    glassCourt
                    headerActions={renderShootingChartDots()}
                    personalizedScale
                    personalBaselines={shotHeatmapBaselines?.sections ?? EMPTY_SHOT_HEATMAP_BASELINES}
                    baselineLoading={shotHeatmapBaselinesLoading}
                    baselineError={shotHeatmapBaselinesError}
                  />
              ) : (
                <div className="flex min-h-0 flex-1 flex-col">
                  <div className="flex shrink-0 items-center justify-between gap-2 pb-2">
                    <h2 className="flex min-w-0 items-center gap-2 text-base font-semibold sm:text-lg">
                      <Crosshair className="w-5 h-5 text-primary" />
                      Shooting Heatmap
                    </h2>
                    {renderShootingChartDots()}
                  </div>
                  <div className="flex min-h-0 flex-1 items-center justify-center text-muted-foreground">
                      <div className="text-center">
                        <Crosshair className="w-12 h-12 text-muted-foreground/30 mx-auto mb-2" />
                        <p className="text-sm">Log shooting drills with shot locations to see your heatmap</p>
                      </div>
                  </div>
                </div>
              )
            )}
          </div>

          {/* One selectable trend chart follows the heatmap. */}
          {chartIndex === 1 && <Card className="flex min-h-0 min-w-0 flex-1 flex-col border-0 bg-transparent shadow-none">
            <CardHeader className="shrink-0 px-0 pt-0 pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex min-w-0 items-center gap-2 truncate text-base sm:text-lg">
                  {activeDef.isPercent
                    ? <LineChart className="h-5 w-5 shrink-0 text-orange-500" />
                    : <BarChart3 className="h-5 w-5 shrink-0 text-orange-500" />}
                  <select
                    aria-label="Choose shooting statistic"
                    data-testid="select-shooting-metric"
                    value={selectedMetric}
                    onChange={(event) => setSelectedMetric(event.currentTarget.value as MetricKey)}
                    className="min-w-0 max-w-[48vw] appearance-auto border-0 bg-transparent p-0 text-left text-base font-semibold text-white outline-none focus-visible:text-white sm:max-w-[280px] sm:text-lg"
                  >
                    {shootingChartMetrics.map((metric) => (
                      <option
                        key={metric.key}
                        value={metric.key}
                        className={metric.key === selectedMetric ? "bg-zinc-950 text-orange-500" : "bg-zinc-950 text-white"}
                      >
                        {metric.label}
                      </option>
                    ))}
                  </select>
                </CardTitle>
                {renderShootingChartDots()}
              </div>
            </CardHeader>
            <CardContent
              className="min-h-0 flex-1 px-0 pb-3"
              data-testid="select-chart-metric"
            >
              {hasTrendData ? (
                <ResponsiveContainer width="100%" height="100%">
                  {activeDef.isPercent ? (
                    <AreaChart data={chartData} margin={{ left: 4, right: 12, top: 8, bottom: 0 }}>
                      <defs>
                        <linearGradient id="shootingPercentAreaGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={activeDef.color} stopOpacity={0.34} />
                          <stop offset="65%" stopColor={activeDef.color} stopOpacity={0.12} />
                          <stop offset="100%" stopColor={activeDef.color} stopOpacity={0.015} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} strokeDasharray="3 5" stroke="rgba(255,255,255,0.1)" />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                        axisLine={false}
                        tickLine={false}
                        tickMargin={8}
                        interval={timePeriod === "monthly" ? Math.floor((chartData?.length ?? 1) / 5) : "preserveStartEnd"}
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                        axisLine={false}
                        tickLine={false}
                        width={48}
                        domain={[0, 100]}
                        ticks={[0, 25, 50, 75, 100]}
                        allowDataOverflow
                        tickFormatter={(value) => `${value}%`}
                      />
                      <Tooltip
                        cursor={{ stroke: "rgba(255,255,255,0.14)", strokeDasharray: "3 3" }}
                        contentStyle={{
                          backgroundColor: "#111",
                          borderColor: `${activeDef.color}66`,
                          borderRadius: 10,
                          fontSize: 12,
                          color: "#fff",
                          boxShadow: `0 4px 20px ${activeDef.color}26`,
                        }}
                        labelStyle={{ color: "#fff", fontWeight: 600, marginBottom: 4 }}
                        formatter={(value: number) => [activeDef.formatTooltip(value), activeDef.label]}
                      />
                      <Area
                        type="linear"
                        dataKey="value"
                        stroke={activeDef.color}
                        strokeWidth={3}
                        strokeLinecap="round"
                        fill="url(#shootingPercentAreaGradient)"
                        fillOpacity={1}
                        dot={{ r: 3, fill: activeDef.color, stroke: "#080808", strokeWidth: 1.5 }}
                        activeDot={{ r: 5, fill: activeDef.color, strokeWidth: 2, stroke: "#fff" }}
                      />
                    </AreaChart>
                  ) : (
                    <BarChart data={chartData} margin={{ left: 0, right: 8, top: 8, bottom: 0 }} barCategoryGap="8%">
                      <defs>
                        <linearGradient id="shootingGlassTotalBarGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
                          <stop offset="18%" stopColor="#ffffff" stopOpacity="0.94" />
                          <stop offset="100%" stopColor="#d4d4d8" stopOpacity="0.82" />
                        </linearGradient>
                        <linearGradient id="shootingCurrentBarGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#fdba74" stopOpacity="0.98" />
                          <stop offset="24%" stopColor="#f97316" stopOpacity="0.94" />
                          <stop offset="100%" stopColor="#c2410c" stopOpacity="0.8" />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical strokeDasharray="3 5" stroke="rgba(255,255,255,0.1)" />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                        axisLine={false}
                        tickLine={false}
                        tickMargin={8}
                        interval={timePeriod === "monthly" ? Math.floor((chartData?.length ?? 1) / 5) : "preserveStartEnd"}
                      />
                      <YAxis
                        domain={[0, (dataMax: number) => Math.max(10, Math.ceil((dataMax * 1.12) / 10) * 10)]}
                        allowDecimals={false}
                        tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                        axisLine={false}
                        tickLine={false}
                        tickMargin={4}
                        width={34}
                      />
                      <Tooltip
                        cursor={false}
                        contentStyle={{
                          backgroundColor: "#111",
                          borderColor: "rgba(249,115,22,0.4)",
                          borderRadius: 10,
                          fontSize: 12,
                          color: "#fff",
                          boxShadow: "0 4px 20px rgba(249,115,22,0.18)",
                        }}
                        labelStyle={{ color: "#fff", fontWeight: 600, marginBottom: 4 }}
                        formatter={(value: number) => [activeDef.formatTooltip(value), activeDef.label]}
                      />
                      <Bar
                        dataKey="value"
                        name={activeDef.label}
                        fill="url(#shootingGlassTotalBarGradient)"
                        stroke="#ffffff"
                        strokeOpacity={0.75}
                        radius={[4, 4, 0, 0]}
                        maxBarSize={42}
                        activeBar={false}
                      >
                        {chartData?.map((point, index) => (
                          <Cell
                            key={`${point.label}-${index}`}
                            fill={index === currentBucketIndex ? "url(#shootingCurrentBarGradient)" : "url(#shootingGlassTotalBarGradient)"}
                            stroke={index === currentBucketIndex ? "#f97316" : "#ffffff"}
                            strokeOpacity={index === currentBucketIndex ? 0.9 : 0.75}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  )}
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-muted-foreground text-sm">
                  <LineChart className="w-12 h-12 text-muted-foreground/25" />
                  <p>No {activeDef.label.toLowerCase()} data for {periodChartTitle[timePeriod].toLowerCase()}</p>
                </div>
              )}
            </CardContent>
          </Card>}

          {false && <div className="hidden">
            <Card className="min-w-0 border-zinc-800 bg-zinc-950/70 shadow-none">
              <CardHeader>
                <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-primary" />
                  Training Activity
                </CardTitle>
              </CardHeader>
              <CardContent className="px-2 sm:px-6">
                {weeklyStats?.length ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={weeklyStats ?? []} margin={{ left: -10, right: 5 }}>
                      <defs>
                        <linearGradient id="activityBarGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#f97316" stopOpacity={0.95} />
                          <stop offset="100%" stopColor="#f97316" stopOpacity={0.4} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(value) => {
                          const date = new Date(value);
                          return date.toLocaleDateString('en-US', { weekday: 'short' });
                        }}
                      />
                      <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} width={28} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          borderColor: 'rgba(249,115,22,0.3)',
                          borderRadius: '8px',
                          color: 'hsl(var(--foreground))',
                          boxShadow: '0 4px 20px rgba(249,115,22,0.15)',
                        }}
                        labelStyle={{ color: 'hsl(var(--foreground))', fontWeight: 600 }}
                        cursor={{ fill: 'rgba(249,115,22,0.06)' }}
                      />
                      <Bar dataKey="minutes" fill="url(#activityBarGrad)" radius={[5, 5, 0, 0]} name="Minutes" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[200px] flex flex-col items-center justify-center gap-3 text-muted-foreground text-sm">
                    <p>Log sessions to see your training activity</p>
                    <Button size="sm" variant="outline" onClick={() => setLocation("/log")} data-testid="button-log-activity">
                      <PlayCircle className="w-4 h-4 mr-1.5" />
                      Log a Drill
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="min-w-0 border-zinc-800 bg-zinc-950/70 shadow-none">
              <CardHeader>
                <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                  <Target className="w-5 h-5 text-primary" />
                  Time by Category
                </CardTitle>
              </CardHeader>
              <CardContent className="px-2 sm:px-6">
                {pieData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <defs>
                        {pieData.map((entry, index) => (
                          <radialGradient key={index} id={`pieGrad-${index}`} cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stopColor={entry.color} stopOpacity={1} />
                            <stop offset="100%" stopColor={entry.color} stopOpacity={0.7} />
                          </radialGradient>
                        ))}
                      </defs>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius="42%"
                        outerRadius="72%"
                        paddingAngle={3}
                        dataKey="value"
                        strokeWidth={0}
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={`url(#pieGrad-${index})`} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const entry = payload[0];
                          const color = (entry.payload as { color: string }).color;
                          return (
                            <div style={{
                              backgroundColor: 'hsl(var(--card))',
                              border: `1px solid ${color}66`,
                              borderRadius: '8px',
                              padding: '8px 12px',
                              boxShadow: `0 4px 20px ${color}33`,
                            }}>
                              <p style={{ color, fontWeight: 700, margin: 0, fontSize: 13 }}>{entry.name}</p>
                              <p style={{ color, margin: 0, fontSize: 12, opacity: 0.9 }}>{entry.value} min</p>
                            </div>
                          );
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm">
                    Start training to see category breakdown
                  </div>
                )}
                {pieData.length > 0 && (
                  <div className="flex flex-wrap gap-2 justify-center mt-3">
                    {pieData.map((entry, index) => (
                      <Badge
                        key={index}
                        variant="outline"
                        className="flex items-center gap-1.5 text-foreground font-medium border-white/10"
                      >
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color, boxShadow: `0 0 6px ${entry.color}80` }} />
                        {entry.name}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>}
        </div>
      ) : null}
      <DashboardShareDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        initialPeriod={timePeriod}
      />
    </div>
  );
}
