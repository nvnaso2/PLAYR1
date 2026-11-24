import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, Clock3, Play, Sparkles, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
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

function WeekWins() {
  const progressQuery = useShootingCohortProgressQuery();
  const records = progressQuery.data ?? [];
  const ordered = [...records].filter((record) => record.cohortMetrics).sort(
    (a, b) => (a.weekNumber ?? 0) - (b.weekNumber ?? 0) || new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
  if (ordered.length < 2) {
    return (
      <section className="rounded-2xl border border-white/[0.08] bg-[#151412] p-4 sm:p-5">
        <div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-orange-200" /><h3 className="font-heading text-xl uppercase text-white">Your progress wins</h3></div>
        <p className="mt-2 text-xs leading-5 text-stone-400">Your first two check-ins will reveal what is improving. Start with a baseline in the Progress tab.</p>
      </section>
    );
  }
  const baseline = ordered[0].cohortMetrics!;
  const latest = ordered[ordered.length - 1].cohortMetrics!;
  const stats = [
    { label: "Catch & Shoot", start: metricPercent(baseline.catchAndShoot), current: metricPercent(latest.catchAndShoot), suffix: "%" },
    { label: "On the Move", start: metricPercent(baseline.onTheMove), current: metricPercent(latest.onTheMove), suffix: "%" },
    { label: "Free Throws", start: metricPercent(baseline.freeThrows), current: metricPercent(latest.freeThrows), suffix: "%" },
    { label: "Confidence", start: baseline.confidence, current: latest.confidence, suffix: "/10" },
  ];
  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#151412] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-orange-200" /><h3 className="font-heading text-xl uppercase text-white">Your progress wins</h3></div>
        <span className="font-mono text-[9px] uppercase tracking-wide text-stone-500">Since baseline</span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 xl:grid-cols-4">
        {stats.map(({ label, start, current, suffix }) => {
          if (start === null || current === null) return null;
          const delta = current - start;
          return (
            <div key={label} className="rounded-xl border border-white/[0.06] bg-black/20 p-3">
              <p className="text-[9px] font-bold uppercase tracking-wide text-stone-500">{label}</p>
              <p className="mt-1 font-heading text-2xl text-white">{current}{suffix}</p>
              <p className={`mt-0.5 text-[10px] ${delta >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{delta >= 0 ? "+" : ""}{delta}{suffix === "%" ? " percentage points" : " points"}</p>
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
        <div><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-orange-200">Your schedule</p><h3 className="mt-1 font-heading text-xl uppercase text-white">When do you train?</h3></div>
        <Button variant="ghost" size="sm" onClick={onClose} className="text-stone-400">Close</Button>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {allDays.map((day) => {
          const selected = days.includes(day);
          return <button key={day} type="button" aria-pressed={selected} onClick={() => toggleDay(day)} className={`rounded-full border px-3 py-2 text-[10px] font-semibold transition ${selected ? "border-orange-300/50 bg-orange-500/15 text-orange-100" : "border-white/10 bg-black/20 text-stone-400 hover:border-white/20"}`}>{day.slice(0, 3)}</button>;
        })}
      </div>
      <label className="mt-4 block max-w-xs text-[9px] font-bold uppercase tracking-wide text-stone-500">
        Usual workout length
        <select value={minutes} onChange={(event) => setMinutes(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-black px-3 text-sm text-white">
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
}: {
  answers: ShootingCohortApplicationAnswers;
  onEditProfile: () => void;
  onGoToWorkouts: () => void;
}) {
  const [editingSchedule, setEditingSchedule] = useState(false);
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
  const upcomingRows = schedule.slice(0, 7).map(({ day, date }, index) => ({
    day,
    date,
    workout: assignments[index],
  }));
  const latestFounderVideo = [...(founderVideosQuery.data ?? [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )[0];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-5 sm:px-7 sm:py-7">
      <header className="relative overflow-hidden rounded-[26px] border border-orange-300/15 bg-[radial-gradient(ellipse_at_85%_0%,rgba(235,120,62,0.18),transparent_46%),linear-gradient(145deg,#201914,#12110f_65%)] p-5 sm:p-7">
        <div className="relative z-10 max-w-2xl">
          <p className="font-mono text-[9px] font-bold uppercase tracking-[0.22em] text-orange-200">Your eight-week shooting plan</p>
          <h2 className="mt-2 font-heading text-4xl uppercase leading-[0.96] text-white sm:text-5xl">Build an effortless shot</h2>
          <p className="mt-3 max-w-xl text-xs leading-5 text-stone-300">One goal: bring your game three-point percentage toward 40% with weekly training, honest results, and coaching built around your shot.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-full border border-orange-200/20 bg-black/20 px-3 py-1.5 text-[9px] font-semibold text-orange-100"><Target className="mr-1.5 inline h-3 w-3" />40% from three in games</span>
            <span className="rounded-full border border-white/10 bg-black/20 px-3 py-1.5 text-[9px] font-semibold text-stone-300"><Clock3 className="mr-1.5 inline h-3 w-3" />{answers.practiceDays.length} training days · {answers.sessionMinutes} min</span>
          </div>
        </div>
      </header>

      <section className="rounded-2xl border border-white/[0.08] bg-[#151412] p-4 sm:p-5" aria-label="Your training schedule">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-orange-300/15 bg-orange-500/[0.08] text-orange-200"><CalendarDays className="h-4 w-4" /></span>
            <div><p className="font-mono text-[9px] uppercase tracking-[0.15em] text-stone-500">Training rhythm</p><h3 className="mt-0.5 font-heading text-lg uppercase text-white">{answers.practiceDays.length} days · {answers.sessionMinutes} minutes</h3></div>
          </div>
          <Button type="button" variant="outline" onClick={() => setEditingSchedule((value) => !value)} className="border-white/10 bg-black/20 text-stone-200 hover:bg-white/[0.05]">{editingSchedule ? "Close schedule" : "Edit schedule"}</Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {allDays.map((day) => <span key={day} className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${answers.practiceDays.includes(day) ? "bg-orange-500/15 text-orange-100" : "bg-white/[0.03] text-stone-600"}`}>{day.slice(0, 3)}</span>)}
        </div>
        {editingSchedule && <div className="mt-4"><ScheduleEditor answers={answers} onClose={() => setEditingSchedule(false)} /></div>}
      </section>

      <WeekWins />

      <section className="rounded-2xl border border-white/[0.08] bg-[#151412] p-4 sm:p-5" aria-label="Next workout and upcoming sessions">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-orange-200">Your training</p><h3 className="mt-1 font-heading text-xl uppercase text-white">Coming up this week</h3></div>
          <Button type="button" variant="ghost" onClick={() => onEditProfile()} className="text-xs text-stone-400 hover:text-white">Edit goals <ArrowRight className="ml-1 h-3 w-3" /></Button>
        </div>
        {workoutsQuery.isLoading ? <div className="h-20 animate-pulse rounded-xl bg-white/[0.03]" /> : workoutsQuery.isError ? (
          <p className="text-xs text-rose-200">Your assigned workouts couldn’t load. Try opening the Workouts tab.</p>
        ) : assignments.length ? (
          <div className="grid gap-2 md:grid-cols-2">
            {assignments.slice(0, 4).map((assignment, index) => {
              const scheduled = upcomingRows[index];
              return (
                <article key={assignment.id} className={`rounded-xl border p-3.5 ${index === 0 ? "border-orange-300/20 bg-orange-500/[0.045]" : "border-white/[0.06] bg-black/20"}`}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-mono text-[9px] font-bold uppercase tracking-wide text-orange-200">{index === 0 ? "Next workout" : "Upcoming"}</p>
                    {scheduled && <span className="text-[9px] text-stone-500">{scheduled.date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</span>}
                  </div>
                  <h4 className="mt-1 text-sm font-semibold text-white">{assignment.workout?.workout?.name || "Assigned shooting workout"}</h4>
                  <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-stone-400">{assignment.workout?.workout?.description || "A session selected for your current training focus."}</p>
                  {assignment.workout?.workout?.estimatedDuration && <p className="mt-2 inline-flex items-center gap-1 text-[9px] text-stone-500"><Clock3 className="h-3 w-3" />{assignment.workout.workout.estimatedDuration} min</p>}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-white/10 bg-black/20 p-4 text-xs leading-5 text-stone-400">Your next workout will appear here when it’s assigned. Your training results and schedule help shape what comes next.</div>
        )}
        {!workoutsQuery.isLoading && assignments.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {schedule.slice(0, 7).map(({ day, date }, index) => <span key={`${day}-${date.toISOString()}`} className="rounded-lg border border-white/[0.06] bg-black/20 px-2 py-1 text-[9px] text-stone-500">{date.toLocaleDateString(undefined, { weekday: "short" })}{assignments[index] ? ` · ${assignments[index].workout?.workout?.name || "Workout"}` : " · Practice"}</span>)}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-white/[0.08] bg-[#151412] p-4 sm:p-5" aria-label="Videos from your Founder">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-orange-200">Direct coaching</p><h3 className="mt-1 font-heading text-xl uppercase text-white">Videos from your Founder</h3></div>
        </div>
        {founderVideosQuery.isLoading ? <div className="aspect-video max-h-64 animate-pulse rounded-xl bg-white/[0.03]" /> : founderVideosQuery.isError ? (
          <p className="text-xs text-rose-200">Founder videos couldn’t load.</p>
        ) : latestFounderVideo ? (
          <article className="overflow-hidden rounded-xl border border-white/[0.08] bg-black/20">
            <video controls playsInline preload="metadata" src={latestFounderVideo.mediaUrl} className="aspect-video max-h-[420px] w-full bg-black" aria-label={latestFounderVideo.title} />
            <div className="flex flex-wrap items-start justify-between gap-2 p-3">
              <div><h4 className="text-sm font-semibold text-white">{latestFounderVideo.title}</h4>{latestFounderVideo.message !== "Shared a video" && <p className="mt-1 text-xs leading-5 text-stone-400">{latestFounderVideo.message}</p>}</div>
              <span className="text-[9px] text-stone-500">{new Date(latestFounderVideo.createdAt).toLocaleDateString()}</span>
            </div>
          </article>
        ) : (
          <p className="rounded-xl border border-dashed border-white/10 bg-black/20 p-4 text-xs leading-5 text-stone-400">When the Founder sends you a video in private messaging, the latest clip will appear here.</p>
        )}
      </section>

      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={onEditProfile} className="border-white/10 bg-black/20 text-stone-300 hover:bg-white/[0.05]">Open profile & preferences</Button>
        <Button type="button" onClick={onGoToWorkouts} className="bg-orange-500 font-bold text-black hover:bg-orange-400"><Play className="mr-1.5 h-3.5 w-3.5 fill-current" />Go to workouts</Button>
      </div>
    </div>
  );
}
