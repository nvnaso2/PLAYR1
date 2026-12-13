import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import type { Challenge, UserChallenge } from "@shared/schema";
import {
  CHALLENGE_CATEGORIES,
  CHALLENGE_GOAL_TYPES,
  CHALLENGE_METRICS,
} from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import PersonalRecordsSection from "@/components/personal-records-section";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Check,
  Loader2,
  Plus,
  Target,
  Trash2,
} from "lucide-react";

type ChallengeEntry = UserChallenge & { challenge: Challenge };
type CompletedChallengeDisplay = {
  id: string;
  name: string;
  category: string;
  metric: string;
  currentValue: number;
  targetValue: number;
  startedAt: string | Date | null | undefined;
  completedAt: string | Date | null | undefined;
  description?: string | null;
};
type ChallengeDraft = {
  name: string;
  description: string;
  category: typeof CHALLENGE_CATEGORIES[number];
  metric: typeof CHALLENGE_METRICS[number];
  goalType: typeof CHALLENGE_GOAL_TYPES[number];
  targetValue: number;
  timeLimit?: number;
};

const EMPTY_CHALLENGE: ChallengeDraft = {
  name: "",
  description: "",
  category: CHALLENGE_CATEGORIES[0],
  metric: CHALLENGE_METRICS[0],
  goalType: CHALLENGE_GOAL_TYPES[0],
  targetValue: 100,
};

const challengeQueryKey = ["/api/challenges/my-challenges"];
const challengeListQueryKey = ["/api/challenges"];
const personalRecordsQueryKey = ["/api/personal-records"];

function formatLabel(value: string) {
  const labels: Record<string, string> = {
    "ball-handling": "Ball Handling",
    makes: "Makes",
    dribbles: "Dribbles",
    shots: "Shots",
    time: "Time",
    total: "Total",
    consecutive: "Consecutive",
    timed: "Timed",
  };
  return labels[value] ?? value.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value: string | Date | null | undefined) {
  const date = getValidDate(value);
  return date?.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) ?? null;
}

