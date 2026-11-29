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
  SHOOTING_COHORT_PROGRESS_CHECKPOINTS,
  type ShootingCohortProgressCheckpoint,
} from "@shared/shooting-cohort";

const chartMetrics = [
  { key: "catchAndShoot", label: "Catch & Shoot", color: "#ffd84d" },
  { key: "onTheMove", label: "On the Move", color: "#ff5364" },
  { key: "freeThrows", label: "Free Throws", color: "#70f06a" },
  { key: "confidence", label: "Confidence · /10", color: "#63c9f2" },
] as const;
type ChartMetric = (typeof chartMetrics)[number];

type CheckpointChartPoint = {
  checkpoint: string;
  confidenceScore: number | null;
} & Record<(typeof chartMetrics)[number]["key"], number | null>;

const developmentPreviewPoints: CheckpointChartPoint[] = [
  { checkpoint: "Day 1", catchAndShoot: 54, onTheMove: 42, freeThrows: 76, confidence: 70, confidenceScore: 7 },
  { checkpoint: "Day 28", catchAndShoot: null, onTheMove: null, freeThrows: null, confidence: null, confidenceScore: null },
  { checkpoint: "Day 56", catchAndShoot: null, onTheMove: null, freeThrows: null, confidence: null, confidenceScore: null },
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

export function CohortProgressChart() {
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
  const chartData = useMemo(() => {
    if (isDevelopmentPreview) return developmentPreviewPoints;
    return SHOOTING_COHORT_PROGRESS_CHECKPOINTS.map((checkpoint) => {
      const record = getRecordForCheckpoint(records, checkpoint);
      const metrics = record?.cohortMetrics;
      return {
        checkpoint: checkpoint.label,
        catchAndShoot: percent(metrics?.catchAndShoot),
        onTheMove: percent(metrics?.onTheMove),
        freeThrows: percent(metrics?.freeThrows),
        confidence: metrics ? metrics.confidence * 10 : null,
        confidenceScore: metrics?.confidence ?? null,
      };
    });
  }, [isDevelopmentPreview, records]);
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

      {progressQuery.isError && !isDevelopmentPreview && (
        <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-rose-200">
          <span>Progress scores could not load.</span>
          <button type="button" className="underline" onClick={() => void progressQuery.refetch()}>Retry</button>
        </div>
      )}

      <div
        className="relative mt-2.5 h-[clamp(190px,28dvh,230px)] w-full sm:h-[clamp(220px,28dvh,275px)]"
        role="img"
        aria-label="Shooting progress at Day 1, Day 28, and Day 56. Confidence is scaled to ten points."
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
                return (
                  <div className="rounded-lg border border-white/10 bg-[#11100e] px-2.5 py-2 shadow-xl">
                    <p className="mb-1 text-[9px] font-bold uppercase tracking-wide text-stone-300">{label}</p>
                    {payload.map((entry) => (
                      <p key={String(entry.dataKey)} className="text-[10px]" style={{ color: entry.color }}>
                        {entry.name}: {entry.dataKey === "confidence"
                          ? `${point.confidenceScore ?? "—"}/10`
                          : `${entry.value ?? "—"}%`}
                      </p>
                    ))}
                  </div>
                );
              }}
            />
            {visibleMetrics.map((metric) => (
              <Line
                key={metric.key}
                name={metric.key === "confidence" ? "Confidence" : metric.label}
                dataKey={metric.key}
                type="monotone"
                stroke={metric.color}
                strokeWidth={3}
                strokeDasharray="6 4"
                strokeLinecap="round"
                strokeLinejoin="round"
                dot={{ r: 4.5, fill: metric.color, stroke: "#fff", strokeWidth: 1.5 }}
                activeDot={{ r: 5, stroke: "#fff", strokeWidth: 1.5 }}
                connectNulls={false}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
        {!progressQuery.isLoading && chartData.every((point) => chartMetrics.every(({ key }) => point[key] === null)) && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-4 text-center text-[10px] text-zinc-500">
            Your Day 1 baseline starts the chart
          </div>
        )}
      </div>
      <p className="mt-1 text-center text-[9px] text-zinc-500">
        Only completed checkpoints are plotted; future points stay blank until saved.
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
                <span className="shrink-0 whitespace-nowrap text-[13px] font-black leading-none text-white sm:text-base">
                  {formatValue(current)}
                  {latest && <span className="ml-1 text-[6px] font-bold uppercase tracking-wide text-zinc-500 sm:text-[8px]">{latest.checkpoint}</span>}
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
