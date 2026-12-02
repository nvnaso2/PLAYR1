import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  CalendarDays,
  ChevronRight,
  Dumbbell,
  Film,
  LineChart,
  Search,
  UserRound,
  Video,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DrillDiagramPreview } from "@/components/drill-diagram-preview";
import { WorkoutCover } from "@/components/workout-cover";
import { apiRequest } from "@/lib/queryClient";
import { sortCohortWorkoutsByWeekAndDay } from "@/lib/cohort-workout-order";
import { useToast } from "@/hooks/use-toast";
import AdminShootingCohortFilmReview from "@/components/admin-shooting-cohort-film-review";
import {
  AdminShootingCohortProgressDialog,
  AdminShootingCohortSendClipDialog,
} from "@/components/admin-shooting-cohort-player-actions";
import { SHOOTING_COHORT_FOCUS_LABELS } from "@shared/shooting-cohort";
import {
  useAcknowledgeShootingCohortPlayerClips,
  useShootingCohortAdminQuery,
  type ShootingCohortAdminApplication,
} from "@/lib/shooting-cohort-api";
import type { CohortWorkoutAssignmentDetails, CohortWorkoutBundle, CohortWorkoutDrillDetails } from "@/lib/cohort-workout-types";

type AdminWorkoutAssignment = CohortWorkoutAssignmentDetails;

type AdminWorkoutRequest = {
  id: string;
  player?: { id?: string } | null;
  assignment?: {
    id: string;
    cohortWeek?: number | null;
    cohortDay?: string | null;
    status?: string;
    notes?: string | null;
    createdAt?: string;
  } | null;
  workout?: CohortWorkoutBundle | null;
  createdAt: string;
};

function displayName(application: ShootingCohortAdminApplication) {
  return application.answers.fullName?.trim() || application.displayName?.trim() || application.email || "PLAYR1 player";
}

const basketballGoalLabels: Record<string, string> = {
  "have-fun": "Have fun",
  "get-better": "Get better",
  "play-varsity": "Play varsity",
  "make-team": "Make a team",
  "play-college": "Play in college",
  other: "Other",
};

