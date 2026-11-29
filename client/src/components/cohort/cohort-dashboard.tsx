import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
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
import {
  useShootingCohortFounderVideosQuery,
  useShootingCohortProgressQuery,
  type ShootingCohortAssessmentRecord,
  type ShootingCohortSettings,
} from "@/lib/shooting-cohort-api";
import type { ShootingCohortApplicationAnswers } from "@shared/shooting-cohort";

type CohortAssignment = {
  id: string;
  workoutId: string;
  cohortWeek?: number | null;
  status: string;
  createdAt: string;
  workout?: {
    workout?: {
      name?: string;
      description?: string | null;
      estimatedDuration?: number | null;
    };
    drills?: Array<{ drill?: { name?: string } }>;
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
}> = [
  { key: "catchAndShoot", label: "Catch & Shoot 3s", goal: (settings) => settings.goalThreePointPercent ?? null, suffix: "%" },
  { key: "onTheMove", label: "On the Move", goal: () => null, suffix: "%" },
  { key: "freeThrows", label: "Fatigue Free Throws", goal: (settings) => settings.goalFreeThrowPercent ?? null, suffix: "%" },
  { key: "confidence", label: "Confidence", goal: () => null, suffix: "/10" },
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

  return (
    <section
      className="shrink-0 overflow-hidden rounded-[20px] border border-white/10 bg-[#111] px-3.5 py-3 shadow-[0_10px_32px_rgba(0,0,0,.24)] sm:px-5 sm:py-4"
      aria-label="Shooting cohort progress scorecard"
      data-testid="cohort-dashboard-scorecard"
    >
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="font-mono text-[9px] font-bold uppercase tracking-[0.17em] text-zinc-300 sm:text-[10px]">Four-pillar scorecard</h2>
        <span className="flex items-center gap-1 text-[8px] uppercase tracking-[0.12em] text-zinc-500 sm:text-[9px]">
          <Target className="h-3 w-3 text-orange-400" /> Baseline · Current · Goal
        </span>
      </div>
      {progressQuery.isError ? (
        <div className="flex items-center justify-between gap-2 py-2 text-[10px] text-rose-200">
          <span>Progress scores could not load.</span>
          <button type="button" className="underline" onClick={() => void progressQuery.refetch()}>Retry</button>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.08]">
          {metricRows.map(({ key, label, goal, suffix }) => {
            const goalValue = goal(settings);
            return (
              <div key={key} className="grid min-h-7 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-1">
                <span className="truncate text-[10px] font-medium text-zinc-300 sm:text-[11px]">{label}</span>
                <span className="whitespace-nowrap font-mono text-[9px] tabular-nums text-zinc-400 sm:text-[10px]">
                  {progressQuery.isLoading ? "…" : displayMetric(metricValue(baseline, key), suffix)}
                  <span className="px-1 text-zinc-600">→</span>
                  <span className="font-semibold text-white">{progressQuery.isLoading ? "…" : displayMetric(metricValue(current, key), suffix)}</span>
                  <span className="text-zinc-600"> ({displayMetric(goalValue, suffix)})</span>
                </span>
              </div>
            );
          })}
        </div>
      )}
      <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-2">
        <p className="text-[8px] text-zinc-500 sm:text-[9px]">Personal targets appear when your coach sets them.</p>
        <button type="button" onClick={onOpenProgress} className="shrink-0 text-[8px] font-bold uppercase tracking-wide text-orange-300 hover:text-orange-200">Update scores</button>
      </div>
    </section>
  );
}

