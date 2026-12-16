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
    <main className="min-h-[100dvh] w-full bg-[#11100f] px-3 pb-10 pt-4 text-zinc-100 sm:px-6 sm:pt-6">
      <div className="mx-auto max-w-7xl space-y-5">
        <header className="flex min-w-0 items-center justify-between gap-3">
          <h1 className="truncate font-heading text-2xl font-black uppercase tracking-wide text-white sm:text-3xl" data-testid="text-admin-workouts-title">
            Workouts
          </h1>
          <Button
            type="button"
            onClick={onCreate}
            className="h-10 shrink-0 gap-1.5 border border-white/15 bg-white/[0.04] px-3 text-white hover:border-white/40 hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-white"
            data-testid="button-create-admin-workout"
          >
            <Plus className="h-4 w-4" />
            <span>Create</span>
          </Button>
        </header>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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

        {isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="aspect-[3/4] animate-pulse rounded-2xl border border-white/10 bg-white/[0.04]" />
            ))}
          </div>
        ) : filtered.length ? (
          <section aria-label="All workouts">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-heading text-lg font-black uppercase tracking-wide text-white">All Workouts</h2>
              <span className="text-xs tabular-nums text-zinc-500">{filtered.length}</span>
            </div>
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
                        className="h-8 w-8 text-zinc-300 hover:bg-white/10 hover:text-white"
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
