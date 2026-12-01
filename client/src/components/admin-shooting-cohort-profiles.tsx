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
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import AdminShootingCohortFilmReview from "@/components/admin-shooting-cohort-film-review";
import {
  AdminShootingCohortProgressDialog,
  AdminShootingCohortSendClipDialog,
} from "@/components/admin-shooting-cohort-player-actions";
import { SHOOTING_COHORT_FOCUS_LABELS, type ShootingCohortProgressMetrics } from "@shared/shooting-cohort";
import {
  useAcknowledgeShootingCohortPlayerClips,
  useShootingCohortAdminQuery,
  type ShootingCohortAdminApplication,
  type ShootingCohortAssessmentRecord,
} from "@/lib/shooting-cohort-api";

type AdminWorkoutAssignment = {
  id: string;
  playerId: string;
  workoutId: string;
  cohortWeek?: number | null;
  cohortDay?: string | null;
  status: string;
  createdAt: string;
  workout?: {
    workout?: { name?: string | null; estimatedDuration?: number | null };
    drills?: Array<{ drillId: string }>;
  } | null;
};

type AdminWorkoutRequest = {
  id: string;
  player?: { id?: string } | null;
  assignment?: { cohortWeek?: number | null; cohortDay?: string | null; status?: string } | null;
  workout?: {
    workout?: { name?: string | null; estimatedDuration?: number | null };
    drills?: Array<{ drillId: string }>;
  } | null;
  createdAt: string;
};

const metricRows: Array<{ key: keyof ShootingCohortProgressMetrics; label: string; suffix: string; color: string }> = [
  { key: "catchAndShoot", label: "Catch & Shoot 3s", suffix: "%", color: "#ffd84d" },
  { key: "onTheMove", label: "On-the-Move 3s", suffix: "%", color: "#ff5364" },
  { key: "freeThrows", label: "Free Throws", suffix: "%", color: "#70f06a" },
];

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

function percent(metric: { made: number; attempts: number } | undefined) {
  return metric && metric.attempts > 0 ? Math.round((metric.made / metric.attempts) * 100) : null;
}

function metricValue(metrics: ShootingCohortProgressMetrics | null | undefined, key: keyof ShootingCohortProgressMetrics) {
  if (!metrics) return null;
  return key === "confidence" ? metrics.confidence ?? null : percent(metrics[key]);
}