function WorkoutCard({
  assignment,
  onStart,
}: {
  assignment: CohortAssignment;
  onStart: (workoutId: string) => void;
}) {
  const workout = assignment.workout?.workout;
  const drillCount = assignment.workout?.drills?.length ?? 0;
  const isCompleted = assignment.status === "completed";
  return (
    <article className="flex h-[120px] w-[218px] shrink-0 snap-start flex-col justify-between rounded-2xl border border-white/10 bg-[#131313] p-3 shadow-[0_8px_22px_rgba(0,0,0,.18)] sm:h-[132px] sm:w-[246px] sm:p-3.5">
      <div className="flex min-w-0 items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="mb-1 font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-orange-400">
            {isCompleted ? "Completed" : "This week"}
          </p>
          <h3 className="line-clamp-2 text-[12px] font-bold leading-4 text-white sm:text-[13px]">{workout?.name || "Shooting workout"}</h3>
        </div>
        {isCompleted && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />}
      </div>
      <div className="flex items-center justify-between gap-2">
        <p className="flex min-w-0 items-center gap-2 text-[9px] text-zinc-500">
          {workout?.estimatedDuration && <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" />{workout.estimatedDuration} min</span>}
          {drillCount > 0 && <span className="inline-flex items-center gap-1"><Dumbbell className="h-3 w-3" />{drillCount} drills</span>}
        </p>
        <Button
          type="button"
          size="sm"
          onClick={() => onStart(assignment.workoutId)}
          className="h-7 shrink-0 rounded-lg bg-orange-500 px-2.5 text-[9px] font-bold text-black hover:bg-orange-400"
          aria-label={`${isCompleted ? "Repeat" : "Start"} ${workout?.name || "workout"}`}
        >
          {isCompleted ? "Repeat" : "Start"} <Play className="ml-1 h-3 w-3 fill-current" />
        </Button>
      </div>
    </article>
  );
}

function ThisWeekWorkouts({
  week,
  onStart,
  onSeeRequests,
}: {
  week: number;
  onStart: (workoutId: string) => void;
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
  const showingUnscheduled = assignments.length > 0 && assignments.every((assignment) => assignment.cohortWeek == null);

  return (
    <section className="min-h-0 shrink-0" aria-label="This week's workouts">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-[8px] font-bold uppercase tracking-[0.17em] text-orange-400">Your training</p>
          <h2 className="font-heading text-[19px] uppercase leading-none text-white sm:text-[21px]">This week’s workouts</h2>
        </div>
        <button type="button" onClick={onSeeRequests} className="flex shrink-0 items-center gap-1 text-[9px] font-semibold text-zinc-400 hover:text-white">
          Requests <ChevronRight className="h-3 w-3" />
        </button>
      </div>
      <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" data-testid="cohort-dashboard-weekly-workouts">
        {workoutsQuery.isLoading ? (
          <div className="h-[120px] w-full animate-pulse rounded-2xl border border-white/[0.08] bg-white/[0.03]" />
        ) : workoutsQuery.isError ? (
          <div className="flex h-[100px] w-full shrink-0 items-center justify-between rounded-2xl border border-rose-300/20 bg-rose-300/[0.04] px-3 text-[10px] text-rose-200">
            Workouts couldn’t load.
            <button type="button" className="underline" onClick={() => void workoutsQuery.refetch()}>Retry</button>
          </div>
        ) : assignments.length ? (
          assignments.map((assignment) => (
            <WorkoutCard key={assignment.id} assignment={assignment} onStart={onStart} />
          ))
        ) : (
          <div className="flex h-[105px] w-full shrink-0 items-center justify-between gap-3 rounded-2xl border border-dashed border-white/10 bg-[#111] px-3.5">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-zinc-200">No workout assigned for this week yet</p>
              <p className="mt-1 text-[9px] text-zinc-500">Your coach’s next plan will appear here.</p>
            </div>
            <Button type="button" onClick={onSeeRequests} className="h-8 shrink-0 bg-orange-500 px-2.5 text-[9px] font-bold text-black hover:bg-orange-400">
              Requests <ArrowRight className="ml-1 h-3 w-3" />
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
  const [showFounderVideo, setShowFounderVideo] = useState(false);
  const program = getProgramProgress(startDate);
  const founderVideosQuery = useShootingCohortFounderVideosQuery();
  const latestFounderVideo = [...(founderVideosQuery.data ?? [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )[0];

  return (
    <main
      className="h-full min-h-0 overflow-hidden bg-[#080808] text-white"
      data-testid="shooting-cohort-dashboard"
    >
      <div className="mx-auto flex h-full min-h-0 w-full max-w-3xl flex-col gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-4">
        <header className="shrink-0 rounded-[18px] border border-white/10 bg-[#111] px-3.5 py-3 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-zinc-300 sm:text-[10px]">
                Week {program.week} of 8 <span className="px-1 text-orange-500">•</span> Shooting Lab
              </p>
          <p className="mt-0.5 truncate text-[9px] text-zinc-500">
            {answers.practiceDays.length} training days · {answers.sessionMinutes} min sessions · 40% from three
          </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={onOpenSettings}
              className="h-9 w-9 shrink-0 rounded-full border-white/15 bg-black text-zinc-300 hover:border-orange-400/60 hover:text-white"
              aria-label="Shooting Cohort settings"
              data-testid="button-cohort-settings"
            >
              <Settings2 className="h-4 w-4" />
            </Button>
          </div>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Eight-week cohort progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={program.percentage}>
            <div className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-300 transition-[width] duration-500" style={{ width: `${program.percentage}%` }} />
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2 text-[8px] font-mono uppercase tracking-[0.1em] text-zinc-500 sm:text-[9px]">
            <span>Day {Math.min(program.dayNumber, 56)} of 56</span>
            <span className="inline-flex items-center gap-1">
              <CalendarClock className="h-3 w-3 text-orange-400" />
              {program.nextCheckInDay ? `Next check-in: Day ${program.nextCheckInDay}` : "Eight-week block complete"}
            </span>
          </div>
        </header>

      <ProgressScorecard settings={settings} onOpenProgress={onOpenProgress} />

        <ThisWeekWorkouts
          week={program.week}
          onStart={(workoutId) => navigate(`/log?workoutId=${encodeURIComponent(workoutId)}`)}
          onSeeRequests={onOpenRequests}
        />

        <Button
          type="button"
          onClick={onOpenMessaging}
          className="relative min-h-10 w-full shrink-0 justify-between rounded-xl border border-orange-500/35 bg-orange-500 px-3.5 text-[11px] font-bold text-black shadow-[0_8px_24px_rgba(249,115,22,.12)] hover:bg-orange-400"
          data-testid="button-cohort-message-founder"
        >
          <span className="inline-flex items-center gap-2"><MessageCircle className="h-4 w-4" />Message your Founder</span>
          {unreadCount > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold text-white">{unreadCount > 99 ? "99+" : unreadCount}</span>}
        </Button>

        <section className="min-h-0 min-h-[76px] flex-1 overflow-hidden rounded-[18px] border border-white/10 bg-[#111] px-3.5 py-2.5 sm:px-4" aria-label="Video feedback">
          <div className="flex h-full items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-orange-400/20 bg-orange-500/10 text-orange-300"><Video className="h-4 w-4" /></span>
              <div className="min-w-0">
                <p className="font-mono text-[8px] font-bold uppercase tracking-[0.15em] text-orange-300">Film room &amp; coach feedback</p>
                <p className="mt-0.5 truncate text-[10px] font-semibold text-white sm:text-[11px]">
                  {latestFounderVideo?.title || "Your latest breakdown will appear here"}
                </p>
                <p className="mt-0.5 truncate text-[8px] text-zinc-500">
                  {latestFounderVideo
                    ? `Coach feedback · ${new Date(latestFounderVideo.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`
                    : "Upload a weekly shooting clip for private review."}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {latestFounderVideo && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowFounderVideo(true)}
                  className="h-8 border-white/15 bg-black px-2.5 text-[9px] text-zinc-200 hover:border-orange-400/60 hover:text-white"
                >
                  Watch <Play className="ml-1 h-3 w-3 fill-current" />
                </Button>
              )}
              <Button
                type="button"
                onClick={onOpenVideos}
                className="h-8 bg-orange-500 px-2.5 text-[9px] font-bold text-black hover:bg-orange-400"
                data-testid="button-cohort-upload-video"
              >
                Upload
              </Button>
            </div>
          </div>
        </section>

        <Dialog open={showFounderVideo} onOpenChange={setShowFounderVideo}>
          <DialogContent className="max-w-3xl border-zinc-800 bg-[#101010] text-white">
            <DialogHeader>
              <DialogTitle className="font-heading text-xl uppercase">{latestFounderVideo?.title ?? "Founder video feedback"}</DialogTitle>
              <DialogDescription className="text-zinc-400">
                {latestFounderVideo?.message && latestFounderVideo.message !== "Shared a video"
                  ? latestFounderVideo.message
                  : "Private video feedback from your Founder."}
              </DialogDescription>
            </DialogHeader>
            {latestFounderVideo && <video controls playsInline preload="metadata" src={latestFounderVideo.mediaUrl} className="aspect-video w-full rounded-xl bg-black" aria-label={latestFounderVideo.title} />}
          </DialogContent>
        </Dialog>
      </div>
    </main>
  );
}
