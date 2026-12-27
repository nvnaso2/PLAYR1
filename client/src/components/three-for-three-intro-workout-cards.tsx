import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { WorkoutCover, type WorkoutCoverDrill } from "@/components/workout-cover";
import { Skeleton } from "@/components/ui/skeleton";
import { localDateKey } from "@/lib/local-date-key";
import { getEstimatedDrillDurationMinutes } from "@shared/drill-duration";
import { selectDailyDrillSuggestions } from "@shared/daily-drill-recommendations";
import { selectDailyProWorkout } from "@shared/daily-pro-workout";
import { SHOOTING_BASELINE_DRILL_TITLES } from "@shared/shooting-baseline";
import type { Drill } from "@shared/schema";

function toCoverDrill(drill: Drill): WorkoutCoverDrill {
  return {
    drill,
    defaultDuration: getEstimatedDrillDurationMinutes(drill),
    defaultSets: null,
    defaultReps: null,
  };
}

function normalizedTitle(title: string) {
  return title.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function ThreeForThreeIntroWorkoutCards() {
  const { user } = useAuth();
  const { data: drillLibrary = [], isLoading } = useQuery<Drill[]>({
    queryKey: ["/api/drills"],
    staleTime: 5 * 60_000,
  });
  const { data: setupData } = useQuery<{ answers?: Record<string, any> }>({
    queryKey: ["/api/player-setup"],
    enabled: !!user,
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <div className="mt-4 flex gap-2 overflow-hidden" aria-label="Loading challenge workouts">
        {[0, 1, 2].map((card) => <Skeleton key={card} className="aspect-[3/4] min-w-0 flex-1 rounded-xl" />)}
      </div>
    );
  }

  const answers = setupData?.answers ?? {};
  const dateKey = localDateKey(new Date());
  const profile = {
    userId: user?.id,
    positions: Array.isArray(answers.positions) ? answers.positions : [],
    currentSituation: typeof answers.currentSituation === "string" ? answers.currentSituation : null,
    experienceYears: typeof answers.experienceYears === "number" || typeof answers.experienceYears === "string"
      ? answers.experienceYears
      : null,
    sessionLengthMinutes: Number.isFinite(Number(answers.sessionLengthMinutes))
      ? Number(answers.sessionLengthMinutes)
      : null,
    skillRankings: answers.skillRankings,
  };
  const suggestedDrills = selectDailyDrillSuggestions(drillLibrary, profile, dateKey);
  const personalizedDrills = selectDailyProWorkout(drillLibrary, profile, dateKey);
  const baselineDrills = Object.values(SHOOTING_BASELINE_DRILL_TITLES).flatMap((title) => {
    const matches = drillLibrary.filter((drill) => normalizedTitle(drill.title) === normalizedTitle(title));
    const drill = matches.find((item) => item.userId == null) ?? matches[0];
    return drill ? [drill] : [];
  });
  const builderDrills = suggestedDrills.length ? suggestedDrills : drillLibrary.slice(0, 3);
  const cards: Array<{
    name: string;
    number: string;
    description: string;
    drills: Drill[];
    emptyMessage: string;
  }> = [
    {
      name: "Shooting Baseline",
      number: "01",
      description: "Record your starting shooting results.",
      drills: baselineDrills.slice(0, 3),
      emptyMessage: "SHOOTING BASELINE",
    },
    {
      name: "Build a Workout",
      number: "02",
      description: "Choose drills and create a session.",
      drills: builderDrills.slice(0, 3),
      emptyMessage: "BUILD A WORKOUT",
    },
    {
      name: "Personalized Workout",
      number: "03",
      description: "Train with a session tailored to you.",
      drills: personalizedDrills.slice(0, 3),
      emptyMessage: "PERSONALIZED SESSION",
    },
  ];

  return (
    <div className="mt-4 -mx-1" aria-label="The three challenge workouts" data-testid="three-for-three-intro-workout-cards">
      <div className="flex snap-x gap-2 overflow-x-auto px-1 pb-1">
        {cards.map((card) => (
          <article key={card.number} className="min-w-[100px] max-w-[132px] flex-1 snap-start overflow-hidden rounded-xl border border-white/20 bg-white shadow-[0_8px_22px_rgba(0,0,0,.28)]">
            <WorkoutCover
              name={card.name}
              number={card.number}
              description={card.description}
              drills={card.drills.map(toCoverDrill)}
              emptyMessage={card.emptyMessage}
            />
          </article>
        ))}
      </div>
    </div>
  );
}
