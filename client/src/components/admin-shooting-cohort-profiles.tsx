import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Dumbbell,
  MessageCircle,
  Search,
  Target,
  UserRound,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import AdminShootingCohortFilmReview from "@/components/admin-shooting-cohort-film-review";
import { AdminCustomWorkoutRequests } from "@/components/admin-custom-workout-requests";
import {
  SHOOTING_COHORT_FOCUS_LABELS,
  type ShootingCohortProgressMetrics,
} from "@shared/shooting-cohort";
import {
  useShootingCohortAdminQuery,
  type ShootingCohortAdminApplication,
  type ShootingCohortAssessmentRecord,
} from "@/lib/shooting-cohort-api";

type AdminWorkoutAssignment = {
  id: string;
  playerId: string;
  workoutId: string;
  cohortWeek?: number | null;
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
  assignment?: { cohortWeek?: number | null; status?: string } | null;
  workout?: {
    workout?: { name?: string | null; estimatedDuration?: number | null };
    drills?: Array<{ drillId: string }>;
  } | null;
  createdAt: string;
};

const metricRows: Array<{ key: keyof ShootingCohortProgressMetrics; label: string; suffix: string; color: string }> = [
  { key: "catchAndShoot", label: "Catch & Shoot 3s", suffix: "%", color: "#ffd84d" },
  { key: "onTheMove", label: "On the Move", suffix: "%", color: "#ff5364" },
  { key: "freeThrows", label: "Fatigue Free Throws", suffix: "%", color: "#70f06a" },
  { key: "confidence", label: "Confidence", suffix: "/10", color: "#63c9f2" },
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
  const accepted = new Date(application.acceptedAt || application.appliedAt);
  if (Number.isNaN(accepted.getTime())) return 1;
  return Math.min(8, Math.floor(Math.max(0, Date.now() - accepted.getTime()) / (7 * 86_400_000)) + 1);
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

function MetricProgress({ application }: { application: ShootingCohortAdminApplication }) {
  const assessments = orderedAssessments(application.assessments);
  const baseline = assessments.find((record) => record.type === "baseline") ?? assessments[0];
  const current = assessments[assessments.length - 1];

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#121210] p-4 sm:p-5" aria-label="Shooting progress milestones">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-orange-200">Player progress</p>
          <h3 className="mt-1 font-heading text-xl font-bold text-white">Progress milestones</h3>
        </div>
        <Target className="h-5 w-5 text-orange-300" />
      </div>
      {assessments.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white/[0.1] px-3 py-5 text-center text-xs text-zinc-500">No cohort progress check-ins have been submitted.</p>
      ) : (
        <div className="divide-y divide-white/[0.07]">
          {metricRows.map(({ key, label, suffix, color }) => {
            const first = metricValue(baseline?.cohortMetrics, key);
            const latest = metricValue(current?.cohortMetrics, key);
            const goal = key === "catchAndShoot" ? 40 : null;
            const normalized = key === "confidence" ? (latest ?? 0) * 10 : latest ?? 0;
            return (
              <div key={key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-2 first:pt-0 last:pb-0">
                <span className="truncate text-xs font-semibold text-zinc-200">{label}</span>
                <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums text-white">
                  {first === null ? "—" : `${first}${suffix}`} <span className="text-zinc-500">→</span> {latest === null ? "—" : `${latest}${suffix}`}
                  {goal !== null && <span className="text-zinc-500"> · {goal}% game goal</span>}
                </span>
                <div className="col-span-2 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label={`${label} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={normalized}>
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, normalized)}%`, backgroundColor: color }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
      {assessments.length > 1 && (
        <div className="mt-4 border-t border-white/[0.07] pt-3">
          <p className="mb-2 font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-zinc-500">Check-in history</p>
          <div className="space-y-1.5">
            {assessments.slice(-5).reverse().map((record) => {
              const metrics = record.cohortMetrics;
              return (
                <div key={record.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[9px]">
                  <span className="w-11 shrink-0 font-mono text-orange-200">{record.weekNumber ? `Week ${record.weekNumber}` : record.type === "baseline" ? "Baseline" : "Check-in"}</span>
                  <span className="text-zinc-500">{formatDate(record.createdAt)}</span>
                  {metrics && <span className="text-zinc-300">C&S {percent(metrics.catchAndShoot) ?? "—"}% · Move {percent(metrics.onTheMove) ?? "—"}% · FT {percent(metrics.freeThrows) ?? "—"}% · Conf {metrics.confidence == null ? "Quiz pending" : `${metrics.confidence}/10`}</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}
      <p className="mt-3 text-[9px] text-zinc-600">
        Baseline {baseline ? formatDate(baseline.createdAt) : "not recorded"} · Latest {current ? formatDate(current.createdAt) : "not recorded"}
      </p>
    </section>
  );
}

function ProfileField({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-white/[0.07] bg-black/20 p-3">
      <p className="font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-zinc-500">{label}</p>
      <p className="mt-1 break-words text-xs leading-5 text-zinc-200">{value || "—"}</p>
    </div>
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
        name: item.workout?.workout?.name || "Requested workout",
        duration: item.workout?.workout?.estimatedDuration,
        drillCount: item.workout?.drills?.length ?? 0,
      })),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#121210] p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-orange-200">Assigned training</p>
          <h3 className="mt-1 font-heading text-xl font-bold text-white">Workouts</h3>
        </div>
        <span className="rounded-full border border-white/[0.08] px-2.5 py-1 font-mono text-[9px] text-zinc-400">{items.length}</span>
      </div>
      {items.length ? (
        <div className="space-y-2">
          {items.slice(0, 6).map((item) => (
            <div key={item.id} className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-black/20 px-3 py-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-400/[0.08] text-orange-200"><Dumbbell className="h-4 w-4" /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-white">{item.name}</p>
                <p className="mt-0.5 text-[9px] text-zinc-500">
                  {item.week ? `Week ${item.week}` : "Unscheduled"} · {item.drillCount} drills{item.duration ? ` · ${item.duration} min` : ""}
                </p>
              </div>
              <span className="shrink-0 text-[9px] capitalize text-zinc-500">{item.status.replace(/_/g, " ")}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-white/[0.1] px-3 py-5 text-center text-xs text-zinc-500">No workouts assigned yet. Build this player’s first session from their profile.</p>
      )}
    </section>
  );
}

export default function AdminShootingCohortProfiles() {
  const [, navigate] = useLocation();
  const adminQuery = useShootingCohortAdminQuery();
  const [search, setSearch] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [builderPlayerId, setBuilderPlayerId] = useState<string | null>(null);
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
    if (!visibleMembers.some((member) => member.userId === selectedUserId)) {
      setSelectedUserId(visibleMembers[0]?.userId ?? null);
    }
  }, [selectedUserId, visibleMembers]);

  const selected = activeMembers.find((member) => member.userId === selectedUserId) ?? null;
  const selectedWeek = selected ? getCohortWeek(selected) : 1;
  const selectedName = selected ? displayName(selected) : "";
  const builderMember = activeMembers.find((member) => member.userId === builderPlayerId) ?? null;

  if (adminQuery.isLoading) {
    return <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]" aria-label="Loading cohort profiles"><div className="h-80 animate-pulse rounded-2xl border border-white/[0.08] bg-white/[0.03]" /><div className="h-[34rem] animate-pulse rounded-2xl border border-white/[0.08] bg-white/[0.03]" /></div>;
  }
  if (adminQuery.isError || !adminQuery.data) {
    return <div className="rounded-2xl border border-rose-300/20 bg-rose-300/[0.04] p-6 text-center"><p className="text-sm font-semibold text-rose-200">Cohort profiles could not load.</p><Button variant="ghost" onClick={() => void adminQuery.refetch()} className="mt-1 text-rose-200">Retry</Button></div>;
  }

  return (
    <div className="space-y-5" data-testid="admin-shooting-cohort-profiles">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-orange-200">Active cohort members</p>
          <h2 className="mt-1 font-heading text-2xl font-bold text-white">Player Profiles</h2>
          <p className="mt-1 text-xs text-zinc-500">Review progress, assigned sessions, private film, and direct coaching for each player.</p>
        </div>
        <span className="rounded-full border border-white/[0.08] px-3 py-1.5 font-mono text-[9px] text-zinc-400">{activeMembers.length} active</span>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#11110f]">
          <div className="border-b border-white/[0.07] p-3">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-600" />
              <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a player" aria-label="Search active cohort players" className="h-9 border-white/[0.08] bg-black/30 pl-9 text-xs text-white placeholder:text-zinc-600" />
            </label>
          </div>
          <div className="max-h-[420px] overflow-y-auto p-2">
            {visibleMembers.length ? visibleMembers.map((member) => (
              <button key={member.id} type="button" onClick={() => setSelectedUserId(member.userId)} aria-current={selectedUserId === member.userId ? "true" : undefined} className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition ${selectedUserId === member.userId ? "bg-orange-400/[0.09] ring-1 ring-orange-300/25" : "hover:bg-white/[0.04]"}`}>
                {member.profilePhotoUrl
                  ? <img src={member.profilePhotoUrl} alt="" className="h-10 w-10 shrink-0 rounded-full border border-white/10 object-cover" />
                  : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-orange-300/20 bg-orange-300/[0.08] text-orange-100"><UserRound className="h-4 w-4" /></span>}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-white">{displayName(member)}</span>
                  <span className="mt-0.5 block truncate text-[9px] text-zinc-500">Week {getCohortWeek(member)} · {member.answers.trainingFrequency ? `${member.answers.trainingFrequency} per ${member.answers.trainingFrequencyUnit}` : `${member.answers.practiceDays.length} training days`}</span>
                </span>
                <ChevronRight className={`h-4 w-4 shrink-0 ${selectedUserId === member.userId ? "text-orange-300" : "text-zinc-700"}`} />
              </button>
            )) : (
              <div className="px-4 py-10 text-center">
                <UserRound className="mx-auto h-6 w-6 text-zinc-700" />
                <p className="mt-2 text-xs text-zinc-500">{activeMembers.length ? "No players match that search." : "Accepted players will appear here."}</p>
              </div>
            )}
          </div>
        </aside>

        {selected ? (
          <div className="min-w-0 space-y-4">
            <section className="rounded-2xl border border-white/[0.08] bg-[#141311] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  {selected.profilePhotoUrl
                    ? <img src={selected.profilePhotoUrl} alt="" className="h-14 w-14 shrink-0 rounded-full border border-orange-300/25 object-cover" />
                    : <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-orange-300/25 bg-orange-300/[0.08] text-orange-100"><UserRound className="h-6 w-6" /></span>}
                  <div className="min-w-0">
                    <p className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-orange-200">Week {selectedWeek} of 8 · Active member</p>
                    <h3 className="mt-1 truncate font-heading text-2xl font-bold text-white">{selectedName}</h3>
                    <p className="mt-0.5 truncate text-xs text-zinc-500">{selected.email || "No email on file"} · Joined {formatDate(selected.acceptedAt || selected.appliedAt)}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" onClick={() => setBuilderPlayerId(selected.userId)} className="h-9 bg-orange-500 px-3 text-xs font-bold text-black hover:bg-orange-400" data-testid="button-cohort-build-workout">
                    <Dumbbell className="mr-1.5 h-4 w-4" />Build workout
                  </Button>
                  <Button type="button" variant="outline" onClick={() => navigate(`/admin/support-messages?playerId=${encodeURIComponent(selected.userId)}&from=cohort-profile`)} className="h-9 border-white/10 bg-transparent px-3 text-xs text-zinc-200 hover:border-orange-300/40 hover:text-white" data-testid="button-cohort-message-player">
                    <MessageCircle className="mr-1.5 h-4 w-4 text-orange-300" />Private messages
                  </Button>
                </div>
              </div>
              <div className="mt-4 grid gap-2 border-t border-white/[0.07] pt-4 sm:grid-cols-3">
                <ProfileField label="Age / grade" value={`${selected.answers.age ?? "—"}${selected.answers.gradeLevel ? ` · ${selected.answers.gradeLevel}` : ""}`} />
                <ProfileField label="Position" value={(selected.answers.positions ?? []).join(", ")} />
                <ProfileField label="Teams and roles" value={(selected.answers.teams ?? []).map((team) => `${team.name} — ${team.role}`).join(", ")} />
                <ProfileField label="Training schedule" value={`${selected.answers.practiceDays.join(", ")} · ${selected.answers.sessionMinutes} min`} />
                <ProfileField label="Training frequency" value={selected.answers.trainingFrequency ? `${selected.answers.trainingFrequency} per ${selected.answers.trainingFrequencyUnit}` : "Not provided"} />
                <ProfileField label="Next planned training" value={selected.answers.nextTrainingAt ? formatDateTime(selected.answers.nextTrainingAt) : "Not provided"} />
                <ProfileField label="Hoop access" value={selected.answers.hoopAccess} />
                <ProfileField label="Weekly shot volume" value={`${(selected.answers.weeklyShots ?? 0).toLocaleString()} shots`} />
              </div>
            </section>

            <div className="grid items-start gap-4 xl:grid-cols-2">
              <MetricProgress application={selected} />
              <MemberWorkouts application={selected} assignments={assignments} requests={requests} />
            </div>

            <section className="rounded-2xl border border-white/[0.08] bg-[#121210] p-4 sm:p-5">
              <div className="mb-3 flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-orange-300" />
                <h3 className="font-heading text-xl font-bold text-white">Player training profile</h3>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                <ProfileField label="Georgia" value={selected.answers.livesInGeorgia == null ? "Not provided" : selected.answers.livesInGeorgia ? `${selected.answers.georgiaCity || "Georgia"}${selected.answers.wantsInPersonTraining == null ? "" : selected.answers.wantsInPersonTraining ? " · Interested in in-person training" : " · No in-person training"}` : selected.answers.wantsVideoOrPhoneCall == null ? "Outside Georgia" : `Outside Georgia · ${selected.answers.wantsVideoOrPhoneCall ? "open to a video or phone call" : "no call requested"}`} />
                <ProfileField label="Current 3-point" value={selected.answers.currentThreePointPercent == null ? "Not provided" : `${selected.answers.currentThreePointPercent}%${selected.answers.currentThreePointContext ? ` · ${selected.answers.currentThreePointContext}` : ""}`} />
                <ProfileField label="3-point goal" value={selected.answers.goalThreePointPercent == null ? "Not set" : `${selected.answers.goalThreePointPercent}%${selected.answers.goalThreePointContext ? ` · ${selected.answers.goalThreePointContext}` : ""}`} />
                <ProfileField label="Current free throw" value={selected.answers.currentFreeThrowPercent == null ? "Not provided" : `${selected.answers.currentFreeThrowPercent}%${selected.answers.currentFreeThrowContext ? ` · ${selected.answers.currentFreeThrowContext}` : ""}`} />
                <ProfileField label="Free-throw goal" value={selected.answers.goalFreeThrowPercent == null ? "Not set" : `${selected.answers.goalFreeThrowPercent}%${selected.answers.goalFreeThrowContext ? ` · ${selected.answers.goalFreeThrowContext}` : ""}`} />
                <ProfileField label="Basketball goals" value={(selected.answers.basketballGoals ?? []).map((goal) => goal === "other" ? selected.answers.otherBasketballGoal || basketballGoalLabels.other : basketballGoalLabels[goal] ?? goal).join(", ")} />
                {selected.answers.focusAreas?.length ? <ProfileField label="Previous focus areas" value={selected.answers.focusAreas.map((focus) => SHOOTING_COHORT_FOCUS_LABELS[focus]).join(", ")} /> : null}
                {selected.answers.confidence != null ? <ProfileField label="Previous confidence rating" value={`${selected.answers.confidence}/5`} /> : null}
                {selected.answers.currentRoutine ? <ProfileField label="Previous routine" value={selected.answers.currentRoutine} /> : null}
                <div className="rounded-xl border border-orange-300/15 bg-orange-300/[0.04] p-3 sm:col-span-2 xl:col-span-3">
                  <p className="font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-orange-200/70">Shooting focus</p>
                  <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-zinc-200">{selected.answers.shootingFocus || selected.answers.goal || "Not provided"}</p>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2 border-t border-white/[0.07] pt-3 text-[10px] text-zinc-500">
                <Clock3 className="h-3.5 w-3.5 text-orange-300" />
                Baseline and retest records are retained in date order; current position is calculated from the accepted date.
                <CheckCircle2 className="ml-auto h-4 w-4 shrink-0 text-emerald-300" />
              </div>
            </section>

            <AdminShootingCohortFilmReview playerId={selected.userId} compact />
          </div>
        ) : (
          <div className="flex min-h-72 items-center justify-center rounded-2xl border border-dashed border-white/[0.1] bg-[#11110f] p-6 text-center text-sm text-zinc-500">Select a player profile to review their cohort progress and coaching tools.</div>
        )}
      </div>

      {builderMember && (
        <AdminCustomWorkoutRequests
          key={builderMember.userId}
          profilePlayerId={builderMember.userId}
          profilePlayerName={displayName(builderMember)}
          initialCohortWeek={getCohortWeek(builderMember)}
          onExitProfileBuilder={() => setBuilderPlayerId(null)}
        />
      )}
    </div>
  );
}
