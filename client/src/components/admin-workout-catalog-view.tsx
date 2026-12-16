import { useMemo, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { nativeFetch } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { WorkoutPreviewCard } from "@/components/workout-preview-card";
import { WorkoutPreviewDialog } from "@/components/workout-preview-dialog";
import type { WorkoutPreviewDetails } from "@/components/workout-preview-dialog";
import type { WorkoutCoverDrill } from "@/components/workout-cover";
import type { Drill, Workout, WorkoutDrill } from "@shared/schema";
import { Layers, Pencil, Plus, Search, Trash2 } from "lucide-react";

type WorkoutDetail = {
  workout: Workout;
  drills: Array<WorkoutDrill & { drill: Drill }>;
};

export function AdminWorkoutCatalogView({
  workouts,
  isLoading,
  onCreate,
  onEdit,
  onDelete,
}: {
  workouts: Workout[];
  isLoading: boolean;
  onCreate: () => void;
  onEdit: (workout: Workout) => void;
  onDelete: (workout: Workout) => void;
}) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<{ workout: Workout; preview: WorkoutPreviewDetails } | null>(null);

  const detailQueries = useQueries({
    queries: workouts.map((workout) => ({
      queryKey: ["/api/workouts", workout.id],
      queryFn: async () => {
        const response = await nativeFetch(`/api/workouts/${workout.id}`);
        if (!response.ok) throw new Error(`Could not load ${workout.name}`);
        return response.json() as Promise<WorkoutDetail>;
      },
      staleTime: 60_000,
    })),
  });

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return workouts
      .map((workout, index) => ({ workout, index, detail: detailQueries[index]?.data }))
      .filter(({ workout, detail }) => !query
        || workout.name.toLocaleLowerCase().includes(query)
        || Boolean(workout.description?.toLocaleLowerCase().includes(query))
        || Boolean(detail?.drills.some(({ drill }) => drill.title.toLocaleLowerCase().includes(query))))
      .map(({ workout, index, detail }) => ({
        workout,
        number: String(index + 1),
        drills: (detail?.drills ?? []).map((entry): WorkoutCoverDrill => ({
          defaultDuration: entry.defaultDuration,
          defaultSets: entry.defaultSets,
          defaultReps: entry.defaultReps,
          coachingNotes: entry.coachingNotes,
          drill: entry.drill,
        })),
      }));
  }, [detailQueries, search, workouts]);

  const openPreview = (workout: Workout, number: string, drills: WorkoutCoverDrill[]) => {
    setSelected({
      workout,
      preview: {
        name: workout.name,
        description: workout.description,
        number,
        estimatedDuration: workout.estimatedDuration,
        drills,
      },
    });
  };

  return (
    <main className="flex h-[calc(100dvh-13rem)] min-h-[300px] w-full flex-col overflow-hidden bg-[#11100f] px-3 pb-3 pt-1 text-zinc-100 sm:px-6">
      <div className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col gap-4">
        <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative block w-full sm:max-w-xs">
            <span className="sr-only">Search workouts</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search workouts"
              className="h-10 border-white/10 bg-white/[0.035] pl-9 text-white placeholder:text-zinc-500 focus-visible:ring-white/60"
              data-testid="input-search-admin-workouts"
            />
          </label>
          <span className="text-xs font-semibold uppercase tracking-[0.12em] text-zinc-500">
            {filtered.length} {filtered.length === 1 ? "workout" : "workouts"}
          </span>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-16 pr-1">
        {isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="aspect-[3/4] animate-pulse rounded-2xl border border-white/10 bg-white/[0.04]" />
            ))}
          </div>
        ) : filtered.length ? (
          <section aria-label="All workouts">
            <div className="grid grid-cols-2 items-start gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.map(({ workout, number, drills }) => (
                <WorkoutPreviewCard
                  key={workout.id}
                  name={workout.name}
                  description={workout.description}
                  number={number}
                  estimatedDuration={workout.estimatedDuration}
                  drills={drills}
                  drillCount={drills.length}
                  articleTestId={`workout-row-${workout.id}`}
                  startTestId={`button-preview-admin-workout-${workout.id}`}
                  startLabel="Preview"
                  startAriaLabel={`Preview ${workout.name}`}
                  onStart={() => openPreview(workout, number, drills)}
                  footerActions={(
                    <>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${workout.name}`}
                        title="Edit workout"
                        onClick={() => onEdit(workout)}
                        className="h-10 w-10 rounded-full border border-white/15 bg-white/[0.04] text-zinc-300 transition hover:border-white/50 hover:bg-white/[0.08] hover:text-white hover:shadow-[0_0_12px_rgba(255,255,255,0.18)] focus-visible:ring-2 focus-visible:ring-white"
                        data-testid={`button-edit-workout-${workout.id}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <button
                            type="button"
                            aria-label={`Delete ${workout.name}`}
                            title="Delete workout"
                            className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition hover:bg-red-500/10 hover:text-red-300"
                            data-testid={`button-delete-workout-${workout.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete workout?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Delete “{workout.name}”? This cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction destructive onClick={() => onDelete(workout)}>
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </>
                  )}
                />
              ))}
            </div>
          </section>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-white/[0.025] px-5 py-12 text-center">
            <Layers className="mx-auto mb-3 h-9 w-9 text-zinc-600" />
            <p className="font-heading text-lg font-black uppercase text-white">
              {search.trim() ? "No matching workouts" : "No workouts yet"}
            </p>
            {!search.trim() && (
              <Button type="button" onClick={onCreate} className="mt-4 bg-white text-black hover:bg-zinc-200" data-testid="button-create-first-workout">
                <Plus className="mr-2 h-4 w-4" />
                Create Workout
              </Button>
            )}
          </div>
        )}
        </div>
      </div>

      <WorkoutPreviewDialog
        workout={selected?.preview ?? null}
        open={Boolean(selected)}
        onOpenChange={(open) => { if (!open) setSelected(null); }}
        onStart={() => {
          if (!selected) return;
          const workout = selected.workout;
          setSelected(null);
          onEdit(workout);
        }}
        actionLabel="Edit Workout"
      />
    </main>
  );
}
