import { useMemo, useState } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CheckCircle2 } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { CohortBaselineWorkoutDialog } from "@/components/cohort/cohort-baseline-workout-dialog";
import {
  useShootingConfidenceHistoryQuery,
  type ShootingConfidenceRecord,
} from "@/lib/shooting-confidence-api";
import {
  useShootingCohortProgressQuery,
  type ShootingCohortAssessmentRecord,
} from "@/lib/shooting-cohort-api";
import {
  getShootingCohortProjectionRanges,
  getNextShootingCohortProgressCheckpoint,
  projectShootingCohortProgress,
  SHOOTING_COHORT_PROGRESS_CHECKPOINTS,
  type ShootingCohortApplicationAnswers,
  type ShootingCohortProjectedMetricValues,
  type ShootingCohortProgressCheckpoint,
} from "@shared/shooting-cohort";

const chartMetrics = [
  { key: "catchAndShoot", label: "Catch & Shoot", color: "#ffd84d" },
  { key: "onTheMove", label: "On the Move", color: "#ff5364" },
  { key: "freeThrows", label: "Free Throws", color: "#70f06a" },
  { key: "confidence", label: "Confidence · /100", color: "#f26a1b" },
] as const;
type ChartMetric = (typeof chartMetrics)[number];
type MetricKey = ChartMetric["key"];
type LoggedSeriesKey = `${MetricKey}Logged`;
type ProjectionRangeKey = `${MetricKey}ProjectionRange`;

type CheckpointChartPoint = {
  checkpoint: string;
  dayNumber: number;
  isProjected: boolean;
  confidenceScore: number | null;
  confidenceKind?: ShootingConfidenceRecord["kind"] | null;
} & Record<MetricKey, number | null>
  & Record<LoggedSeriesKey, number | null>
  & Record<ProjectionRangeKey, [number, number] | null>;

const developmentPreviewValues: Array<ShootingCohortProjectedMetricValues | null> = [
  { catchAndShoot: 54, onTheMove: 42, freeThrows: 76, confidence: null },
  { catchAndShoot: 61, onTheMove: 48, freeThrows: 82, confidence: null },
  null,
];

function percent(metric?: { made: number; attempts: number } | null) {
  return metric && metric.attempts > 0 ? Math.round((metric.made / metric.attempts) * 100) : null;
}

function getRecordForCheckpoint(
  records: ShootingCohortAssessmentRecord[],
  checkpoint: ShootingCohortProgressCheckpoint,
) {
  const candidates = records
    .filter((record) => record.cohortMetrics)
    .filter((record) => checkpoint.type === "baseline"
      ? record.type === "baseline"
      : record.type === "retest" && record.weekNumber === checkpoint.weekNumber)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  return candidates[candidates.length - 1];
}

function getLoggedValues(record?: ShootingCohortAssessmentRecord): ShootingCohortProjectedMetricValues | null {
  const metrics = record?.cohortMetrics;
  if (!metrics) return null;
  return {
    catchAndShoot: percent(metrics.catchAndShoot) ?? 0,
    onTheMove: percent(metrics.onTheMove) ?? 0,
    freeThrows: percent(metrics.freeThrows) ?? 0,
    confidence: metrics.confidence == null ? null : metrics.confidence * 10,
  };
}

function getMetricSeriesKey(metric: MetricKey): LoggedSeriesKey {
  return `${metric}Logged` as LoggedSeriesKey;
}

function getMetricRangeKey(metric: MetricKey): ProjectionRangeKey {
  return `${metric}ProjectionRange` as ProjectionRangeKey;
}

function getCohortDayNumber(createdAt: string, cohortStartDate: string): number | null {
  const completedAt = new Date(createdAt);
  const cohortStartedAt = new Date(cohortStartDate);
  if (Number.isNaN(completedAt.getTime()) || Number.isNaN(cohortStartedAt.getTime())) return null;

  const localCalendarDay = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const elapsedCalendarDays = Math.round((localCalendarDay(completedAt) - localCalendarDay(cohortStartedAt)) / 86_400_000);
  const timeOfDay = (completedAt.getHours() * 60 + completedAt.getMinutes()) / 1_440;
  return elapsedCalendarDays + 1 + timeOfDay;
}

