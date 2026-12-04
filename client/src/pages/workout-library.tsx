import { useMemo } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import workoutOneCover from "@/assets/onboarding-workout-covers/workout-1-cover-cropped.png";
import workoutTwoCover from "@/assets/onboarding-workout-covers/workout-2-cover-cropped.png";
import workoutThreeCover from "@/assets/onboarding-workout-covers/workout-3-cover-cropped.png";
import { WorkoutLibraryBrowser, type WorkoutLibraryItem } from "@/components/workout-library-browser";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { DAY_TWO_RANGE_WORKOUT_ID } from "@/lib/day-two-workout-art";
import { DAY_THREE_VOLUME_WORKOUT_ID } from "@/lib/day-three-workout-art";
import { DAY_FIVE_GAME_LIKE_WORKOUT_ID } from "@shared/onboarding-workout-ids";
import type { Drill, Workout, WorkoutDrill } from "@shared/schema";

type WorkoutLibraryResponse = Array<{
  workout: Workout;
  drills: Array<WorkoutDrill & { drill: Drill }>;
  savedCopyId?: string | null;
}>;

const featuredWorkouts: Array<{
  id: string;
  name: string;
  summary: string;
  number: string;
  coverUrl: string;
}> = [
  {
    id: DAY_THREE_VOLUME_WORKOUT_ID,
    name: "Volume Workout",
    summary: "200-shot recommended session",
    number: "1",
    coverUrl: workoutOneCover,
  },
  {
    id: DAY_TWO_RANGE_WORKOUT_ID,
    name: "Find Your Shooting Range",
    summary: "125-shot recommended session",
    number: "2",
    coverUrl: workoutTwoCover,
  },
  {
    id: DAY_FIVE_GAME_LIKE_WORKOUT_ID,
    name: "Game-Like Reps",
    summary: "140-shot recommended session",
    number: "3",
    coverUrl: workoutThreeCover,
  },
];

export default function WorkoutLibraryPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { data, isLoading, isError, refetch } = useQuery<WorkoutLibraryResponse>({
    queryKey: ["/api/workouts/library"],
  });
  const saveWorkoutMutation = useMutation({
    mutationFn: async (workout: WorkoutLibraryItem) => {
      const response = await apiRequest("POST", "/api/workouts", {
        name: workout.name,
        ...(workout.description ? { description: workout.description } : {}),
        ...(workout.category ? { category: workout.category } : {}),
        ...(workout.estimatedDuration != null ? { estimatedDuration: workout.estimatedDuration } : {}),
        drillEntries: workout.drills.map((entry) => ({
          drillId: entry.drillId,
          variationId: entry.variationId ?? null,
          defaultDuration: entry.defaultDuration ?? null,
          defaultSets: entry.defaultSets ?? null,
          defaultReps: entry.defaultReps ?? null,
          coachingNotes: entry.coachingNotes ?? null,
        })),
      });
      return response.json();
    },
    onSuccess: (_savedWorkout, workout) => {
      queryClient.invalidateQueries({ queryKey: ["/api/workouts/personal"] });
      queryClient.invalidateQueries({ queryKey: ["/api/workouts/library"] });
      toast({ title: "Workout saved", description: `${workout.name} was added to My Workouts.` });
    },
    onError: (error: Error) => {
      toast({ title: "Could not save workout", description: error.message, variant: "destructive" });
    },
  });

  const { playr1Items, userCreatedItems } = useMemo(() => {
    const entries = (data ?? []).map(({ workout, drills, savedCopyId }) => ({
      userId: workout.userId,
      item: {
        id: workout.id,
        name: workout.name,
        description: workout.description,
        estimatedDuration: workout.estimatedDuration,
        category: workout.category,
        savedCopyId: savedCopyId ?? null,
        drills,
      } satisfies WorkoutLibraryItem,
    }));
    const apiItems = entries.filter(({ userId }) => userId === null).map(({ item }) => item);
    const userCreated = entries.filter(({ userId }) => userId !== null).map(({ item }) => item);
    const byId = new Map(apiItems.map((item) => [item.id, item]));
    const featuredIds = new Set(featuredWorkouts.map((workout) => workout.id));
    const featured = featuredWorkouts.map((metadata): WorkoutLibraryItem => {
      const saved = byId.get(metadata.id);
      return saved
        ? { ...saved, name: metadata.name, summary: metadata.summary, number: metadata.number, coverUrl: metadata.coverUrl }
        : {
            id: metadata.id,
            name: metadata.name,
            summary: metadata.summary,
            number: metadata.number,
            coverUrl: metadata.coverUrl,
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
        onSaveWorkout={(workout) => saveWorkoutMutation.mutate(workout)}
        savingWorkoutId={saveWorkoutMutation.variables?.id ?? null}
        isLoading={isLoading}
      />
    </main>
  );
}
