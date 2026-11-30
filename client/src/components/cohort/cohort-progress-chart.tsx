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
import { useShootingConfidenceHistoryQuery } from "@/lib/shooting-confidence-api";
import { SHOOTER_TYPES } from "@shared/shooting-confidence";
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
  { key: "confidence", label: "Confidence · /10", color: "#63c9f2" },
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

function buildChartData(
  records: ShootingCohortAssessmentRecord[],
  answers: ShootingCohortApplicationAnswers,
  includeDevelopmentPreview: boolean,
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

  return SHOOTING_COHORT_PROGRESS_CHECKPOINTS.map((checkpoint, index) => {
    const logged = loggedValues[index];
    const projected = projectedValues[index];
    const effective = logged ?? projected;
    const point = {
      checkpoint: checkpoint.label,
      dayNumber: checkpoint.dayNumber,
      isProjected: !logged && Boolean(projected),
      confidenceScore: effective?.confidence == null ? null : effective.confidence / 10,
    } as CheckpointChartPoint;

    for (const { key } of chartMetrics) {
      point[key] = effective?.[key] ?? null;
      point[getMetricSeriesKey(key)] = logged?.[key] ?? null;
      const range = projectedRanges[index]?.[key] ?? null;
      point[getMetricRangeKey(key)] = range ? [range.low, range.high] : null;
    }
    return point;
  });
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

export function CohortProgressChart({ answers }: { answers: ShootingCohortApplicationAnswers }) {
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
  const chartData = useMemo(
    () => buildChartData(records, answers, isDevelopmentPreview),
    [answers, isDevelopmentPreview, records],
  );
  const visibleMetrics = useMemo(
    () => selectedMetric ? chartMetrics.filter((metric) => metric.key === selectedMetric) : chartMetrics,
    [selectedMetric],
  );
  const chartDomain = useMemo(() => getChartDomain(chartData, visibleMetrics), [chartData, visibleMetrics]);
  const chartTicks = useMemo(() => {
    const [min, max] = chartDomain;
    return Array.from({ length: Math.floor((max - min) / 5) + 1 }, (_, index) => min + index * 5);
  }, [chartDomain]);
  const chartLabelTicks = useMemo(() => {
    const labelStep = chartDomain[1] - chartDomain[0] <= 45 ? 5 : 10;
    return chartTicks.filter((tick) => tick % labelStep === 0);
  }, [chartDomain, chartTicks]);
  const confidenceRecords = useMemo(
    () => [...(confidenceQuery.data ?? [])]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 4),
    [confidenceQuery.data],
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
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-lg uppercase tracking-wide text-white sm:text-xl">Progress milestones</h2>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/shooting-confidence"
            className="inline-flex h-10 items-center rounded-full border border-orange-400/45 bg-orange-500/10 px-3 text-[9px] font-black uppercase tracking-wide text-orange-200 transition-colors hover:border-orange-300/70 hover:bg-orange-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300 sm:h-11 sm:px-4 sm:text-[10px]"
            data-testid="link-shooting-confidence"
          >
            Confidence test
          </Link>
          <Button
            type="button"
            onClick={openWorkoutSheet}
            disabled={!nextCheckpoint || progressQuery.isLoading || progressQuery.isError}
            className="h-10 shrink-0 rounded-full border border-white/30 bg-[#151515] px-4 text-[10px] font-black uppercase tracking-wide text-white shadow-none hover:border-white/60 hover:bg-[#202020] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#080808] disabled:border-white/10 disabled:bg-[#0b0b0b] disabled:text-zinc-500 disabled:shadow-none sm:h-11 sm:px-5 sm:text-[11px]"
            data-testid="button-cohort-next-checkpoint"
          >
            {!nextCheckpoint
              ? <><CheckCircle2 className="mr-1.5 h-3 w-3 text-zinc-300" />All checkpoints complete</>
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
        aria-label="Shooting progress at Day 1, Day 28, and Day 56. Logged results are solid lines; future projections are shown as widening ranges."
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
              dataKey="checkpoint"
              tick={{ fill: "#b5bac2", fontSize: 10, fontWeight: 700 }}
              axisLine={{ stroke: "rgba(255,255,255,0.6)" }}
              tickLine={false}
              tickMargin={5}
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
                    <p className="mb-1 text-[9px] font-bold uppercase tracking-wide text-stone-300">{label}</p>
                    {visibleLines.map((metric) => {
                      const range = point[getMetricRangeKey(metric.key)];
                      const value = point[metric.key];
                      const format = (number: number) => metric.key === "confidence"
                        ? `${(number / 10).toFixed(1)}/10`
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
                connectNulls={false}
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
                connectNulls={false}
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
          const latestRange = latest?.isProjected ? latest[getMetricRangeKey(metric.key)] : null;
          const active = selectedMetric === metric.key;
          const delta = baseline !== null && current !== null ? current - baseline : null;
          const formatValue = (value: number | null) => {
            if (value === null) return "—";
            return metric.key === "confidence" ? `${(value / 10).toFixed(1)}/10` : `${Math.round(value)}%`;
          };
          const formatDelta = (value: number) =>
            `${value >= 0 ? "+" : ""}${metric.key === "confidence" ? (value / 10).toFixed(1) : Math.round(value)}`;
          const currentLabel = latestRange
            ? `${formatValue(latestRange[0])}–${formatValue(latestRange[1])}`
            : formatValue(current);
          const deltaLabel = latestRange && baseline !== null
            ? `Range ${formatDelta(latestRange[0] - baseline)} to ${formatDelta(latestRange[1] - baseline)} pts`
            : delta === null
              ? metric.key === "confidence" ? "Quiz coming next" : "Awaiting baseline"
              : `${delta >= 0 ? "+" : ""}${metric.key === "confidence" ? (delta / 10).toFixed(1) : Math.round(delta)} pts`;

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
                  {latest && <span className={`ml-1 text-[6px] font-bold uppercase tracking-wide sm:text-[8px] ${latest.isProjected ? "text-zinc-300" : "text-zinc-500"}`}>{latest.checkpoint}{latestRange ? " range" : ""}</span>}
                </span>
              </span>
              <span className="flex items-center justify-between gap-1 border-t border-white/[0.08] pt-1.5">
                <span className="text-[6px] font-bold uppercase tracking-[0.12em] text-zinc-500 sm:text-[7px]">Since Day 1</span>
                <span className="truncate text-[7px] font-extrabold text-zinc-100 sm:text-[9px]">{deltaLabel}</span>
              </span>
            </button>
          );
        })}
      </div>

      <section className="mt-3 rounded-xl border border-orange-400/20 bg-[linear-gradient(120deg,rgba(242,106,27,.09),rgba(12,12,12,.98)_52%)] p-3 sm:p-4" aria-label="Saved shooting confidence history">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[8px] font-black uppercase tracking-[.18em] text-orange-300 sm:text-[9px]">Shooter Types · confidence history</p>
            <p className="mt-1 text-[9px] text-zinc-500 sm:text-[10px]">Your saved confidence scores, alongside shooting progress.</p>
          </div>
          <Link href="/shooting-confidence" className="text-[9px] font-black uppercase tracking-wide text-orange-200 underline-offset-4 hover:underline sm:text-[10px]">
            {latestConfidence ? "Open test & history" : "Take the test"}
          </Link>
        </div>
        {confidenceQuery.isLoading ? (
          <div className="mt-3 flex gap-2" aria-label="Loading confidence history">
            {[0, 1, 2].map((item) => <div key={item} className="h-12 flex-1 animate-pulse rounded-lg bg-white/[.06]" />)}
          </div>
        ) : confidenceQuery.isError ? (
          <div className="mt-2 flex items-center justify-between gap-3 text-[10px] text-rose-200">
            <span>Confidence history could not load.</span>
            <button type="button" className="underline" onClick={() => void confidenceQuery.refetch()}>Retry</button>
          </div>
        ) : latestConfidence ? (
          <div className="mt-3 grid gap-2 sm:grid-cols-[1.2fr_2fr]">
            <div className="flex items-center gap-3 rounded-lg border border-white/[.08] bg-black/30 px-3 py-2">
              <span className="font-heading text-3xl leading-none text-white">{latestConfidence.overallScore}</span>
              <span className="min-w-0">
                <span className="block truncate text-[10px] font-bold text-white">
                  {SHOOTER_TYPES[latestConfidence.typeCode.replace(/[^A-Z]/gi, "").toUpperCase().slice(0, 4) as keyof typeof SHOOTER_TYPES]?.name ?? "Confidence score"}
                </span>
                <span className="mt-0.5 block text-[8px] text-zinc-500">{new Date(latestConfidence.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })} · latest saved</span>
              </span>
              <span className="ml-auto font-mono text-[8px] font-bold tracking-widest text-orange-200">{latestConfidence.typeCode}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {confidenceRecords.slice(1, 3).map((record) => (
                <div key={record.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/[.07] bg-black/20 px-3 py-2">
                  <span className="min-w-0">
                    <span className="block truncate text-[9px] font-bold text-zinc-300">{record.kind === "full_test" ? "Full test" : "Weekly pulse"}</span>
                    <span className="block text-[8px] text-zinc-600">{new Date(record.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
                  </span>
                  <span className="font-mono text-sm font-bold text-orange-200">{record.overallScore}</span>
                </div>
              ))}
              {confidenceRecords.length === 1 && <div className="col-span-1 flex items-center rounded-lg border border-dashed border-white/10 px-3 py-2 text-[9px] text-zinc-600 sm:col-span-1">Your next pulse will build the trend.</div>}
            </div>
          </div>
        ) : (
          <div className="mt-3 rounded-lg border border-dashed border-white/10 px-3 py-3 text-[10px] text-zinc-500">
            No confidence result saved yet. Your shooting stats stay here while confidence tracking starts with your baseline.
          </div>
        )}
      </section>

      <CohortBaselineWorkoutDialog
        open={showForm}
        onOpenChange={closeWorkoutSheet}
        checkpoint={activeCheckpoint}
      />
    </section>
  );
}