function buildChartData(
  records: ShootingCohortAssessmentRecord[],
  answers: ShootingCohortApplicationAnswers,
  includeDevelopmentPreview: boolean,
  confidenceRecords: ShootingConfidenceRecord[],
  cohortStartDate: string,
): CheckpointChartPoint[] {
  const loggedValues = SHOOTING_COHORT_PROGRESS_CHECKPOINTS.map((checkpoint, index) => {
    const recordValues = getLoggedValues(getRecordForCheckpoint(records, checkpoint));
    return recordValues ?? (includeDevelopmentPreview ? developmentPreviewValues[index] : null);
  });
  const lastLoggedIndex = loggedValues.reduce((lastIndex, values, index) => values ? index : lastIndex, -1);
  const projectedValues: Array<ShootingCohortProjectedMetricValues | null> = [null, null, null];
  const projectedRanges: Array<Record<MetricKey, { low: number; high: number } | null> | null> = [null, null, null];

  if (lastLoggedIndex >= 0) {
    const origin = loggedValues[lastLoggedIndex]!;
    projectedValues[lastLoggedIndex] = origin;
    projectedRanges[lastLoggedIndex] = getShootingCohortProjectionRanges(origin, answers, 0);
    for (let index = lastLoggedIndex + 1; index < SHOOTING_COHORT_PROGRESS_CHECKPOINTS.length; index += 1) {
      const elapsedDays = SHOOTING_COHORT_PROGRESS_CHECKPOINTS[index].dayNumber
        - SHOOTING_COHORT_PROGRESS_CHECKPOINTS[lastLoggedIndex].dayNumber;
      projectedValues[index] = projectShootingCohortProgress(origin, answers, elapsedDays);
      projectedRanges[index] = getShootingCohortProjectionRanges(origin, answers, elapsedDays);
    }
  }

  const checkpointPoints = SHOOTING_COHORT_PROGRESS_CHECKPOINTS.map((checkpoint, index) => {
    const logged = loggedValues[index];
    const projected = projectedValues[index];
    const effective = logged ?? projected;
    const point = {
      checkpoint: checkpoint.label,
      dayNumber: checkpoint.dayNumber,
      isProjected: !logged && Boolean(projected),
      confidenceScore: effective?.confidence ?? null,
    } as CheckpointChartPoint;

    for (const { key } of chartMetrics) {
      point[key] = effective?.[key] ?? null;
      point[getMetricSeriesKey(key)] = logged?.[key] ?? null;
      const range = projectedRanges[index]?.[key] ?? null;
      point[getMetricRangeKey(key)] = range ? [range.low, range.high] : null;
    }
    return point;
  });

  const confidencePoints = confidenceRecords.flatMap((record) => {
    const dayNumber = getCohortDayNumber(record.createdAt, cohortStartDate);
    if (dayNumber === null) return [];
    const dateLabel = new Date(record.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
    const confidenceLabel = record.kind === "full_test" ? "Full test" : "Weekly pulse";
    const point = {
      checkpoint: `${confidenceLabel} · ${dateLabel}`,
      dayNumber,
      isProjected: false,
      confidenceScore: record.overallScore,
      confidenceKind: record.kind,
    } as CheckpointChartPoint;

    for (const { key } of chartMetrics) {
      point[key] = key === "confidence" ? record.overallScore : null;
      point[getMetricSeriesKey(key)] = key === "confidence" ? record.overallScore : null;
      point[getMetricRangeKey(key)] = null;
    }
    return [point];
  });

  return [...checkpointPoints, ...confidencePoints].sort((a, b) => a.dayNumber - b.dayNumber);
}

function CheckpointDot({
  cx,
  cy,
  payload,
  dataKey,
  stroke,
  active = false,
}: {
  cx?: number;
  cy?: number;
  payload?: CheckpointChartPoint;
  dataKey?: string;
  stroke?: string;
  active?: boolean;
}) {
  if (cx === undefined || cy === undefined || !payload || !stroke) return null;
  if (payload.isProjected || !dataKey?.endsWith("Logged")) return null;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={active ? 5 : 4.5}
      fill={stroke}
      stroke={stroke}
      strokeWidth={active ? 2 : 1.5}
    />
  );
}

