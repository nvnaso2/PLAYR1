import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ShootingCohortProgressCheckInForm } from "@/components/cohort/cohort-progress";
import {
  useShootingCohortProgressQuery,
  type ShootingCohortAssessmentRecord,
} from "@/lib/shooting-cohort-api";
import {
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
type MetricSeriesKey = `${MetricKey}${"Logged" | "Projected"}`;

type CheckpointChartPoint = {
  checkpoint: string;
  dayNumber: number;
  isProjected: boolean;
  confidenceScore: number | null;
} & Record<MetricKey, number | null>
  & Record<MetricSeriesKey, number | null>;

const developmentPreviewValues: Array<ShootingCohortProjectedMetricValues | null> = [
  { catchAndShoot: 54, onTheMove: 42, freeThrows: 76, confidence: 70 },
  { catchAndShoot: 61, onTheMove: 48, freeThrows: 82, confidence: 80 },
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
    confidence: metrics.confidence * 10,
  };
}

function getMetricSeriesKey(metric: MetricKey, kind: "Logged" | "Projected"): MetricSeriesKey {
  return `${metric}${kind}` as MetricSeriesKey;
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

  if (lastLoggedIndex >= 0) {
    const origin = loggedValues[lastLoggedIndex]!;
    projectedValues[lastLoggedIndex] = origin;
    for (let index = lastLoggedIndex + 1; index < SHOOTING_COHORT_PROGRESS_CHECKPOINTS.length; index += 1) {
      const elapsedDays = SHOOTING_COHORT_PROGRESS_CHECKPOINTS[index].dayNumber
        - SHOOTING_COHORT_PROGRESS_CHECKPOINTS[lastLoggedIndex].dayNumber;
      projectedValues[index] = projectShootingCohortProgress(origin, answers, elapsedDays);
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
      confidenceScore: effective ? effective.confidence / 10 : null,
    } as CheckpointChartPoint;

    for (const { key } of chartMetrics) {
      point[key] = effective?.[key] ?? null;
      point[getMetricSeriesKey(key, "Logged")] = logged?.[key] ?? null;
      point[getMetricSeriesKey(key, "Projected")] = projected?.[key] ?? null;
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
  const isProjectionSeries = dataKey?.endsWith("Projected") ?? false;
  if (payload.isProjected !== isProjectionSeries) return null;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={active ? 5 : 4.5}
      fill={isProjectionSeries ? "#080808" : stroke}
      stroke={stroke}
      strokeOpacity={isProjectionSeries ? 0.7 : 1}
      strokeWidth={active ? 2 : 1.5}
      strokeDasharray={isProjectionSeries ? "2 2" : undefined}
    />
  );
}

function getChartDomain(
  points: CheckpointChartPoint[],
  metrics: readonly ChartMetric[],
): [number, number] {
  const values = points.flatMap((point) =>
    metrics.flatMap(({ key }) => point[key] === null ? [] : [point[key] as number]),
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
  const openCheckpointForm = () => {
    if (!nextCheckpoint || progressQuery.isLoading || progressQuery.isError) return;
    setActiveCheckpoint(nextCheckpoint);
    setShowForm(true);
  };
  const closeCheckpointForm = () => {
    setShowForm(false);
    setActiveCheckpoint(null);
  };

  return (
    <section
      className="shrink-0 overflow-hidden"
      aria-label="Four shooting progress milestones"
      data-testid="cohort-dashboard-progress"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-lg uppercase tracking-wide text-white sm:text-xl">Progress milestones</h2>
        <Button
          type="button"
          onClick={openCheckpointForm}
          disabled={!nextCheckpoint || progressQuery.isLoading || progressQuery.isError}
          className="h-10 shrink-0 rounded-full border border-white/30 bg-[#151515] px-4 text-[10px] font-black uppercase tracking-wide text-white shadow-none hover:border-white/60 hover:bg-[#202020] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#080808] disabled:border-white/10 disabled:bg-[#0b0b0b] disabled:text-zinc-500 disabled:shadow-none sm:h-11 sm:px-5 sm:text-[11px]"
          data-testid="button-cohort-next-checkpoint"
        >
          {!nextCheckpoint
            ? <><CheckCircle2 className="mr-1.5 h-3 w-3 text-zinc-300" />All checkpoints complete</>
            : nextCheckpoint.dayNumber === 1 ? "Set your baseline" : `Log ${nextCheckpoint.label}`}
        </Button>
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2 sm:flex sm:flex-wrap sm:gap-x-5">
        {visibleMetrics.map((metric) => (
          <span key={metric.key} className="inline-flex min-w-0 items-center gap-2 truncate text-[9px] font-black tracking-wide text-zinc-200 sm:text-[10px]">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: metric.color, boxShadow: `0 0 7px ${metric.color}` }} />
            {metric.label}
          </span>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[8px] font-bold uppercase tracking-wide text-zinc-500">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5"><span className="h-[2px] w-4 bg-white" />Logged</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-0 w-4 border-t-2 border-dashed border-white/45" />Projected</span>
        </div>
        <span>{answers.practiceDays.length} practice days · {answers.sessionMinutes} min · {answers.weeklyShots} shots/week</span>
      </div>

      {progressQuery.isError && !isDevelopmentPreview && (
        <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-rose-200">
          <span>Progress scores could not load.</span>
          <button type="button" className="underline" onClick={() => void progressQuery.refetch()}>Retry</button>
        </div>
      )}

      <div
        className="relative mt-2.5 h-[clamp(190px,28dvh,230px)] w-full sm:h-[clamp(220px,28dvh,275px)]"
        role="img"
        aria-label="Shooting progress at Day 1, Day 28, and Day 56. Solid values are logged and dotted values are schedule-based projections."
        data-testid="cohort-progress-chart"
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 12, right: 12, bottom: 2, left: 0 }}>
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
                const visiblePayload = payload.filter((entry) =>
                  entry.value !== null
                  && entry.value !== undefined
                  && (!String(entry.dataKey).endsWith("Projected") || point.isProjected),
                );
                if (!visiblePayload.length) return null;
                return (
                  <div className="rounded-lg border border-white/10 bg-[#11100e] px-2.5 py-2 shadow-xl">
                    <p className="mb-1 text-[9px] font-bold uppercase tracking-wide text-stone-300">{label}</p>
                    {visiblePayload.map((entry) => (
                      <p key={String(entry.dataKey)} className="text-[10px]" style={{ color: entry.color }}>
                        {entry.name}: {String(entry.dataKey).startsWith("confidence")
                          ? `${point.confidenceScore ?? "—"}/10`
                          : `${Math.round(Number(entry.value))}%`}
                      </p>
                    ))}
                  </div>
                );
              }}
            />
            {visibleMetrics.flatMap((metric) => [
              <Line
                key={`${metric.key}-logged`}
                name={`${metric.key === "confidence" ? "Confidence" : metric.label} · logged`}
                dataKey={getMetricSeriesKey(metric.key, "Logged")}
                type="monotone"
                stroke={metric.color}
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                dot={<CheckpointDot />}
                activeDot={<CheckpointDot active />}
                connectNulls={false}
                isAnimationActive={false}
              />,
              <Line
                key={`${metric.key}-projected`}
                name={`${metric.key === "confidence" ? "Confidence" : metric.label} · projected`}
                dataKey={getMetricSeriesKey(metric.key, "Projected")}
                type="monotone"
                stroke={metric.color}
                strokeWidth={2.5}
                strokeOpacity={0.46}
                strokeDasharray="4 6"
                strokeLinecap="round"
                strokeLinejoin="round"
                dot={<CheckpointDot />}
                activeDot={<CheckpointDot active />}
                connectNulls={false}
                isAnimationActive={false}
              />,
            ])}
          </LineChart>
        </ResponsiveContainer>
        {!progressQuery.isLoading && chartData.every((point) => chartMetrics.every(({ key }) => point[key] === null)) && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-4 text-center text-[10px] text-zinc-500">
            Log your Day 1 baseline to start your projection
          </div>
        )}
      </div>
      <p className="mt-1 text-center text-[9px] text-zinc-500">
        Dotted segments are schedule-based estimates, not logged results or guarantees.
      </p>

      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Filter progress graph by statistic">
        {chartMetrics.map((metric) => {
          const baseline = chartData.find((point) => point.checkpoint === "Day 1")?.[metric.key] ?? null;
          const latest = [...chartData].reverse().find((point) => point[metric.key] !== null);
          const current = latest?.[metric.key] ?? null;
          const active = selectedMetric === metric.key;
          const delta = baseline !== null && current !== null ? current - baseline : null;
          const formatValue = (value: number | null) => {
            if (value === null) return "—";
            return metric.key === "confidence" ? `${(value / 10).toFixed(1)}/10` : `${Math.round(value)}%`;
          };
          const deltaLabel = delta === null
            ? "Awaiting baseline"
            : `${latest?.isProjected ? "Proj. " : ""}${delta >= 0 ? "+" : ""}${metric.key === "confidence" ? (delta / 10).toFixed(1) : Math.round(delta)} pts`;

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
                <span className="shrink-0 whitespace-nowrap text-[13px] font-black leading-none text-white sm:text-base">
                  {formatValue(current)}
                  {latest && <span className={`ml-1 text-[6px] font-bold uppercase tracking-wide sm:text-[8px] ${latest.isProjected ? "text-zinc-300" : "text-zinc-500"}`}>{latest.checkpoint}{latest.isProjected ? " proj." : ""}</span>}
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

      <Dialog open={showForm} onOpenChange={(open) => open ? setShowForm(true) : closeCheckpointForm()}>
        <DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto border-white/10 bg-[#101010] text-white">
          <DialogHeader className="sr-only">
            <DialogTitle>{activeCheckpoint?.dayNumber === 1 ? "Set your baseline" : `Record ${activeCheckpoint?.label ?? "checkpoint"}`}</DialogTitle>
            <DialogDescription>Enter the four shooting measures for this cohort checkpoint.</DialogDescription>
          </DialogHeader>
          {activeCheckpoint && (
            <ShootingCohortProgressCheckInForm
              records={records}
              fixedCheckpoint={activeCheckpoint}
              onCancel={closeCheckpointForm}
              onSaved={closeCheckpointForm}
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
