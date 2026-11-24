import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowUpRight, ChartNoAxesCombined, CircleHelp, Plus, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { ShootingCohortVideos } from "@/components/shooting-cohort-videos";
import {
  useShootingCohortProgressQuery,
  useSubmitShootingCohortProgressCheckIn,
  type ShootingCohortAssessmentRecord,
} from "@/lib/shooting-cohort-api";
import type { ShootingCohortProgressCheckInInput } from "@shared/shooting-cohort";

type MetricDraft = {
  catchAndShootMade: string;
  catchAndShootAttempts: string;
  onTheMoveMade: string;
  onTheMoveAttempts: string;
  freeThrowsMade: string;
  freeThrowsAttempts: string;
  confidence: string;
  notes: string;
};

const blankDraft: MetricDraft = {
  catchAndShootMade: "",
  catchAndShootAttempts: "",
  onTheMoveMade: "",
  onTheMoveAttempts: "",
  freeThrowsMade: "",
  freeThrowsAttempts: "",
  confidence: "",
  notes: "",
};

function percent(made: number, attempts: number) {
  return attempts > 0 ? Math.round((made / attempts) * 100) : 0;
}

function metricValue(record: ShootingCohortAssessmentRecord, key: "catchAndShoot" | "onTheMove" | "freeThrows") {
  const metric = record.cohortMetrics?.[key];
  return metric ? percent(metric.made, metric.attempts) : null;
}

function CohortMetricChart({ records }: { records: ShootingCohortAssessmentRecord[] }) {
  const chartData = useMemo(() => {
    const latestByWeek = new Map<number, ShootingCohortAssessmentRecord>();
    for (const record of [...records].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())) {
      if (record.weekNumber !== null && record.weekNumber !== undefined) latestByWeek.set(record.weekNumber, record);
    }
    return [...latestByWeek.entries()]
      .sort(([a], [b]) => a - b)
      .map(([week, record]) => ({
        weekLabel: week === 0 ? "Baseline" : `Week ${week}`,
        catchAndShoot: metricValue(record, "catchAndShoot"),
        onTheMove: metricValue(record, "onTheMove"),
        freeThrows: metricValue(record, "freeThrows"),
        confidence: record.cohortMetrics ? record.cohortMetrics.confidence * 10 : null,
        confidenceScore: record.cohortMetrics?.confidence ?? null,
      }));
  }, [records]);

  if (!chartData.length) {
    return (
      <div className="grid min-h-[260px] place-items-center rounded-2xl border border-dashed border-white/10 bg-black/20 p-6 text-center">
        <div>
          <ChartNoAxesCombined className="mx-auto h-7 w-7 text-orange-300/70" />
          <p className="mt-3 text-sm font-semibold text-stone-200">Your progress chart starts with a baseline</p>
          <p className="mt-1 max-w-sm text-xs leading-5 text-stone-500">Record makes and attempts for each category. Your weekly results will build the same kind of progress view used in onboarding.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[300px] w-full" data-testid="cohort-progress-chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 12, right: 10, bottom: 2, left: -16 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.09)" strokeDasharray="4 6" vertical={false} />
          <XAxis dataKey="weekLabel" tick={{ fill: "#a8a29e", fontSize: 10 }} axisLine={{ stroke: "rgba(255,255,255,0.15)" }} tickLine={false} />
          <YAxis domain={[0, 100]} tickFormatter={(value) => `${value}%`} tick={{ fill: "#a8a29e", fontSize: 10 }} axisLine={false} tickLine={false} />
          <Tooltip
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              return (
                <div className="rounded-xl border border-white/10 bg-[#11100e] px-3 py-2.5 shadow-xl">
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-stone-300">{label}</p>
                  {payload.map((entry) => (
                    <p key={String(entry.dataKey)} className="text-[11px]" style={{ color: entry.color }}>
                      {entry.name}: {entry.dataKey === "confidence"
                        ? `${(entry.payload as { confidenceScore?: number }).confidenceScore ?? "—"}/10`
                        : `${entry.value ?? "—"}%`}
                    </p>
                  ))}
                </div>
              );
            }}
          />
          <Legend wrapperStyle={{ fontSize: 10, color: "#c7c2bb", paddingTop: 10 }} />
          <Line name="Catch & Shoot" dataKey="catchAndShoot" stroke="#ffd84d" strokeWidth={3} dot={{ r: 3, fill: "#ffd84d" }} connectNulls />
          <Line name="On the Move" dataKey="onTheMove" stroke="#ff5364" strokeWidth={3} dot={{ r: 3, fill: "#ff5364" }} connectNulls />
          <Line name="Free Throws" dataKey="freeThrows" stroke="#70f06a" strokeWidth={3} dot={{ r: 3, fill: "#70f06a" }} connectNulls />
          <Line name="Confidence" dataKey="confidence" stroke="#63c9f2" strokeWidth={3} dot={{ r: 3, fill: "#63c9f2" }} connectNulls />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function MetricInput({
  label,
  made,
  attempts,
  onMadeChange,
  onAttemptsChange,
}: {
  label: string;
  made: string;
  attempts: string;
  onMadeChange: (value: string) => void;
  onAttemptsChange: (value: string) => void;
}) {
  return (
    <fieldset className="rounded-xl border border-white/[0.08] bg-black/20 p-3">
      <legend className="px-1 text-[10px] font-bold uppercase tracking-[0.14em] text-stone-300">{label}</legend>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <label className="text-[9px] uppercase tracking-wide text-stone-500">
          Makes
          <Input type="number" inputMode="numeric" min={0} value={made} onChange={(event) => onMadeChange(event.target.value)} className="mt-1 h-10 border-white/10 bg-[#11100e] text-center font-mono text-sm text-white" />
        </label>
        <label className="text-[9px] uppercase tracking-wide text-stone-500">
          Attempts
          <Input type="number" inputMode="numeric" min={1} value={attempts} onChange={(event) => onAttemptsChange(event.target.value)} className="mt-1 h-10 border-white/10 bg-[#11100e] text-center font-mono text-sm text-white" />
        </label>
      </div>
    </fieldset>
  );
}