function getValidDate(value: string | Date | null | undefined) {
  if (!value) return null;
  const date = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T12:00:00`)
    : new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}

function formatElapsedTime(startedAt: string | Date | null | undefined, completedAt: string | Date | null | undefined) {
  const start = getValidDate(startedAt);
  const end = getValidDate(completedAt);
  if (!start || !end || end.getTime() < start.getTime()) return null;

  const totalMinutes = Math.floor((end.getTime() - start.getTime()) / 60_000);
  if (totalMinutes < 1) return "Less than a minute";

  const days = Math.floor(totalMinutes / 1_440);
  const hours = Math.floor((totalMinutes % 1_440) / 60);
  const minutes = totalMinutes % 60;
  const parts = [
    days ? `${days} ${days === 1 ? "day" : "days"}` : "",
    hours ? `${hours} ${hours === 1 ? "hour" : "hours"}` : "",
    minutes ? `${minutes} ${minutes === 1 ? "minute" : "minutes"}` : "",
  ].filter(Boolean);
  return parts.slice(0, 2).join(", ");
}

const CHALLENGE_FINISHES = [
  { edge: "#e6a72e", light: "#fff1a8", mid: "#8d5112", glow: "rgba(245,190,65,.16)" },
  { edge: "#aab7c5", light: "#ffffff", mid: "#586474", glow: "rgba(203,213,225,.14)" },
  { edge: "#b96537", light: "#ffd0a3", mid: "#67341f", glow: "rgba(199,112,65,.15)" },
  { edge: "#f97316", light: "#ffe2bd", mid: "#8e2d0b", glow: "rgba(249,115,22,.17)" },
  { edge: "#63bce9", light: "#e2f7ff", mid: "#275879", glow: "rgba(125,211,252,.15)" },
] as const;

function CompletedPlaque({ index }: { index: number }) {
  const finish = CHALLENGE_FINISHES[index % CHALLENGE_FINISHES.length];
  return (
    <span
      aria-hidden="true"
      className="relative flex h-9 w-11 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-black/30 shadow-[inset_0_1px_0_rgba(255,255,255,.28)]"
      style={{ borderColor: `${finish.edge}88`, boxShadow: `0 0 12px ${finish.glow}, inset 0 1px 0 rgba(255,255,255,.28)` }}
    >
      <span className="absolute inset-x-1.5 top-1 h-px opacity-70" style={{ background: finish.light }} />
      <Check className="relative h-4 w-4" style={{ color: finish.edge }} />
      <span className="absolute inset-x-1.5 bottom-1 h-px opacity-50" style={{ background: finish.mid }} />
    </span>
  );
}

function ProgressRing({ percent, value, target, metric }: {
  percent: number;
  value: number;
  target: number;
  metric: string;
}) {
  const radius = 74;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - percent / 100);

  return (
    <div
      className="relative grid h-52 w-52 shrink-0 place-items-center"
      role="img"
      aria-label={`${percent}% complete: ${value} of ${target} ${formatLabel(metric)}`}
    >
      <svg viewBox="0 0 180 180" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="90" cy="90" r={radius} fill="none" stroke="rgba(255,255,255,.09)" strokeWidth="8" />
        <circle
          cx="90"
          cy="90"
          r={radius}
          fill="none"
          stroke="url(#challenge-progress-gradient)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
          style={{ filter: "drop-shadow(0 0 7px rgba(255, 112, 42, .9))" }}
        />
        <defs>
          <linearGradient id="challenge-progress-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff9a50" />
            <stop offset="100%" stopColor="#ff5b1a" />
          </linearGradient>
        </defs>
      </svg>
      <div className="relative z-10 grid h-[8.1rem] w-[8.1rem] place-content-center rounded-full border border-white/20 bg-black/25 text-center shadow-[inset_0_1px_0_rgba(255,255,255,.18),inset_0_0_20px_rgba(184,75,27,.13),0_0_25px_rgba(184,75,27,.12),0_8px_28px_rgba(0,0,0,.2)] backdrop-blur-md">
        <p className="font-display text-5xl font-black leading-none tracking-tight text-white tabular-nums">{percent}<span className="text-2xl text-orange-700">%</span></p>
        <p className="mt-2 text-xs font-semibold tabular-nums text-zinc-400">{value} / {target}</p>
        <p className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-600">{formatLabel(metric)}</p>
      </div>
      <span className="absolute inset-3 rounded-full border border-white/[0.035]" aria-hidden="true" />
    </div>
  );
}

function ActiveChallengeCard({
  entry,
  isOwner,
  progressValue,
  onProgressValueChange,
  onUpdateProgress,
  onRemove,
  isUpdating,
  featured = false,
}: {
  entry: ChallengeEntry;
  isOwner: boolean;
  progressValue: string;
  onProgressValueChange: (value: string) => void;
  onUpdateProgress: (value: number) => void;
  onRemove: () => void;
  isUpdating: boolean;
  featured?: boolean;
}) {
  const currentValue = Math.max(0, Number(entry.currentValue ?? 0));
  const targetValue = Math.max(1, Number(entry.challenge.targetValue ?? 1));
  const percent = Math.min(100, Math.round((currentValue / targetValue) * 100));

  return (
    <Card
      className={`relative overflow-hidden text-zinc-100 ${featured ? "min-h-0 rounded-none border-0 bg-transparent shadow-none backdrop-blur-0" : "rounded-[1.35rem] border border-white/[0.11] bg-white/[0.035] shadow-[inset_0_1px_0_rgba(255,255,255,.055)] backdrop-blur-xl"}`}
      data-testid={`${featured ? "featured-" : ""}active-challenge-${entry.id}`}
    >
      {featured && <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-orange-500/[0.055] blur-3xl" />}
      <CardContent className={`relative ${featured ? "flex flex-col items-center p-0 text-center sm:py-3" : "space-y-3 p-4"}`}>
        <div className={`min-w-0 ${featured ? "w-full max-w-2xl" : ""}`}>
          <div className={`flex items-start gap-3 ${featured ? "justify-center" : "justify-between"}`}>
            <div className={`min-w-0 ${featured ? "flex flex-col items-center" : ""}`}>
              <h3 className={`font-heading font-bold uppercase text-white ${featured ? "text-2xl sm:text-3xl" : "truncate text-base"}`}>
                {entry.challenge.name}
              </h3>
              {entry.challenge.description && (
                <p className={`mt-2 max-w-xl text-xs leading-relaxed text-zinc-400 ${featured ? "mx-auto" : "line-clamp-2"}`}>
                  {entry.challenge.description}
                </p>
              )}
            </div>
            {isOwner && (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={`Remove ${entry.challenge.name}`}
                title="Remove challenge"
                className="h-9 w-9 shrink-0 text-zinc-500 hover:bg-red-500/10 hover:text-red-300"
                onClick={onRemove}
                data-testid={`button-remove-challenge-${entry.id}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>

          {!featured && (
            <div className="mt-4 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] text-zinc-500">
                <span>{currentValue} / {targetValue} {formatLabel(entry.challenge.metric)}</span>
                <span className="font-bold text-zinc-300">{percent}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                <div className="h-full rounded-full bg-gradient-to-r from-orange-600 to-orange-300 transition-[width] duration-500" style={{ width: `${percent}%` }} />
              </div>
            </div>
          )}

          {featured && (
            <div className="my-4 flex justify-center">
              <ProgressRing percent={percent} value={currentValue} target={targetValue} metric={entry.challenge.metric} />
            </div>
          )}
          <form
            className={`flex gap-2 ${featured ? "mx-auto mt-1 w-full max-w-sm" : "mt-4"}`}
            onSubmit={(event) => {
              event.preventDefault();
              const value = Number(progressValue);
              if (progressValue !== "" && Number.isInteger(value) && value >= 0) onUpdateProgress(value);
            }}
          >
            <Input
              type="number"
              min={0}
              step="1"
              inputMode="numeric"
              value={progressValue}
              onChange={(event) => onProgressValueChange(event.target.value)}
              placeholder="Log your progress"
              aria-label={`Progress for ${entry.challenge.name}`}
              className="h-10 min-w-0 border-white/[0.12] bg-black/30 text-xs text-white placeholder:text-zinc-600 focus-visible:ring-orange-400/50"
              data-testid={`input-challenge-progress-${entry.id}`}
            />
            <Button
              type="submit"
              disabled={isUpdating || progressValue === ""}
              className="h-10 shrink-0 rounded-full border border-orange-300/25 bg-gradient-to-br from-orange-500 via-orange-700 to-orange-900 px-4 text-xs font-bold text-white hover:brightness-110"
              data-testid={`button-update-challenge-${entry.id}`}
            >
              {isUpdating ? <Loader2 className="h-4 w-4 animate-spin" /> : "Log"}
            </Button>
          </form>
        </div>
      </CardContent>
    </Card>
  );
}

