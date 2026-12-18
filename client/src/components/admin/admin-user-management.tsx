import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity, CalendarDays, Check, ChevronRight, CircleAlert, Clock3, Dumbbell,
  Flame, Search, ShieldCheck, Users,
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type UserRow = {
  id: number | string;
  username: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  subscriptionPlan: string | null;
  subscriptionStatus: string | null;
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
    isAdmin: boolean;
    subscriptionPlan: string | null;
    subscriptionStatus: string | null;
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

function planName(plan: string | null | undefined, status: string | null | undefined) {
  if (!plan) return dash;
  if (plan === "pro-infinity") return "Pro Infinity";
  if (plan === "pro" && status !== "active" && status !== "trialing") return "Pro inactive";
  return plan.charAt(0).toUpperCase() + plan.slice(1);
}

function initials(username?: string | null) {
  const name = username?.trim() || "";
  return name.slice(0, 2).toUpperCase() || "—";
}

function InfoCell({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="min-w-0 border-b border-white/[0.07] px-1 py-1.5">
      <div className="text-[9px] font-semibold uppercase tracking-[0.12em] text-zinc-400">{label}</div>
      <div className="mt-0.5 break-words text-[11px] font-medium leading-snug text-zinc-100">{display(value)}</div>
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
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<UserRow | null>(null);
  const [detailTab, setDetailTab] = useState<"profile" | "activity">("profile");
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
        queryClient.invalidateQueries({ queryKey: ["/api/billing/subscription"] }),
    ]);
  };
  const adminMutation = useMutation({
    mutationFn: ({ id, isAdmin }: { id: UserRow["id"]; isAdmin: boolean }) =>
      apiRequest("PUT", `/api/admin/users/${id}/admin`, { isAdmin }),
    onSuccess: (_result, variables) => refreshUserData(variables.id),
  });
  const planMutation = useMutation({
    mutationFn: ({ id, subscriptionPlan }: { id: UserRow["id"]; subscriptionPlan: string }) =>
      apiRequest("PUT", `/api/admin/users/${id}/subscription`, { subscriptionPlan }),
    onSuccess: (_result, variables) => refreshUserData(variables.id),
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

  return (
    <section className="playr1-user-management mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col gap-3 overflow-hidden text-zinc-100" aria-label="User management">
      <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-zinc-500" aria-hidden="true" />
          <span className="text-xs font-semibold text-zinc-400">
            {usersQuery.isLoading ? "Loading users" : `${usersQuery.data?.length ?? 0} users`}
          </span>
        </div>
        <label className="relative block w-full sm:max-w-[280px]">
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
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center border-y border-white/[0.08] px-4 text-center">
          <CircleAlert className="mb-2 h-5 w-5 text-orange-400" aria-hidden="true" />
          <Button variant="outline" size="sm" onClick={() => usersQuery.refetch()} className="border-white/10 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08]">Retry</Button>
        </div>
      ) : usersQuery.isLoading ? (
        <div className="min-h-0 flex-1 divide-y divide-white/[0.06] overflow-y-auto border-y border-white/[0.08]" aria-label="Loading users">
          {[0, 1, 2, 3, 4].map((item) => (
            <div key={item} className="flex items-center gap-3 px-2 py-3">
              <Skeleton className="h-8 w-8 rounded-full bg-white/[0.07]" />
              <Skeleton className="h-3 w-32 bg-white/[0.07]" />
              <Skeleton className="ml-auto h-5 w-16 rounded-full bg-white/[0.07]" />
            </div>
          ))}
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center border-y border-white/[0.08] px-4 text-center">
          <Search className="mb-2 h-5 w-5 text-zinc-600" aria-hidden="true" />
          <p className="text-sm font-semibold text-zinc-300">{search ? "No matching users" : "No users yet"}</p>
        </div>
      ) : (
        <ul
          className="min-h-0 flex-1 divide-y divide-white/[0.07] overflow-y-auto overscroll-contain border-y border-white/[0.08] scrollbar-thin scrollbar-thumb-zinc-700 scrollbar-track-transparent"
          aria-label="User list"
          data-testid="user-list-scroll-area"
          tabIndex={0}
        >
          {filteredUsers.map((user) => (
            <li key={user.id}>
              <button
                type="button"
                onClick={() => { setSelected(user); setDetailTab("profile"); }}
                className="group flex w-full items-center gap-3 px-2 py-2.5 text-left transition-colors hover:bg-white/[0.035] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-400/60 sm:px-3"
                data-testid={`user-row-${user.id}`}
                aria-label={`Open ${user.username} profile`}
              >
                <Avatar className="h-8 w-8 border border-white/10 bg-white/[0.04]">
                  {user.profilePhotoUrl && <AvatarImage src={user.profilePhotoUrl} alt="" />}
                  <AvatarFallback className="bg-white/[0.06] text-[10px] font-bold text-zinc-300">{initials(user.username)}</AvatarFallback>
                </Avatar>
                <span className="min-w-0 flex-1 truncate text-xs font-semibold text-zinc-100">{display(user.username)}</span>
                <Badge variant="outline" className="border-white/10 bg-white/[0.035] px-2 py-0.5 text-[9px] font-semibold text-zinc-300">{planName(user.subscriptionPlan, user.subscriptionStatus)}</Badge>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-zinc-600 transition-transform group-hover:translate-x-0.5 group-hover:text-zinc-300" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent className="w-[calc(100vw-24px)] max-h-[calc(100dvh-24px)] max-w-[640px] gap-0 overflow-hidden rounded-2xl border-white/15 bg-black/80 p-0 text-zinc-100 shadow-2xl backdrop-blur-2xl">
          <div aria-hidden="true" className="h-px bg-gradient-to-r from-transparent via-orange-500/70 to-transparent" />
          <DialogHeader className="border-b border-white/[0.08] px-4 py-3 pr-12 sm:px-5">
            <div className="flex items-center gap-3">
              <Avatar className="h-9 w-9 border border-orange-500/45 bg-white/[0.04]">
                {(account?.profilePhotoUrl || selected?.profilePhotoUrl) && <AvatarImage src={account?.profilePhotoUrl || selected?.profilePhotoUrl || ""} alt="" />}
                <AvatarFallback className="bg-orange-500/15 text-xs font-bold text-orange-400">{initials(account?.username || selected?.username)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <DialogTitle className="truncate text-sm font-bold text-white">{display(account?.username || selected?.username)}</DialogTitle>
                <p className="mt-0.5 truncate text-[10px] text-zinc-500">{display(account?.firstName || selected?.firstName)}{(account?.lastName || selected?.lastName) ? ` ${account?.lastName || selected?.lastName}` : ""}</p>
              </div>
            </div>
          </DialogHeader>
          <div className="space-y-3 overflow-hidden px-4 pb-4 pt-3 sm:px-5">
            {detailsQuery.isError ? (
              <div className="flex min-h-36 flex-col items-center justify-center text-center">
                <CircleAlert className="mb-2 h-5 w-5 text-orange-400" aria-hidden="true" />
                <p className="text-sm font-semibold text-white">Profile details unavailable</p>
                <Button variant="outline" size="sm" className="mt-3 border-white/10 text-zinc-200" onClick={() => detailsQuery.refetch()}>Retry</Button>
              </div>
            ) : detailsQuery.isLoading || !detail ? (
              <div className="space-y-3" aria-label="Loading profile">
                <Skeleton className="h-16 w-full rounded-xl bg-white/[0.06]" />
                <Skeleton className="h-28 w-full rounded-xl bg-white/[0.06]" />
              </div>
            ) : (
              <>
                <section aria-label="Account">
                  <div className="grid grid-cols-2 gap-3 border-b border-white/[0.08] pb-2">
                    <div className="min-w-0">
                      <div className="text-[9px] font-semibold uppercase tracking-[0.12em] text-zinc-500">Email</div>
                      <div className="mt-0.5 break-all text-[11px] font-medium leading-snug text-zinc-100">{display(account?.email)}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[9px] font-semibold uppercase tracking-[0.12em] text-zinc-500">Joined</div>
                      <div className="mt-0.5 text-[11px] font-medium text-zinc-100">{humanDate(account?.createdAt)}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 items-center gap-3 pt-2">
                    <div className="flex min-h-9 items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                          <ShieldCheck className="h-3.5 w-3.5 text-orange-500" aria-hidden="true" />
                        <span className="text-[11px] font-medium text-zinc-200">Admin access</span>
                      </div>
                      <Switch
                        checked={Boolean(account?.isAdmin)}
                        onCheckedChange={(isAdmin) => selected && adminMutation.mutate({ id: selected.id, isAdmin })}
                        disabled={adminMutation.isPending}
                        aria-label="Admin access"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="shrink-0 text-[9px] font-semibold uppercase tracking-[0.12em] text-orange-500">Plan</span>
                      <Select value={account?.subscriptionPlan || "free"} onValueChange={(subscriptionPlan) => selected && planMutation.mutate({ id: selected.id, subscriptionPlan })} disabled={planMutation.isPending}>
                         <SelectTrigger className="h-8 min-w-0 border-white/15 bg-white/[0.05] px-2 text-[11px] text-zinc-100"><SelectValue /></SelectTrigger>
                         <SelectContent className="border-white/15 bg-zinc-950/85 text-zinc-100 backdrop-blur-xl">
                          <SelectItem value="free">Free</SelectItem>
                           <SelectItem value="pro">Pro · Stripe</SelectItem>
                           <SelectItem value="pro-infinity">Pro Infinity · Admin access</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <p className="mt-1 text-[9px] leading-4 text-zinc-500">Pro requires an active Stripe subscription. Pro Infinity grants Pro access without billing.</p>
                  {adminMutation.isError && <p role="alert" className="mt-1 text-[10px] text-red-300">Admin access couldn’t be changed. Try again.</p>}
                  {planMutation.isError && <p role="alert" className="mt-1 text-[10px] text-red-300">Pro is Stripe-managed. Choose Pro Infinity for admin-granted access.</p>}
                </section>

                <Tabs value={detailTab} onValueChange={(value) => setDetailTab(value as "profile" | "activity")} className="space-y-2">
                   <TabsList className="grid h-9 w-full grid-cols-2 rounded-lg border border-white/10 bg-white/[0.04] p-1">
                     <TabsTrigger value="profile" className="h-7 gap-1.5 rounded-md text-[11px] data-[state=active]:bg-orange-500 data-[state=active]:text-black">
                      <Dumbbell className="h-3.5 w-3.5" aria-hidden="true" /> Player Profile
                    </TabsTrigger>
                     <TabsTrigger value="activity" className="h-7 gap-1.5 rounded-md text-[11px] data-[state=active]:bg-orange-500 data-[state=active]:text-black">
                      <Activity className="h-3.5 w-3.5" aria-hidden="true" /> Player Activity
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="profile" className="mt-0">
                    <div className="grid grid-cols-2 gap-x-3 sm:grid-cols-3">
                      <InfoCell label="Age" value={player?.age} />
                      <InfoCell label="Grade" value={player?.gradeLevel} />
                      <InfoCell label="Skill level" value={player?.skillLevel} />
                      <InfoCell label="Positions" value={player?.positions} />
                      <InfoCell label="Team" value={player?.teamName} />
                      <InfoCell label="School" value={player?.schoolName} />
                      <InfoCell label="Focus skill" value={player?.focusSkill} />
                      <InfoCell label="Aspiration" value={player?.aspiration} />
                      <InfoCell label="Workout logging" value={player?.preferredWorkoutLoggingMode} />
                      <InfoCell label="Profile complete" value={player?.fullProfileCompleted} />
                      <InfoCell label="Primary goal" value={player?.primaryReason} />
                      <InfoCell label="Onboarding complete" value={player?.onboardingCompleted} />
                    </div>
                  </TabsContent>
                  <TabsContent value="activity" className="mt-0">
                    <div className="border-y border-white/[0.08] py-2.5">
                      <div className="grid grid-cols-3 gap-y-3">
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
                      <div className="mt-2.5 grid grid-cols-2 gap-x-2 gap-y-1.5 border-t border-white/[0.07] pt-2.5">
                        <div className="flex items-center gap-1.5 text-[9px] text-zinc-400"><CalendarDays className="h-3 w-3 shrink-0 text-zinc-500" /> Last workout <span className="ml-auto text-right font-medium text-zinc-200">{humanDateTime(activity?.lastWorkoutAt)}</span></div>
                        <div className="flex items-center gap-1.5 text-[9px] text-zinc-400"><Clock3 className="h-3 w-3 shrink-0 text-zinc-500" /> Last active <span className="ml-auto text-right font-medium text-zinc-200">{humanDateTime(activity?.lastActiveAt)}</span></div>
                        <div className="flex items-center gap-1.5 text-[9px] text-zinc-400"><Flame className="h-3 w-3 shrink-0 text-zinc-500" /> Active programs <span className="ml-auto font-medium text-zinc-200">{display(activity?.activePrograms)}</span></div>
                        <div className="flex items-center gap-1.5 text-[9px] text-zinc-400"><Check className="h-3 w-3 shrink-0 text-zinc-500" /> Completed programs <span className="ml-auto font-medium text-zinc-200">{display(activity?.completedPrograms)}</span></div>
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
