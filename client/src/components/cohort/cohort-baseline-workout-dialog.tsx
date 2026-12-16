import { useMemo } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Brain, CheckCircle2, Footprints, Loader2, MoveUpRight, Play, Target } from "lucide-react";
import type { Drill } from "@shared/schema";
import type { ShootingCohortProgressCheckpoint } from "@shared/shooting-cohort";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { nativeFetch } from "@/lib/queryClient";

type CohortMetricCategory = "catchAndShoot" | "onTheMove" | "freeThrows";
type BaselineDrillDefinition = {
  aliases: readonly string[];
  category: CohortMetricCategory;
  title: string;
  description: string;
  fixedTarget?: number;
  notes: string;
  shotLocation?: string;
};
type DrillMetricWithTemplate = {
  metricTemplateId: string;
  template?: { name?: string | null; label?: string | null };
};

const workoutBlueprint: BaselineDrillDefinition[] = [
  {
    aliases: ["Catch & Shoot 3's", "Catch and Shoot 3s", "The 100-3's Structured Make"],
    category: "catchAndShoot" as const,
    title: "Catch & Shoot 3's",
    description: "Five spots around the arc",
    fixedTarget: 100,
    notes: "Take 20 catch-and-shoot threes at each of five spots.",
  },
  {
    aliases: ["Duncan Robinson Drill"],
    category: "onTheMove" as const,
    title: "Duncan Robinson Drill",
    description: "Use the drill's saved rounds",
    notes: "Complete the existing Duncan Robinson drill rounds and shot targets.",
  },
  {
    aliases: ["Curling Wing 3's", "Curling Wing 3s"],
    category: "onTheMove" as const,
    title: "Curling Wing 3's",
    description: "Use the drill's saved rounds",
    notes: "Complete the existing curling-wing drill rounds and shot targets.",
  },
  {
    aliases: ["1 Dribble Elbow Pull Ups", "One Dribble Elbow Pull Ups", "1 Dribble Pull Ups"],
    category: "onTheMove" as const,
    title: "One-Dribble Pull-Ups · Top of Key",
    description: "Use the drill's saved target",
    notes: "Start at the top of the key, take one dribble, and rise into a pull-up.",
    shotLocation: "top-of-key",
  },
  {
    aliases: ["Free Throws", "Free Throw"],
    category: "freeThrows" as const,
    title: "Free Throws",
    description: "Finish with 50 attempts",
    fixedTarget: 50,
    notes: "Shoot 50 free throws using your normal routine.",
  },
] as const;

const sectionStyle = {
  catchAndShoot: {
    label: "Catch & Shoot",
    color: "#ffd84d",
    icon: Target,
  },
  onTheMove: {
    label: "On the Move",
    color: "#ff5364",
    icon: MoveUpRight,
  },
  freeThrows: {
    label: "Free Throws",
    color: "#70f06a",
    icon: Footprints,
  },
  confidence: {
    label: "Confidence",
    color: "#63c9f2",
    icon: Brain,
  },
} as const;

