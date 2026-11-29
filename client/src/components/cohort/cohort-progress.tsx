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
import { ArrowUpRight, ChartNoAxesCombined, CircleHelp, Clock3, Film, Plus, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { ShootingCohortVideos } from "@/components/shooting-cohort-videos";
import {
  useShootingCohortProgressQuery,
  useSubmitShootingCohortProgressCheckIn,
  type ShootingCohortAssessmentRecord,
} from "@/lib/shooting-cohort-api";
import type {
  ShootingCohortProgressCheckInInput,
  ShootingCohortProgressCheckpoint,
} from "@shared/shooting-cohort";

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
        confidence: record.cohortMetrics?.confidence == null ? null : record.cohortMetrics.confidence * 10,
        confidenceScore: record.cohortMetrics?.confidence ?? null,
      }));
  }, [records]);

  if (!chartData.length) {
    return (
      <div className="grid min-h-[180px] place-items-center rounded-2xl border border-dashed border-white/10 bg-black p-5 text-center">
        <div>
          <ChartNoAxesCombined className="mx-auto h-7 w-7 text-orange-300/70" />
          <p className="mt-3 text-sm font-semibold text-stone-200">Your progress chart starts with a baseline</p>
          <p className="mt-1 max-w-sm text-xs leading-5 text-stone-500">Record makes and attempts for each category. Your weekly results will build the same kind of progress view used in onboarding.</p>
        </div>
      </div>
    );
  }

  return (
      <div className="h-[clamp(180px,32dvh,260px)] w-full" data-testid="cohort-progress-chart">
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

export function ShootingCohortProgressCheckInForm({
  records,
  onCancel,
  onSaved,
  fixedCheckpoint,
}: {
  records: ShootingCohortAssessmentRecord[];
  onCancel: () => void;
  onSaved: () => void;
  fixedCheckpoint?: ShootingCohortProgressCheckpoint;
}) {
  const { toast } = useToast();
  const submit = useSubmitShootingCohortProgressCheckIn();
  const hasBaseline = records.some((record) => record.type === "baseline");
  const suggestedWeek = Math.min(8, Math.max(0, ...records.map((record) => record.weekNumber ?? 0)) + 1);
  const [weekNumber, setWeekNumber] = useState(String(hasBaseline ? suggestedWeek : 0));
  const [draft, setDraft] = useState(blankDraft);
  const isBaseline = fixedCheckpoint ? fixedCheckpoint.type === "baseline" : !hasBaseline;
  const selectedWeekNumber = fixedCheckpoint?.weekNumber ?? Number(weekNumber);

  const validMetric = (made: string, attempts: string) =>
    made !== "" && attempts !== "" &&
    Number.isInteger(Number(made)) && Number.isInteger(Number(attempts)) &&
    Number(made) >= 0 && Number(attempts) > 0 && Number(made) <= Number(attempts);
  const valid = validMetric(draft.catchAndShootMade, draft.catchAndShootAttempts)
    && validMetric(draft.onTheMoveMade, draft.onTheMoveAttempts)
    && validMetric(draft.freeThrowsMade, draft.freeThrowsAttempts)
    && Number.isInteger(Number(draft.confidence))
    && Number(draft.confidence) >= 1 && Number(draft.confidence) <= 10
    && (isBaseline || (selectedWeekNumber >= 1 && selectedWeekNumber <= 8));

  const save = async () => {
    if (!valid) return;
    const checkIn: ShootingCohortProgressCheckInInput = {
      type: isBaseline ? "baseline" : "retest",
      weekNumber: selectedWeekNumber,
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
      toast({
        title: isBaseline ? "Starting baseline saved" : fixedCheckpoint ? `${fixedCheckpoint.label} saved` : `Week ${selectedWeekNumber} saved`,
        description: "Your four progress measures have been updated.",
      });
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
          <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-orange-200">{isBaseline ? "Starting point" : fixedCheckpoint ? `${fixedCheckpoint.label} checkpoint` : "Weekly update"}</p>
          <h3 className="mt-1 font-heading text-2xl uppercase text-white">{isBaseline ? "Set your baseline" : fixedCheckpoint ? `Record ${fixedCheckpoint.label}` : "Log this week"}</h3>
        </div>
        {!isBaseline && !fixedCheckpoint && (
          <label className="text-[9px] font-bold uppercase tracking-wide text-stone-500">
            Program week
            <select value={weekNumber} onChange={(event) => setWeekNumber(event.target.value)} className="ml-2 h-9 rounded-lg border border-white/10 bg-black px-3 text-xs text-white">
              {Array.from({ length: 8 }, (_, index) => index + 1).map((week) => <option key={week} value={week}>Week {week}</option>)}
            </select>
          </label>
        )}
      </div>
      <p className="mt-2 text-xs leading-5 text-stone-400">
        Enter makes and attempts for each category, plus your confidence from 1–10. Use the same shot test each time so the chart stays comparable.
      </p>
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
          {submit.isPending ? "Saving…" : isBaseline ? "Save baseline" : fixedCheckpoint ? `Save ${fixedCheckpoint.label}` : "Save check-in"}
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
    ["Confidence",
      first.cohortMetrics!.confidence == null ? null : first.cohortMetrics!.confidence * 10,
      latest.cohortMetrics!.confidence == null ? null : latest.cohortMetrics!.confidence * 10],
  ] as const;
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {items.map(([label, start, current]) => {
        const delta = (current ?? 0) - (start ?? 0);
        const confidencePending = label === "Confidence" && current === null;
        return (
          <article key={label} className="min-w-0 rounded-lg border border-zinc-800 bg-black p-2">
            <p className="truncate text-[8px] font-bold uppercase tracking-wide text-zinc-500">{label}</p>
            <div className="mt-1">
              <span className="font-heading text-lg leading-none text-white">{label === "Confidence" ? (latest.cohortMetrics!.confidence == null ? "Quiz pending" : `${latest.cohortMetrics!.confidence}/10`) : `${current ?? 0}%`}</span>
              <span className={`mt-0.5 flex items-center truncate text-[8px] ${confidencePending ? "text-zinc-500" : delta >= 0 ? "text-emerald-300" : "text-rose-300"}`}>
                {!confidencePending && <ArrowUpRight className="mr-0.5 h-2.5 w-2.5 shrink-0" />}{confidencePending ? "Quiz coming next" : `${delta >= 0 ? "+" : ""}${label === "Confidence" ? `${(delta / 10).toFixed(1)} pts` : `${delta} pts`}`}
              </span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function CohortProgressPanel({
  embedded = false,
  onOpenVideos,
}: {
  embedded?: boolean;
  onOpenVideos?: () => void;
} = {}) {
  const query = useShootingCohortProgressQuery();
  const [showForm, setShowForm] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showVideos, setShowVideos] = useState(false);
  const records = query.data ?? [];
  const sorted = [...records].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const hasBaseline = records.some((record) => record.type === "baseline");
  const nextWeek = Math.min(8, Math.max(0, ...records.map((record) => record.weekNumber ?? 0)) + 1);

  return (
    <div className={embedded
      ? "mx-auto flex min-h-[620px] w-full max-w-5xl flex-col gap-2.5 px-0 py-1 sm:gap-3 sm:py-2"
      : "mx-auto flex h-full min-h-0 w-full max-w-5xl flex-col gap-2.5 overflow-hidden px-3 py-3 sm:gap-3 sm:px-6 sm:py-4"}>
      <header className="flex shrink-0 items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-[#101010] px-3.5 py-2.5">
        <div><p className="font-mono text-[8px] font-bold uppercase tracking-[0.18em] text-orange-400">Eight-week shooting plan</p><h2 className="mt-0.5 font-heading text-2xl uppercase leading-none text-white">Progress &amp; Analytics</h2></div>
        <span className="flex shrink-0 items-center gap-1.5 rounded-full border border-orange-500/25 bg-orange-500/10 px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-wide text-orange-300"><Target className="h-3 w-3" />40% 3PT</span>
      </header>

      {query.isError && <div className="shrink-0 rounded-xl border border-rose-300/20 bg-rose-300/[0.04] px-3 py-2 text-[10px] text-rose-200">Progress couldn’t load. <button type="button" onClick={() => void query.refetch()} className="underline">Try again</button></div>}
      <div className="shrink-0"><ProgressWins records={records} /></div>

      <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-[#101010] p-3" aria-label="Cohort shooting progress">
        <div className="mb-1 flex shrink-0 items-center justify-between gap-2">
          <div><h3 className="font-heading text-lg uppercase text-white">Weekly shot results</h3><p className="text-[9px] text-zinc-500">Four measures · weeks 0–8</p></div>
          <Button type="button" onClick={() => setShowForm(true)} className="h-8 bg-orange-500 px-2.5 text-[10px] font-bold text-black hover:bg-orange-400">
            <Plus className="mr-1 h-3.5 w-3.5" />{hasBaseline ? `Week ${nextWeek}` : "Baseline"}
          </Button>
        </div>
        {query.isLoading ? <div className="grid min-h-0 flex-1 animate-pulse place-items-center rounded-xl bg-white/[0.03] text-[10px] text-zinc-600">Loading progress…</div> : <CohortMetricChart records={records} />}
        <div className="mt-1 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-zinc-800 pt-2">
          <p className="flex items-center gap-1 text-[8px] text-zinc-500"><CircleHelp className="h-3 w-3" />Confidence 8/10 plots at 80.</p>
          <div className="flex gap-1.5">
            {sorted.length > 0 && <Button type="button" variant="outline" onClick={() => setShowHistory(true)} className="h-7 border-zinc-700 bg-black px-2 text-[9px] text-zinc-300"><Clock3 className="mr-1 h-3 w-3" />History</Button>}
            <Button type="button" variant="outline" onClick={() => onOpenVideos ? onOpenVideos() : setShowVideos(true)} className="h-7 border-zinc-700 bg-black px-2 text-[9px] text-zinc-300"><Film className="mr-1 h-3 w-3" />Videos</Button>
          </div>
        </div>
      </section>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-h-[90dvh] max-w-3xl overflow-y-auto border-zinc-800 bg-[#101010] text-white">
          <DialogHeader><DialogTitle className="font-heading text-2xl uppercase">{hasBaseline ? "Weekly shooting check-in" : "Set your baseline"}</DialogTitle><DialogDescription className="text-zinc-400">Log your four progress measures for the chart.</DialogDescription></DialogHeader>
          <ShootingCohortProgressCheckInForm records={records} onCancel={() => setShowForm(false)} onSaved={() => setShowForm(false)} />
        </DialogContent>
      </Dialog>

      <Dialog open={showHistory} onOpenChange={setShowHistory}>
        <DialogContent className="max-h-[85dvh] max-w-2xl overflow-y-auto border-zinc-800 bg-[#101010] text-white">
          <DialogHeader><DialogTitle className="font-heading text-2xl uppercase">Check-in history</DialogTitle><DialogDescription className="text-zinc-400">Your saved baseline and weekly results.</DialogDescription></DialogHeader>
          <div className="space-y-2">
            {sorted.map((record) => (
              <article key={record.id} className="grid gap-2 rounded-xl border border-zinc-800 bg-black p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div><p className="text-xs font-semibold text-white">{record.type === "baseline" ? "Starting baseline" : `Week ${record.weekNumber ?? "—"}`}</p><p className="mt-0.5 text-[9px] text-zinc-500">{new Date(record.createdAt).toLocaleDateString()}</p>{record.notes && <p className="mt-2 whitespace-pre-wrap text-[10px] leading-4 text-zinc-400">{record.notes}</p>}</div>
                {record.cohortMetrics && <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[9px] text-zinc-400">
                  <span>C&amp;S {percent(record.cohortMetrics.catchAndShoot.made, record.cohortMetrics.catchAndShoot.attempts)}%</span>
                  <span>Move {percent(record.cohortMetrics.onTheMove.made, record.cohortMetrics.onTheMove.attempts)}%</span>
                  <span>FT {percent(record.cohortMetrics.freeThrows.made, record.cohortMetrics.freeThrows.attempts)}%</span>
                  <span>Confidence {record.cohortMetrics.confidence}/10</span>
                </div>}
              </article>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showVideos} onOpenChange={setShowVideos}>
        <DialogContent className="max-h-[88dvh] max-w-3xl overflow-y-auto border-zinc-800 bg-[#101010] text-white">
          <DialogHeader><DialogTitle className="font-heading text-2xl uppercase">Shooting videos</DialogTitle><DialogDescription className="text-zinc-400">Upload clips for private Founder feedback and manage permission for each video.</DialogDescription></DialogHeader>
          <ShootingCohortVideos />
        </DialogContent>
      </Dialog>
    </div>
  );
}