export default function ChallengesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [createOpen, setCreateOpen] = useState(false);
  const [draft, setDraft] = useState<ChallengeDraft>(EMPTY_CHALLENGE);
  const [progressDrafts, setProgressDrafts] = useState<Record<string, string>>({});
  const [challengeToRemove, setChallengeToRemove] = useState<string | null>(null);
  const [selectedTab, setSelectedTab] = useState<"records" | "past">("records");
  const [selectedCompleted, setSelectedCompleted] = useState<CompletedChallengeDisplay | null>(null);

  const challengesQuery = useQuery<ChallengeEntry[]>({ queryKey: challengeQueryKey });

  const createMutation = useMutation({
    mutationFn: async (payload: ChallengeDraft) => {
      const response = await apiRequest("POST", "/api/challenges", {
        ...payload,
        name: payload.name.trim(),
        timeLimit: payload.goalType === "timed" && payload.timeLimit ? payload.timeLimit : undefined,
      });
      const challenge = await response.json() as Challenge;
      await apiRequest("POST", `/api/challenges/${challenge.id}/start`);
      return challenge;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: challengeQueryKey });
      void queryClient.invalidateQueries({ queryKey: challengeListQueryKey });
      setDraft(EMPTY_CHALLENGE);
      setCreateOpen(false);
      toast({ title: "Challenge started" });
    },
    onError: () => toast({ title: "Could not create challenge", description: "Check the details and try again.", variant: "destructive" }),
  });

  const updateProgressMutation = useMutation({
    mutationFn: async ({ id, currentValue }: { id: string; currentValue: number }) => {
      const response = await apiRequest("PUT", `/api/challenges/${id}/progress`, { currentValue });
      return response.json() as Promise<UserChallenge>;
    },
    onSuccess: (result, variables) => {
      void queryClient.invalidateQueries({ queryKey: challengeQueryKey });
      void queryClient.invalidateQueries({ queryKey: personalRecordsQueryKey });
      setProgressDrafts((current) => ({ ...current, [variables.id]: "" }));
      toast({
        title: result.isCompleted ? "Challenge complete" : "Progress updated",
        description: result.isCompleted ? "You earned a new personal record." : undefined,
      });
    },
    onError: () => toast({ title: "Could not update progress", description: "Try again in a moment.", variant: "destructive" }),
  });

  const removeMutation = useMutation({
    mutationFn: async (challengeId: string) => apiRequest("DELETE", `/api/challenges/${challengeId}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: challengeQueryKey });
      void queryClient.invalidateQueries({ queryKey: challengeListQueryKey });
      setChallengeToRemove(null);
      toast({ title: "Challenge removed" });
    },
    onError: () => toast({ title: "Could not remove challenge", description: "You can only remove challenges you created.", variant: "destructive" }),
  });

  const entries = challengesQuery.data ?? [];
  const activeChallenges = entries.filter((entry) => !entry.isCompleted);
  const completedChallenges = entries.filter((entry) => entry.isCompleted);
  const sampleCompletedChallenges = [
    { id: "sample-free-throws", name: "Free Throw Run", category: "shooting", metric: "makes", currentValue: 25, targetValue: 25, startedAt: "2026-12-08T12:00:00", completedAt: "2026-12-10" },
    { id: "sample-handle", name: "Two-Ball Control", category: "ball-handling", metric: "dribbles", currentValue: 200, targetValue: 200, startedAt: "2026-11-30T12:00:00", completedAt: "2026-12-04" },
    { id: "sample-finishing", name: "Strong-Hand Finishes", category: "finishing", metric: "makes", currentValue: 40, targetValue: 40, startedAt: "2026-11-25T12:00:00", completedAt: "2026-11-28" },
  ];
  const completedForDisplay = completedChallenges.length > 0
    ? completedChallenges.map((entry) => ({
        id: entry.id,
        name: entry.challenge.name,
        category: entry.challenge.category,
        metric: entry.challenge.metric,
        currentValue: Number(entry.currentValue ?? entry.challenge.targetValue),
        targetValue: entry.challenge.targetValue,
        startedAt: entry.startedAt,
        completedAt: entry.completedAt,
        description: entry.challenge.description,
      }))
    : import.meta.env.DEV
      ? sampleCompletedChallenges.map((entry) => ({ ...entry, description: null }))
      : [];
  const featuredChallenge = activeChallenges[0];
  const otherActiveChallenges = activeChallenges.slice(1);

  return (
    <main className="mx-auto min-h-[100dvh] w-full max-w-5xl space-y-5 px-4 pb-24 pt-3 sm:space-y-6 sm:px-6 sm:pt-5" data-testid="page-challenges">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-white/[0.08] pb-3">
        <div>
          <h1 className="font-heading text-3xl font-bold uppercase leading-none tracking-[0.05em] text-white sm:text-4xl">Challenges</h1>
        </div>
        <Button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="h-9 rounded-full border border-orange-300/35 bg-gradient-to-br from-orange-500 via-orange-600 to-orange-800 px-4 text-xs font-bold text-white shadow-[0_0_14px_rgba(194,65,12,.2)] transition hover:brightness-110"
          data-testid="button-create-challenge"
        >
          <Plus className="mr-1.5 h-4 w-4" /> Create Challenge
        </Button>
      </header>

      <section aria-label="Your active challenge" className="space-y-2">
        {challengesQuery.isError ? (
          <Card className="rounded-2xl border border-white/10 bg-white/[0.035] text-zinc-100">
            <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
              <p className="text-sm text-zinc-300">Your challenges couldn’t load.</p>
              <Button type="button" variant="outline" onClick={() => void challengesQuery.refetch()} className="rounded-full border-white/15 bg-white/[0.04] text-white hover:bg-white/10">
                Try again
              </Button>
            </CardContent>
          </Card>
        ) : challengesQuery.isLoading ? (
          <div className="space-y-3" aria-label="Loading challenges">
            <div className="h-72 animate-pulse rounded-[1.35rem] border border-white/[0.08] bg-white/[0.035]" />
            <div className="h-24 animate-pulse rounded-[1.35rem] border border-white/[0.08] bg-white/[0.025]" />
          </div>
        ) : featuredChallenge ? (
          <div className="space-y-3">
            <ActiveChallengeCard
              entry={featuredChallenge}
              featured
              isOwner={featuredChallenge.challenge.createdBy === user?.id}
              progressValue={progressDrafts[featuredChallenge.id] ?? ""}
              onProgressValueChange={(value) => setProgressDrafts((current) => ({ ...current, [featuredChallenge.id]: value }))}
              onUpdateProgress={(currentValue) => updateProgressMutation.mutate({ id: featuredChallenge.id, currentValue })}
              onRemove={() => setChallengeToRemove(featuredChallenge.challengeId)}
              isUpdating={updateProgressMutation.isPending && updateProgressMutation.variables?.id === featuredChallenge.id}
            />
            {otherActiveChallenges.length > 0 && (
              <div className="grid gap-3 md:grid-cols-2">
                {otherActiveChallenges.map((entry) => (
                  <ActiveChallengeCard
                    key={entry.id}
                    entry={entry}
                    isOwner={entry.challenge.createdBy === user?.id}
                    progressValue={progressDrafts[entry.id] ?? ""}
                    onProgressValueChange={(value) => setProgressDrafts((current) => ({ ...current, [entry.id]: value }))}
                    onUpdateProgress={(currentValue) => updateProgressMutation.mutate({ id: entry.id, currentValue })}
                    onRemove={() => setChallengeToRemove(entry.challengeId)}
                    isUpdating={updateProgressMutation.isPending && updateProgressMutation.variables?.id === entry.id}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <Card className="overflow-hidden rounded-[1.35rem] border border-white/[0.1] bg-white/[0.025] text-zinc-100">
            <CardContent className="flex flex-col items-center gap-3 px-5 py-10 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-full border border-orange-300/20 bg-orange-500/[0.07] text-orange-200">
                <Target className="h-5 w-5" />
              </span>
              <div>
                <p className="font-heading text-lg font-bold uppercase text-white">Nothing in motion</p>
                <p className="mt-1 text-xs text-zinc-500">Make a personal challenge and give today a target.</p>
              </div>
              <Button type="button" onClick={() => setCreateOpen(true)} className="mt-1 h-9 rounded-full border border-orange-300/25 bg-gradient-to-br from-orange-500 to-orange-800 px-4 text-xs font-bold text-white hover:brightness-110">
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Start a challenge
              </Button>
            </CardContent>
          </Card>
        )}
      </section>

      <section className="space-y-3" aria-label="Personal records and past challenges">
        <div role="tablist" aria-label="Challenge history" className="flex border-b border-white/[0.1]">
          <button
            type="button"
            role="tab"
            aria-selected={selectedTab === "records"}
            aria-controls="challenge-records-panel"
            onClick={() => setSelectedTab("records")}
            className={`relative px-4 py-2.5 text-xs uppercase tracking-[0.12em] transition-colors ${selectedTab === "records" ? "font-extrabold text-white" : "font-bold text-zinc-500 hover:text-zinc-200"}`}
            data-testid="tab-personal-records"
          >
            Personal Records
            {selectedTab === "records" && <span className="absolute inset-x-4 bottom-0 h-0.5 rounded-full bg-orange-500" />}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={selectedTab === "past"}
            aria-controls="challenge-past-panel"
            onClick={() => setSelectedTab("past")}
            className={`relative px-4 py-2.5 text-xs uppercase tracking-[0.12em] transition-colors ${selectedTab === "past" ? "font-extrabold text-white" : "font-bold text-zinc-500 hover:text-zinc-200"}`}
            data-testid="tab-past-challenges"
          >
            Past Challenges
            {selectedTab === "past" && <span className="absolute inset-x-4 bottom-0 h-0.5 rounded-full bg-orange-500" />}
          </button>
        </div>

        {selectedTab === "records" ? (
          <div role="tabpanel" id="challenge-records-panel" aria-label="Personal Records">
            <PersonalRecordsSection />
          </div>
        ) : (
          <section className="space-y-3" role="tabpanel" id="challenge-past-panel" aria-labelledby="tab-past-challenges">
            {challengesQuery.isLoading ? (
              <div className="divide-y divide-white/[0.07]">
                {[0, 1].map((index) => <div key={index} className="h-[68px] animate-pulse bg-white/[0.025]" />)}
              </div>
            ) : challengesQuery.isError ? (
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] px-4 py-6 text-center">
                <p className="text-xs text-zinc-400">Completed challenges couldn’t load.</p>
                <Button type="button" variant="ghost" onClick={() => void challengesQuery.refetch()} className="mt-2 h-8 text-xs text-orange-200 hover:bg-white/[0.06]">Try again</Button>
              </div>
            ) : completedForDisplay.length ? (
              <div className="max-h-[min(28dvh,300px)] divide-y divide-white/[0.07] overflow-y-auto overscroll-contain pr-1">
                {completedForDisplay.map((entry, index) => {
                  const completedDate = formatDate(entry.completedAt);
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => setSelectedCompleted(entry)}
                      className="group flex w-full items-center gap-3 py-3.5 text-left transition-colors hover:bg-white/[0.035] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-300/70"
                      aria-label={`View completed challenge ${entry.name}`}
                      data-testid={`completed-challenge-${entry.id}`}
                    >
                      <CompletedPlaque index={index} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-zinc-100">{entry.name}</p>
                        <p className="mt-1 truncate text-[9px] uppercase tracking-[0.12em] text-zinc-600">
                          {formatLabel(entry.category)} · {formatLabel(entry.metric)}
                          {completedDate ? ` · ${completedDate}` : ""}
                        </p>
                      </div>
                      <p className="shrink-0 text-right font-display text-lg font-black tabular-nums text-white">
                        {entry.currentValue}<span className="ml-1 text-[9px] font-bold uppercase text-white">{formatLabel(entry.metric)}</span>
                      </p>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="py-8 text-center text-xs text-zinc-500">Completed challenges will be kept here as proof of your work.</p>
            )}
          </section>
        )}
      </section>

      <Dialog open={!!selectedCompleted} onOpenChange={(open) => { if (!open) setSelectedCompleted(null); }}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto border border-white/15 bg-zinc-950/90 text-white shadow-2xl backdrop-blur-2xl sm:max-w-md">
          {selectedCompleted && (
            <>
              <DialogHeader className="space-y-2">
                <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-orange-200">Challenge complete</span>
                <DialogTitle className="font-heading text-2xl font-bold uppercase leading-tight tracking-wide">{selectedCompleted.name}</DialogTitle>
                <p className="text-xs uppercase tracking-[0.15em] text-white/65">{formatLabel(selectedCompleted.category)} <span className="px-1 text-white/30">/</span> {formatLabel(selectedCompleted.metric)}</p>
              </DialogHeader>
              <div className="rounded-xl border border-white/10 bg-white/[0.045] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,.07)]">
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/45">Completed result</p>
                <p className="mt-1 font-display text-3xl font-black tabular-nums text-white">
                  {selectedCompleted.currentValue}<span className="ml-2 text-xs font-bold uppercase tracking-wider text-white/75">{formatLabel(selectedCompleted.metric)}</span>
                </p>
                <p className="mt-1 text-xs text-white/65">Target: {selectedCompleted.targetValue} {formatLabel(selectedCompleted.metric)}</p>
              </div>
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-white/[0.025] p-4 sm:grid-cols-3">
                <div className="space-y-1">
                  <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/45">Date started</p>
                  <p className="text-sm font-medium text-white">{formatDate(selectedCompleted.startedAt) ?? "Date unavailable"}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/45">Total time</p>
                  <p className="text-sm font-medium text-white">{formatElapsedTime(selectedCompleted.startedAt, selectedCompleted.completedAt) ?? "Duration unavailable"}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/45">Completed date</p>
                  <p className="text-sm font-medium text-white">{formatDate(selectedCompleted.completedAt) ?? "Date unavailable"}</p>
                </div>
              </div>
              {selectedCompleted.description && (
                <div className="space-y-1">
                  <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/45">About this challenge</p>
                  <p className="text-sm leading-relaxed text-white/80">{selectedCompleted.description}</p>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) setDraft(EMPTY_CHALLENGE);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto border border-white/15 bg-zinc-950/95 text-zinc-100 shadow-2xl backdrop-blur-xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading uppercase tracking-wide">Create Challenge</DialogTitle>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (draft.name.trim() && draft.targetValue > 0) createMutation.mutate({ ...draft, name: draft.name.trim() });
            }}
          >
            <label className="block space-y-1.5 text-xs font-semibold text-zinc-300">
              Challenge name
              <Input required maxLength={120} value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} placeholder="Example: 100 Makes" className="border-white/15 bg-white/[0.04] text-white placeholder:text-zinc-500" data-testid="input-challenge-name" />
            </label>

            <label className="block space-y-1.5 text-xs font-semibold text-zinc-300">
              Description
              <textarea
                value={draft.description}
                onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}
                placeholder="What are you working toward?"
                rows={2}
                maxLength={500}
                className="flex w-full resize-none rounded-md border border-white/15 bg-white/[0.04] px-3 py-2 text-sm text-white outline-none placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-orange-400/60"
                data-testid="input-challenge-description"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block min-w-0 space-y-1.5 text-xs font-semibold text-zinc-300">
                Category
                <Select value={draft.category} onValueChange={(value: ChallengeDraft["category"]) => setDraft((current) => ({ ...current, category: value }))}>
                  <SelectTrigger className="border-white/15 bg-white/[0.04] text-white" data-testid="select-challenge-category"><SelectValue /></SelectTrigger>
                  <SelectContent className="border-white/15 bg-zinc-950 text-white">
                    {CHALLENGE_CATEGORIES.map((category) => <SelectItem key={category} value={category}>{formatLabel(category)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </label>

              <label className="block min-w-0 space-y-1.5 text-xs font-semibold text-zinc-300">
                Metric
                <Select value={draft.metric} onValueChange={(value: ChallengeDraft["metric"]) => setDraft((current) => ({ ...current, metric: value }))}>
                  <SelectTrigger className="border-white/15 bg-white/[0.04] text-white" data-testid="select-challenge-metric"><SelectValue /></SelectTrigger>
                  <SelectContent className="border-white/15 bg-zinc-950 text-white">
                    {CHALLENGE_METRICS.map((metric) => <SelectItem key={metric} value={metric}>{formatLabel(metric)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </label>

              <label className="block min-w-0 space-y-1.5 text-xs font-semibold text-zinc-300">
                Goal type
                <Select value={draft.goalType} onValueChange={(value: ChallengeDraft["goalType"]) => setDraft((current) => ({ ...current, goalType: value }))}>
                  <SelectTrigger className="border-white/15 bg-white/[0.04] text-white" data-testid="select-challenge-goal-type"><SelectValue /></SelectTrigger>
                  <SelectContent className="border-white/15 bg-zinc-950 text-white">
                    {CHALLENGE_GOAL_TYPES.map((goalType) => <SelectItem key={goalType} value={goalType}>{formatLabel(goalType)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </label>

              <label className="block min-w-0 space-y-1.5 text-xs font-semibold text-zinc-300">
                Target
                <Input type="number" required min={1} value={draft.targetValue} onChange={(event) => setDraft((current) => ({ ...current, targetValue: Number(event.target.value) || 0 }))} className="border-white/15 bg-white/[0.04] text-white" data-testid="input-challenge-target" />
              </label>

              {draft.goalType === "timed" && (
                <label className="col-span-2 block space-y-1.5 text-xs font-semibold text-zinc-300">
                  Time limit in seconds
                  <Input type="number" min={1} value={draft.timeLimit ?? ""} onChange={(event) => setDraft((current) => ({ ...current, timeLimit: event.target.value ? Number(event.target.value) : undefined }))} className="border-white/15 bg-white/[0.04] text-white" data-testid="input-challenge-time" />
                </label>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)} className="text-zinc-300 hover:bg-white/10 hover:text-white">Cancel</Button>
              <Button type="submit" disabled={!draft.name.trim() || draft.targetValue < 1 || createMutation.isPending} className="rounded-full border border-orange-300/25 bg-gradient-to-br from-orange-500 via-orange-700 to-orange-900 px-5 font-bold text-white hover:brightness-110" data-testid="button-save-challenge">
                {createMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                Start Challenge
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(challengeToRemove)} onOpenChange={(open) => { if (!open) setChallengeToRemove(null); }}>
        <AlertDialogContent className="border border-white/15 bg-zinc-950 text-zinc-100">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this challenge?</AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400">This removes the challenge you created from your list.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction destructive disabled={removeMutation.isPending} onClick={() => { if (challengeToRemove) removeMutation.mutate(challengeToRemove); }}>
              {removeMutation.isPending ? "Removing…" : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
