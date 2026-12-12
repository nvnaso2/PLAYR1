import { useState } from "react";
import { Link } from "wouter";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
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
import { ArrowUpRight, CheckCircle2, Loader2, Plus, Target, Trash2, Trophy } from "lucide-react";

type ChallengeEntry = UserChallenge & { challenge: Challenge };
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
  category: "shooting",
  metric: "makes",
  goalType: "total",
  targetValue: 100,
};

const challengeQueryKey = ["/api/challenges/my-challenges"];
const challengeListQueryKey = ["/api/challenges"];

function formatLabel(value: string) {
  return value.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function ChallengeCard({
  entry,
  isOwner,
  progressValue,
  onProgressValueChange,
  onUpdateProgress,
  onRemove,
  isUpdating,
}: {
  entry: ChallengeEntry;
  isOwner: boolean;
  progressValue: string;
  onProgressValueChange: (value: string) => void;
  onUpdateProgress: (value: number) => void;
  onRemove: () => void;
  isUpdating: boolean;
}) {
  const currentValue = Number(entry.currentValue ?? 0);
  const targetValue = Math.max(1, Number(entry.challenge.targetValue ?? 1));
  const percent = Math.min(100, Math.round((currentValue / targetValue) * 100));
  const completed = Boolean(entry.isCompleted);

  return (
    <Card
      className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035] text-zinc-100 shadow-none backdrop-blur-xl"
      data-testid={`${completed ? "completed" : "active"}-challenge-${entry.id}`}
    >
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${completed ? "border-white/15 bg-white/[0.06]" : "border-orange-400/25 bg-orange-500/10"}`}>
              {completed
                ? <CheckCircle2 className="h-5 w-5 text-zinc-100" />
                : <Target className="h-5 w-5 text-orange-300" />}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate font-semibold text-white">{entry.challenge.name}</h3>
                <Badge className={completed
                  ? "border border-white/15 bg-white/[0.08] text-zinc-200"
                  : "border border-orange-400/25 bg-orange-500/10 text-orange-200"}
                >
                  {completed ? "Completed" : "Active"}
                </Badge>
              </div>
              {entry.challenge.description && (
                <p className="mt-1 line-clamp-2 text-xs text-zinc-400">{entry.challenge.description}</p>
              )}
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500">
                {formatLabel(entry.challenge.category)} · {formatLabel(entry.challenge.metric)}
              </p>
            </div>
          </div>
          {isOwner && !completed && (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={`Remove ${entry.challenge.name}`}
              title="Remove challenge"
              className="h-8 w-8 shrink-0 text-zinc-500 hover:bg-red-500/10 hover:text-red-300"
              onClick={onRemove}
              data-testid={`button-remove-challenge-${entry.id}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
            <span>{currentValue} / {targetValue} {entry.challenge.metric}</span>
            <span className="font-semibold text-zinc-200">{percent}%</span>
          </div>
          <Progress value={percent} className="h-2 bg-white/10" />
        </div>

        {!completed && (
          <form
            className="flex items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const value = Number(progressValue);
              if (Number.isFinite(value) && value >= 0) onUpdateProgress(value);
            }}
          >
            <Input
              type="number"
              min={0}
              inputMode="numeric"
              value={progressValue}
              onChange={(event) => onProgressValueChange(event.target.value)}
              placeholder="Set progress"
              aria-label={`Progress for ${entry.challenge.name}`}
              className="h-9 max-w-44 border-white/15 bg-black/30 text-xs text-white placeholder:text-zinc-500"
              data-testid={`input-challenge-progress-${entry.id}`}
            />
            <Button
              type="submit"
              size="sm"
              variant="outline"
              disabled={isUpdating || progressValue === ""}
              className="h-9 rounded-full border-white/15 bg-white/[0.04] px-4 text-xs text-white hover:bg-white/10"
              data-testid={`button-update-challenge-${entry.id}`}
            >
              {isUpdating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Update"}
            </Button>
          </form>
        )}
        {completed && entry.completedAt && (
          <p className="text-xs text-zinc-500">
            Completed {new Date(entry.completedAt).toLocaleDateString()}
          </p>
        )}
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

  const challengesQuery = useQuery<ChallengeEntry[]>({ queryKey: challengeQueryKey });

  const createMutation = useMutation({
    mutationFn: async (payload: ChallengeDraft) => {
      const challengeResponse = await apiRequest("POST", "/api/challenges", {
        ...payload,
        timeLimit: payload.goalType === "timed" && payload.timeLimit ? payload.timeLimit : undefined,
      });
      const challenge = await challengeResponse.json() as Challenge;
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
    onError: () => toast({
      title: "Could not create challenge",
      description: "Check the details and try again.",
      variant: "destructive",
    }),
  });

  const updateProgressMutation = useMutation({
    mutationFn: async ({ id, currentValue }: { id: string; currentValue: number }) =>
      apiRequest("PUT", `/api/challenges/${id}/progress`, { currentValue }),
    onSuccess: (_result, variables) => {
      void queryClient.invalidateQueries({ queryKey: challengeQueryKey });
      setProgressDrafts((current) => ({ ...current, [variables.id]: "" }));
      toast({ title: "Progress updated" });
    },
    onError: () => toast({
      title: "Could not update progress",
      description: "Try again in a moment.",
      variant: "destructive",
    }),
  });

  const removeMutation = useMutation({
    mutationFn: async (challengeId: string) => apiRequest("DELETE", `/api/challenges/${challengeId}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: challengeQueryKey });
      void queryClient.invalidateQueries({ queryKey: challengeListQueryKey });
      setChallengeToRemove(null);
      toast({ title: "Challenge removed" });
    },
    onError: () => toast({
      title: "Could not remove challenge",
      description: "You can only remove challenges you created.",
      variant: "destructive",
    }),
  });

  const entries = challengesQuery.data ?? [];
  const activeChallenges = entries.filter((entry) => !entry.isCompleted);
  const completedChallenges = entries.filter((entry) => entry.isCompleted);

  return (
    <main className="mx-auto min-h-full w-full max-w-5xl space-y-6 px-4 pb-24 pt-5 sm:p-6" data-testid="page-challenges">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-300">PLAYR1</p>
          <h1 className="font-heading text-2xl font-bold uppercase tracking-wide text-white sm:text-3xl">Challenges</h1>
        </div>
        <Button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="h-10 rounded-full bg-orange-500 px-4 text-xs font-bold text-black hover:bg-orange-400"
          data-testid="button-create-challenge"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Create Challenge
        </Button>
      </header>

      <Link
        href="/streak-challenges/fifty-in-a-row?returnTo=%2Fchallenges"
        className="group block rounded-2xl border border-orange-400/25 bg-white/[0.035] p-4 text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-xl transition hover:border-orange-300/50 hover:bg-white/[0.055] sm:p-5"
        data-testid="link-three-point-challenge"
      >
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-orange-300/50 bg-orange-500/10 text-orange-200">
            <Trophy className="h-6 w-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-orange-300">Featured challenge</span>
            <span className="mt-1 block font-heading text-lg font-bold uppercase text-white">3 Point Challenge</span>
            <span className="mt-1 block text-xs text-zinc-400">Shoot from the arc and track your best streak.</span>
          </span>
          <ArrowUpRight className="h-5 w-5 shrink-0 text-zinc-500 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-orange-300" />
        </div>
      </Link>

      {challengesQuery.isError ? (
        <Card className="rounded-2xl border border-white/10 bg-white/[0.035] text-zinc-100">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="text-sm text-zinc-300">Challenges could not load.</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void challengesQuery.refetch()}
              className="rounded-full border-white/15 bg-white/[0.04] text-white hover:bg-white/10"
            >
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : (
        <section className="space-y-5" aria-label="Your challenges">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-bold uppercase tracking-wide text-white">My Challenges</h2>
            <Badge className="border border-white/10 bg-white/[0.05] text-zinc-300">
              {activeChallenges.length} active
            </Badge>
          </div>

          {challengesQuery.isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {[0, 1].map((index) => (
                <div key={index} className="h-36 animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]" />
              ))}
            </div>
          ) : activeChallenges.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {activeChallenges.map((entry) => (
                <ChallengeCard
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
          ) : (
            <Card className="rounded-2xl border border-white/10 bg-white/[0.025] text-zinc-100">
              <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
                <Target className="h-8 w-8 text-zinc-600" />
                <p className="text-sm text-zinc-400">No active challenges yet.</p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCreateOpen(true)}
                  className="rounded-full border-white/15 bg-white/[0.04] text-white hover:bg-white/10"
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  Start one
                </Button>
              </CardContent>
            </Card>
          )}

          {completedChallenges.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-zinc-400">Completed</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {completedChallenges.map((entry) => (
                  <ChallengeCard
                    key={entry.id}
                    entry={entry}
                    isOwner={false}
                    progressValue=""
                    onProgressValueChange={() => undefined}
                    onUpdateProgress={() => undefined}
                    onRemove={() => undefined}
                    isUpdating={false}
                  />
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      <PersonalRecordsSection />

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
              if (draft.name.trim() && draft.targetValue > 0) {
                createMutation.mutate({ ...draft, name: draft.name.trim() });
              }
            }}
          >
            <label className="block space-y-1.5 text-xs font-semibold text-zinc-300">
              Challenge name
              <Input
                required
                maxLength={120}
                value={draft.name}
                onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
                placeholder="Example: 100 Makes"
                className="border-white/15 bg-white/[0.04] text-white placeholder:text-zinc-500"
                data-testid="input-challenge-name"
              />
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
                <Select
                  value={draft.category}
                  onValueChange={(value: ChallengeDraft["category"]) => setDraft((current) => ({ ...current, category: value }))}
                >
                  <SelectTrigger className="border-white/15 bg-white/[0.04] text-white" data-testid="select-challenge-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-white/15 bg-zinc-950 text-white">
                    {CHALLENGE_CATEGORIES.map((category) => (
                      <SelectItem key={category} value={category}>{formatLabel(category)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>

              <label className="block min-w-0 space-y-1.5 text-xs font-semibold text-zinc-300">
                Metric
                <Select
                  value={draft.metric}
                  onValueChange={(value: ChallengeDraft["metric"]) => setDraft((current) => ({ ...current, metric: value }))}
                >
                  <SelectTrigger className="border-white/15 bg-white/[0.04] text-white" data-testid="select-challenge-metric">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-white/15 bg-zinc-950 text-white">
                    {CHALLENGE_METRICS.map((metric) => (
                      <SelectItem key={metric} value={metric}>{formatLabel(metric)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>

              <label className="block min-w-0 space-y-1.5 text-xs font-semibold text-zinc-300">
                Goal type
                <Select
                  value={draft.goalType}
                  onValueChange={(value: ChallengeDraft["goalType"]) => setDraft((current) => ({ ...current, goalType: value }))}
                >
                  <SelectTrigger className="border-white/15 bg-white/[0.04] text-white" data-testid="select-challenge-goal-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-white/15 bg-zinc-950 text-white">
                    {CHALLENGE_GOAL_TYPES.map((goalType) => (
                      <SelectItem key={goalType} value={goalType}>{formatLabel(goalType)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>

              <label className="block min-w-0 space-y-1.5 text-xs font-semibold text-zinc-300">
                Target
                <Input
                  type="number"
                  required
                  min={1}
                  value={draft.targetValue}
                  onChange={(event) => setDraft((current) => ({ ...current, targetValue: Number(event.target.value) || 0 }))}
                  className="border-white/15 bg-white/[0.04] text-white"
                  data-testid="input-challenge-target"
                />
              </label>

              {draft.goalType === "timed" && (
                <label className="col-span-2 block space-y-1.5 text-xs font-semibold text-zinc-300">
                  Time limit in seconds
                  <Input
                    type="number"
                    min={1}
                    value={draft.timeLimit ?? ""}
                    onChange={(event) => setDraft((current) => ({
                      ...current,
                      timeLimit: event.target.value ? Number(event.target.value) : undefined,
                    }))}
                    className="border-white/15 bg-white/[0.04] text-white"
                    data-testid="input-challenge-time"
                  />
                </label>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)} className="text-zinc-300 hover:bg-white/10 hover:text-white">
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!draft.name.trim() || draft.targetValue < 1 || createMutation.isPending}
                className="rounded-full bg-orange-500 px-5 font-bold text-black hover:bg-orange-400"
                data-testid="button-save-challenge"
              >
                {createMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                Start Challenge
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(challengeToRemove)}
        onOpenChange={(open) => {
          if (!open) setChallengeToRemove(null);
        }}
      >
        <AlertDialogContent className="border border-white/15 bg-zinc-950 text-zinc-100">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this challenge?</AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400">
              This removes the challenge you created from your list.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              destructive
              disabled={removeMutation.isPending}
              onClick={() => {
                if (challengeToRemove) removeMutation.mutate(challengeToRemove);
              }}
            >
              {removeMutation.isPending ? "Removing…" : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
