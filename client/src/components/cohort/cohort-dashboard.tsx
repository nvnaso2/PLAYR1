import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  Dumbbell,
  MessageCircle,
  Play,
  Settings2,
  Target,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/use-auth";
import workoutOneCover from "@/assets/onboarding-workout-covers/workout-1-cover-cropped.png";
import workoutTwoCover from "@/assets/onboarding-workout-covers/workout-2-cover-cropped.png";
import workoutThreeCover from "@/assets/onboarding-workout-covers/workout-3-cover-cropped.png";
import {
  useShootingCohortFounderVideosQuery,
  useShootingCohortProgressQuery,
  type ShootingCohortAssessmentRecord,
  type ShootingCohortSettings,
} from "@/lib/shooting-cohort-api";
import { DAY_TWO_RANGE_WORKOUT_ID } from "@/lib/day-two-workout-art";
import { DAY_THREE_VOLUME_WORKOUT_ID } from "@/lib/day-three-workout-art";
import { DAY_FIVE_GAME_LIKE_WORKOUT_ID } from "@shared/onboarding-workout-ids";
import type { ShootingCohortApplicationAnswers } from "@shared/shooting-cohort";

type CohortAssignment = {
  id: string;
  workoutId: string;
  cohortWeek?: number | null;
  status: string;
  createdAt: string;
  coverUrl?: string;
  summary?: string;
  number?: string;
  workout?: {
    workout?: {
      name?: string;
      description?: string | null;
      estimatedDuration?: number | null;
    };
    drills?: Array<{ drill?: { name?: string; thumbnailUrl?: string | null } }>;
  } | null;
};

type WorkoutAssignmentsResponse = {
  assignments?: CohortAssignment[];
};

type MetricKey = "catchAndShoot" | "onTheMove" | "freeThrows" | "confidence";

const metricRows: Array<{
  key: MetricKey;
  label: string;
  goal: (settings: ShootingCohortSettings) => number | null;
  suffix: string;
  color: string;
}> = [
  { key: "catchAndShoot", label: "Catch & Shoot 3s", goal: (settings) => settings.goalThreePointPercent ?? null, suffix: "%", color: "#ffd84d" },
  { key: "onTheMove", label: "On the Move", goal: () => null, suffix: "%", color: "#ff5364" },
  { key: "freeThrows", label: "Fatigue Free Throws", goal: (settings) => settings.goalFreeThrowPercent ?? null, suffix: "%", color: "#70f06a" },
  { key: "confidence", label: "Confidence", goal: () => null, suffix: "/10", color: "#63c9f2" },
];

function percent(metric?: { made: number; attempts: number } | null) {
  return metric && metric.attempts > 0 ? Math.round((metric.made / metric.attempts) * 100) : null;
}

function metricValue(record: ShootingCohortAssessmentRecord | undefined, key: MetricKey) {
  if (!record?.cohortMetrics) return null;
  if (key === "confidence") return record.cohortMetrics.confidence;
  return percent(record.cohortMetrics[key]);
}

function displayMetric(value: number | null, suffix: string) {
  return value === null ? "—" : `${value}${suffix}`;
}

function getProgramProgress(startDate: string) {
  const start = new Date(startDate);
  const elapsedDays = Number.isFinite(start.getTime())
    ? Math.max(0, Math.floor((Date.now() - start.getTime()) / 86_400_000))
    : 0;
  const dayNumber = elapsedDays + 1;
  const week = Math.min(8, Math.floor(elapsedDays / 7) + 1);
  const nextCheckInDay = elapsedDays < 56 ? Math.min(56, (Math.floor(elapsedDays / 28) + 1) * 28) : null;
  return {
    week,
    dayNumber,
    percentage: Math.min(100, Math.round((dayNumber / 56) * 100)),
    nextCheckInDay,
  };
}