function getCohortWeek(application: ShootingCohortAdminApplication) {
  const start = new Date(application.cohortStartAt || application.acceptedAt || application.appliedAt);
  if (Number.isNaN(start.getTime())) return 1;
  return Math.min(8, Math.floor(Math.max(0, Date.now() - start.getTime()) / (7 * 86_400_000)) + 1);
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function formatDateTime(date: string) {
  return new Date(date).toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

const blueActionHighlight = "group transition-colors hover:border-sky-300 hover:bg-sky-300/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-black";
const whiteActionHighlight = "group transition-colors hover:border-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black";

function AssignedWorkoutDrillCard({ entry, index }: { entry: CohortWorkoutDrillDetails; index: number }) {
  const variation = entry.drill.drillVariations?.find((item) => item.id === entry.variationId);
  const targets = [
    entry.defaultSets != null ? `${entry.defaultSets} sets` : null,
    entry.defaultReps != null ? `${entry.defaultReps} ${entry.drill.trackShots ? "shots" : "reps"}` : null,
    entry.defaultDuration != null ? `${entry.defaultDuration} min` : null,
  ].filter(Boolean);

  return (
    <article className="grid grid-cols-[34%_minmax(0,1fr)] gap-3 border border-zinc-200 bg-white p-3 text-zinc-950 shadow-[0_3px_12px_rgba(0,0,0,.22)] sm:grid-cols-[36%_minmax(0,1fr)] sm:gap-4 sm:p-4">
      <div className="flex min-h-[120px] items-center justify-center overflow-hidden bg-zinc-50 sm:min-h-[150px]" aria-hidden="true">
        {entry.drill.diagramData ? (
          <DrillDiagramPreview diagramData={entry.drill.diagramData} className="h-full w-full object-contain" />
        ) : entry.drill.thumbnailUrl ? (
          <img src={entry.drill.thumbnailUrl} alt="" className="h-full w-full object-contain" />
        ) : (
          <span className="font-heading text-3xl font-black text-orange-600">{String(index + 1).padStart(2, "0")}</span>
        )}
      </div>
      <div className="min-w-0 self-center">
        <p className="font-heading text-[10px] font-black uppercase tracking-[0.18em] text-orange-600 sm:text-xs">
          Drill #{index + 1}
        </p>
        <h5 className="mt-1 font-heading text-base font-black uppercase leading-tight text-black sm:text-lg">
          {entry.drill.title}
        </h5>
        {variation && (
          <div className="mt-2">
            <p className="text-xs font-bold text-zinc-900">{variation.title}</p>
            {variation.description && <p className="mt-0.5 text-xs leading-relaxed text-zinc-600">{variation.description}</p>}
          </div>
        )}
        {targets.length > 0 && (
          <p className="mt-2 font-mono text-[10px] font-bold uppercase leading-relaxed text-orange-700 sm:text-xs">
            {targets.join(" · ")}
          </p>
        )}
        {entry.drill.description && (
          <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-zinc-700">{entry.drill.description}</p>
        )}
        {entry.coachingNotes && (
          <p className="mt-2 whitespace-pre-wrap border-t border-zinc-200 pt-2 text-xs leading-relaxed text-zinc-700">
            <span className="font-bold text-zinc-950">Coach note: </span>{entry.coachingNotes}
          </p>
        )}
      </div>
    </article>
  );
}

function MemberWorkouts({
  application,
  assignments,
  requests,
  onEdit,
}: {
  application: ShootingCohortAdminApplication;
  assignments: AdminWorkoutAssignment[];
  requests: AdminWorkoutRequest[];
  onEdit: (assignmentId: string, week: number | null) => void;
}) {
  const [selectedWorkout, setSelectedWorkout] = useState<{
    id: string;
    assignmentId: string;
    number: string;
    week: number | null | undefined;
    status: string;
    createdAt: string;
    day: string | null | undefined;
    name: string;
    duration: number | null | undefined;
    drillCount: number;
    workout: CohortWorkoutBundle | null;
    notes: string | null;
  } | null>(null);
  const items = sortCohortWorkoutsByWeekAndDay([
    ...assignments
      .filter((item) => item.playerId === application.userId)
      .map((item) => ({
        id: item.id,
        assignmentId: item.id,
        week: item.cohortWeek,
        status: item.status,
        createdAt: item.createdAt,
        day: item.cohortDay,
        name: item.workout?.workout?.name || "Custom workout",
        duration: item.workout?.workout?.estimatedDuration,
        drillCount: item.workout?.drills?.length ?? 0,
        workout: item.workout ?? null,
        notes: item.notes ?? null,
      })),
    ...requests
      .filter((item) => item.player?.id === application.userId && item.assignment?.id)
      .map((item) => ({
        id: item.assignment!.id,
        assignmentId: item.assignment!.id,
        week: item.assignment?.cohortWeek,
        status: item.assignment?.status || "assigned",
        createdAt: item.assignment?.createdAt || item.createdAt,
        day: item.assignment?.cohortDay,
        name: item.workout?.workout?.name || "Requested workout",
        duration: item.workout?.workout?.estimatedDuration,
        drillCount: item.workout?.drills?.length ?? 0,
        workout: item.workout ?? null,
        notes: item.assignment?.notes ?? null,
      })),
  ], application.answers.practiceDays ?? []);

  return (
    <>
      <section className="space-y-3" aria-label="Sent and assigned workouts">
        <div className="flex items-center justify-between gap-3 border-b border-[#292929] pb-2">
          <div className="flex items-center gap-2">
            <Dumbbell className="h-4 w-4 text-orange-400" />
            <h3 className="font-heading text-lg uppercase text-white">Sent & assigned workouts</h3>
          </div>
          <span className="font-mono text-[10px] font-bold text-orange-400">{items.length}</span>
        </div>
        {items.length ? (
          <div className="max-h-[55dvh] space-y-1 overflow-y-auto pr-1">
            {items.map((item, index) => (
              <button
                key={item.assignmentId}
                type="button"
                onClick={() => setSelectedWorkout({ ...item, number: String(index + 1) })}
                aria-haspopup="dialog"
                aria-label={`View ${item.name}, ${item.day || "unscheduled"}, ${item.week ? `week ${item.week}` : "no cohort week"}`}
                className="flex w-full min-w-0 items-center gap-3 border-l-2 border-orange-500/70 bg-[#111] px-3 py-2.5 text-left transition hover:bg-[#191919] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                data-testid={`button-cohort-workout-item-${item.assignmentId}`}
              >
                <span className="font-mono text-[9px] font-bold text-orange-400">{String(index + 1).padStart(2, "0")}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11px] font-semibold text-white">{item.name}</span>
                  <span className="mt-0.5 block text-[9px] text-zinc-400">
                    {[item.day, item.week ? `Week ${item.week}` : null].filter(Boolean).join(" · ") || "Unscheduled"} · {item.drillCount} drills{item.duration ? ` · ${item.duration} min` : ""}
                  </span>
                </span>
                <span className="shrink-0 text-[8px] font-semibold uppercase tracking-wide text-zinc-500">{item.status.replace(/_/g, " ")}</span>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-zinc-600" />
              </button>
            ))}
          </div>
        ) : (
          <p className="border border-[#292929] bg-[#101010] px-3 py-4 text-[11px] text-zinc-500">No workouts assigned yet.</p>
        )}
      </section>

      <Dialog open={Boolean(selectedWorkout)} onOpenChange={(open) => { if (!open) setSelectedWorkout(null); }}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw-1rem)] max-w-5xl overflow-y-auto border border-[#303030] bg-[#080808] p-3 text-white shadow-[0_24px_80px_rgba(0,0,0,.7)] sm:p-5" data-testid="dialog-cohort-assigned-workout">
          {selectedWorkout && (
            <>
              <DialogHeader className="sr-only">
                <DialogTitle>{selectedWorkout.name}</DialogTitle>
                <DialogDescription>
                  {[selectedWorkout.day || "Unscheduled", selectedWorkout.week ? `Week ${selectedWorkout.week}` : null, selectedWorkout.status.replace(/_/g, " ")].filter(Boolean).join(" · ")}
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-6">
                <section className="min-w-0 space-y-3">
                  {selectedWorkout.workout ? (
                    <WorkoutCover
                      name={selectedWorkout.name}
                      description={selectedWorkout.workout.workout.description}
                      number={selectedWorkout.number}
                      status={[
                        selectedWorkout.day || "Unscheduled",
                        selectedWorkout.week ? `Week ${selectedWorkout.week}` : null,
                        selectedWorkout.status.replace(/_/g, " "),
                      ].filter(Boolean).join(" · ")}
                      estimatedDuration={selectedWorkout.duration}
                      drills={selectedWorkout.workout.drills}
                      presentation="detail"
                    />
                  ) : (
                    <div className="border border-[#292929] bg-[#111] p-6 text-sm text-zinc-400">
                      Workout details are unavailable.
                    </div>
                  )}
                  <div className="grid grid-cols-3 gap-2 border-y border-white/10 py-3">
                    <div><p className="font-mono text-[8px] uppercase tracking-wide text-zinc-500">Drills</p><p className="mt-1 text-sm font-semibold text-white">{selectedWorkout.drillCount}</p></div>
                    <div><p className="font-mono text-[8px] uppercase tracking-wide text-zinc-500">Duration</p><p className="mt-1 text-sm font-semibold text-white">{selectedWorkout.duration ? `${selectedWorkout.duration} min` : "—"}</p></div>
                    <div><p className="font-mono text-[8px] uppercase tracking-wide text-zinc-500">Assigned</p><p className="mt-1 text-sm font-semibold text-white">{formatDate(selectedWorkout.createdAt)}</p></div>
                  </div>
                  {selectedWorkout.notes && (
                    <section className="border border-[#292929] bg-[#111] p-3">
                      <h4 className="font-mono text-[9px] font-bold uppercase tracking-wide text-zinc-500">Player notes</h4>
                      <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-zinc-200">{selectedWorkout.notes}</p>
                    </section>
                  )}
                </section>

                <section className="min-w-0 space-y-3">
                  {selectedWorkout.workout?.workout.description && (
                    <section className="border border-[#292929] bg-[#111] p-3">
                      <h4 className="font-mono text-[9px] font-bold uppercase tracking-wide text-zinc-500">Workout description</h4>
                      <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-zinc-200">{selectedWorkout.workout.workout.description}</p>
                    </section>
                  )}
                  <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-2">
                    <h4 className="font-heading text-lg font-bold uppercase text-white">Full workout details</h4>
                    <span className="font-mono text-[10px] text-zinc-500">{selectedWorkout.drillCount} drills</span>
                  </div>
                  {selectedWorkout.workout?.drills.length ? (
                    <div className="space-y-3">
                      {selectedWorkout.workout.drills.map((entry, index) => (
                        <AssignedWorkoutDrillCard key={entry.id} entry={entry} index={index} />
                      ))}
                    </div>
                  ) : (
                    <p className="border border-[#292929] bg-[#111] p-4 text-xs text-zinc-500">Drill details are unavailable.</p>
                  )}
                </section>
              </div>
              <div className="sticky bottom-0 -mx-3 -mb-3 flex justify-end border-t border-white/10 bg-[#080808]/95 px-3 py-3 backdrop-blur sm:-mx-5 sm:-mb-5 sm:px-5">
                <Button
                  type="button"
                  onClick={() => onEdit(selectedWorkout.assignmentId, selectedWorkout.week ?? null)}
                  className="bg-orange-500 font-bold text-black hover:bg-orange-400"
                  data-testid="button-edit-cohort-assigned-workout"
                >
                  Edit workout
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function AdminShootingCohortProfiles() {
  const adminQuery = useShootingCohortAdminQuery();
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [progressOpen, setProgressOpen] = useState(false);
  const [sendClipOpen, setSendClipOpen] = useState(false);
  const [playerClipsOpen, setPlayerClipsOpen] = useState(false);
  const [assignmentsOpen, setAssignmentsOpen] = useState(false);
  const [goalsOpen, setGoalsOpen] = useState(false);
  const { toast } = useToast();
  const acknowledgeClips = useAcknowledgeShootingCohortPlayerClips();
  const { data: assignments = [] } = useQuery<AdminWorkoutAssignment[]>({ queryKey: ["/api/admin/custom-workout-assignments"] });
  const { data: requests = [] } = useQuery<AdminWorkoutRequest[]>({ queryKey: ["/api/admin/custom-workout-requests"] });
  const activeMembers = useMemo(
    () => (adminQuery.data?.applications ?? [])
      .filter((application) => application.status === "active")
      .sort((a, b) => displayName(a).localeCompare(displayName(b))),
    [adminQuery.data?.applications],
  );
  const visibleMembers = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return normalized
      ? activeMembers.filter((member) => `${displayName(member)} ${member.email ?? ""}`.toLowerCase().includes(normalized))
      : activeMembers;
  }, [activeMembers, search]);

  useEffect(() => {
    if (selectedUserId && !visibleMembers.some((member) => member.userId === selectedUserId)) {
      setSelectedUserId(null);
    }
  }, [selectedUserId, visibleMembers]);

  const selected = activeMembers.find((member) => member.userId === selectedUserId) ?? null;
  const selectedWeek = selected ? getCohortWeek(selected) : 1;
  const selectedName = selected ? displayName(selected) : "";
  const practiceDays = selected?.answers.practiceDays ?? [];
  const latestWorkoutDraftQuery = useQuery<{ cohortWeek: number | null }>({
    queryKey: [selected
      ? `/api/admin/shooting-cohort-workout-drafts/${encodeURIComponent(selected.userId)}?week=latest`
      : "/api/admin/shooting-cohort-workout-drafts/none?week=latest"],
    enabled: Boolean(selected),
    retry: false,
    refetchOnMount: "always",
  });
  const latestWorkoutDraftWeek = latestWorkoutDraftQuery.data?.cohortWeek ?? null;

  if (adminQuery.isLoading) {
    return <div className="space-y-2" aria-label="Loading cohort profiles">{[0, 1, 2].map((index) => <div key={index} className="h-16 animate-pulse rounded-xl border border-white/[0.08] bg-white/[0.03]" />)}</div>;
  }
  if (adminQuery.isError || !adminQuery.data) {
    return <div className="rounded-2xl border border-rose-300/20 bg-rose-300/[0.04] p-6 text-center"><p className="text-sm font-semibold text-rose-200">Cohort profiles could not load.</p><Button variant="ghost" onClick={() => void adminQuery.refetch()} className="mt-1 text-rose-200">Retry</Button></div>;
  }

  return (
    <div className="space-y-3" data-testid="admin-shooting-cohort-profiles">
      <header className="flex min-h-9 items-center justify-end gap-2">
        {searchOpen && (
          <label className="relative block w-full max-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-600" />
            <Input autoFocus value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search cohort players" className="h-8 border-white/[0.08] bg-black/30 pl-9 text-xs text-white" />
          </label>
        )}
        <button
          type="button"
          aria-label={searchOpen ? "Close player search" : "Search players"}
          aria-expanded={searchOpen}
          onClick={() => {
            if (searchOpen) setSearch("");
            setSearchOpen((open) => !open);
          }}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-[#11110f] text-zinc-300 transition hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
        >
          <Search className="h-3.5 w-3.5" />
        </button>
      </header>
      <div className="space-y-2" data-testid="cohort-profile-list">
        {visibleMembers.map((member) => (
          <button
            key={member.id}
            type="button"
            onClick={() => setSelectedUserId(member.userId)}
            aria-haspopup="dialog"
            aria-label={`Open ${displayName(member)} profile`}
            className="flex w-full items-center gap-3 rounded-xl border border-white/[0.08] bg-[#11110f] px-3.5 py-3 text-left transition hover:border-white/20 hover:bg-white/[0.025] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
          >
            {member.profilePhotoUrl
              ? <img src={member.profilePhotoUrl} alt="" className="h-10 w-10 shrink-0 rounded-full border border-white/10 object-cover" />
              : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-400"><UserRound className="h-4 w-4" /></span>}
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white">{displayName(member)}</span>
            <ChevronRight className="h-4 w-4 shrink-0 text-zinc-600" />
          </button>
        ))}
      </div>

      <Dialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) { setSelectedUserId(null); setProgressOpen(false); setSendClipOpen(false); setPlayerClipsOpen(false); setAssignmentsOpen(false); setGoalsOpen(false); } }}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-3xl overflow-y-auto border border-[#303030] bg-[#080808] p-4 text-white shadow-[0_24px_80px_rgba(0,0,0,.7)] sm:p-6">
          {selected && (
            <>
              <DialogHeader className="sr-only">
                <DialogTitle>{selectedName}</DialogTitle>
                <DialogDescription>Player summary and three coaching actions.</DialogDescription>
              </DialogHeader>
              <div className="min-w-0 space-y-4">
                <section className="border-b-2 border-[#292929] pb-4">
                  <div className="flex min-w-0 items-center gap-3">
                    {selected.profilePhotoUrl
                      ? <img src={selected.profilePhotoUrl} alt="" className="h-12 w-12 shrink-0 rounded-full border border-[#353535] object-cover" />
                      : <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#171717] text-zinc-300"><UserRound className="h-5 w-5" /></span>}
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[8px] font-bold uppercase tracking-[0.16em] text-orange-400">Week {selectedWeek} of 8 <span className="mx-1 text-zinc-700">·</span> Active member</p>
                      <h3 className="mt-0.5 truncate font-heading text-3xl leading-none text-white">{selectedName}</h3>
                      <p className="mt-1 truncate text-[10px] text-zinc-400">{selected.email || "No email on file"} <span className="mx-1 text-zinc-700">·</span> Joined {formatDate(selected.acceptedAt || selected.appliedAt)}</p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-[#252525] pt-3 sm:grid-cols-4">
                    <div className="min-w-0"><p className="font-mono text-[8px] font-bold uppercase tracking-wide text-zinc-500">Player</p><p className="mt-1 truncate text-[11px] text-white">{selected.answers.age ?? "—"}{selected.answers.gradeLevel ? ` · ${selected.answers.gradeLevel}` : ""}</p></div>
                    <div className="min-w-0"><p className="font-mono text-[8px] font-bold uppercase tracking-wide text-zinc-500">Position</p><p className="mt-1 truncate text-[11px] text-white">{selected.answers.positions?.join(", ") || "—"}</p></div>
                    <div className="min-w-0"><p className="font-mono text-[8px] font-bold uppercase tracking-wide text-zinc-500">Team / role</p><p className="mt-1 truncate text-[11px] text-white">{selected.answers.teams?.map((team) => `${team.name} · ${team.role}`).join(", ") || "—"}</p></div>
                    <div className="min-w-0"><p className="font-mono text-[8px] font-bold uppercase tracking-wide text-zinc-500">Next session</p><p className="mt-1 truncate text-[11px] text-white">{selected.answers.nextTrainingAt ? formatDateTime(selected.answers.nextTrainingAt) : "Not set"}</p></div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5 border-t border-[#252525] pt-3">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0 text-orange-400" />
                    <span className="font-mono text-[8px] font-bold uppercase tracking-wide text-zinc-500">Practice days</span>
                    {practiceDays.length ? practiceDays.map((day) => (
                      <span key={day} className="bg-[#191919] px-1.5 py-0.5 text-[9px] font-semibold text-zinc-200">{day.slice(0, 3)}</span>
                    )) : <span className="text-[10px] text-zinc-500">No saved days</span>}
                    <span className="ml-auto text-[9px] text-zinc-400">
                      {selected.answers.sessionMinutes ? `${selected.answers.sessionMinutes} min / session` : ""}
                      {selected.answers.trainingFrequency ? ` · ${selected.answers.trainingFrequency}× / ${selected.answers.trainingFrequencyUnit}` : ""}
                      {selected.answers.weeklyShots != null ? ` · ${selected.answers.weeklyShots.toLocaleString()} shots / week` : ""}
                      {selected.answers.hoopAccess ? ` · ${selected.answers.hoopAccess} hoop access` : ""}
                    </span>
                  </div>
                </section>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="group" aria-label="Player coaching actions">
                  <Button type="button" variant="outline" onClick={() => setProgressOpen(true)} className={`h-[58px] justify-start border-[#303030] bg-[#111] px-3 text-left text-[10px] font-semibold text-white ${blueActionHighlight}`} data-testid="button-cohort-player-progress">
                    <LineChart className="mr-2 h-4 w-4 shrink-0 text-sky-300" />
                    <span className="min-w-0 flex-1 text-left">Player progress chart</span>
                    <ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0 text-zinc-500 transition-colors group-hover:text-sky-300" />
                  </Button>
                  <Button
                      type="button"
                      variant="outline"
                      disabled={latestWorkoutDraftQuery.isLoading}
                      onClick={() => {
                        const week = latestWorkoutDraftWeek ?? selectedWeek;
                        setLocation(`/drills?build=1&cohortAssign=1&cohortPlayerId=${encodeURIComponent(selected.userId)}&cohortWeek=${week}`);
                      }}
                      className={`h-[58px] w-full justify-start border-[#303030] bg-[#111] px-3 text-left text-[10px] font-semibold text-white ${whiteActionHighlight}`}
                      data-testid={latestWorkoutDraftWeek ? "button-cohort-resume-workout" : "button-cohort-build-workout"}
                    >
                      <Dumbbell className="mr-2 h-4 w-4 shrink-0 text-white" />
                      <span className="min-w-0 flex-1 text-left">{latestWorkoutDraftWeek ? `Resume Week ${latestWorkoutDraftWeek}` : "Assign workout"}</span>
                      <ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0 text-zinc-500 transition-colors group-hover:text-white" />
                  </Button>
                  {latestWorkoutDraftWeek !== null && latestWorkoutDraftWeek !== selectedWeek && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setLocation(`/drills?build=1&cohortAssign=1&cohortPlayerId=${encodeURIComponent(selected.userId)}&cohortWeek=${selectedWeek}`)}
                      className="h-8 text-[9px] text-zinc-400 hover:text-white sm:col-span-2"
                      data-testid="button-cohort-build-current-week"
                    >
                      Build Week {selectedWeek} instead
                    </Button>
                  )}
                  <Button type="button" variant="outline" onClick={() => setSendClipOpen(true)} className={`h-[58px] justify-start border-[#303030] bg-[#111] px-3 text-left text-[10px] font-semibold text-white ${whiteActionHighlight}`} data-testid="button-cohort-send-film-review">
                    <Film className="mr-2 h-4 w-4 shrink-0 text-white" />
                    <span className="min-w-0 flex-1 text-left">Send film review clip</span>
                    <ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0 text-zinc-500 transition-colors group-hover:text-white" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setPlayerClipsOpen(true);
                      acknowledgeClips.mutate(selected.id, {
                        onError: (error) => toast({
                          title: "Could not mark clips as seen",
                          description: error.message,
                          variant: "destructive",
                        }),
                      });
                    }}
                    disabled={acknowledgeClips.isPending}
                    className={`h-[58px] justify-start border-[#303030] bg-[#111] px-3 text-left text-[10px] font-semibold text-white ${blueActionHighlight}`}
                    data-testid="button-cohort-player-clips"
                  >
                    <Video className="mr-2 h-4 w-4 shrink-0 text-sky-300" />
                    <span className="min-w-0 flex-1 text-left">Player clips</span>
                    <ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0 text-zinc-500 transition-colors group-hover:text-sky-300" />
                  </Button>
                </div>

                <section className="grid grid-cols-1 gap-2 border-t border-[#292929] pt-4 sm:grid-cols-2" aria-label="Player workspace">
                  <Button type="button" variant="outline" onClick={() => setAssignmentsOpen(true)} className={`h-[58px] justify-start border-[#303030] bg-[#0d0d0d] px-3 text-left text-[10px] font-semibold text-white ${whiteActionHighlight}`} data-testid="button-cohort-assigned-workouts">
                    <Dumbbell className="mr-2 h-4 w-4 shrink-0 text-white" />
                    <span className="min-w-0 flex-1 text-left">Sent & assigned workouts</span>
                    <ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0 text-zinc-500 transition-colors group-hover:text-white" />
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setGoalsOpen(true)} className={`h-[58px] justify-start border-[#303030] bg-[#0d0d0d] px-3 text-left text-[10px] font-semibold text-white ${blueActionHighlight}`} data-testid="button-cohort-player-goals">
                    <UserRound className="mr-2 h-4 w-4 shrink-0 text-sky-300" />
                    <span className="min-w-0 flex-1 text-left">Player goals & routines</span>
                    <ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0 text-zinc-500 transition-colors group-hover:text-sky-300" />
                  </Button>
                </section>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={assignmentsOpen && Boolean(selected)} onOpenChange={setAssignmentsOpen}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-xl overflow-y-auto border border-[#303030] bg-[#080808] p-4 text-white shadow-[0_24px_80px_rgba(0,0,0,.7)] sm:p-6">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl uppercase tracking-wide">Sent & assigned workouts</DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">{selected ? `Workout schedule for ${selectedName}.` : "Player workout schedule."}</DialogDescription>
          </DialogHeader>
          {selected && (
            <MemberWorkouts
              application={selected}
              assignments={assignments}
              requests={requests}
              onEdit={(assignmentId, week) => {
                const params = new URLSearchParams({
                  build: "1",
                  cohortEditAssignmentId: assignmentId,
                  cohortPlayerId: selected.userId,
                });
                if (week != null) params.set("cohortWeek", String(week));
                setLocation(`/drills?${params.toString()}`);
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={goalsOpen && Boolean(selected)} onOpenChange={setGoalsOpen}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-xl overflow-y-auto border border-[#303030] bg-[#080808] p-4 text-white shadow-[0_24px_80px_rgba(0,0,0,.7)] sm:p-6">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl uppercase tracking-wide">Player goals & routines</DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">{selected ? `Training profile for ${selectedName}.` : "Player training profile."}</DialogDescription>
          </DialogHeader>
          {selected && (
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
              <div className="sm:col-span-2"><p className="font-mono text-[8px] font-bold uppercase tracking-[.14em] text-zinc-500">Goals</p><p className="mt-1 text-[11px] text-white">{(selected.answers.basketballGoals ?? []).map((goal) => goal === "other" ? selected.answers.otherBasketballGoal || basketballGoalLabels.other : basketballGoalLabels[goal] ?? goal).join(", ") || "Not provided"}</p></div>
              <div className="sm:col-span-2"><p className="font-mono text-[8px] font-bold uppercase tracking-[.14em] text-zinc-500">Location / coaching</p><p className="mt-1 text-[11px] text-white">{selected.answers.livesInGeorgia == null ? "Not provided" : selected.answers.livesInGeorgia ? `${selected.answers.georgiaCity || "Georgia"}${selected.answers.wantsInPersonTraining == null ? "" : selected.answers.wantsInPersonTraining ? " · in-person interest" : " · no in-person training"}` : `Outside Georgia${selected.answers.wantsVideoOrPhoneCall == null ? "" : selected.answers.wantsVideoOrPhoneCall ? " · open to a call" : " · no call requested"}`}</p></div>
              <div><p className="font-mono text-[8px] font-bold uppercase tracking-[.14em] text-zinc-500">Current 3-point</p><p className="mt-1 text-[11px] text-white">{selected.answers.currentThreePointPercent == null ? "Not provided" : `${selected.answers.currentThreePointPercent}%${selected.answers.currentThreePointContext ? ` · ${selected.answers.currentThreePointContext}` : ""}`}</p></div>
              <div><p className="font-mono text-[8px] font-bold uppercase tracking-[.14em] text-zinc-500">3-point goal</p><p className="mt-1 text-[11px] text-white">{selected.answers.goalThreePointPercent == null ? "Not set" : `${selected.answers.goalThreePointPercent}%${selected.answers.goalThreePointContext ? ` · ${selected.answers.goalThreePointContext}` : ""}`}</p></div>
              <div><p className="font-mono text-[8px] font-bold uppercase tracking-[.14em] text-zinc-500">Current free throw</p><p className="mt-1 text-[11px] text-white">{selected.answers.currentFreeThrowPercent == null ? "Not provided" : `${selected.answers.currentFreeThrowPercent}%${selected.answers.currentFreeThrowContext ? ` · ${selected.answers.currentFreeThrowContext}` : ""}`}</p></div>
              <div><p className="font-mono text-[8px] font-bold uppercase tracking-[.14em] text-zinc-500">Free-throw goal</p><p className="mt-1 text-[11px] text-white">{selected.answers.goalFreeThrowPercent == null ? "Not set" : `${selected.answers.goalFreeThrowPercent}%${selected.answers.goalFreeThrowContext ? ` · ${selected.answers.goalFreeThrowContext}` : ""}`}</p></div>
              <div><p className="font-mono text-[8px] font-bold uppercase tracking-[.14em] text-zinc-500">Previous confidence</p><p className="mt-1 text-[11px] text-white">{selected.answers.confidence == null ? "Not provided" : `${selected.answers.confidence}/5`}</p></div>
              {selected.answers.focusAreas?.length ? <div className="sm:col-span-2"><p className="font-mono text-[8px] font-bold uppercase tracking-[.14em] text-zinc-500">Previous focus areas</p><p className="mt-1 text-[11px] text-white">{selected.answers.focusAreas.map((focus) => SHOOTING_COHORT_FOCUS_LABELS[focus]).join(", ")}</p></div> : null}
              {(selected.answers.shootingFocus || selected.answers.goal) && <div className="sm:col-span-2"><p className="font-mono text-[8px] font-bold uppercase tracking-[.14em] text-zinc-500">Shooting focus</p><p className="mt-1 whitespace-pre-wrap text-[11px] leading-5 text-zinc-200">{selected.answers.shootingFocus || selected.answers.goal}</p></div>}
              {selected.answers.currentRoutine && <div className="sm:col-span-2"><p className="font-mono text-[8px] font-bold uppercase tracking-[.14em] text-zinc-500">Current routine</p><p className="mt-1 whitespace-pre-wrap text-[11px] leading-5 text-zinc-200">{selected.answers.currentRoutine}</p></div>}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={playerClipsOpen && Boolean(selected)} onOpenChange={setPlayerClipsOpen}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-4xl overflow-y-auto border border-[#303030] bg-[#080808] p-4 text-white sm:p-6">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl uppercase tracking-wide">Player clips</DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              {selected ? `Private clips submitted by ${selectedName}.` : "Private clips submitted by this player."}
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <AdminShootingCohortFilmReview
              playerId={selected.userId}
              applicationId={selected.id}
              enabled={playerClipsOpen}
              compact
            />
          )}
        </DialogContent>
      </Dialog>

      <AdminShootingCohortProgressDialog open={progressOpen} onOpenChange={setProgressOpen} player={selected} />
      <AdminShootingCohortSendClipDialog open={sendClipOpen} onOpenChange={setSendClipOpen} player={selected} playerName={selectedName} />
    </div>
  );
}
