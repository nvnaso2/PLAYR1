import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Dumbbell, Play, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  clearWorkoutDraft,
  getWorkoutDraftSummary,
  readWorkoutDraft,
  WORKOUT_DRAFT_CHANGE_EVENT,
  type WorkoutDraftSummary,
} from "@/lib/workout-draft";

function formatElapsed(ms: number): string {
  const totalSeconds = Math.floor(Math.max(0, ms) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function PausedWorkoutDock() {
  const [, setLocation] = useLocation();
  const [summary, setSummary] = useState<WorkoutDraftSummary | null>(null);

  useEffect(() => {
    const refresh = () => {
      const draft = readWorkoutDraft();
      setSummary(draft?.paused ? getWorkoutDraftSummary(draft) : null);
    };
    refresh();
    window.addEventListener(WORKOUT_DRAFT_CHANGE_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(WORKOUT_DRAFT_CHANGE_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  if (!summary) return null;

  const progressLabel = summary.mode === "track" ? "tracked" : "complete";

  return (
    <section
      data-testid="paused-workout-dock"
      role="region"
      aria-label="Paused workout"
      className="relative z-10 mx-auto mb-10 flex w-[calc(100%-1.5rem)] max-w-3xl shrink-0 items-center gap-3 rounded-2xl border border-[#dedbd4] bg-[#fbfaf7] px-3 py-2.5 text-[#25231f] shadow-[0_8px_24px_rgba(0,0,0,.16)] sm:px-4"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#111111] text-white" aria-hidden="true">
        <Dumbbell className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#c2410c]">Workout paused</p>
        <p className="truncate text-sm font-semibold" title={summary.workoutName}>{summary.workoutName}</p>
        <p className="text-xs text-[#25231f]">
          {summary.freeShoot ? (
            <>
              {summary.freeShoot.made}/{summary.freeShoot.attempted} shots · {summary.freeShoot.zones} zones
              <span aria-hidden="true"> · </span>
              <span>{formatElapsed(summary.elapsedMs)}</span>
            </>
          ) : (
            <>
              {summary.completedCount}/{summary.totalCount} drills {progressLabel}
              <span aria-hidden="true"> · </span>
              <span>{formatElapsed(summary.elapsedMs)}</span>
            </>
          )}
        </p>
      </div>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Discard paused workout"
            title="Discard workout"
            data-testid="button-discard-paused-workout"
            className="h-10 w-10 shrink-0 text-[#716c63] hover:bg-red-50 hover:text-red-700"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard paused workout?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the saved progress for “{summary.workoutName}”. It won’t affect completed training history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep workout</AlertDialogCancel>
            <AlertDialogAction
              destructive
              onClick={clearWorkoutDraft}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-discard-paused-workout"
            >
              Discard workout
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Button
        type="button"
        onClick={() => setLocation("/log?resumeWorkout=1")}
        aria-label={`Resume ${summary.workoutName}`}
        data-testid="button-resume-paused-workout"
        className="h-10 shrink-0 gap-1.5 rounded-lg bg-gradient-to-r from-[#ff7a1a] via-[#ff5b1f] to-[#ed4718] px-3 text-xs font-extrabold uppercase tracking-wide text-black shadow-[0_3px_0_#9e3512] hover:brightness-110"
      >
        <Play className="h-4 w-4 fill-current" />
        Resume
      </Button>
    </section>
  );
}
