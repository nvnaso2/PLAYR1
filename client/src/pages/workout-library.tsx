import { useMemo } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { WorkoutLibraryBrowser, type WorkoutLibraryItem } from "@/components/workout-library-browser";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useProUpgrade } from "@/components/pro-upgrade-dialog";
import { DAY_TWO_RANGE_WORKOUT_ID } from "@/lib/day-two-workout-art";
import { DAY_THREE_VOLUME_WORKOUT_ID } from "@/lib/day-three-workout-art";
import { DAY_FIVE_GAME_LIKE_WORKOUT_ID, SHOOTING_BASELINE_WORKOUT_ID } from "@shared/onboarding-workout-ids";
import type { Drill, Workout, WorkoutDrill } from "@shared/schema";
import { filterOutSavedCatalogCopies, isAnalyticsDemoWorkoutId } from "@shared/workout-library-visibility";

type WorkoutLibraryResponse = Array<{
  workout: Workout;
  drills: Array<WorkoutDrill & { drill: Drill }>;
  isLocked?: boolean;
  drillCount?: number;
  savedCopyId?: string | null;
}>;

const featuredWorkouts: Array<{
  id: string;
  name: string;
  number: string;
}> = [
  {
    id: DAY_THREE_VOLUME_WORKOUT_ID,
    name: "Volume Workout",
    number: "1",
  },
  {
    id: DAY_TWO_RANGE_WORKOUT_ID,
    name: "Find Your Shooting Range",
    number: "2",
  },
  {
    id: DAY_FIVE_GAME_LIKE_WORKOUT_ID,
    name: "Game-Like Reps",
    number: "3",
  },
  {
    id: SHOOTING_BASELINE_WORKOUT_ID,
    name: "Shooting Baseline",
    number: "4",
  },
];

function normalizeDrillTitle(title: string): string {
  return title.toLowerCase().replace(/[-–—]/g, " ").replace(/\s+/g, " ").trim();
}

export default function WorkoutLibraryPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { openProOffer } = useProUpgrade();
  const { data, isLoading, isError, refetch } = useQuery<WorkoutLibraryResponse>({
    queryKey: ["/api/workouts/library"],
    staleTime: 0,
    refetchOnMount: "always",
  });
  const saveWorkoutMutation = useMutation({
    mutationFn: async (workout: WorkoutLibraryItem) => {
      const response = await apiRequest(
        "POST",
        `/api/workouts/${encodeURIComponent(workout.id)}/save-copy`,
      );
      return response.json();
    },
    onSuccess: (_savedWorkout, workout) => {
      queryClient.invalidateQueries({ queryKey: ["/api/workouts/personal"] });
      queryClient.invalidateQueries({ queryKey: ["/api/workouts/library"] });
      toast({ title: "Workout saved", description: `${workout.name} was added to Saved Workouts.` });
    },
    onError: (error: Error) => {
      toast({ title: "Could not save workout", description: error.message, variant: "destructive" });
    },
  });

  const { playr1Items, userCreatedItems } = useMemo(() => {
    const diagramsByTitle = new Map<string, NonNullable<Drill["diagramData"]>>();
    for (const entry of data ?? []) {
      for (const workoutDrill of entry.drills) {
        const diagram = workoutDrill.drill.diagramData;
        if (diagram?.elements.length) {
          const key = normalizeDrillTitle(workoutDrill.drill.title);
          if (!diagramsByTitle.has(key)) diagramsByTitle.set(key, diagram);
        }
      }
    }
    const entries = (data ?? []).map(({ workout, drills, isLocked, drillCount, savedCopyId }) => ({
      userId: workout.userId,
      item: {
        id: workout.id,
        name: workout.name,
        description: isLocked
          ? "Preview the first drill. Unlock the full workout with PLAYR1 Pro."
          : workout.description,
        estimatedDuration: workout.estimatedDuration,
        category: workout.category,
        savedCopyId: savedCopyId ?? null,
        isLocked: Boolean(isLocked),
        drillCount: drillCount ?? drills.length,
        drills: drills.map((workoutDrill) => {
          if (workoutDrill.drill.diagramData?.elements.length) return workoutDrill;
          const fallbackDiagram = diagramsByTitle.get(normalizeDrillTitle(workoutDrill.drill.title));
          return fallbackDiagram
            ? { ...workoutDrill, drill: { ...workoutDrill.drill, diagramData: fallbackDiagram } }
            : workoutDrill;
        }),
      } satisfies WorkoutLibraryItem,
    }));
    const apiItems = entries
      .filter(({ userId, item }) => userId === null && !isAnalyticsDemoWorkoutId(item.id))
      .map(({ item }) => item);
    const userOwnedItems = entries.filter(({ userId }) => userId !== null).map(({ item }) => item);
    const userCreated = filterOutSavedCatalogCopies(userOwnedItems, apiItems);
    const byId = new Map(apiItems.map((item) => [item.id, item]));
    const featuredIds = new Set(featuredWorkouts.map((workout) => workout.id));
    const featured = featuredWorkouts.map((metadata): WorkoutLibraryItem => {
      const saved = byId.get(metadata.id);
      return saved
        ? { ...saved, name: metadata.name, number: metadata.number }
        : {
            id: metadata.id,
            name: metadata.name,
            number: metadata.number,
            drills: [],
          };
    });
    return {
      playr1Items: [...featured, ...apiItems.filter((item) => !featuredIds.has(item.id))],
      userCreatedItems: userCreated,
    };
  }, [data]);

  if (isError) {
    return (
      <main className="mx-auto flex h-full max-w-7xl flex-col items-center justify-center gap-3 p-4 text-center sm:p-6">
        <p className="text-sm text-zinc-300">Unable to load the workout library.</p>
        <button type="button" onClick={() => void refetch()} className="text-sm font-semibold text-[#f26a1b] hover:text-[#ff7a2f]">Try again</button>
      </main>
    );
  }

  return (
    <main className="mx-auto flex h-full max-w-7xl flex-col overflow-hidden p-4 sm:p-6" data-testid="page-workout-library">
      <WorkoutLibraryBrowser
        title="Workout Library"
        items={playr1Items}
        sourceTabs={[
          {
            id: "playr1",
            kind: "playr1",
            label: "PLAYR1",
            ariaLabel: "PLAYR1 workouts",
            items: playr1Items,
            emptyMessage: "No PLAYR1 workouts are available yet.",
          },
          {
            id: "user-created",
            kind: "user",
            label: "My Workouts",
            ariaLabel: "User-created workouts",
            items: userCreatedItems,
            emptyMessage: "You haven’t created any workouts yet.",
          },
        ]}
        onCreateWorkout={() => navigate("/drills?build=1&intent=save")}
        onStartWorkout={(workoutId) => navigate(`/log?workoutId=${encodeURIComponent(workoutId)}`)}
        onLockedWorkout={() => openProOffer("Workout Library")}
        previewOnSelect
        onSaveWorkout={(workout) => saveWorkoutMutation.mutate(workout)}
        savingWorkoutId={saveWorkoutMutation.variables?.id ?? null}
        isLoading={isLoading}
      />
    </main>
  );
}