function getChartDomain(
  points: CheckpointChartPoint[],
  metrics: readonly ChartMetric[],
): [number, number] {
  if (metrics.length === 1 && metrics[0].key === "confidence") return [0, 100];
  const values = points.flatMap((point) =>
    metrics.flatMap(({ key }) => {
      const range = point[getMetricRangeKey(key)];
      return [
        ...(point[key] === null ? [] : [point[key] as number]),
        ...(range ? range : []),
      ];
    }),
  );
  if (!values.length) return [0, 100];

  const low = Math.min(...values);
  const high = Math.max(...values);
  const padding = Math.max(8, Math.ceil((high - low) * 0.15));
  let min = Math.max(0, Math.floor((low - padding) / 10) * 10);
  let max = Math.min(100, Math.ceil((high + padding) / 10) * 10);
  if (max - min < 20) {
    min = Math.max(0, min - 10);
    max = Math.min(100, max + 10);
  }
  return [min, max];
}

function getChartDayAxis(points: CheckpointChartPoint[]) {
  const confidenceDays = points.filter((point) => point.confidenceKind).map((point) => point.dayNumber);
  const minConfidenceDay = confidenceDays.length ? Math.min(...confidenceDays) : 1;
  const maxConfidenceDay = confidenceDays.length ? Math.max(...confidenceDays) : 56;
  const min = Math.min(1, Math.floor(minConfidenceDay));
  const max = maxConfidenceDay <= 56 ? 56 : Math.ceil(maxConfidenceDay / 28) * 28;
  const ticks = [1, 28, 56].filter((tick) => tick >= min && tick <= max);
  for (let tick = 84; tick <= max; tick += 28) ticks.push(tick);
  for (let tick = -27; tick >= min; tick -= 28) ticks.unshift(tick);
  return { domain: [min, max] as [number, number], ticks };
}

