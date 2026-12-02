import { useEffect, useMemo, useState, type KeyboardEvent, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Dumbbell,
  Play,
  Target,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { CohortProgressChart } from "@/components/cohort/cohort-progress-chart";
import { WorkoutCover } from "@/components/workout-cover";
import { sortCohortWorkoutsByDay, sortPracticeDays } from "@/lib/cohort-workout-order";
import workoutOneCover from "@/assets/onboarding-workout-covers/workout-1-cover-cropped.png";
import workoutTwoCover from "@/assets/onboarding-workout-covers/workout-2-cover-cropped.png";
import workoutThreeCover from "@/assets/onboarding-workout-covers/workout-3-cover-cropped.png";
import { DAY_TWO_RANGE_WORKOUT_ID } from "@/lib/day-two-workout-art";
import { DAY_THREE_VOLUME_WORKOUT_ID } from "@/lib/day-three-workout-art";
import { DAY_FIVE_GAME_LIKE_WORKOUT_ID } from "@shared/onboarding-workout-ids";
import type { ShootingCohortApplicationAnswers } from "@shared/shooting-cohort";
import type { Drill, WorkoutDrill } from "@shared/schema";

type CohortAssignment = {
  id: string;
  workoutId: string;
  cohortWeek?: number | null;
  cohortDay?: string | null;
  status: string;
  createdAt: string;
  notes?: string | null;
  coverUrl?: string;
  summary?: string;
  number?: string;
  workout?: {
    workout?: {
      name?: string;
      description?: string | null;
      estimatedDuration?: number | null;
    };
    drills?: Array<WorkoutDrill & { drill: Drill }>;
  } | null;
};

type WorkoutAssignmentsResponse = {
  assignments?: CohortAssignment[];
};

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
  const drills = assignment.workout?.drills ?? [];
  const isCompleted = assignment.status === "completed";
  const image = assignment.coverUrl;
  return (
    <button
      type="button"
      onClick={() => onStart(assignment.workoutId)}
      aria-label={`${isCompleted ? "Repeat" : "Start"} ${workout?.name || "shooting workout"}, scheduled ${scheduledDay}`}
      className="group flex w-[130px] shrink-0 snap-start flex-col overflow-hidden rounded-lg border border-white/20 border-b-2 border-b-orange-500/70 bg-black text-left text-white shadow-[0_8px_24px_rgba(0,0,0,.25)] transition-colors motion-reduce:transition-none hover:border-white/50 hover:border-b-orange-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
    >
      <div className="relative aspect-[3/4] w-full shrink-0 overflow-hidden bg-zinc-950">
        {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : (
          drills.length ? (
            <WorkoutCover
              name={workout?.name || "Shooting workout"}
              description={workout?.description || assignment.notes}
              number={assignment.number || "1"}
              status={scheduledDay}
              estimatedDuration={workout?.estimatedDuration}
              drills={drills}
            />
          ) : (
          <div className="relative flex h-full flex-col items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_35%,rgba(249,115,22,0.28),transparent_42%),linear-gradient(145deg,#272019,#090909_68%)] px-2 text-center">
            <div aria-hidden="true" className="absolute inset-x-[18%] top-[14%] bottom-[14%] rounded-[45%] border border-white/20">
              <span className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border border-orange-200/60" />
              <span className="absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/15" />
              <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-white/15" />
            </div>
            <Dumbbell className="relative h-8 w-8 text-orange-200 drop-shadow-[0_0_12px_rgba(249,115,22,.5)]" />
            <span className="relative mt-3 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-orange-100/80">Shooting lab</span>
          </div>
          )
        )}
        {(image || !drills.length) && <span className="absolute left-2 top-2 rounded-full border border-white/20 bg-black/85 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-wide text-white">{scheduledDay.slice(0, 3)}</span>}
        {isCompleted && <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-black"><CheckCircle2 className="h-4 w-4" aria-hidden="true" /></span>}
        <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/20">
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-black/75 text-orange-300 opacity-0 transition-opacity group-hover:opacity-100"><Play className="ml-0.5 h-3.5 w-3.5 fill-current" /></span>
        </span>
      </div>
      <div className="flex min-h-[50px] flex-1 flex-col gap-1 bg-black p-2">
        <h3 className="line-clamp-2 text-[11px] font-semibold leading-snug text-white">{workout?.name || "Shooting workout"}</h3>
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
  const orderedPracticeDays = useMemo(() => sortPracticeDays(practiceDays), [practiceDays]);
  const assignments = useMemo(() => {
    const all = [...(workoutsQuery.data?.assignments ?? [])]
      .filter((assignment) => assignment.status !== "cancelled")
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    const thisWeek = all.filter((assignment) => assignment.cohortWeek === week);
    const displayed = thisWeek.length ? thisWeek : all.filter((assignment) => assignment.cohortWeek == null);
    const seen = new Set<string>();
    const unique = displayed.filter((assignment) => {
      if (seen.has(assignment.workoutId)) return false;
      seen.add(assignment.workoutId);
      return true;
    });
    return sortCohortWorkoutsByDay(unique, orderedPracticeDays);
  }, [workoutsQuery.data?.assignments, week, orderedPracticeDays]);
  const showSampleData = import.meta.env.DEV;
  const featuredWorkouts: CohortAssignment[] = [
    { id: "sample-library-workout-1", workoutId: DAY_THREE_VOLUME_WORKOUT_ID, cohortWeek: week, cohortDay: orderedPracticeDays[0] ?? "Monday", status: "assigned", createdAt: "", coverUrl: workoutOneCover, summary: "200 shots", number: "1", workout: { workout: { name: "Volume Workout", estimatedDuration: 45 }, drills: [] } },
    { id: "sample-library-workout-2", workoutId: DAY_TWO_RANGE_WORKOUT_ID, cohortWeek: week, cohortDay: orderedPracticeDays[1] ?? "Tuesday", status: "assigned", createdAt: "", coverUrl: workoutTwoCover, summary: "125 shots", number: "2", workout: { workout: { name: "Find Your Shooting Range", estimatedDuration: 35 }, drills: [] } },
    { id: "sample-library-workout-3", workoutId: DAY_FIVE_GAME_LIKE_WORKOUT_ID, cohortWeek: week, cohortDay: orderedPracticeDays[2] ?? "Wednesday", status: "assigned", createdAt: "", coverUrl: workoutThreeCover, summary: "140 shots", number: "3", workout: { workout: { name: "Game-Like Reps", estimatedDuration: 40 }, drills: [] } },
  ];
  const displayedAssignments = showSampleData && assignments.length === 0 ? featuredWorkouts : assignments;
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
            {[0, 1, 2].map((index) => <div key={index} className="h-[213px] w-[130px] animate-pulse motion-reduce:animate-none rounded-lg border border-white/[0.08] bg-white/[0.03]" />)}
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
              scheduledDay={assignment.cohortDay || (orderedPracticeDays.length ? orderedPracticeDays[displayedAssignments.indexOf(assignment) % orderedPracticeDays.length] : "Practice")}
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

export type CohortDashboardSection = "progress" | "workouts" | "film" | "messaging";
type WeekAwareContent = ReactNode | ((selectedWeek: number) => ReactNode);

export function CohortDashboard({
  answers,
  startDate,
  unreadCount,
  activeSection,
  onSectionChange,
  workoutsContent,
  filmContent,
  messagingContent,
  applicationMode = false,
  applicationStatusContent,
  applicationActionLabel = "Apply",
  applicationActionDisabled = false,
  onApplicationAction,
}: {
  answers?: ShootingCohortApplicationAnswers;
  startDate: string;
  unreadCount: number;
  activeSection: CohortDashboardSection;
  onSectionChange: (section: CohortDashboardSection) => void;
  workoutsContent: WeekAwareContent;
  filmContent: WeekAwareContent;
  messagingContent: ReactNode;
  applicationMode?: boolean;
  applicationStatusContent?: ReactNode;
  applicationActionLabel?: string;
  applicationActionDisabled?: boolean;
  onApplicationAction?: () => void;
}) {
  const { user } = useAuth();
  const isSamplePreview = import.meta.env.DEV
    && !applicationMode
    && new URLSearchParams(window.location.search).get("cohortPreview") === "sample";
  const cohortStartDate = isSamplePreview
    ? new Date(Date.now() - 14 * 86_400_000).toISOString()
    : startDate;
  const program = getProgramProgress(cohortStartDate);
  const [selectedWeek, setSelectedWeek] = useState(program.week);
  useEffect(() => {
    setSelectedWeek(program.week);
  }, [cohortStartDate, program.week]);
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
  const displayUnreadCount = unreadCount || (isSamplePreview ? 2 : 0);
  const sections: Array<{ id: CohortDashboardSection; label: string }> = [
    { id: "progress", label: "Progress" },
    { id: "workouts", label: "Workouts" },
    { id: "film", label: "Film" },
    { id: "messaging", label: "Messaging" },
  ];
  const handleSectionKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = sections.findIndex(({ id }) => id === activeSection);
    let nextIndex = currentIndex;
    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % sections.length;
    else if (event.key === "ArrowLeft") nextIndex = (currentIndex - 1 + sections.length) % sections.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = sections.length - 1;
    else return;
    event.preventDefault();
    const nextSection = sections[nextIndex];
    onSectionChange(nextSection.id);
    document.getElementById(`cohort-tab-${nextSection.id}`)?.focus();
  };

  return (
    <main
      className="h-full min-h-0 overflow-hidden bg-[#080808] text-white"
      data-testid="shooting-cohort-dashboard"
    >
      <div className="mx-auto flex h-full min-h-0 w-full max-w-4xl flex-col gap-2 overflow-hidden px-4 pb-1 pt-4 sm:gap-3 sm:px-7 sm:pb-4 sm:pt-5">
        <header className="shrink-0 px-1 pb-2">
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
              </div>
            </div>
            {applicationMode && onApplicationAction && (
              <Button
                type="button"
                variant="ghost"
                onClick={onApplicationAction}
                disabled={applicationActionDisabled}
                className="h-9 shrink-0 bg-white px-3 text-[10px] font-bold text-black hover:bg-zinc-200 disabled:opacity-40 sm:px-4 sm:text-xs"
              >
                {applicationActionLabel}
              </Button>
            )}
          </div>
          {applicationMode ? (
            <p className="mt-3 text-[10px] font-mono uppercase tracking-[0.1em] text-zinc-500">Your cohort plan will appear here after acceptance.</p>
          ) : (
            <>
              <div className="mt-4 grid grid-cols-8 gap-1 sm:gap-2" role="group" aria-label="Select a cohort week">
                {cohortWeeks.map((week) => (
                  <button
                    key={week.number}
                    type="button"
                    aria-pressed={selectedWeek === week.number}
                    aria-current={week.active ? "step" : undefined}
                    aria-label={`Show Week ${week.number}, starting ${week.date}${week.active ? ", current week" : ""}${week.complete ? ", complete" : ""}`}
                    onClick={() => setSelectedWeek(week.number)}
                    className="min-w-0 rounded-lg px-0.5 py-1 text-center transition-colors hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 sm:px-1"
                    data-testid={`button-cohort-week-${week.number}`}
                  >
                    <span className={`block truncate font-mono text-[8px] tabular-nums sm:text-[9px] ${week.active ? "text-orange-200" : "text-zinc-500"}`}>{week.date}</span>
                    <span className={`mt-2 block h-1.5 rounded-full ${week.complete ? "bg-orange-500" : week.active ? "bg-gradient-to-r from-orange-500 to-amber-300" : "bg-white/10"}`} aria-hidden="true" />
                    <span className={`mt-1.5 block font-mono text-[9px] ${selectedWeek === week.number ? "font-bold text-white" : week.active ? "font-bold text-orange-300" : "text-zinc-600"}`}>W{week.number}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </header>

        {applicationStatusContent}

        <div className="grid shrink-0 grid-cols-4 gap-0 border-b border-white/15 bg-[#080808] px-1 py-0.5" role="tablist" aria-label="Shooting Cohort sections" onKeyDown={handleSectionKeyDown}>
          {sections.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeSection === id}
              aria-controls={`cohort-panel-${id}`}
              id={`cohort-tab-${id}`}
              tabIndex={activeSection === id ? 0 : -1}
              onClick={() => onSectionChange(id)}
              className={`relative flex min-h-9 min-w-0 items-center justify-center px-1 text-[10px] font-heading uppercase tracking-[0.04em] transition-colors sm:text-xs ${activeSection === id ? "text-white" : "text-zinc-500 hover:text-zinc-200"}`}
            >
              <span className="truncate">{label}</span>
              {activeSection === id && <span aria-hidden="true" className="absolute bottom-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-orange-500" />}
              {id === "messaging" && displayUnreadCount > 0 && (
                <span className="absolute right-1 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 font-sans text-[8px] font-bold leading-none text-white" aria-label={`${displayUnreadCount} unread messages`}>
                  {displayUnreadCount > 99 ? "99+" : displayUnreadCount}
                </span>
              )}
            </button>
          ))}
        </div>

        <div
          id="cohort-panel-progress"
          role="tabpanel"
          aria-labelledby="cohort-tab-progress"
          hidden={activeSection !== "progress"}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
          data-testid="cohort-section-progress"
        >
          <div className="space-y-3 pb-3">
            {applicationMode ? (
              <EmptyCohortSection title="Progress" message="Your shooting progress will appear here after you join the cohort." />
            ) : activeSection === "progress" && answers ? <CohortProgressChart answers={answers} cohortStartDate={cohortStartDate} selectedWeek={selectedWeek} /> : null}
          </div>
        </div>
        <div
          id="cohort-panel-workouts"
          role="tabpanel"
          aria-labelledby="cohort-tab-workouts"
          hidden={activeSection !== "workouts"}
          className="min-h-0 flex-1 overflow-hidden"
          data-testid="cohort-section-workouts"
        >
          <div className="flex h-full min-h-0 flex-col pb-3">
            {applicationMode ? (
              <EmptyCohortSection title="Workouts" message="Your assigned workouts will appear here after you join the cohort." />
            ) : activeSection === "workouts" && (typeof workoutsContent === "function" ? workoutsContent(selectedWeek) : workoutsContent)}
          </div>
        </div>
        <div
          id="cohort-panel-film"
          role="tabpanel"
          aria-labelledby="cohort-tab-film"
          hidden={activeSection !== "film"}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
          data-testid="cohort-section-film"
        >
          <div className="pb-3">{applicationMode ? <EmptyCohortSection title="Film" message="Video reviews and your submissions will appear here after you join the cohort." /> : typeof filmContent === "function" ? filmContent(selectedWeek) : filmContent}</div>
        </div>
        <div
          id="cohort-panel-messaging"
          role="tabpanel"
          aria-labelledby="cohort-tab-messaging"
          hidden={activeSection !== "messaging"}
          className="min-h-0 flex-1 overflow-hidden"
          data-testid="cohort-section-messaging"
        >
          <div className="flex h-full min-h-0 flex-col pb-1">{applicationMode ? <EmptyCohortSection title="Messaging" message="Your private Founder conversation will appear here after you join the cohort." /> : messagingContent}</div>
        </div>
      </div>
    </main>
  );
}

function EmptyCohortSection({ title, message }: { title: string; message: string }) {
  return (
    <section className="flex min-h-[220px] flex-1 flex-col items-center justify-center px-5 py-8 text-center" aria-label={`${title} not available yet`}>
      <Target className="h-6 w-6 text-zinc-600" aria-hidden="true" />
      <h2 className="mt-3 font-heading text-xl uppercase text-zinc-300">{title}</h2>
      <p className="mt-1 max-w-sm text-xs leading-5 text-zinc-500">{message}</p>
    </section>
  );
}