function ProgressScorecard({
  settings,
  onOpenProgress,
}: {
  settings: ShootingCohortSettings;
  onOpenProgress: () => void;
}) {
  const progressQuery = useShootingCohortProgressQuery();
  const records = useMemo(
    () => [...(progressQuery.data ?? [])]
      .filter((record) => record.cohortMetrics)
      .sort((a, b) =>
        (a.weekNumber ?? 0) - (b.weekNumber ?? 0) ||
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      ),
    [progressQuery.data],
  );
  const baseline = records.find((record) => record.type === "baseline") ?? records[0];
  const current = records[records.length - 1];
  const showSampleData = import.meta.env.DEV;
  const sampleBaseline: Record<MetricKey, number> = {
    catchAndShoot: 54,
    onTheMove: 42,
    freeThrows: 76,
    confidence: 6.8,
  };
  const sampleCurrent: Record<MetricKey, number> = {
    catchAndShoot: 61,
    onTheMove: 48,
    freeThrows: 82,
    confidence: 7.9,
  };
  const sampleGoals: Record<MetricKey, number> = {
    catchAndShoot: 65,
    onTheMove: 55,
    freeThrows: 84,
    confidence: 8.5,
  };

  return (
    <section
      className="shrink-0 overflow-hidden"
      aria-label="Four shooting progress milestones"
      data-testid="cohort-dashboard-progress"
    >
      <div className="mb-2 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg uppercase tracking-wide text-white sm:text-xl">Progress milestones</h2>
          <p className="mt-0.5 text-[10px] text-zinc-400">Baseline → now → goal</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {showSampleData && <span className="rounded-full border border-orange-400/25 bg-orange-500/10 px-2 py-1 font-mono text-[8px] font-bold uppercase tracking-wide text-orange-200">Sample</span>}
          <button type="button" onClick={onOpenProgress} className="rounded-full border border-white/10 px-3 py-1 text-[9px] font-bold uppercase tracking-wide text-orange-300 hover:border-orange-400/40 hover:text-orange-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400">Details</button>
        </div>
      </div>
      {progressQuery.isError && !showSampleData ? (
        <div className="flex items-center justify-between gap-2 py-3 text-xs text-rose-200">
          <span>Progress scores could not load.</span>
          <button type="button" className="underline" onClick={() => void progressQuery.refetch()}>Retry</button>
        </div>
      ) : (
        <div className="divide-y divide-white/10">
          {metricRows.map(({ key, label, goal, suffix, color }) => {
            const goalValue = showSampleData ? sampleGoals[key] : goal(settings);
            const value = showSampleData ? sampleCurrent[key] : progressQuery.isLoading ? null : metricValue(current, key);
            const baselineValue = showSampleData ? sampleBaseline[key] : metricValue(baseline, key);
            const normalized = key === "confidence" ? (value ?? 0) * 10 : value ?? 0;
            return (
              <div key={key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-1.5 first:pt-0 last:pb-0">
                <div className="flex min-w-0 items-baseline justify-between gap-2">
                  <span className="truncate text-[12px] font-semibold text-zinc-200">{label}</span>
                  <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums text-white">
                    {!showSampleData && progressQuery.isLoading ? "—" : baselineValue !== null && value !== null
                      ? <>{displayMetric(baselineValue, suffix)} <span className="text-zinc-500">→</span> {displayMetric(value, suffix)}{goalValue !== null && <span className="text-zinc-500"> → {displayMetric(goalValue, suffix)}</span>}</>
                      : displayMetric(value, suffix)}
                  </span>
                </div>
                <div className="col-span-2 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label={`${label} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={normalized}>
                  <div className="h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${Math.min(100, normalized)}%`, backgroundColor: color, boxShadow: `0 0 10px ${color}80` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function WorkoutCard({
  assignment,
  scheduledDay,
  onStart,
}: {
  assignment: CohortAssignment;
  scheduledDay: string;
  onStart: (workoutId: string) => void;
}) {
  const workout = assignment.workout?.workout;
  const drillCount = assignment.workout?.drills?.length ?? 0;
  const isCompleted = assignment.status === "completed";
  const image = assignment.coverUrl || assignment.workout?.drills?.find((item) => item.drill?.thumbnailUrl)?.drill?.thumbnailUrl;
  return (
    <button
      type="button"
      onClick={() => onStart(assignment.workoutId)}
      aria-label={`${isCompleted ? "Repeat" : "Start"} ${workout?.name || "shooting workout"}, scheduled ${scheduledDay}`}
      className="group flex w-[112px] shrink-0 snap-start flex-col overflow-hidden rounded-lg border border-white/20 border-b-2 border-b-orange-500/70 bg-black text-left text-white shadow-[0_8px_24px_rgba(0,0,0,.25)] transition-colors motion-reduce:transition-none hover:border-white/50 hover:border-b-orange-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 sm:w-[132px]"
    >
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-zinc-950">
        {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : (
          <div className="relative flex h-full flex-col items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_35%,rgba(249,115,22,0.28),transparent_42%),linear-gradient(145deg,#272019,#090909_68%)] px-2 text-center">
            <div aria-hidden="true" className="absolute inset-x-[18%] top-[14%] bottom-[14%] rounded-[45%] border border-white/20">
              <span className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border border-orange-200/60" />
              <span className="absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/15" />
              <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-white/15" />
            </div>
            <Dumbbell className="relative h-8 w-8 text-orange-200 drop-shadow-[0_0_12px_rgba(249,115,22,.5)]" />
            <span className="relative mt-3 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-orange-100/80">Shooting lab</span>
          </div>
        )}
        <span className="absolute left-2 top-2 rounded-full border border-white/20 bg-black/85 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-wide text-white">{scheduledDay.slice(0, 3)}</span>
        {assignment.number && <span className="absolute right-2 top-2 rounded-full border border-orange-200/30 bg-black/75 px-1.5 py-1 font-mono text-[8px] font-bold uppercase tracking-wide text-orange-100">#{assignment.number}</span>}
        {isCompleted && <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-black"><CheckCircle2 className="h-4 w-4" aria-hidden="true" /></span>}
        <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/20">
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-black/75 text-orange-300 opacity-0 transition-opacity group-hover:opacity-100"><Play className="ml-0.5 h-3.5 w-3.5 fill-current" /></span>
        </span>
      </div>
      <div className="flex min-h-[54px] flex-1 flex-col gap-1 bg-black p-2">
        <h3 className="line-clamp-2 text-[10px] font-semibold leading-snug text-white">{workout?.name || "Shooting workout"}</h3>
        <div className="mt-auto flex items-center gap-2 truncate text-[9px] text-zinc-400">
          {workout?.estimatedDuration && <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" />{workout.estimatedDuration}m</span>}
          {drillCount > 0 && <span className="inline-flex items-center gap-1"><Dumbbell className="h-3 w-3" />{drillCount}</span>}
          {assignment.summary && <span className="truncate">{assignment.summary}</span>}
          {assignment.number && <span className="shrink-0 text-orange-400">#{assignment.number}</span>}
        </div>
      </div>
    </button>
  );
}

function ThisWeekWorkouts({
  week,
  practiceDays,
  onStart,
  onOpenSchedule,
  onSeeRequests,
}: {
  week: number;
  practiceDays: string[];
  onStart: (workoutId: string) => void;
  onOpenSchedule: () => void;
  onSeeRequests: () => void;
}) {
  const workoutsQuery = useQuery<WorkoutAssignmentsResponse>({
    queryKey: ["/api/custom-workout-requests"],
    refetchInterval: 30000,
    refetchOnWindowFocus: true,
  });
  const assignments = useMemo(() => {
    const all = [...(workoutsQuery.data?.assignments ?? [])]
      .filter((assignment) => assignment.status !== "cancelled")
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    const thisWeek = all.filter((assignment) => assignment.cohortWeek === week);
    const displayed = thisWeek.length ? thisWeek : all.filter((assignment) => assignment.cohortWeek == null);
    const seen = new Set<string>();
    return displayed.filter((assignment) => {
      if (seen.has(assignment.workoutId)) return false;
      seen.add(assignment.workoutId);
      return true;
    });
  }, [workoutsQuery.data?.assignments, week]);
  const showSampleData = import.meta.env.DEV;
  const featuredWorkouts: CohortAssignment[] = [
    { id: "sample-library-workout-1", workoutId: DAY_THREE_VOLUME_WORKOUT_ID, cohortWeek: week, status: "assigned", createdAt: "", coverUrl: workoutOneCover, summary: "200 shots", number: "1", workout: { workout: { name: "Volume Workout", estimatedDuration: 45 }, drills: [] } },
    { id: "sample-library-workout-2", workoutId: DAY_TWO_RANGE_WORKOUT_ID, cohortWeek: week, status: "assigned", createdAt: "", coverUrl: workoutTwoCover, summary: "125 shots", number: "2", workout: { workout: { name: "Find Your Shooting Range", estimatedDuration: 35 }, drills: [] } },
    { id: "sample-library-workout-3", workoutId: DAY_FIVE_GAME_LIKE_WORKOUT_ID, cohortWeek: week, status: "assigned", createdAt: "", coverUrl: workoutThreeCover, summary: "140 shots", number: "3", workout: { workout: { name: "Game-Like Reps", estimatedDuration: 40 }, drills: [] } },
  ];
  const displayedAssignments = showSampleData ? featuredWorkouts : assignments;
  const showingUnscheduled = displayedAssignments.length > 0 && displayedAssignments.every((assignment) => assignment.cohortWeek == null);

  return (
    <section className="min-h-0 shrink-0" aria-label="Your workouts">
      <div className="mb-2 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-heading text-[20px] uppercase leading-tight text-white sm:text-[22px]">Your Workouts</h2>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={onOpenSchedule} className="flex items-center gap-1 text-[8px] font-semibold text-zinc-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400">
            <CalendarDays className="h-3 w-3" /> Edit schedule
          </button>
          <button type="button" onClick={onSeeRequests} className="flex items-center gap-1 text-[9px] font-semibold text-zinc-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400">
            Requests <ChevronRight className="h-3 w-3" />
          </button>
        </div>
      </div>
      <div role="region" aria-label="Assigned workouts carousel" tabIndex={0} className="flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain pb-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/70 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" data-testid="cohort-dashboard-weekly-workouts">
        {!showSampleData && workoutsQuery.isLoading ? (
          <div className="flex gap-2" aria-label="Loading workouts">
            {[0, 1, 2].map((index) => <div key={index} className="h-[140px] w-[112px] animate-pulse motion-reduce:animate-none rounded-lg border border-white/[0.08] bg-white/[0.03]" />)}
          </div>
        ) : !showSampleData && workoutsQuery.isError ? (
          <div className="flex h-[130px] w-full shrink-0 items-center justify-between rounded-2xl border border-rose-300/20 bg-rose-300/[0.04] px-4 text-xs text-rose-200">
            Workouts couldn’t load.
            <button type="button" className="underline" onClick={() => void workoutsQuery.refetch()}>Retry</button>
          </div>
        ) : displayedAssignments.length ? (
          displayedAssignments.map((assignment) => (
            <WorkoutCard
              key={assignment.id}
              assignment={assignment}
              scheduledDay={practiceDays.length ? practiceDays[displayedAssignments.indexOf(assignment) % practiceDays.length] : "Practice"}
              onStart={onStart}
            />
          ))
        ) : (
          <div className="flex h-[135px] w-full shrink-0 items-center justify-between gap-4 rounded-2xl border border-dashed border-white/10 bg-[#111] px-5">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-zinc-200">No workout assigned for this week yet</p>
              <p className="mt-1 text-xs text-zinc-500">Your coach’s next plan will appear here.</p>
            </div>
            <Button type="button" onClick={onSeeRequests} className="h-10 shrink-0 bg-orange-500 px-4 text-xs font-bold text-black hover:bg-orange-400">
              Requests <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
      {showingUnscheduled && <p className="mt-1 text-[8px] text-zinc-600">Showing older workouts that have not been assigned to a week.</p>}
    </section>
  );
}

export function CohortDashboard({
  answers,
  startDate,
  settings,
  unreadCount,
  onOpenSettings,
  onOpenMessaging,
  onOpenVideos,
  onOpenRequests,
  onOpenProgress,
}: {
  answers: ShootingCohortApplicationAnswers;
  startDate: string;
  settings: ShootingCohortSettings;
  unreadCount: number;
  onOpenSettings: () => void;
  onOpenMessaging: () => void;
  onOpenVideos: () => void;
  onOpenRequests: () => void;
  onOpenProgress: () => void;
}) {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const [showFounderVideo, setShowFounderVideo] = useState(false);
  const isSamplePreview = import.meta.env.DEV;
  const cohortStartDate = isSamplePreview
    ? new Date(Date.now() - 14 * 86_400_000).toISOString()
    : startDate;
  const program = getProgramProgress(cohortStartDate);
  const currentDate = new Date();
  const greeting = currentDate.getHours() < 12 ? "Good morning" : currentDate.getHours() < 17 ? "Good afternoon" : "Good evening";
  const cohortWeeks = Array.from({ length: 8 }, (_, index) => {
    const weekStart = new Date(cohortStartDate);
    weekStart.setDate(weekStart.getDate() + index * 7);
    return {
      number: index + 1,
      date: Number.isNaN(weekStart.getTime()) ? "—" : weekStart.toLocaleDateString(undefined, { month: "numeric", day: "numeric" }),
      complete: index + 1 < program.week,
      active: index + 1 === program.week,
    };
  });
  const sortedPracticeDays = [...answers.practiceDays].sort(
    (a, b) => ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].indexOf(a)
      - ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].indexOf(b),
  );
  const founderVideosQuery = useShootingCohortFounderVideosQuery();
  const latestFounderVideo = [...(founderVideosQuery.data ?? [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )[0];
  const displayUnreadCount = unreadCount || (isSamplePreview ? 2 : 0);

  return (
    <main
      className="h-full min-h-0 overflow-hidden bg-[#080808] text-white"
      data-testid="shooting-cohort-dashboard"
    >
      <div className="mx-auto flex h-full min-h-0 w-full max-w-4xl flex-col gap-2 overflow-hidden px-4 pb-1 pt-2 sm:gap-3 sm:px-7 sm:py-4">
        <header className="shrink-0 px-1 pb-1">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="h-12 w-12 shrink-0 rounded-full border border-white/65 bg-white/5 p-[2px] shadow-[0_0_8px_rgba(255,255,255,.25)]">
                <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#191613] text-orange-300">
                  {user?.profileImageUrl ? <img src={user.profileImageUrl} alt="" className="h-full w-full object-cover" /> : <Target className="h-5 w-5" />}
                </div>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-zinc-400">{currentDate.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p>
                <h1 className="mt-0.5 truncate text-[22px] font-bold leading-tight text-white sm:text-2xl">{greeting}{user?.firstName ? `, ${user.firstName}` : ""}</h1>
                <p className="mt-1 truncate font-mono text-[9px] font-bold uppercase tracking-[0.13em] text-zinc-500">
                  8-week shooting lab <span className="px-1 text-orange-500">·</span> 40% from three
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                onClick={onOpenProgress}
                className="h-9 rounded-full border-white/15 bg-black px-3 text-[10px] font-semibold text-zinc-200 hover:border-orange-400/60 hover:text-white sm:px-4"
                aria-label={`View week ${program.week} cohort progress`}
              >
                Week {program.week} Hub <ChevronDown className="ml-1 h-3 w-3" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={onOpenSettings}
                className="h-10 w-10 shrink-0 rounded-full border-white/15 bg-black text-zinc-300 hover:border-orange-400/60 hover:text-white"
                aria-label="Shooting Cohort settings"
                data-testid="button-cohort-settings"
              >
                <Settings2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-8 gap-2" role="list" aria-label="Eight-week cohort timeline">
            {cohortWeeks.map((week) => (
              <div key={week.number} role="listitem" className="min-w-0 text-center">
                <p className={`truncate font-mono text-[9px] tabular-nums ${week.active ? "text-orange-200" : "text-zinc-500"}`}>{week.date}</p>
                <div className={`mt-1.5 h-1.5 rounded-full ${week.complete ? "bg-orange-500" : week.active ? "bg-gradient-to-r from-orange-500 to-amber-300" : "bg-white/10"}`} aria-hidden="true" />
                <p className={`mt-1 font-mono text-[9px] ${week.active ? "font-bold text-orange-300" : "text-zinc-600"}`}>{week.number}</p>
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.1em] text-zinc-500">
            <span>Week {program.week} of 8 · Day {Math.min(program.dayNumber, 56)} of 56</span>
            <span>{isSamplePreview ? "Sample preview" : program.nextCheckInDay ? `Next check-in · day ${program.nextCheckInDay}` : "Eight-week block complete"}</span>
          </div>
        </header>

      <ProgressScorecard settings={settings} onOpenProgress={onOpenProgress} />

        <ThisWeekWorkouts
          week={program.week}
          practiceDays={sortedPracticeDays}
          onStart={(workoutId) => navigate(`/log?workoutId=${encodeURIComponent(workoutId)}`)}
          onOpenSchedule={onOpenSettings}
          onSeeRequests={onOpenRequests}
        />

        <section className="flex min-h-[86px] shrink-0 items-stretch gap-2" aria-label="Founder messaging and film feedback">
          <div className="flex min-w-0 flex-1 overflow-hidden rounded-[20px] border border-white/10 bg-[#111]">
            <button
              type="button"
              onClick={() => latestFounderVideo || isSamplePreview ? setShowFounderVideo(true) : onOpenVideos()}
              className="group relative flex min-w-0 flex-1 items-center gap-2 overflow-hidden px-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-400 sm:px-3"
              aria-label={latestFounderVideo ? `Play coach feedback: ${latestFounderVideo.title}` : isSamplePreview ? "Preview sample Film Room feedback" : "Open Film Room and upload a shooting clip"}
              data-testid="button-cohort-play-founder-video"
            >
              <span className="absolute inset-0 bg-[radial-gradient(ellipse_at_85%_50%,rgba(249,115,22,.2),transparent_45%),linear-gradient(110deg,rgba(255,255,255,.03),transparent_55%)]" aria-hidden="true" />
              <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-orange-300/25 bg-[linear-gradient(145deg,#372217,#090909)] text-orange-300">
                {latestFounderVideo
                  ? <video src={latestFounderVideo.mediaUrl} muted playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover opacity-80" aria-hidden="true" />
                  : isSamplePreview
                    ? <><span className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_85%,rgba(249,115,22,.4),transparent_45%),linear-gradient(145deg,#282019,#090909)]" /><span className="relative font-mono text-[9px] font-bold tracking-[0.15em] text-orange-100">WEEK<br />03 FILM</span></>
                    : <Video className="h-6 w-6" />}
                <span className="absolute flex h-8 w-8 items-center justify-center rounded-full border border-white/35 bg-black/65 text-white"><Play className="ml-0.5 h-3 w-3 fill-current" /></span>
              </span>
              <span className="relative min-w-0 flex-1">
                <span className="block font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-orange-300 sm:text-[10px]">Film Room &amp; Coach Feedback</span>
                <span className="mt-1 block truncate text-[12px] font-semibold text-white">{latestFounderVideo?.title || (isSamplePreview ? "Week 3 shot breakdown" : "Private video review")}</span>
                <span className="mt-1 block truncate text-[10px] text-zinc-400">{latestFounderVideo ? "Latest Founder breakdown" : isSamplePreview ? "Sample preview · private feedback" : "Upload a clip for review"}</span>
              </span>
            </button>
            <button type="button" onClick={onOpenVideos} aria-label="Upload a shooting clip" className="m-2 shrink-0 rounded-xl border border-white/10 px-3 text-[10px] font-bold text-zinc-300 hover:border-orange-400/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400" data-testid="button-cohort-upload-video">Upload</button>
          </div>
          <button
            type="button"
            onClick={onOpenMessaging}
            className="relative flex aspect-square w-[86px] shrink-0 flex-col items-center justify-center gap-1 rounded-[16px] border border-white/10 bg-[#111] text-orange-300 shadow-[0_8px_24px_rgba(0,0,0,.25)] transition-colors hover:border-orange-400/45 hover:bg-[#17130f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
            aria-label={displayUnreadCount > 0 ? `Private Founder messages, ${displayUnreadCount} unread` : "Private Founder messages"}
            data-testid="button-cohort-message-founder"
          >
            <span className="flex h-[48px] w-[48px] items-center justify-center rounded-full border border-orange-200/70 bg-[radial-gradient(circle_at_35%_25%,#ffd0a1,#ff862c_42%,#d85208_100%)] text-black shadow-[0_0_24px_rgba(249,115,22,.35)]">
              <MessageCircle className="h-6 w-6 stroke-[2.5]" />
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wide text-zinc-300">Messages</span>
            {displayUnreadCount > 0 && <span className="absolute right-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-[#111] bg-red-600 px-1.5 text-[10px] font-bold text-white" aria-hidden="true">{displayUnreadCount > 99 ? "99+" : displayUnreadCount}</span>}
          </button>
        </section>

        <Dialog open={showFounderVideo} onOpenChange={setShowFounderVideo}>
          <DialogContent className="max-w-3xl border-zinc-800 bg-[#101010] text-white">
            <DialogHeader>
                <DialogTitle className="font-heading text-xl uppercase">{latestFounderVideo?.title ?? (isSamplePreview ? "Week 3 shot breakdown" : "Founder video feedback")}</DialogTitle>
              <DialogDescription className="text-zinc-400">
                {latestFounderVideo?.message && latestFounderVideo.message !== "Shared a video"
                  ? latestFounderVideo.message
                  : isSamplePreview ? "Sample preview only. Your private Founder feedback will appear here." : "Private video feedback from your Founder."}
              </DialogDescription>
            </DialogHeader>
            {latestFounderVideo
              ? <video controls playsInline preload="metadata" src={latestFounderVideo.mediaUrl} className="aspect-video w-full rounded-xl bg-black" aria-label={latestFounderVideo.title} />
              : isSamplePreview && <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-xl border border-orange-300/20 bg-[radial-gradient(ellipse_at_50%_85%,rgba(249,115,22,.3),transparent_50%),linear-gradient(145deg,#282019,#090909)]">
                <div aria-hidden="true" className="absolute inset-y-[15%] left-[35%] right-[35%] rounded-[45%] border border-white/20"><span className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border border-orange-200/50" /></div>
                <span className="relative flex h-14 w-14 items-center justify-center rounded-full border border-white/35 bg-black/60 text-white"><Play className="ml-1 h-6 w-6 fill-current" /></span>
                <span className="absolute bottom-3 left-4 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-orange-100">Sample film preview</span>
              </div>}
            {isSamplePreview && !latestFounderVideo && <p className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm leading-relaxed text-zinc-300">“Smooth into the catch. Keep your feet underneath you and finish through the rim.” <span className="font-mono text-[9px] font-bold uppercase tracking-wide text-orange-300">Sample coach note</span></p>}
          </DialogContent>
        </Dialog>
      </div>
    </main>
  );
}
