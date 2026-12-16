import { DialogClose, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { WorkoutCover, type WorkoutCoverDrill } from "@/components/workout-cover";
import { getWorkoutPreviewSummary } from "@/lib/workout-preview-summary";
import { Play, X } from "lucide-react";

export type WorkoutPreviewDetails = {
  name: string;
  description?: string | null;
  number: string;
  status?: string | null;
  estimatedDuration?: number | null;
  drills: WorkoutCoverDrill[];
  coachingNotesLabel?: string;
};

type WorkoutPreviewDialogProps = {
  workout: WorkoutPreviewDetails | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStart: () => void;
  actionLabel?: string;
};

export function WorkoutPreviewDialog({ workout, open, onOpenChange, onStart, actionLabel = "Start Workout" }: WorkoutPreviewDialogProps) {
  const summary = workout ? getWorkoutPreviewSummary(workout.estimatedDuration, workout.drills) : null;
  const summaryParts = summary ? [
    `${summary.drillCount} drill${summary.drillCount === 1 ? "" : "s"}`,
    summary.duration != null ? `${summary.duration} min` : null,
    summary.shots != null ? `${summary.shots} shots` : null,
    summary.reps != null ? `${summary.reps} reps` : null,
  ].filter(Boolean) : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="flex h-[92dvh] max-h-[900px] w-[calc(100vw-1rem)] max-w-3xl flex-col overflow-hidden border border-zinc-700 bg-[#101012] p-2 text-white shadow-[0_24px_80px_rgba(0,0,0,.7)] sm:p-3 [&>button.absolute]:hidden"
        data-testid="dialog-workout-preview"
      >
        {workout && summary && (
          <>
            <DialogHeader className="sr-only">
              <DialogTitle>Preview {workout.name}</DialogTitle>
              <DialogDescription>{summaryParts.join(" · ")}</DialogDescription>
            </DialogHeader>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-xl border border-[#dedbd4] bg-[#fbfaf7] text-[#25231f]">
              <WorkoutCover
                name={workout.name}
                description={workout.description}
                number={workout.number}
                status={workout.status}
                estimatedDuration={workout.estimatedDuration}
                drills={workout.drills}
                coachingNotesLabel={workout.coachingNotesLabel}
                presentation="detail"
                showAllDrills
                headerAction={(
                  <DialogClose asChild>
                    <button
                      type="button"
                      aria-label="Close workout preview"
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#dedbd4] bg-white/90 text-[#5d5952] transition hover:border-[#ec6b31] hover:text-[#ec6b31] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ec6b31]"
                      data-testid="button-close-workout-preview"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </DialogClose>
                )}
              />
            </div>
            <footer className="flex shrink-0 flex-col gap-3 rounded-xl border border-white/10 bg-[#101012] px-3 py-3 text-white sm:flex-row sm:items-center sm:justify-between sm:px-4">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wide text-zinc-300" data-testid="text-workout-preview-summary">
                {summaryParts.join(" · ")}
              </p>
              <Button
                type="button"
                onClick={onStart}
                disabled={workout.drills.length === 0}
                className="min-h-11 w-full rounded-lg bg-gradient-to-r from-[#ff7a1a] via-[#ff5b1f] to-[#ed4718] px-6 font-extrabold text-black shadow-[0_3px_0_#9e3512] hover:brightness-110 sm:w-auto"
                data-testid={`button-start-preview-workout-${workout.number}`}
              >
                <Play className="mr-2 h-4 w-4 fill-current" />
                {actionLabel}
              </Button>
            </footer>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
