import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity, CalendarDays, Check, ChevronRight, CircleAlert, Clock3, Dumbbell,
  Flame, Search, Shield, ShieldCheck, Trash2, Users,
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";

type UserRow = {
  id: number | string;
  username: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  isAdmin: boolean;
  staffRole: string | null;
  subscriptionPlan: string | null;
  profilePhotoUrl: string | null;
  createdAt: string | null;
};

type Details = {
  account: {
    id: number | string;
    username: string | null;
    email: string | null;
    firstName: string | null;
    lastName: string | null;
    role: string | null;
    isAdmin: boolean;
    staffRole: string | null;
    subscriptionPlan: string | null;
    subscriptionStatus: string | null;
    subscriptionPriceInterval: string | null;
    subscriptionCurrentPeriodEnd: string | null;
    coachPUnlimited: boolean | null;
    profilePhotoUrl: string | null;
    createdAt: string | null;
  };
  player: {
    age: number | null;
    skillLevel: string | null;
    preferredWorkoutLoggingMode: string | null;
    fullProfileCompleted: boolean | null;
    gradeLevel: string | null;
    teamName: string | null;
    schoolName: string | null;
    positions: string[] | null;
    aspiration: string | null;
    focusSkill: string | null;
    level: number | null;
    xp: number | null;
    primaryReason: string | null;
    onboardingCompleted: boolean | null;
  };
  activity: {
    workoutSessions: number | null;
    trainingLogs: number | null;
    trainingMinutes: number | null;
    lastWorkoutAt: string | null;
    lastActiveAt: string | null;
    activeDays30d: number | null;
    appEvents30d: number | null;
    currentStreak: number | null;
    longestStreak: number | null;
    journalEntries: number | null;
    coachPRequests: number | null;
    activePrograms: number | null;
    completedPrograms: number | null;
  };
};

const dash = "—";
const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
const dateTimeFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
const numberFormat = new Intl.NumberFormat("en-US");

function display(value: unknown) {
  if (value === null || value === undefined || value === "") return dash;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.length ? value.join(", ") : dash;
  return String(value);
}

function humanDate(value: string | null | undefined) {
  if (!value) return dash;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? dash : dateFormat.format(date);
}

function humanDateTime(value: string | null | undefined) {
  if (!value) return dash;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? dash : dateTimeFormat.format(date);
}

function planName(plan: string | null | undefined) {
  if (!plan) return dash;
  if (plan === "pro-infinity") return "Pro Infinity";
  return plan.charAt(0).toUpperCase() + plan.slice(1);
}

function initials(username?: string | null) {
  const name = username?.trim() || "";
  return name.slice(0, 2).toUpperCase() || "—";
}

function SectionHeading({ icon: Icon, children }: { icon: typeof Users; children: string }) {
  return (
    <h3 className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-400">
      <Icon className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" /> {children}
    </h3>
  );
}

function InfoCell({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="min-w-0 border-b border-white/[0.07] px-1 py-2">
      <div className="text-[9px] font-semibold uppercase tracking-[0.12em] text-zinc-500">{label}</div>
      <div className="mt-1 break-words text-xs font-medium text-zinc-100">{display(value)}</div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="min-w-0 border-l border-white/10 pl-3 first:border-0 first:pl-0">
      <div className="font-mono text-lg font-bold leading-none text-white">{display(value)}</div>
      <div className="mt-1 text-[9px] leading-tight text-zinc-500">{label}</div>
    </div>
  );
}