function orderedAssessments(records: ShootingCohortAssessmentRecord[]) {
  return records
    .filter((record) => record.cohortMetrics)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function formatDateTime(date: string) {
  return new Date(date).toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

function PlayerProgressSnapshot({
  application,
  confidenceScore,
  confidenceDate,
  confidenceLoading,
  confidenceError,
}: {
  application: ShootingCohortAdminApplication;
  confidenceScore?: number;
  confidenceDate?: string;
  confidenceLoading: boolean;
  confidenceError: boolean;
}) {
  const assessments = orderedAssessments(application.assessments);
  const current = assessments[assessments.length - 1];
  return (
    <section className="rounded-xl border border-white/[0.08] bg-black/20 px-3 py-3" aria-label="Latest shooting progress">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="font-mono text-[8px] font-semibold uppercase tracking-[0.15em] text-zinc-500">Latest shooting check-in</p>
        <span className="text-[9px] text-zinc-600">{current ? formatDate(current.createdAt) : "No check-ins"}</span>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
        {metricRows.map(({ key, label, suffix, color }) => {
          const value = metricValue(current?.cohortMetrics, key);
          return (
            <div key={key} className="min-w-0 border-l-2 pl-2" style={{ borderColor: color }}>
              <p className="truncate text-[8px] font-semibold uppercase tracking-wide text-zinc-500">{label}</p>
              <p className="mt-0.5 font-heading text-xl leading-none text-white">{value === null ? "—" : `${value}${suffix}`}</p>
            </div>
          );
        })}
        <div className="min-w-0 border-l-2 pl-2" style={{ borderColor: "#63c9f2" }}>
          <p className="truncate text-[8px] font-semibold uppercase tracking-wide text-zinc-500">Confidence test</p>
          <p className="mt-0.5 font-heading text-xl leading-none text-white">{confidenceScore == null ? "—" : `${confidenceScore}/100`}</p>
          <p className="mt-1 text-[8px] text-zinc-600">{confidenceDate ? formatDate(confidenceDate) : confidenceLoading ? "Loading" : confidenceError ? "History unavailable" : "Not taken"}</p>
        </div>
      </div>
    </section>
  );
}

function MemberWorkouts({
  application,
  assignments,
  requests,
}: {
  application: ShootingCohortAdminApplication;
  assignments: AdminWorkoutAssignment[];
  requests: AdminWorkoutRequest[];
}) {
  const items = [
    ...assignments
      .filter((item) => item.playerId === application.userId)
      .map((item) => ({
        id: item.id,
        week: item.cohortWeek,
        status: item.status,
        createdAt: item.createdAt,
        day: item.cohortDay,
        name: item.workout?.workout?.name || "Custom workout",
        duration: item.workout?.workout?.estimatedDuration,
        drillCount: item.workout?.drills?.length ?? 0,
      })),
    ...requests
      .filter((item) => item.player?.id === application.userId && item.assignment)
      .map((item) => ({
        id: item.id,
        week: item.assignment?.cohortWeek,
        status: item.assignment?.status || "assigned",
        createdAt: item.createdAt,
        day: item.assignment?.cohortDay,
        name: item.workout?.workout?.name || "Requested workout",
        duration: item.workout?.workout?.estimatedDuration,
        drillCount: item.workout?.drills?.length ?? 0,
      })),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <section className="border-t border-white/[0.08] pt-3" aria-label="Assigned workouts">
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Dumbbell className="h-3.5 w-3.5 text-orange-300" />
          <h3 className="text-xs font-semibold text-white">Assigned workouts</h3>
        </div>
        <span className="font-mono text-[9px] text-zinc-500">{items.length}</span>
      </div>
      {items.length ? (
        <div className="grid gap-x-5 gap-y-2 sm:grid-cols-2">
          {items.slice(0, 7).map((item) => (
            <div key={item.id} className="flex min-w-0 items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-400" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[10px] font-semibold text-zinc-200">{item.name}</p>
                <p className="mt-0.5 text-[9px] text-zinc-500">
                  {[item.day, item.week ? `Week ${item.week}` : null].filter(Boolean).join(" · ") || "Unscheduled"} · {item.drillCount} drills{item.duration ? ` · ${item.duration} min` : ""}
                </p>
              </div>
              <span className="shrink-0 text-[8px] capitalize text-zinc-600">{item.status.replace(/_/g, " ")}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[10px] text-zinc-500">No workouts assigned yet.</p>
      )}
    </section>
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
  const { toast } = useToast();
  const acknowledgeClips = useAcknowledgeShootingCohortPlayerClips();
  const { data: assignments = [] } = useQuery<AdminWorkoutAssignment[]>({ queryKey: ["/api/admin/custom-workout-assignments"] });
  const { data: requests = [] } = useQuery<AdminWorkoutRequest[]>({ queryKey: ["/api/admin/custom-workout-requests"] });
  const confidenceQuery = useQuery<Array<{ overallScore: number; createdAt: string }>>({
    queryKey: ["/api/admin/shooting-confidence/history", selectedUserId],
    queryFn: async () => {
      if (!selectedUserId) return [];
      const response = await apiRequest("GET", `/api/admin/shooting-confidence/history/${encodeURIComponent(selectedUserId)}`);
      return response.json() as Promise<Array<{ overallScore: number; createdAt: string }>>;
    },
    enabled: Boolean(selectedUserId),
    staleTime: 0,
  });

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

      <Dialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) { setSelectedUserId(null); setProgressOpen(false); setSendClipOpen(false); setPlayerClipsOpen(false); } }}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-3xl overflow-y-auto border border-white/10 bg-[#10100f] p-4 text-stone-100 sm:p-6">
          {selected && (
            <>
              <DialogHeader className="sr-only">
                <DialogTitle>{selectedName}</DialogTitle>
                <DialogDescription>Player summary and three coaching actions.</DialogDescription>
              </DialogHeader>
              <div className="min-w-0 space-y-4">
                <section className="border-b border-white/[0.09] pb-4">
                  <div className="flex min-w-0 items-center gap-3">
                    {selected.profilePhotoUrl
                      ? <img src={selected.profilePhotoUrl} alt="" className="h-12 w-12 shrink-0 rounded-full border border-orange-300/25 object-cover" />
                      : <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-orange-300/25 bg-orange-300/[0.08] text-orange-100"><UserRound className="h-5 w-5" /></span>}
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[8px] font-bold uppercase tracking-[0.16em] text-orange-200">Week {selectedWeek} of 8 <span className="mx-1 text-zinc-700">·</span> Active member</p>
                      <h3 className="mt-0.5 truncate font-heading text-3xl leading-none text-white">{selectedName}</h3>
                      <p className="mt-1 truncate text-[10px] text-zinc-500">{selected.email || "No email on file"} <span className="mx-1 text-zinc-700">·</span> Joined {formatDate(selected.acceptedAt || selected.appliedAt)}</p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-white/[0.07] pt-3 sm:grid-cols-4">
                    <div className="min-w-0"><p className="font-mono text-[8px] uppercase tracking-wide text-zinc-500">Player</p><p className="mt-1 truncate text-[11px] text-zinc-200">{selected.answers.age ?? "—"}{selected.answers.gradeLevel ? ` · ${selected.answers.gradeLevel}` : ""}</p></div>
                    <div className="min-w-0"><p className="font-mono text-[8px] uppercase tracking-wide text-zinc-500">Position</p><p className="mt-1 truncate text-[11px] text-zinc-200">{selected.answers.positions?.join(", ") || "—"}</p></div>
                    <div className="min-w-0"><p className="font-mono text-[8px] uppercase tracking-wide text-zinc-500">Team / role</p><p className="mt-1 truncate text-[11px] text-zinc-200">{selected.answers.teams?.map((team) => `${team.name} · ${team.role}`).join(", ") || "—"}</p></div>
                    <div className="min-w-0"><p className="font-mono text-[8px] uppercase tracking-wide text-zinc-500">Next session</p><p className="mt-1 truncate text-[11px] text-zinc-200">{selected.answers.nextTrainingAt ? formatDateTime(selected.answers.nextTrainingAt) : "Not set"}</p></div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5 border-t border-white/[0.07] pt-3">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0 text-orange-300" />
                    <span className="font-mono text-[8px] font-semibold uppercase tracking-wide text-zinc-500">Practice days</span>
                    {practiceDays.length ? practiceDays.map((day) => (
                      <span key={day} className="rounded-sm bg-white/[0.06] px-1.5 py-0.5 text-[9px] text-zinc-300">{day.slice(0, 3)}</span>
                    )) : <span className="text-[10px] text-zinc-500">No saved days</span>}
                    <span className="ml-auto text-[9px] text-zinc-500">
                      {selected.answers.sessionMinutes ? `${selected.answers.sessionMinutes} min / session` : ""}
                      {selected.answers.trainingFrequency ? ` · ${selected.answers.trainingFrequency}× / ${selected.answers.trainingFrequencyUnit}` : ""}
                      {selected.answers.weeklyShots != null ? ` · ${selected.answers.weeklyShots.toLocaleString()} shots / week` : ""}
                      {selected.answers.hoopAccess ? ` · ${selected.answers.hoopAccess} hoop access` : ""}
                    </span>
                  </div>
                </section>

                <PlayerProgressSnapshot
                  application={selected}
                  confidenceScore={confidenceQuery.data?.[0]?.overallScore}
                  confidenceDate={confidenceQuery.data?.[0]?.createdAt}
                  confidenceLoading={confidenceQuery.isLoading}
                  confidenceError={confidenceQuery.isError}
                />

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4" role="group" aria-label="Player coaching actions">
                  <Button type="button" variant="outline" onClick={() => setProgressOpen(true)} className="h-11 justify-start border-white/10 bg-white/[0.025] px-3 text-left text-[10px] font-semibold text-zinc-100 hover:border-sky-300/40 hover:bg-sky-300/[0.06]" data-testid="button-cohort-player-progress">
                    <LineChart className="mr-2 h-4 w-4 shrink-0 text-sky-300" />
                    <span>Player progress chart</span>
                    <ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0 text-zinc-600" />
                  </Button>
                  <div className="space-y-1">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={latestWorkoutDraftQuery.isLoading}
                      onClick={() => {
                        const week = latestWorkoutDraftWeek ?? selectedWeek;
                        setLocation(`/drills?build=1&cohortAssign=1&cohortPlayerId=${encodeURIComponent(selected.userId)}&cohortWeek=${week}`);
                      }}
                      className="h-11 w-full justify-start border-white/10 bg-white/[0.025] px-3 text-left text-[10px] font-semibold text-zinc-100 hover:border-orange-300/40 hover:bg-orange-300/[0.06]"
                      data-testid={latestWorkoutDraftWeek ? "button-cohort-resume-workout" : "button-cohort-build-workout"}
                    >
                      <Dumbbell className="mr-2 h-4 w-4 shrink-0 text-orange-300" />
                      <span>{latestWorkoutDraftWeek ? `Resume Week ${latestWorkoutDraftWeek}` : "Assign workout"}</span>
                      <ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0 text-zinc-600" />
                    </Button>
                    {latestWorkoutDraftWeek !== null && latestWorkoutDraftWeek !== selectedWeek && (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setLocation(`/drills?build=1&cohortAssign=1&cohortPlayerId=${encodeURIComponent(selected.userId)}&cohortWeek=${selectedWeek}`)}
                        className="h-7 w-full text-[9px] text-zinc-500 hover:text-zinc-200"
                        data-testid="button-cohort-build-current-week"
                      >
                        Build Week {selectedWeek} instead
                      </Button>
                    )}
                  </div>
                  <Button type="button" variant="outline" onClick={() => setSendClipOpen(true)} className="h-11 justify-start border-white/10 bg-white/[0.025] px-3 text-left text-[10px] font-semibold text-zinc-100 hover:border-orange-300/40 hover:bg-orange-300/[0.06]" data-testid="button-cohort-send-film-review">
                    <Film className="mr-2 h-4 w-4 shrink-0 text-orange-300" />
                    <span>Send film review clip</span>
                    <ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0 text-zinc-600" />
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
                    className="h-11 justify-start border-white/10 bg-white/[0.025] px-3 text-left text-[10px] font-semibold text-zinc-100 hover:border-sky-300/40 hover:bg-sky-300/[0.06]"
                    data-testid="button-cohort-player-clips"
                  >
                    <Video className="mr-2 h-4 w-4 shrink-0 text-sky-300" />
                    <span>Player clips</span>
                    <ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0 text-zinc-600" />
                  </Button>
                </div>

                <MemberWorkouts application={selected} assignments={assignments} requests={requests} />

                <details className="group border-t border-white/[0.08] pt-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[10px] font-semibold text-zinc-400 hover:text-white">
                    Player goals and routines
                    <ChevronRight className="h-3.5 w-3.5 transition-transform group-open:rotate-90" />
                  </summary>
                  <div className="mt-3 space-y-3">
                    <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
                      <p className="text-[10px] text-zinc-400"><span className="text-zinc-600">Goals:</span> {(selected.answers.basketballGoals ?? []).map((goal) => goal === "other" ? selected.answers.otherBasketballGoal || basketballGoalLabels.other : basketballGoalLabels[goal] ?? goal).join(", ") || "Not provided"}</p>
                      <p className="text-[10px] text-zinc-400"><span className="text-zinc-600">Location / coaching:</span> {selected.answers.livesInGeorgia == null ? "Not provided" : selected.answers.livesInGeorgia ? `${selected.answers.georgiaCity || "Georgia"}${selected.answers.wantsInPersonTraining == null ? "" : selected.answers.wantsInPersonTraining ? " · in-person interest" : " · no in-person training"}` : `Outside Georgia${selected.answers.wantsVideoOrPhoneCall == null ? "" : selected.answers.wantsVideoOrPhoneCall ? " · open to a call" : " · no call requested"}`}</p>
                      <p className="text-[10px] text-zinc-400"><span className="text-zinc-600">Current 3-point:</span> {selected.answers.currentThreePointPercent == null ? "Not provided" : `${selected.answers.currentThreePointPercent}%${selected.answers.currentThreePointContext ? ` · ${selected.answers.currentThreePointContext}` : ""}`}</p>
                      <p className="text-[10px] text-zinc-400"><span className="text-zinc-600">3-point goal:</span> {selected.answers.goalThreePointPercent == null ? "Not set" : `${selected.answers.goalThreePointPercent}%${selected.answers.goalThreePointContext ? ` · ${selected.answers.goalThreePointContext}` : ""}`}</p>
                      <p className="text-[10px] text-zinc-400"><span className="text-zinc-600">Current free throw:</span> {selected.answers.currentFreeThrowPercent == null ? "Not provided" : `${selected.answers.currentFreeThrowPercent}%${selected.answers.currentFreeThrowContext ? ` · ${selected.answers.currentFreeThrowContext}` : ""}`}</p>
                      <p className="text-[10px] text-zinc-400"><span className="text-zinc-600">Free-throw goal:</span> {selected.answers.goalFreeThrowPercent == null ? "Not set" : `${selected.answers.goalFreeThrowPercent}%${selected.answers.goalFreeThrowContext ? ` · ${selected.answers.goalFreeThrowContext}` : ""}`}</p>
                      <p className="text-[10px] text-zinc-400"><span className="text-zinc-600">Previous confidence:</span> {selected.answers.confidence == null ? "Not provided" : `${selected.answers.confidence}/5`}</p>
                      {selected.answers.focusAreas?.length ? <p className="text-[10px] text-zinc-400 sm:col-span-2"><span className="text-zinc-600">Previous focus areas:</span> {selected.answers.focusAreas.map((focus) => SHOOTING_COHORT_FOCUS_LABELS[focus]).join(", ")}</p> : null}
                      {(selected.answers.shootingFocus || selected.answers.goal) && <p className="whitespace-pre-wrap text-[10px] leading-5 text-zinc-300 sm:col-span-2"><span className="text-zinc-600">Shooting focus:</span> {selected.answers.shootingFocus || selected.answers.goal}</p>}
                      {selected.answers.currentRoutine && <p className="whitespace-pre-wrap text-[10px] leading-5 text-zinc-300 sm:col-span-2"><span className="text-zinc-600">Current routine:</span> {selected.answers.currentRoutine}</p>}
                    </div>
                  </div>
                </details>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={playerClipsOpen && Boolean(selected)} onOpenChange={setPlayerClipsOpen}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-4xl overflow-y-auto border border-white/10 bg-[#10100f] p-4 text-stone-100 sm:p-6">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl uppercase tracking-wide">Player clips</DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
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