function normalizeTitle(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function getPresetAttemptTarget(drill: Drill | undefined, metrics: DrillMetricWithTemplate[] | undefined) {
  if (!drill?.presetRounds?.length || !metrics?.length) return null;
  const attemptMetric = metrics.find((metric) =>
    /attempt/i.test(`${metric.template?.name ?? ""} ${metric.template?.label ?? ""}`),
  );
  if (!attemptMetric) return null;
  const total = drill.presetRounds.reduce(
    (sum, round) => sum + Number(round.metricValues?.[attemptMetric.metricTemplateId] ?? 0),
    0,
  );
  return total > 0 ? total : null;
}

export function CohortBaselineWorkoutDialog({
  open,
  onOpenChange,
  checkpoint,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  checkpoint: ShootingCohortProgressCheckpoint | null;
}) {
  const [, setLocation] = useLocation();
  const drillsQuery = useQuery<Drill[]>({
    queryKey: ["/api/drills"],
    enabled: open,
  });
  const availableDrills = drillsQuery.data ?? [];
  const resolved = useMemo(
    () => workoutBlueprint.map((item) => ({
      item,
      drill: item.aliases
        .map((alias) => availableDrills.find((candidate) => normalizeTitle(candidate.title) === normalizeTitle(alias)))
        .find((candidate): candidate is Drill => Boolean(candidate)),
    })),
    [availableDrills],
  );
  const metricQueries = useQueries({
    queries: resolved.map(({ drill }, index) => ({
      queryKey: ["/api/shooting-cohort/baseline-drill-metrics", index, drill?.id ?? "missing"],
      enabled: open && Boolean(drill?.id),
      queryFn: async () => {
        const response = await nativeFetch(`/api/drills/${drill!.id}/metrics`);
        if (!response.ok) throw new Error("Could not load the drill's saved targets.");
        return await response.json() as DrillMetricWithTemplate[];
      },
    })),
  });

  const missingItems = resolved.filter(({ drill }) => !drill);
  const targetsLoading = metricQueries.some((query) => query.isLoading);
  const targetReadFailed = metricQueries.some((query) => query.isError);
  const canStart = Boolean(checkpoint)
    && !drillsQuery.isLoading
    && !drillsQuery.isError
    && missingItems.length === 0
    && !targetsLoading
    && !targetReadFailed;

  const startWorkout = () => {
    if (!canStart || !checkpoint) return;
    const courseWorkout = resolved.map(({ item, drill }) => ({
      drillId: drill!.id,
      title: item.title,
      ...(item.fixedTarget ? { reps: item.fixedTarget } : {}),
      notes: item.notes,
      ...(item.shotLocation ? { shotLocation: item.shotLocation } : {}),
      cohortMetricCategory: item.category,
    }));
    const params = new URLSearchParams({
      courseWorkout: JSON.stringify(courseWorkout),
      cohortBaseline: "1",
      cohortWeek: String(checkpoint.weekNumber),
      mode: "track",
    });
    onOpenChange(false);
    setLocation(`/log?${params.toString()}`);
  };

  const grouped = (["catchAndShoot", "onTheMove", "freeThrows"] as const).map((category) => ({
    category,
    items: resolved
      .map((entry, index) => ({ ...entry, index }))
      .filter(({ item }) => item.category === category),
  }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!left-0 !top-auto !bottom-0 !translate-x-0 !translate-y-0 !max-w-none max-h-[100dvh] overflow-y-hidden !rounded-t-[26px] border-white/10 bg-[#101010] p-0 text-white shadow-[0_-16px_60px_rgba(0,0,0,.55)] sm:!left-1/2 sm:!top-1/2 sm:!bottom-auto sm:!-translate-x-1/2 sm:!-translate-y-1/2 sm:!max-w-xl sm:!rounded-[24px]">
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-zinc-700 sm:hidden" aria-hidden="true" />
        <div className="px-4 pb-3 pt-3 sm:px-7 sm:pb-7 sm:pt-7">
          <DialogHeader className="pr-8 text-left">
            <DialogTitle className="font-heading text-xl uppercase tracking-wide text-white">Log Shooting</DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              {checkpoint?.label ?? "Your checkpoint"} · Complete this workout in the regular training log.
            </DialogDescription>
          </DialogHeader>

          {drillsQuery.isLoading ? (
            <div className="mt-3 flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-black/40 py-6 text-sm text-zinc-400">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading your shooting drills…
            </div>
          ) : drillsQuery.isError ? (
            <p className="mt-6 rounded-2xl border border-rose-400/25 bg-rose-400/5 p-4 text-sm text-rose-200">
              The shooting drills could not be loaded. Close this sheet and try again.
            </p>
          ) : missingItems.length > 0 ? (
            <p className="mt-6 rounded-2xl border border-rose-400/25 bg-rose-400/5 p-4 text-sm text-rose-200">
              These library drills are unavailable: {missingItems.map(({ item }) => item.title).join(", ")}.
            </p>
          ) : targetReadFailed ? (
            <p className="mt-6 rounded-2xl border border-rose-400/25 bg-rose-400/5 p-4 text-sm text-rose-200">
              The saved drill targets could not be loaded. Try again before starting so the workout uses the library targets.
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {grouped.map(({ category, items }) => {
                const style = sectionStyle[category];
                const Icon = style.icon;
                return (
                  <section
                    key={category}
                    className="rounded-xl border bg-black/45 px-3 py-2"
                    style={{ borderColor: `${style.color}55` }}
                    aria-label={style.label}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.14em]" style={{ color: style.color }}>
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" /> {style.label}
                      </h3>
                      {category === "catchAndShoot" && <span className="text-sm font-black text-white">100 <span className="text-[9px] font-semibold text-zinc-500">SHOTS</span></span>}
                      {category === "freeThrows" && <span className="text-sm font-black text-white">50 <span className="text-[9px] font-semibold text-zinc-500">SHOTS</span></span>}
                    </div>
                    <div className="mt-1.5 divide-y divide-white/[0.08]">
                      {items.map(({ item, drill, index }) => {
                        const target = item.fixedTarget ?? getPresetAttemptTarget(drill, metricQueries[index]?.data);
                        return (
                          <div key={item.title} className="flex items-center justify-between gap-3 py-1.5 first:pt-0 last:pb-0">
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-semibold leading-4 text-white">{item.title}</p>
                              <p className="mt-0.5 text-[9px] leading-3 text-zinc-500">{item.description}</p>
                            </div>
                            {category === "onTheMove" && (
                              <span className="shrink-0 text-right text-[9px] font-bold text-zinc-300">
                                {target ? `${target} shots` : "Saved drill target"}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}

              <section className="rounded-xl border bg-black/45 px-3 py-2" style={{ borderColor: `${sectionStyle.confidence.color}55` }} aria-label="Confidence quiz">
                <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.14em]" style={{ color: sectionStyle.confidence.color }}>
                  <Brain className="h-3.5 w-3.5" aria-hidden="true" /> Confidence
                  <span className="ml-auto rounded-full border border-sky-300/20 px-1.5 py-0.5 text-[7px] tracking-wide text-sky-200">NEXT STEP</span>
                </div>
                <p className="mt-1 text-[10px] leading-4 text-zinc-400">
                  A short confidence quiz will be added after the shooting workout. No confidence score is recorded yet.
                </p>
              </section>
            </div>
          )}

          <div className="mt-3">
            <Button
              type="button"
              onClick={startWorkout}
              disabled={!canStart}
              className="h-12 w-full rounded-full bg-gradient-to-r from-orange-500 to-amber-400 text-sm font-black uppercase tracking-[0.12em] text-black shadow-[0_8px_28px_rgba(249,115,22,.22)] hover:brightness-105 disabled:opacity-40"
            >
              {targetsLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4 fill-current" />}
              Start This Workout
            </Button>
            <p className="mt-1.5 flex items-center justify-center gap-1.5 text-center text-[9px] text-zinc-500">
              <CheckCircle2 className="h-3 w-3" /> Shooting results also appear in Training History
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