export default function AdminUserManagement() {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<UserRow | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const usersQuery = useQuery<UserRow[]>({ queryKey: ["/api/admin/users"] });
  const detailsQuery = useQuery<Details>({
    queryKey: ["/api/admin/users/" + selected?.id + "/details"],
    enabled: Boolean(selected?.id),
  });
  const detail = detailsQuery.data;

  const refreshUserData = async (id: UserRow["id"]) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] }),
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users/" + id + "/details"] }),
    ]);
  };
  const adminMutation = useMutation({
    mutationFn: ({ id, isAdmin }: { id: UserRow["id"]; isAdmin: boolean }) =>
      apiRequest("PUT", `/api/admin/users/${id}/admin`, { isAdmin }),
    onSuccess: (_result, variables) => refreshUserData(variables.id),
  });
  const roleMutation = useMutation({
    mutationFn: ({ id, staffRole }: { id: UserRow["id"]; staffRole: string | null }) =>
      apiRequest("PUT", `/api/admin/users/${id}/role`, { staffRole }),
    onSuccess: (_result, variables) => refreshUserData(variables.id),
  });
  const planMutation = useMutation({
    mutationFn: ({ id, subscriptionPlan }: { id: UserRow["id"]; subscriptionPlan: string }) =>
      apiRequest("PUT", `/api/admin/users/${id}/subscription`, { subscriptionPlan }),
    onSuccess: (_result, variables) => refreshUserData(variables.id),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: UserRow["id"]) => apiRequest("DELETE", `/api/admin/users/${id}`),
    onSuccess: async (_result, id) => {
      await queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      await queryClient.removeQueries({ queryKey: ["/api/admin/users/" + id + "/details"] });
      setSelected(null);
      setDeleteConfirm(false);
    },
  });

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return (usersQuery.data ?? [])
      .filter((user) =>
        !term || [user.username, user.firstName, user.lastName, user.email]
          .some((value) => value?.toLocaleLowerCase().includes(term)),
      )
      .sort((a, b) => a.username.localeCompare(b.username));
  }, [usersQuery.data, search]);

  const account = detail?.account;
  const player = detail?.player;
  const activity = detail?.activity;
  const mutationError = adminMutation.isError || roleMutation.isError || planMutation.isError || deleteMutation.isError;

  return (
    <section className="playr1-user-management mx-auto w-full max-w-5xl space-y-4 text-zinc-100" aria-label="User management">
      <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-black/55 shadow-[0_18px_50px_rgba(0,0,0,0.24)] backdrop-blur-xl">
        <div className="flex flex-col gap-3 border-b border-white/[0.08] p-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-orange-400/25 bg-orange-400/[0.08]">
              <Users className="h-4 w-4 text-orange-400" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-bold text-white">Accounts</div>
              <div className="text-[10px] text-zinc-500">{usersQuery.isLoading ? "Loading" : `${usersQuery.data?.length ?? 0} users`}</div>
            </div>
          </div>
          <label className="relative block w-full sm:max-w-[260px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" aria-hidden="true" />
            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search users"
              aria-label="Search users"
              className="h-9 rounded-xl border-white/10 bg-white/[0.035] pl-9 text-xs text-white placeholder:text-zinc-600 focus-visible:ring-orange-400/30"
            />
          </label>
        </div>

        {usersQuery.isError ? (
          <div className="flex min-h-40 flex-col items-center justify-center px-4 text-center">
            <CircleAlert className="mb-2 h-5 w-5 text-orange-400" aria-hidden="true" />
            <Button variant="outline" size="sm" onClick={() => usersQuery.refetch()} className="border-white/10 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08]">Retry</Button>
          </div>
        ) : usersQuery.isLoading ? (
          <div className="divide-y divide-white/[0.06] p-2" aria-label="Loading users">
            {[0, 1, 2, 3, 4].map((item) => (
              <div key={item} className="flex items-center gap-3 px-2 py-3">
                <Skeleton className="h-8 w-8 rounded-full bg-white/[0.07]" />
                <Skeleton className="h-3 w-32 bg-white/[0.07]" />
                <Skeleton className="ml-auto h-5 w-16 rounded-full bg-white/[0.07]" />
              </div>
            ))}
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="flex min-h-36 flex-col items-center justify-center px-4 text-center">
            <Search className="mb-2 h-5 w-5 text-zinc-600" aria-hidden="true" />
            <p className="text-sm font-semibold text-zinc-300">{search ? "No matching users" : "No users yet"}</p>
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.055]">
            {filteredUsers.map((user) => (
              <li key={user.id}>
                <button
                  type="button"
                  onClick={() => { setSelected(user); setDeleteConfirm(false); }}
                  className="group flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-white/[0.035] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-400/60 sm:px-4"
                  data-testid={`user-row-${user.id}`}
                  aria-label={`Open ${user.username} profile`}
                >
                  <Avatar className="h-8 w-8 border border-white/10 bg-white/[0.04]">
                    {user.profilePhotoUrl && <AvatarImage src={user.profilePhotoUrl} alt="" />}
                    <AvatarFallback className="bg-white/[0.06] text-[10px] font-bold text-zinc-300">{initials(user.username)}</AvatarFallback>
                  </Avatar>
                  <span className="min-w-0 flex-1 truncate text-xs font-semibold text-zinc-100">{display(user.username)}</span>
                  <Badge variant="outline" className="border-white/10 bg-white/[0.035] px-2 py-0.5 text-[9px] font-semibold text-zinc-300">{planName(user.subscriptionPlan)}</Badge>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-zinc-600 transition-transform group-hover:translate-x-0.5 group-hover:text-zinc-300" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) { setSelected(null); setDeleteConfirm(false); } }}>
        <DialogContent className="max-h-[90dvh] max-w-[640px] gap-0 overflow-hidden rounded-2xl border-white/10 bg-[#101011]/95 p-0 text-zinc-100 shadow-2xl backdrop-blur-2xl sm:max-h-[86dvh]">
          <DialogHeader className="border-b border-white/[0.08] px-4 py-4 pr-12 sm:px-5">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10 border border-white/10 bg-white/[0.04]">
                {(account?.profilePhotoUrl || selected?.profilePhotoUrl) && <AvatarImage src={account?.profilePhotoUrl || selected?.profilePhotoUrl || ""} alt="" />}
                <AvatarFallback className="bg-white/[0.06] text-xs font-bold text-zinc-200">{initials(account?.username || selected?.username)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <DialogTitle className="truncate text-base font-bold text-white">{display(account?.username || selected?.username)}</DialogTitle>
                <p className="mt-1 truncate text-[10px] text-zinc-500">{display(account?.firstName || selected?.firstName)}{(account?.lastName || selected?.lastName) ? ` ${account?.lastName || selected?.lastName}` : ""}</p>
              </div>
              <Badge variant="outline" className="ml-auto border-white/10 bg-white/[0.035] text-[9px] text-zinc-300">{planName(account?.subscriptionPlan || selected?.subscriptionPlan)}</Badge>
            </div>
          </DialogHeader>
          <div className="max-h-[calc(90dvh-74px)] overflow-y-auto overscroll-contain px-4 py-4 sm:max-h-[calc(86dvh-74px)] sm:px-5">
            {detailsQuery.isError ? (
              <div className="flex min-h-36 flex-col items-center justify-center text-center">
                <CircleAlert className="mb-2 h-5 w-5 text-orange-400" aria-hidden="true" />
                <p className="text-sm font-semibold text-white">Profile details unavailable</p>
                <Button variant="outline" size="sm" className="mt-3 border-white/10 text-zinc-200" onClick={() => detailsQuery.refetch()}>Retry</Button>
              </div>
            ) : detailsQuery.isLoading || !detail ? (
              <div className="space-y-4" aria-label="Loading profile">
                <Skeleton className="h-20 w-full rounded-xl bg-white/[0.06]" />
                <Skeleton className="h-28 w-full rounded-xl bg-white/[0.06]" />
                <Skeleton className="h-24 w-full rounded-xl bg-white/[0.06]" />
              </div>
            ) : (
              <div className="space-y-4">
                <section>
                  <SectionHeading icon={Shield}>Account & access</SectionHeading>
                  <div className="grid grid-cols-2 gap-x-3 sm:grid-cols-3">
                    <InfoCell label="Email" value={account?.email} />
                    <InfoCell label="Joined" value={humanDate(account?.createdAt)} />
                    <InfoCell label="App role" value={account?.role} />
                    <InfoCell label="Subscription" value={account?.subscriptionStatus} />
                    <InfoCell label="Billing interval" value={account?.subscriptionPriceInterval} />
                    <InfoCell label="Access through" value={humanDate(account?.subscriptionCurrentPeriodEnd)} />
                    <InfoCell label="Coach P unlimited" value={account?.coachPUnlimited} />
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                    <div className="flex min-h-10 items-center justify-between border-y border-white/[0.07] px-1 py-2">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
                        <span className="text-xs font-medium text-zinc-200">Admin access</span>
                      </div>
                      <Switch
                        checked={Boolean(account?.isAdmin)}
                        onCheckedChange={(isAdmin) => selected && adminMutation.mutate({ id: selected.id, isAdmin })}
                        disabled={adminMutation.isPending}
                        aria-label="Admin access"
                      />
                    </div>
                    <div className="space-y-1">
                      <span className="pl-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-zinc-500">Staff role</span>
                      <Select
                        value={account?.staffRole || "player"}
                        onValueChange={(value) => selected && roleMutation.mutate({ id: selected.id, staffRole: value === "player" ? null : value })}
                        disabled={roleMutation.isPending}
                      >
                        <SelectTrigger className="h-10 border-white/10 bg-white/[0.035] text-xs text-zinc-100"><SelectValue /></SelectTrigger>
                        <SelectContent className="border-white/10 bg-[#171718] text-zinc-100">
                          <SelectItem value="player">Player</SelectItem>
                          <SelectItem value="trainer">Trainer</SelectItem>
                          <SelectItem value="both">Both</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <span className="pl-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-zinc-500">Plan</span>
                      <Select value={account?.subscriptionPlan || "free"} onValueChange={(subscriptionPlan) => selected && planMutation.mutate({ id: selected.id, subscriptionPlan })} disabled={planMutation.isPending}>
                        <SelectTrigger className="h-10 border-white/10 bg-white/[0.035] text-xs text-zinc-100"><SelectValue /></SelectTrigger>
                        <SelectContent className="border-white/10 bg-[#171718] text-zinc-100">
                          <SelectItem value="free">Free</SelectItem>
                          <SelectItem value="pro">Pro</SelectItem>
                          <SelectItem value="pro-infinity">Pro Infinity</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </section>

                <section>
                  <SectionHeading icon={Dumbbell}>Player profile</SectionHeading>
                  <div className="grid grid-cols-2 gap-x-3 sm:grid-cols-3">
                    <InfoCell label="Age" value={player?.age} />
                    <InfoCell label="Grade" value={player?.gradeLevel} />
                    <InfoCell label="Skill level" value={player?.skillLevel} />
                    <InfoCell label="Position" value={player?.positions} />
                    <InfoCell label="Team" value={player?.teamName} />
                    <InfoCell label="School" value={player?.schoolName} />
                    <InfoCell label="Focus skill" value={player?.focusSkill} />
                    <InfoCell label="Aspiration" value={player?.aspiration} />
                    <InfoCell label="Training level" value={player?.level} />
                    <InfoCell label="XP" value={player?.xp == null ? null : numberFormat.format(player.xp)} />
                    <InfoCell label="Workout logging" value={player?.preferredWorkoutLoggingMode} />
                    <InfoCell label="Profile complete" value={player?.fullProfileCompleted} />
                    <InfoCell label="Primary goal" value={player?.primaryReason} />
                    <InfoCell label="Onboarding complete" value={player?.onboardingCompleted} />
                  </div>
                </section>

                <section>
                  <SectionHeading icon={Activity}>Player activity</SectionHeading>
                  <div className="border-y border-white/[0.08] py-3">
                    <div className="grid grid-cols-3 gap-y-4">
                      <Metric label="Workouts" value={activity?.workoutSessions} />
                      <Metric label="Training logs" value={activity?.trainingLogs} />
                      <Metric label="Minutes" value={activity?.trainingMinutes} />
                      <Metric label="Active days · 30d" value={activity?.activeDays30d} />
                      <Metric label="Current streak" value={activity?.currentStreak} />
                      <Metric label="Longest streak" value={activity?.longestStreak} />
                      <Metric label="Coach P" value={activity?.coachPRequests} />
                      <Metric label="Journal" value={activity?.journalEntries} />
                      <Metric label="App events · 30d" value={activity?.appEvents30d} />
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/[0.07] pt-3">
                      <div className="flex items-center gap-2 text-[10px] text-zinc-400"><CalendarDays className="h-3 w-3 text-zinc-500" /> Last workout <span className="ml-auto text-right font-medium text-zinc-200">{humanDateTime(activity?.lastWorkoutAt)}</span></div>
                      <div className="flex items-center gap-2 text-[10px] text-zinc-400"><Clock3 className="h-3 w-3 text-zinc-500" /> Last active <span className="ml-auto text-right font-medium text-zinc-200">{humanDateTime(activity?.lastActiveAt)}</span></div>
                      <div className="flex items-center gap-2 text-[10px] text-zinc-400"><Flame className="h-3 w-3 text-zinc-500" /> Active programs <span className="ml-auto font-medium text-zinc-200">{display(activity?.activePrograms)}</span></div>
                      <div className="flex items-center gap-2 text-[10px] text-zinc-400"><Check className="h-3 w-3 text-zinc-500" /> Completed programs <span className="ml-auto font-medium text-zinc-200">{display(activity?.completedPrograms)}</span></div>
                    </div>
                  </div>
                </section>

                {mutationError && <p role="alert" className="text-xs text-red-300">That change couldn’t be saved. Try again.</p>}
                <div className="border-t border-white/[0.08] pt-3">
                  {deleteConfirm ? (
                    <div className="flex flex-col gap-2 border-y border-red-400/20 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="text-xs text-zinc-300">Delete <span className="font-semibold text-white">{display(account?.username || selected?.username)}</span>? This cannot be undone.</div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => setDeleteConfirm(false)} className="border-white/10 bg-white/[0.04] text-zinc-200">Cancel</Button>
                        <Button variant="destructive" size="sm" disabled={deleteMutation.isPending} onClick={() => selected && deleteMutation.mutate(selected.id)}>
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> {deleteMutation.isPending ? "Deleting…" : "Delete user"}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => setDeleteConfirm(true)} disabled={selected?.id === currentUser?.id} className="border-red-400/20 bg-transparent text-red-300 hover:bg-red-400/[0.07] hover:text-red-200 disabled:opacity-40">
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Delete user
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
