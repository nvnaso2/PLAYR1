import { DialogClose, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { WorkoutCover, type WorkoutCoverDrill } from "@/components/workout-cover";
import { getWorkoutPreviewSummary } from "@/lib/workout-preview-summary";
import { LoaderCircle, Play, X } from "lucide-react";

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
  isStarting?: boolean;
  actionLabel?: string;
};

export function WorkoutPreviewDialog({
  workout,
  open,
  onOpenChange,
  onStart,
  isStarting = false,
  actionLabel = "Start Workout",
}: WorkoutPreviewDialogProps) {
  const summary = workout ? getWorkoutPreviewSummary(workout.estimatedDuration, workout.drills) : null;
  const summaryParts = summary ? [
    `${summary.drillCount} drill${summary.drillCount === 1 ? "" : "s"}`,
    summary.duration != null ? `${summary.duration} min` : null,
    summary.shots != null ? `${summary.shots} shots` : null,
    summary.reps != null ? `${summary.reps} reps` : null,
  ].filter(Boolean) : [];

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => {
      if (!isStarting || nextOpen) onOpenChange(nextOpen);
    }}>
      <DialogContent
        className="flex h-[calc(100dvh-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px)-1rem)] max-h-none w-[calc(100vw-1rem)] max-w-3xl flex-col gap-2 overflow-hidden border-0 bg-transparent p-0 text-white shadow-none sm:h-[92dvh] sm:max-h-[900px] sm:w-[calc(100vw-2rem)] [&>button.absolute]:hidden"
        style={{ top: "calc(50% + 10px)" }}
        data-testid="dialog-workout-preview"
      >
        {workout && summary && (
          <>
            <DialogHeader className="sr-only">
              <DialogTitle>Preview {workout.name}</DialogTitle>
              <DialogDescription>{summaryParts.join(" · ")}</DialogDescription>
            </DialogHeader>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-xl bg-[#fbfaf7] text-[#25231f]">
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
                      disabled={isStarting}
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#dedbd4] bg-white/90 text-[#5d5952] transition hover:border-[#ec6b31] hover:text-[#ec6b31] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ec6b31]"
                      data-testid="button-close-workout-preview"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </DialogClose>
                )}
              />
            </div>
            <footer className="shrink-0 px-1 pb-[calc(env(safe-area-inset-bottom,0px)+0.25rem)]">
              <Button
                type="button"
                onClick={onStart}
                disabled={workout.drills.length === 0 || isStarting}
                className="min-h-11 w-full rounded-lg bg-gradient-to-r from-[#ff7a1a] via-[#ff5b1f] to-[#ed4718] px-6 font-extrabold text-black shadow-[0_3px_0_#9e3512] hover:brightness-110 sm:w-auto"
                data-testid={`button-start-preview-workout-${workout.number}`}
              >
                {isStarting
                  ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                  : <Play className="mr-2 h-4 w-4 fill-current" />}
                {isStarting ? "Loading workout…" : actionLabel}
              </Button>
            </footer>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
