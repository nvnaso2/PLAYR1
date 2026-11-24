import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, Clock3, Play, Sparkles, Target, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useUpdateShootingCohortApplication, useShootingCohortFounderVideosQuery, useShootingCohortProgressQuery } from "@/lib/shooting-cohort-api";
import type { ShootingCohortApplicationAnswers } from "@shared/shooting-cohort";

type Assignment = {
  id: string;
  workoutId: string;
  status: string;
  createdAt: string;
  workout?: { workout?: { name?: string; description?: string | null; estimatedDuration?: number | null } } | null;
};

type AssignmentsResponse = {
  eligible: boolean;
  assignments?: Assignment[];
};

const allDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

function metricPercent(metric?: { made: number; attempts: number } | null) {
  return metric && metric.attempts > 0 ? Math.round((metric.made / metric.attempts) * 100) : null;
}

function ProgressSnapshot({ onGoToProgress }: { onGoToProgress: () => void }) {
  const progressQuery = useShootingCohortProgressQuery();
  const ordered = [...(progressQuery.data ?? [])].filter((record) => record.cohortMetrics).sort(
    (a, b) => (a.weekNumber ?? 0) - (b.weekNumber ?? 0) || new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
  if (!ordered.length) {
    return (
      <section className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-orange-400" /><h3 className="font-heading text-lg uppercase text-white">Progress snapshot</h3></div>
          <Button type="button" size="sm" onClick={onGoToProgress} className="h-8 bg-orange-500 px-3 text-[10px] font-bold text-black hover:bg-orange-400">Set baseline</Button>
        </div>
        <p className="mt-1.5 text-[11px] leading-4 text-zinc-500">Your four measures will appear here after the first check-in.</p>
      </section>
    );
  }
  const first = ordered[0].cohortMetrics!;
  const latest = ordered[ordered.length - 1].cohortMetrics!;
  const baseline = ordered.length > 1 ? first : null;
  const stats = [
    { label: "Catch & Shoot", start: baseline ? metricPercent(baseline.catchAndShoot) : null, current: metricPercent(latest.catchAndShoot), suffix: "%" },
    { label: "On the Move", start: baseline ? metricPercent(baseline.onTheMove) : null, current: metricPercent(latest.onTheMove), suffix: "%" },
    { label: "Free Throws", start: baseline ? metricPercent(baseline.freeThrows) : null, current: metricPercent(latest.freeThrows), suffix: "%" },
    { label: "Confidence", start: baseline?.confidence ?? null, current: latest.confidence, suffix: "/10" },
  ];
  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-orange-400" /><h3 className="font-heading text-lg uppercase text-white">Progress snapshot</h3></div>
        <Button type="button" variant="ghost" size="sm" onClick={onGoToProgress} className="h-8 px-2 text-[10px] text-zinc-400 hover:text-white">View chart <ArrowRight className="ml-1 h-3 w-3" /></Button>
      </div>
      <div className="mt-2 grid grid-cols-4 gap-1.5">
        {stats.map(({ label, start, current, suffix }) => {
          if (current === null) return null;
          const delta = start === null ? null : current - start;
          return (
            <div key={label} className="min-w-0 rounded-lg border border-white/[0.06] bg-black p-2">
              <p className="truncate text-[8px] font-bold uppercase tracking-wide text-zinc-500">{label}</p>
              <p className="mt-1 font-heading text-xl leading-none text-white">{current}{suffix}</p>
              {delta !== null && <p className={`mt-1 truncate text-[8px] ${delta >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{delta >= 0 ? "+" : ""}{delta}{suffix === "%" ? " pts" : " pts"}</p>}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ScheduleEditor({
  answers,
  onClose,
}: {
  answers: ShootingCohortApplicationAnswers;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const updateApplication = useUpdateShootingCohortApplication();
  const [days, setDays] = useState<ShootingCohortApplicationAnswers["practiceDays"]>(answers.practiceDays);
  const [minutes, setMinutes] = useState(String(answers.sessionMinutes));
  const toggleDay = (day: typeof allDays[number]) => setDays((current) =>
    current.includes(day)
      ? current.filter((item) => item !== day)
      : [...current, day].sort((a, b) => allDays.indexOf(a) - allDays.indexOf(b)),
  );
  const save = async () => {
    try {
      await updateApplication.mutateAsync({ ...answers, practiceDays: days, sessionMinutes: Number(minutes) });
      toast({ title: "Training schedule saved", description: "Your Hub schedule now uses these preferences." });
      onClose();
    } catch (error) {
      toast({ title: "Schedule not saved", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    }
  };
  return (
    <section className="rounded-2xl border border-orange-300/20 bg-[#171411] p-4" aria-label="Edit training schedule">
      <div className="flex items-start justify-between gap-3">
        <div><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-orange-400">Your schedule</p><h3 className="mt-1 font-heading text-xl uppercase text-white">When do you train?</h3></div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {allDays.map((day) => {
          const selected = days.includes(day);
          return <button key={day} type="button" aria-pressed={selected} onClick={() => toggleDay(day)} className={`rounded-full border px-3 py-2 text-[10px] font-semibold transition ${selected ? "border-orange-400/60 bg-orange-500/15 text-orange-300" : "border-white/10 bg-black text-zinc-400 hover:border-white/20"}`}>{day.slice(0, 3)}</button>;
        })}
      </div>
      <label className="mt-4 block max-w-xs text-[9px] font-bold uppercase tracking-wide text-stone-500">
        Usual workout length
        <select value={minutes} onChange={(event) => setMinutes(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-zinc-800 bg-black px-3 text-sm text-white">
          {[20, 30, 45, 60, 75, 90, 120].map((value) => <option key={value} value={value}>{value} minutes</option>)}
        </select>
      </label>
      <div className="mt-4 flex justify-end">
        <Button type="button" disabled={!days.length || updateApplication.isPending} onClick={() => void save()} className="bg-orange-500 font-bold text-black hover:bg-orange-400">{updateApplication.isPending ? "Saving…" : "Save schedule"}</Button>
      </div>
    </section>
  );
}

function formatUpcomingDays(practiceDays: readonly string[]) {
  const today = new Date();
  const todayIndex = today.getDay();
  const weekdayIndex: Record<string, number> = {
    Sunday: 0, Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6,
  };
  return practiceDays
    .map((day) => {
      const offset = (weekdayIndex[day] - todayIndex + 7) % 7;
      const date = new Date(today);
      date.setDate(today.getDate() + offset);
      return { day, date, offset };
    })
    .sort((a, b) => a.offset - b.offset);
}

export function CohortHubPanel({
  answers,
  onEditProfile,
  onGoToWorkouts,
  onGoToProgress,
}: {
  answers: ShootingCohortApplicationAnswers;
  onEditProfile: () => void;
  onGoToWorkouts: () => void;
  onGoToProgress: () => void;
}) {
  const [editingSchedule, setEditingSchedule] = useState(false);
  const [showFounderVideo, setShowFounderVideo] = useState(false);
  const workoutsQuery = useQuery<AssignmentsResponse>({
    queryKey: ["/api/custom-workout-requests"],
    refetchInterval: 30000,
    refetchOnWindowFocus: true,
  });
  const founderVideosQuery = useShootingCohortFounderVideosQuery();
  const assignments = useMemo(() => {
    const seen = new Set<string>();
    return [...(workoutsQuery.data?.assignments ?? [])]
      .filter((item) => item.status !== "completed" && item.status !== "cancelled")
      .filter((item) => {
        if (seen.has(item.workoutId)) return false;
        seen.add(item.workoutId);
        return true;
      })
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [workoutsQuery.data?.assignments]);
  const schedule = formatUpcomingDays(answers.practiceDays);
  const nextTrainingDay = schedule[0];
  const latestFounderVideo = [...(founderVideosQuery.data ?? [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )[0];

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-5xl flex-col gap-2.5 overflow-hidden px-3 py-3 sm:gap-3 sm:px-6 sm:py-4">
      <header className="shrink-0 rounded-2xl border border-zinc-800 bg-[#101010] px-4 py-3">
        <p className="font-mono text-[8px] font-bold uppercase tracking-[0.2em] text-orange-400">8-week shooting cohort</p>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-heading text-3xl uppercase leading-none text-white sm:text-4xl">Build an effortless shot</h2>
          <span className="rounded-full border border-orange-500/30 bg-orange-500/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide text-orange-300"><Target className="mr-1 inline h-3 w-3" />40% from three</span>
        </div>
        <p className="mt-1.5 text-[10px] leading-4 text-zinc-400">Weekly training and coaching to build a reliable game shot.</p>
      </header>

      <Dialog open={editingSchedule} onOpenChange={setEditingSchedule}>
        <section className="flex shrink-0 items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-[#101010] px-3 py-2.5" aria-label="Your training schedule">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-orange-500/10 text-orange-400"><CalendarDays className="h-4 w-4" /></span>
            <div className="min-w-0"><p className="text-[8px] font-bold uppercase tracking-[0.15em] text-zinc-500">Training schedule</p><p className="truncate text-xs font-semibold text-white">{answers.practiceDays.length} days · {answers.sessionMinutes} minutes</p></div>
          </div>
          <Button type="button" variant="outline" onClick={() => setEditingSchedule(true)} className="h-8 shrink-0 border-zinc-700 bg-black px-3 text-[10px] text-zinc-200 hover:border-orange-500/50 hover:text-white">Edit schedule</Button>
        </section>
        <DialogContent className="max-w-md border-zinc-800 bg-[#101010] text-white">
          <DialogHeader><DialogTitle className="font-heading text-2xl uppercase">Edit your schedule</DialogTitle><DialogDescription className="text-zinc-400">Choose your regular training days and session length.</DialogDescription></DialogHeader>
          <ScheduleEditor answers={answers} onClose={() => setEditingSchedule(false)} />
        </DialogContent>
      </Dialog>

      <div className="min-h-0 shrink-0">
        <ProgressSnapshot onGoToProgress={onGoToProgress} />
      </div>

      <section className="min-h-0 shrink-0 rounded-2xl border border-zinc-800 bg-[#101010] p-3" aria-label="Next workout">
        <div className="flex items-center justify-between gap-2">
          <div><p className="font-mono text-[8px] font-bold uppercase tracking-[0.16em] text-orange-400">Your training</p><h3 className="mt-0.5 font-heading text-xl uppercase text-white">Next workout</h3></div>
          <Button type="button" variant="ghost" onClick={onGoToWorkouts} className="h-8 px-2 text-[10px] text-zinc-400 hover:text-white">All workouts <ArrowRight className="ml-1 h-3 w-3" /></Button>
        </div>
        {workoutsQuery.isLoading ? <div className="mt-2 h-12 animate-pulse rounded-lg bg-white/[0.04]" /> : workoutsQuery.isError ? (
          <p className="mt-1 text-[10px] text-rose-300">Workout assignments couldn’t load.</p>
        ) : assignments[0] ? (
          <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-orange-500/20 bg-orange-500/[0.04] px-3 py-2">
            <div className="min-w-0">
              <h4 className="truncate text-xs font-semibold text-white">{assignments[0].workout?.workout?.name || "Assigned shooting workout"}</h4>
              <p className="mt-0.5 truncate text-[9px] text-zinc-500">
                {nextTrainingDay ? `${nextTrainingDay.day} · ${nextTrainingDay.date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}` : "Ready when you are"}
                {assignments[0].workout?.workout?.estimatedDuration ? ` · ${assignments[0].workout.workout.estimatedDuration} min` : ""}
                {assignments.length > 1 ? ` · ${assignments.length - 1} more` : ""}
              </p>
            </div>
            <Button type="button" onClick={onGoToWorkouts} className="h-8 shrink-0 bg-orange-500 px-3 text-[10px] font-bold text-black hover:bg-orange-400"><Play className="mr-1 h-3 w-3 fill-current" />Open</Button>
          </div>
        ) : (
          <p className="mt-1 text-[10px] leading-4 text-zinc-500">Your next Founder-built workout will appear here.</p>
        )}
      </section>

      <section className="flex min-h-0 shrink-0 items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-[#101010] px-3 py-2.5" aria-label="Videos from your Founder">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-orange-500/10 text-orange-400"><Video className="h-4 w-4" /></span>
          <div className="min-w-0"><p className="text-[8px] font-bold uppercase tracking-[0.15em] text-orange-400">Direct coaching</p><p className="truncate text-xs font-semibold text-white">{latestFounderVideo?.title || "Videos from your Founder"}</p></div>
        </div>
        {latestFounderVideo ? (
          <Dialog open={showFounderVideo} onOpenChange={setShowFounderVideo}>
            <Button type="button" onClick={() => setShowFounderVideo(true)} className="h-8 shrink-0 bg-orange-500 px-3 text-[10px] font-bold text-black hover:bg-orange-400"><Play className="mr-1 h-3 w-3 fill-current" />Watch</Button>
            <DialogContent className="max-w-3xl border-zinc-800 bg-[#101010] text-white">
              <DialogHeader><DialogTitle className="font-heading text-xl uppercase">{latestFounderVideo.title}</DialogTitle><DialogDescription className="text-zinc-400">{latestFounderVideo.message !== "Shared a video" ? latestFounderVideo.message : "Private video feedback from your Founder."}</DialogDescription></DialogHeader>
              <video controls playsInline preload="metadata" src={latestFounderVideo.mediaUrl} className="aspect-video w-full rounded-xl bg-black" aria-label={latestFounderVideo.title} />
            </DialogContent>
          </Dialog>
        ) : (
          <span className="shrink-0 text-[9px] text-zinc-500">{founderVideosQuery.isLoading ? "Loading…" : founderVideosQuery.isError ? "Unavailable" : "No new video"}</span>
        )}
      </section>

      <div className="mt-auto flex min-h-0 shrink-0 justify-end">
        <Button type="button" variant="ghost" onClick={onEditProfile} className="h-7 px-2 text-[9px] text-zinc-500 hover:text-zinc-200">Profile &amp; preferences <ArrowRight className="ml-1 h-3 w-3" /></Button>
      </div>
    </div>
  );
}
