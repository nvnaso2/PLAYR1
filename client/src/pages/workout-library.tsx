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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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

  const { playr1Items, userCreatedItems } = useMemo(() => {
    const entries = (data ?? []).map(({ workout, drills }) => ({
      userId: workout.userId,
      item: {
        id: workout.id,
        name: workout.name,
        description: workout.description,
        estimatedDuration: workout.estimatedDuration,
        category: workout.category,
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
      <h1 className="mb-4 shrink-0 font-heading text-xl font-black uppercase tracking-wide text-white sm:text-2xl">Workout Library</h1>
      <Tabs defaultValue="playr1" className="flex min-h-0 flex-1 flex-col">
        <TabsList className="grid h-auto w-full max-w-[560px] shrink-0 grid-cols-2 gap-1 rounded-xl border border-border/60 bg-muted/30 p-1" data-testid="tabs-workout-library">
          <TabsTrigger
            value="playr1"
            className="h-9 gap-1.5 rounded-lg px-2 text-[11px] data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-sm sm:text-sm"
            data-testid="tab-playr1-workouts"
          >
            PLAYR1 Workouts
          </TabsTrigger>
          <TabsTrigger
            value="user-created"
            className="h-9 gap-1.5 rounded-lg px-2 text-[11px] data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-sm sm:text-sm"
            data-testid="tab-user-created-workouts"
          >
            User Created Workouts
          </TabsTrigger>
        </TabsList>
        <TabsContent value="playr1" className="mt-3 flex min-h-0 flex-1 flex-col">
          <WorkoutLibraryBrowser
            items={playr1Items}
            onStartWorkout={(workoutId) => navigate(`/log?workoutId=${encodeURIComponent(workoutId)}`)}
            showTitle={false}
            isLoading={isLoading}
            layout="rows"
            emptyCollectionMessage="No PLAYR1 workouts are available yet."
          />
        </TabsContent>
        <TabsContent value="user-created" className="mt-3 flex min-h-0 flex-1 flex-col">
          <WorkoutLibraryBrowser
            items={userCreatedItems}
            onStartWorkout={(workoutId) => navigate(`/log?workoutId=${encodeURIComponent(workoutId)}`)}
            showTitle={false}
            isLoading={isLoading}
            layout="rows"
            emptyCollectionMessage="You haven’t created any workouts yet."
          />
        </TabsContent>
      </Tabs>
    </main>
  );
}
