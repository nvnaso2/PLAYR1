import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import workoutOneCover from "@/assets/onboarding-workout-covers/workout-1-cover-cropped.png";
import workoutTwoCover from "@/assets/onboarding-workout-covers/workout-2-cover-cropped.png";
import workoutThreeCover from "@/assets/onboarding-workout-covers/workout-3-cover-cropped.png";
import { WorkoutLibraryBrowser, type WorkoutLibraryItem } from "@/components/workout-library-browser";
import { DAY_TWO_RANGE_WORKOUT_ID } from "@/lib/day-two-workout-art";
import { DAY_THREE_VOLUME_WORKOUT_ID } from "@/lib/day-three-workout-art";
import { DAY_FIVE_GAME_LIKE_WORKOUT_ID } from "@shared/onboarding-workout-ids";
import type { Drill, Workout, WorkoutDrill } from "@shared/schema";

type WorkoutLibraryResponse = Array<{
  workout: Workout;
  drills: Array<WorkoutDrill & { drill: Drill }>;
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
  const { data, isLoading, isError, refetch } = useQuery<WorkoutLibraryResponse>({
    queryKey: ["/api/workouts/library"],
  });

  const items = useMemo(() => {
    const apiItems: WorkoutLibraryItem[] = (data ?? []).map(({ workout, drills }) => ({
      id: workout.id,
      name: workout.name,
      description: workout.description,
      estimatedDuration: workout.estimatedDuration,
      category: workout.category,
      drills,
    }));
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
    return [...featured, ...apiItems.filter((item) => !featuredIds.has(item.id))];
  }, [data]);

  if (isLoading) {
    return <main className="mx-auto flex h-full max-w-7xl items-center justify-center p-4 text-sm text-muted-foreground sm:p-6">Loading workout library…</main>;
  }
  if (isError) {
    return (
      <main className="mx-auto flex h-full max-w-7xl flex-col items-center justify-center gap-3 p-4 text-center sm:p-6">
        <p className="text-sm text-zinc-300">Unable to load the workout library.</p>
        <button type="button" onClick={() => void refetch()} className="text-sm font-semibold text-orange-400 hover:text-orange-300">Try again</button>
      </main>
    );
  }

  return (
    <main className="mx-auto flex h-full max-w-7xl flex-col overflow-hidden p-4 sm:p-6" data-testid="page-workout-library">
      <WorkoutLibraryBrowser
        items={items}
        onStartWorkout={(workoutId) => navigate(`/log?workoutId=${encodeURIComponent(workoutId)}`)}
      />
    </main>
  );
}