export function CohortProgressChart({
  answers,
  cohortStartDate,
}: {
  answers: ShootingCohortApplicationAnswers;
  cohortStartDate: string;
}) {
  const progressQuery = useShootingCohortProgressQuery();
  const confidenceQuery = useShootingConfidenceHistoryQuery();
  const [showForm, setShowForm] = useState(false);
  const [activeCheckpoint, setActiveCheckpoint] = useState<ShootingCohortProgressCheckpoint | null>(null);
  const [selectedMetric, setSelectedMetric] = useState<(typeof chartMetrics)[number]["key"] | null>(null);
  const records = useMemo(
    () => (progressQuery.data ?? []).filter((record) => record.cohortMetrics),
    [progressQuery.data],
  );
  const nextCheckpoint = getNextShootingCohortProgressCheckpoint(records);
  const isDevelopmentPreview = import.meta.env.DEV && records.length === 0;
  const confidenceChartRecords = useMemo(
    () => [...(confidenceQuery.data ?? [])]
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [confidenceQuery.data],
  );
  const chartData = useMemo(
    () => buildChartData(records, answers, isDevelopmentPreview, confidenceChartRecords, cohortStartDate),
    [answers, cohortStartDate, confidenceChartRecords, isDevelopmentPreview, records],
  );
  const visibleMetrics = useMemo(
    () => selectedMetric ? chartMetrics.filter((metric) => metric.key === selectedMetric) : chartMetrics,
    [selectedMetric],
  );
  const chartDomain = useMemo(() => getChartDomain(chartData, visibleMetrics), [chartData, visibleMetrics]);
  const chartDayAxis = useMemo(() => getChartDayAxis(chartData), [chartData]);
  const chartTicks = useMemo(() => {
    const [min, max] = chartDomain;
    return Array.from({ length: Math.floor((max - min) / 5) + 1 }, (_, index) => min + index * 5);
  }, [chartDomain]);
  const chartLabelTicks = useMemo(() => {
    const labelStep = chartDomain[1] - chartDomain[0] <= 45 ? 5 : 10;
    return chartTicks.filter((tick) => tick % labelStep === 0);
  }, [chartDomain, chartTicks]);
  const confidenceRecords = useMemo(
    () => [...confidenceChartRecords].reverse().slice(0, 4),
    [confidenceChartRecords],
  );
  const latestConfidence = confidenceRecords[0];
  const openWorkoutSheet = () => {
    if (!nextCheckpoint || progressQuery.isLoading || progressQuery.isError) return;
    setActiveCheckpoint(nextCheckpoint);
    setShowForm(true);
  };
  const closeWorkoutSheet = (open: boolean) => {
    setShowForm(open);
    if (!open) setActiveCheckpoint(null);
  };

  return (
    <section
      className="shrink-0 overflow-hidden"
      aria-label="Four shooting progress milestones"
      data-testid="cohort-dashboard-progress"
    >
      <div className="flex items-center justify-between gap-1">
        <h2 className="shrink-0 whitespace-nowrap font-heading text-[13px] uppercase tracking-wide text-white sm:text-xl">Progress milestones</h2>
        <div className="flex shrink-0 items-center gap-1">
          <Link
            href="/shooting-confidence"
            className="inline-flex h-8 items-center rounded-full border border-white/30 bg-[#151515] px-2 text-[8px] font-black uppercase tracking-wide text-white transition-colors hover:border-white/60 hover:bg-[#202020] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:h-9 sm:px-3 sm:text-[9px]"
            data-testid="link-shooting-confidence"
          >
            Confidence
          </Link>
          <Button
            type="button"
            onClick={openWorkoutSheet}
            disabled={!nextCheckpoint || progressQuery.isLoading || progressQuery.isError}
            className="h-8 shrink-0 rounded-full border border-white/30 bg-[#151515] px-2.5 text-[8px] font-black uppercase tracking-wide text-white shadow-none hover:border-white/60 hover:bg-[#202020] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#080808] disabled:border-white/10 disabled:bg-[#0b0b0b] disabled:text-zinc-500 disabled:shadow-none sm:h-9 sm:px-3 sm:text-[9px]"
            data-testid="button-cohort-next-checkpoint"
          >
            {!nextCheckpoint
              ? <><CheckCircle2 className="mr-1 h-3 w-3 text-zinc-300" />Complete</>
              : "Log Shooting"}
          </Button>
        </div>
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2 sm:flex sm:flex-wrap sm:gap-x-5">
        {visibleMetrics.map((metric) => (
          <span key={metric.key} className="inline-flex min-w-0 items-center gap-2 truncate text-[9px] font-black tracking-wide text-zinc-200 sm:text-[10px]">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: metric.color, boxShadow: `0 0 7px ${metric.color}` }} />
            {metric.label}
          </span>
        ))}
      </div>
      {progressQuery.isError && !isDevelopmentPreview && (
        <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-rose-200">
          <span>Progress scores could not load.</span>
          <button type="button" className="underline" onClick={() => void progressQuery.refetch()}>Retry</button>
        </div>
      )}

      <div
        className="relative mt-2 h-[clamp(190px,28dvh,230px)] w-full sm:h-[clamp(220px,28dvh,275px)]"
        role="img"
        aria-label="Shooting progress by day since joining. Confidence scores are plotted on the day each test is completed."
        data-testid="cohort-progress-chart"
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 12, right: 12, bottom: 2, left: 0 }}>
            <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 6" vertical horizontal={false} />
            {chartTicks.filter((tick) => tick !== chartDomain[0]).map((tick) => (
              <ReferenceLine
                key={tick}
                y={tick}
                stroke={tick % 10 === 0 ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.07)"}
                strokeDasharray="3 7"
              />
            ))}
            <XAxis
              dataKey="dayNumber"
              type="number"
              domain={chartDayAxis.domain}
              ticks={chartDayAxis.ticks}
              tickFormatter={(value: number) => `Day ${Math.round(Number(value))}`}
              tick={{ fill: "#b5bac2", fontSize: 10, fontWeight: 700 }}
              axisLine={{ stroke: "rgba(255,255,255,0.6)" }}
              tickLine={false}
              tickMargin={5}
              allowDataOverflow
            />
            <YAxis
              domain={chartDomain}
              tickFormatter={(value: number) => `${Math.round(Number(value))}%`}
              tick={{ fill: "#a8a29e", fontSize: 9 }}
              axisLine={{ stroke: "rgba(255,255,255,0.35)" }}
              tickLine={false}
              ticks={chartLabelTicks}
              width={46}
            />
            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const point = payload[0]?.payload as CheckpointChartPoint;
                const visibleLines = visibleMetrics.filter((metric) =>
                  point[metric.key] !== null || point[getMetricRangeKey(metric.key)] !== null,
                );
                if (!visibleLines.length) return null;
                return (
                  <div className="rounded-lg border border-white/10 bg-[#11100e] px-2.5 py-2 shadow-xl">
                    <p className="mb-1 text-[9px] font-bold uppercase tracking-wide text-stone-300">{point.checkpoint || label}</p>
                    {visibleLines.map((metric) => {
                      const range = point[getMetricRangeKey(metric.key)];
                      const value = point[metric.key];
                      const format = (number: number) => metric.key === "confidence"
                        ? `${Math.round(number)}/100`
                        : `${Math.round(number)}%`;
                      return (
                        <p key={metric.key} className="text-[10px]" style={{ color: metric.color }}>
                          {metric.key === "confidence" ? "Confidence" : metric.label}: {point.isProjected && range
                            ? `${format(range[0])}–${format(range[1])} range`
                            : value === null ? "Quiz coming next" : format(value)}
                        </p>
                      );
                    })}
                  </div>
                );
              }}
            />
            {visibleMetrics.map((metric) => (
              <Area
                key={`${metric.key}-projection-range`}
                name={`${metric.key === "confidence" ? "Confidence" : metric.label} · projection range`}
                dataKey={getMetricRangeKey(metric.key)}
                type="monotone"
                stroke={metric.color}
                strokeOpacity={0.12}
                strokeWidth={1}
                fill={metric.color}
                fillOpacity={0.16}
                connectNulls
                isAnimationActive={false}
              />
            ))}
            {visibleMetrics.map((metric) => (
              <Line
                key={`${metric.key}-logged`}
                name={`${metric.key === "confidence" ? "Confidence" : metric.label} · logged`}
                dataKey={getMetricSeriesKey(metric.key)}
                type="monotone"
                stroke={metric.color}
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                dot={<CheckpointDot />}
                activeDot={<CheckpointDot active />}
                connectNulls
                isAnimationActive={false}
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
        {!progressQuery.isLoading && chartData.every((point) => chartMetrics.every(({ key }) => point[key] === null)) && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-4 text-center text-[10px] text-zinc-500">
            Log your Day 1 baseline to start your projection
          </div>
        )}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Filter progress graph by statistic">
        {chartMetrics.map((metric) => {
          const baseline = chartData.find((point) => point.checkpoint === "Day 1")?.[metric.key] ?? null;
          const latest = [...chartData].reverse().find((point) => point[metric.key] !== null);
          const current = latest?.[metric.key] ?? null;
          const active = selectedMetric === metric.key;
          const hasLatestQuizScore = metric.key === "confidence" && latestConfidence !== undefined;
          const delta = baseline !== null && current !== null ? current - baseline : null;
          const formatValue = (value: number | null) => {
            if (value === null) return "—";
            return metric.key === "confidence" ? `${Math.round(value)}/100` : `${Math.round(value)}%`;
          };
          const formatDelta = (value: number) =>
            `${value >= 0 ? "+" : ""}${Math.round(value)}`;
          const latestRange = hasLatestQuizScore ? null : latest?.isProjected
            ? latest[getMetricRangeKey(metric.key)]
            : null;
          const currentLabel = hasLatestQuizScore
            ? `${Math.round(latestConfidence.overallScore)}/100`
            : latestRange
            ? `${formatValue(latestRange[0])}–${formatValue(latestRange[1])}`
            : formatValue(current);
          const confidenceDate = hasLatestQuizScore
            ? new Date(latestConfidence.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })
            : "";
          const deltaLabel = hasLatestQuizScore
            ? `${latestConfidence.kind === "full_test" ? "Full test" : "Weekly pulse"} · ${confidenceDate}`
            : latestRange && baseline !== null
            ? `Range ${formatDelta(latestRange[0] - baseline)} to ${formatDelta(latestRange[1] - baseline)} pts`
            : delta === null
              ? metric.key === "confidence" ? "Quiz coming next" : "Awaiting baseline"
              : `${delta >= 0 ? "+" : ""}${Math.round(delta)} pts`;

          return (
            <button
              key={`${metric.key}-summary`}
              type="button"
              aria-pressed={active}
              aria-label={active ? `Show all statistics` : `Show only ${metric.label}`}
              onClick={() => setSelectedMetric((selected) => selected === metric.key ? null : metric.key)}
              className={`group relative flex min-h-[74px] min-w-0 flex-col justify-center gap-1.5 overflow-hidden rounded-xl border px-2.5 py-2 text-left transition-all sm:min-h-[82px] sm:px-3 ${
                active
                  ? "ring-1 ring-white/20 shadow-[0_0_16px_rgba(255,255,255,0.1)]"
                  : selectedMetric
                    ? "border-white/5 opacity-45 hover:opacity-100"
                    : "border-white/10 hover:border-white/25 hover:shadow-lg"
              }`}
              style={{
                borderColor: active ? `${metric.color}aa` : `${metric.color}50`,
                background: active
                  ? `linear-gradient(145deg, ${metric.color}22, rgba(10,10,10,0.96) 76%)`
                  : `linear-gradient(145deg, ${metric.color}12, rgba(10,10,10,0.95) 86%)`,
              }}
              data-testid={`button-cohort-metric-filter-${metric.key}`}
            >
              <span className="absolute inset-x-3 top-0 h-[2px] rounded-b-full opacity-90" style={{ background: `linear-gradient(90deg, transparent, ${metric.color}, transparent)` }} />
              <span className="flex min-w-0 items-center justify-between gap-1.5">
                <span className="flex min-w-0 items-center gap-1.5 text-[8px] font-black uppercase tracking-wide sm:text-[9px]" style={{ color: metric.color }}>
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: metric.color, boxShadow: `0 0 8px ${metric.color}` }} />
                  <span className="truncate">{metric.key === "confidence" ? "Confidence" : metric.label}</span>
                </span>
                <span className={`shrink-0 whitespace-nowrap font-black leading-none text-white ${latestRange ? "text-[10px] sm:text-xs" : "text-[13px] sm:text-base"}`}>
                  {currentLabel}
                  {hasLatestQuizScore
                    ? <span className="ml-1 text-[6px] font-bold uppercase tracking-wide text-orange-200 sm:text-[8px]">latest</span>
                    : latest && <span className={`ml-1 text-[6px] font-bold uppercase tracking-wide sm:text-[8px] ${latest.isProjected ? "text-zinc-300" : "text-zinc-500"}`}>{latest.checkpoint}{latestRange ? " range" : ""}</span>}
                </span>
              </span>
              <span className="flex items-center justify-between gap-1 border-t border-white/[0.08] pt-1.5">
                <span className="text-[6px] font-bold uppercase tracking-[0.12em] text-zinc-500 sm:text-[7px]">{hasLatestQuizScore ? "Latest saved" : "Since Day 1"}</span>
                <span className="truncate text-[7px] font-extrabold text-zinc-100 sm:text-[9px]">{deltaLabel}</span>
              </span>
            </button>
          );
        })}
      </div>

      <CohortBaselineWorkoutDialog
        open={showForm}
        onOpenChange={closeWorkoutSheet}
        checkpoint={activeCheckpoint}
      />
    </section>
  );
}