function CheckInForm({
  records,
  onCancel,
  onSaved,
}: {
  records: ShootingCohortAssessmentRecord[];
  onCancel: () => void;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const submit = useSubmitShootingCohortProgressCheckIn();
  const hasBaseline = records.some((record) => record.type === "baseline");
  const suggestedWeek = Math.min(8, Math.max(0, ...records.map((record) => record.weekNumber ?? 0)) + 1);
  const [weekNumber, setWeekNumber] = useState(String(hasBaseline ? suggestedWeek : 0));
  const [draft, setDraft] = useState(blankDraft);
  const isBaseline = !hasBaseline;

  const validMetric = (made: string, attempts: string) =>
    made !== "" && attempts !== "" &&
    Number.isInteger(Number(made)) && Number.isInteger(Number(attempts)) &&
    Number(made) >= 0 && Number(attempts) > 0 && Number(made) <= Number(attempts);
  const valid = validMetric(draft.catchAndShootMade, draft.catchAndShootAttempts)
    && validMetric(draft.onTheMoveMade, draft.onTheMoveAttempts)
    && validMetric(draft.freeThrowsMade, draft.freeThrowsAttempts)
    && Number.isInteger(Number(draft.confidence))
    && Number(draft.confidence) >= 1 && Number(draft.confidence) <= 10
    && (!hasBaseline || (Number(weekNumber) >= 1 && Number(weekNumber) <= 8));

  const save = async () => {
    if (!valid) return;
    const checkIn: ShootingCohortProgressCheckInInput = {
      type: isBaseline ? "baseline" : "retest",
      weekNumber: Number(weekNumber),
      metrics: {
        catchAndShoot: { made: Number(draft.catchAndShootMade), attempts: Number(draft.catchAndShootAttempts) },
        onTheMove: { made: Number(draft.onTheMoveMade), attempts: Number(draft.onTheMoveAttempts) },
        freeThrows: { made: Number(draft.freeThrowsMade), attempts: Number(draft.freeThrowsAttempts) },
        confidence: Number(draft.confidence),
      },
      notes: draft.notes.trim(),
    };
    try {
      await submit.mutateAsync(checkIn);
      toast({ title: isBaseline ? "Starting baseline saved" : `Week ${weekNumber} saved`, description: "Your four progress measures have been updated." });
      onSaved();
    } catch (error) {
      toast({ title: "Progress not saved", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    }
  };

  const update = (key: keyof MetricDraft, value: string) => setDraft((current) => ({ ...current, [key]: value }));

  return (
    <section className="rounded-2xl border border-orange-300/20 bg-[#171411] p-4 sm:p-5" aria-label="Cohort progress check-in">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-orange-200">{isBaseline ? "Starting point" : "Weekly update"}</p>
          <h3 className="mt-1 font-heading text-2xl uppercase text-white">{isBaseline ? "Set your baseline" : "Log this week"}</h3>
        </div>
        {!isBaseline && (
          <label className="text-[9px] font-bold uppercase tracking-wide text-stone-500">
            Program week
            <select value={weekNumber} onChange={(event) => setWeekNumber(event.target.value)} className="ml-2 h-9 rounded-lg border border-white/10 bg-black px-3 text-xs text-white">
              {Array.from({ length: 8 }, (_, index) => index + 1).map((week) => <option key={week} value={week}>Week {week}</option>)}
            </select>
          </label>
        )}
      </div>
      <p className="mt-2 text-xs leading-5 text-stone-400">Enter made and attempted shots for each category, plus your confidence from 1–10. Use the same shot test each week so the chart stays comparable.</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <MetricInput label="Catch & Shoot" made={draft.catchAndShootMade} attempts={draft.catchAndShootAttempts} onMadeChange={(value) => update("catchAndShootMade", value)} onAttemptsChange={(value) => update("catchAndShootAttempts", value)} />
        <MetricInput label="On the Move" made={draft.onTheMoveMade} attempts={draft.onTheMoveAttempts} onMadeChange={(value) => update("onTheMoveMade", value)} onAttemptsChange={(value) => update("onTheMoveAttempts", value)} />
        <MetricInput label="Free Throws" made={draft.freeThrowsMade} attempts={draft.freeThrowsAttempts} onMadeChange={(value) => update("freeThrowsMade", value)} onAttemptsChange={(value) => update("freeThrowsAttempts", value)} />
      </div>
      <label className="mt-3 block max-w-sm text-[9px] font-bold uppercase tracking-wide text-stone-500">
        Confidence in your shot · 1–10
        <select value={draft.confidence} onChange={(event) => update("confidence", event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-black px-3 text-sm text-white">
          <option value="">Choose a score</option>
          {Array.from({ length: 10 }, (_, index) => index + 1).map((value) => <option key={value} value={value}>{value} / 10</option>)}
        </select>
      </label>
      <label className="mt-3 block text-[9px] font-bold uppercase tracking-wide text-stone-500">
        Notes <span className="font-normal normal-case tracking-normal">optional</span>
        <Textarea value={draft.notes} onChange={(event) => update("notes", event.target.value)} maxLength={1000} placeholder="What felt better, or what should change next week?" className="mt-1 min-h-20 border-white/10 bg-black text-sm text-white placeholder:text-stone-600" />
      </label>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel} className="text-stone-400">Cancel</Button>
        <Button type="button" onClick={() => void save()} disabled={!valid || submit.isPending} className="bg-orange-500 font-bold text-black hover:bg-orange-400">
          {submit.isPending ? "Saving…" : "Save check-in"}
        </Button>
      </div>
    </section>
  );
}

function ProgressWins({ records }: { records: ShootingCohortAssessmentRecord[] }) {
  const ordered = [...records]
    .filter((record) => record.cohortMetrics)
    .sort((a, b) => (a.weekNumber ?? 0) - (b.weekNumber ?? 0) || new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  if (ordered.length < 2) return null;
  const first = ordered[0];
  const latest = ordered[ordered.length - 1];
  const items = [
    ["Catch & Shoot", metricValue(first, "catchAndShoot"), metricValue(latest, "catchAndShoot")],
    ["On the Move", metricValue(first, "onTheMove"), metricValue(latest, "onTheMove")],
    ["Free Throws", metricValue(first, "freeThrows"), metricValue(latest, "freeThrows")],
    ["Confidence", first.cohortMetrics!.confidence * 10, latest.cohortMetrics!.confidence * 10],
  ] as const;
  return (
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      {items.map(([label, start, current]) => {
        const delta = (current ?? 0) - (start ?? 0);
        return (
          <article key={label} className="rounded-xl border border-white/[0.08] bg-black/20 p-3">
            <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-stone-500">{label}</p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-heading text-2xl text-white">{label === "Confidence" ? `${latest.cohortMetrics!.confidence}/10` : `${current ?? 0}%`}</span>
              <span className={`inline-flex items-center text-[10px] ${delta >= 0 ? "text-emerald-300" : "text-rose-300"}`}>
                <ArrowUpRight className="mr-0.5 h-3 w-3" />{delta >= 0 ? "+" : ""}{label === "Confidence" ? `${(delta / 10).toFixed(1)} pts` : `${delta} pts`}
              </span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function CohortProgressPanel() {
  const query = useShootingCohortProgressQuery();
  const [showForm, setShowForm] = useState(false);
  const records = query.data ?? [];
  const sorted = [...records].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const hasBaseline = records.some((record) => record.type === "baseline");
  const nextWeek = Math.min(8, Math.max(0, ...records.map((record) => record.weekNumber ?? 0)) + 1);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-5 sm:px-7 sm:py-7">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-orange-200">8-week development</p>
          <h2 className="mt-1 font-heading text-3xl uppercase text-white sm:text-4xl">Progress &amp; Analytics</h2>
          <p className="mt-2 max-w-xl text-xs leading-5 text-stone-400">Four measures show how your game is changing: Catch &amp; Shoot, On the Move, Free Throws, and confidence.</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-orange-300/15 bg-orange-500/[0.04] px-3 py-2">
          <Target className="h-4 w-4 text-orange-200" />
          <div><p className="text-[8px] font-bold uppercase tracking-wide text-stone-500">Game goal</p><p className="text-xs font-semibold text-white">40% from three</p></div>
        </div>
      </header>

      {query.isError && <div className="rounded-xl border border-rose-300/20 bg-rose-300/[0.04] p-4 text-xs text-rose-200"><p>Progress history couldn’t load.</p><Button variant="ghost" onClick={() => void query.refetch()} className="mt-1 px-0 text-rose-200">Try again</Button></div>}
      <ProgressWins records={records} />
      <section className="rounded-2xl border border-white/[0.08] bg-[#151412] p-4 sm:p-5" aria-label="Cohort shooting progress">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div><h3 className="font-heading text-xl uppercase text-white">Road to 40%</h3><p className="mt-1 text-[10px] text-stone-500">Weekly check-ins across the full eight-week program</p></div>
          {hasBaseline && !showForm && <Button type="button" onClick={() => setShowForm(true)} className="h-9 bg-orange-500 px-3 text-xs font-bold text-black hover:bg-orange-400"><Plus className="mr-1.5 h-4 w-4" />Log week {nextWeek}</Button>}
        </div>
        {query.isLoading ? <div className="grid min-h-[260px] animate-pulse place-items-center rounded-2xl bg-white/[0.03] text-xs text-stone-600">Loading progress…</div> : <CohortMetricChart records={records} />}
        {!query.isLoading && records.length > 0 && <p className="mt-3 flex items-start gap-2 text-[10px] leading-4 text-stone-500"><CircleHelp className="mt-0.5 h-3 w-3 shrink-0" />Confidence is shown on the same 0–100 chart scale; a confidence score of 8/10 appears at 80.</p>}
      </section>

      {showForm && <CheckInForm records={records} onCancel={() => setShowForm(false)} onSaved={() => setShowForm(false)} />}
      {!hasBaseline && !showForm && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-300/20 bg-orange-500/[0.04] p-4">
          <div><p className="text-sm font-semibold text-white">Start with a baseline</p><p className="mt-1 text-xs text-stone-400">Record your first results to begin the chart.</p></div>
          <Button type="button" onClick={() => setShowForm(true)} className="bg-orange-500 font-bold text-black hover:bg-orange-400">Log baseline</Button>
        </section>
      )}

      {sorted.length > 0 && (
        <section className="rounded-2xl border border-white/[0.08] bg-[#151412] p-4 sm:p-5">
          <h3 className="font-heading text-xl uppercase text-white">Check-in history</h3>
          <div className="mt-3 space-y-2">
            {sorted.map((record) => (
              <article key={record.id} className="grid gap-2 rounded-xl border border-white/[0.06] bg-black/20 p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div><p className="text-xs font-semibold text-stone-200">{record.type === "baseline" ? "Starting baseline" : `Week ${record.weekNumber ?? "—"}`}</p><p className="mt-0.5 text-[10px] text-stone-500">{new Date(record.createdAt).toLocaleDateString()}</p>{record.notes && <p className="mt-2 whitespace-pre-wrap text-[11px] leading-5 text-stone-400">{record.notes}</p>}</div>
                {record.cohortMetrics && <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[9px] text-stone-400">
                  <span>C&amp;S {percent(record.cohortMetrics.catchAndShoot.made, record.cohortMetrics.catchAndShoot.attempts)}%</span>
                  <span>Move {percent(record.cohortMetrics.onTheMove.made, record.cohortMetrics.onTheMove.attempts)}%</span>
                  <span>FT {percent(record.cohortMetrics.freeThrows.made, record.cohortMetrics.freeThrows.attempts)}%</span>
                  <span>Confidence {record.cohortMetrics.confidence}/10</span>
                </div>}
              </article>
            ))}
          </div>
        </section>
      )}

      <ShootingCohortVideos />
    </div>
  );
}
