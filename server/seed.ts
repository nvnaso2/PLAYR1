import { db } from "./db";
import { drills, benchmarks, evaluationAttributes, shotLocations, shotTypes, userProfiles, metricTemplates, drillMetrics, teamClubs, leagues, archetypes, archetypeRoadmapItems, streakChallenges, type ArchetypeTier, type ArchetypeRoadmapItemType, careerProfiles, playerProfiles, friendships, userFollows, friendActivityFeed, groupChallenges, groupChallengeMembers, userStreaks, trainingLogs, trainingLogMetrics, analyticsEvents, workouts, workoutDrills, programs, programItems, programEnrollments, programItemCompletions, feedbackPosts, coachPRequests, coachPUsage, journalEntries, type ShotLocation, type Drill } from "@shared/schema";
import { seedPrograms } from "./seed-programs";
import { users } from "@shared/models/auth";
import { eq, sql, notInArray, inArray, isNull, and, or, like } from "drizzle-orm";
import { readFileSync } from "fs";
import { join } from "path";
import { JOURNAL_PROMPTS } from "@shared/journalPrompts";
import { DAY_FIVE_GAME_LIKE_WORKOUT_ID, SHOOTING_BASELINE_WORKOUT_ID } from "@shared/onboarding-workout-ids";
import { DRILL_TAG_CATALOG_IDS } from "@shared/drill-tag-catalog";
import { seedCanonicalDrillCatalog } from "./canonical-drill-catalog";
import {
  SHOOTING_BASELINE_DRILL_TITLES,
  getShootingBaselineOption,
  type ShootingBaselineDrillKey,
} from "@shared/shooting-baseline";

async function retainOnlyMechanicalFoundationCourse() {
  await db.transaction(async (tx) => {
    // Keep any program still required by a retained event. events.program_id
    // is non-nullable, so detaching those event records would fail at startup.
    const oldPrograms = sql`
      SELECT id
      FROM programs
      WHERE slug <> 'mechanical-foundation-14'
        AND NOT EXISTS (
          SELECT 1 FROM events WHERE events.program_id = programs.id
        )
    `;
    await tx.execute(sql`
      DELETE FROM program_item_completions
      WHERE enrollment_id IN (
        SELECT id FROM program_enrollments
        WHERE program_id IN (${oldPrograms})
      )
      OR program_item_id IN (
        SELECT id FROM program_items
        WHERE program_id IN (${oldPrograms})
      )
    `);
    await tx.execute(sql`
      DELETE FROM program_enrollments
      WHERE program_id IN (${oldPrograms})
    `);
    await tx.execute(sql`
      DELETE FROM archetype_tier_programs
      WHERE program_id IN (${oldPrograms})
    `);
    await tx.execute(sql`
      DELETE FROM program_items
      WHERE program_id IN (${oldPrograms})
    `);
    await tx.execute(sql`
      DELETE FROM programs
      WHERE slug <> 'mechanical-foundation-14'
    `);
  });
}

const sampleDrills = [
  // Ball Handling
  {
    title: "Basic Crossover",
    description: "Master the fundamental crossover move to change directions and create space from your defender.",
    category: "ball-handling" as const,
    difficulty: "beginner" as const,
    duration: 300,
    equipment: ["Basketball"],
    tips: ["Keep your eyes up", "Stay low in your stance", "Use your fingertips, not your palm"],
    isFeatured: true
  },
  {
    title: "Between the Legs",
    description: "Learn to protect the ball while moving laterally using the between-the-legs dribble.",
    category: "ball-handling" as const,
    difficulty: "intermediate" as const,
    duration: 420,
    equipment: ["Basketball"],
    tips: ["Practice stationary first", "Step wide to create space", "Keep the ball tight to your body"],
    isFeatured: true
  },
  {
    title: "Hesitation Dribble",
    description: "Use the hesitation move to freeze defenders and create attacking opportunities.",
    category: "ball-handling" as const,
    difficulty: "intermediate" as const,
    duration: 360,
    equipment: ["Basketball"],
    tips: ["Sell the pause", "Explode out of the hesitation", "Keep your head up to read the defense"],
    isFeatured: false
  },
  {
    title: "Combo Moves Series",
    description: "Chain multiple moves together: crossover to between-the-legs to behind-the-back.",
    category: "ball-handling" as const,
    difficulty: "advanced" as const,
    duration: 600,
    equipment: ["Basketball", "Cones"],
    tips: ["Start slow and build speed", "Focus on smooth transitions", "Practice both directions"],
    isFeatured: true
  },
  {
    title: "Weighted Ball Drills",
    description: "Use a Handlz weighted basketball to build strength and improve ball control.",
    category: "ball-handling" as const,
    difficulty: "intermediate" as const,
    duration: 480,
    equipment: ["Handlz Weighted Basketball"],
    tips: ["Start with basic dribbles", "Focus on control over speed", "Your regular ball will feel lighter after"],
    isFeatured: true
  },
  
  // Shooting
  {
    title: "Form Shooting",
    description: "Perfect your shooting form with close-range one-hand shots.",
    category: "shooting" as const,
    difficulty: "beginner" as const,
    duration: 300,
    equipment: ["Basketball", "Hoop"],
    tips: ["Elbow under the ball", "Follow through with your wrist", "Focus on arc"],
    isFeatured: true
  },
  {
    title: "Free Throw Routine",
    description: "Develop a consistent free throw routine for pressure situations.",
    category: "shooting" as const,
    difficulty: "beginner" as const,
    duration: 420,
    equipment: ["Basketball", "Hoop"],
    tips: ["Same routine every time", "Visualize the shot going in", "Breathe and relax"],
    isFeatured: false
  },
  {
    title: "Catch and Shoot",
    description: "Practice receiving the ball and getting into your shot quickly.",
    category: "shooting" as const,
    difficulty: "intermediate" as const,
    duration: 480,
    equipment: ["Basketball", "Hoop", "Partner or Rebounder"],
    tips: ["Square up on the catch", "Keep your hands ready", "Shoot in rhythm"],
    isFeatured: true
  },
  {
    title: "Pull-Up Jumper",
    description: "Master the mid-range pull-up shot off the dribble.",
    category: "shooting" as const,
    difficulty: "advanced" as const,
    duration: 540,
    equipment: ["Basketball", "Hoop"],
    tips: ["Gather the ball cleanly", "Jump straight up", "Maintain balance"],
    isFeatured: false
  },
  
  // Passing
  {
    title: "Chest Pass Fundamentals",
    description: "Learn proper technique for accurate chest passes.",
    category: "passing" as const,
    difficulty: "beginner" as const,
    duration: 240,
    equipment: ["Basketball", "Partner or Wall"],
    tips: ["Step into your pass", "Snap your thumbs down", "Follow through to your target"],
    isFeatured: false
  },
  {
    title: "Bounce Pass Drill",
    description: "Practice bounce passes that hit your teammate at their waist.",
    category: "passing" as const,
    difficulty: "beginner" as const,
    duration: 240,
    equipment: ["Basketball", "Partner"],
    tips: ["Aim for 2/3 of the way to your target", "Put backspin on the ball", "Lead your receiver"],
    isFeatured: false
  },
  {
    title: "No-Look Passing",
    description: "Develop court vision and deception with no-look passes.",
    category: "passing" as const,
    difficulty: "advanced" as const,
    duration: 360,
    equipment: ["Basketball", "Partners"],
    tips: ["See the whole floor", "Use peripheral vision", "Sell the fake"],
    isFeatured: true
  },
  
  // Finishing
  {
    title: "Layup Fundamentals",
    description: "Master the basic layup from both sides of the basket.",
    category: "finishing" as const,
    difficulty: "beginner" as const,
    duration: 300,
    equipment: ["Basketball", "Hoop"],
    tips: ["Use the backboard", "Protect with off-hand", "Focus on soft touch"],
    isFeatured: false
  },
  {
    title: "Floater",
    description: "Learn the runner/floater to finish over bigger defenders.",
    category: "finishing" as const,
    difficulty: "intermediate" as const,
    duration: 420,
    equipment: ["Basketball", "Hoop"],
    tips: ["High release point", "Soft touch", "Practice from different angles"],
    isFeatured: true
  },
  {
    title: "Euro Step",
    description: "Use the Euro step to evade shot blockers and finish at the rim.",
    category: "finishing" as const,
    difficulty: "advanced" as const,
    duration: 480,
    equipment: ["Basketball", "Hoop"],
    tips: ["Gather and read the defense", "Long first step", "Change levels"],
    isFeatured: true
  },
  
  // Defense
  {
    title: "Defensive Stance",
    description: "Build the foundation of great defense with proper stance and footwork.",
    category: "defense" as const,
    difficulty: "beginner" as const,
    duration: 300,
    equipment: ["None"],
    tips: ["Stay low", "Keep your hands active", "Stay on the balls of your feet"],
    isFeatured: false
  },
  {
    title: "Closeout Drill",
    description: "Practice closing out on shooters with proper technique.",
    category: "defense" as const,
    difficulty: "intermediate" as const,
    duration: 360,
    equipment: ["Basketball", "Partner"],
    tips: ["Short choppy steps", "High hands", "Don't fly by"],
    isFeatured: true
  },
  {
    title: "Lateral Slides",
    description: "Improve lateral quickness for better on-ball defense.",
    category: "defense" as const,
    difficulty: "beginner" as const,
    duration: 240,
    equipment: ["Cones"],
    tips: ["Don't cross your feet", "Stay low", "Quick push off"],
    isFeatured: false
  },
  
  // Film Session
  {
    title: "Reading Pick and Roll",
    description: "Learn to read and react to pick and roll defense.",
    category: "film-session" as const,
    difficulty: "intermediate" as const,
    duration: 600,
    equipment: ["None (Film Study)"],
    tips: ["Identify the coverage", "Read the defense's reaction", "Make quick decisions"],
    isFeatured: true
  },
  {
    title: "Spacing Concepts",
    description: "Understand proper floor spacing for better team offense.",
    category: "film-session" as const,
    difficulty: "beginner" as const,
    duration: 480,
    equipment: ["None (Film Study)"],
    tips: ["Maintain 12-15 feet between players", "Fill empty spots", "Read the ball movement"],
    isFeatured: false
  },
  
  // Workouts
  {
    title: "30-Minute Ball Handling Workout",
    description: "Complete ball handling session combining multiple drills.",
    category: "workouts" as const,
    difficulty: "intermediate" as const,
    duration: 1800,
    equipment: ["Basketball", "Cones"],
    tips: ["Warm up properly", "Push yourself on each drill", "Cool down and stretch"],
    isFeatured: true
  },
  {
    title: "Shooting Workout - 200 Makes",
    description: "Structured shooting workout to get quality reps from different spots.",
    category: "workouts" as const,
    difficulty: "intermediate" as const,
    duration: 2400,
    equipment: ["Basketball", "Hoop"],
    tips: ["Track your makes", "Mix in game-speed shots", "Work on weak areas"],
    isFeatured: false
  },
  {
    title: "Full Court Conditioning",
    description: "Basketball-specific conditioning to improve game endurance.",
    category: "workouts" as const,
    difficulty: "advanced" as const,
    duration: 1800,
    equipment: ["Basketball", "Full Court"],
    tips: ["Stay hydrated", "Push through fatigue", "Simulate game situations"],
    isFeatured: false
  }
];

const dayTwoRangeWorkoutDrills = [
  {
    key: "find-range",
    title: "Find Your Range",
    description: "Take 30 shots from the first hash. Make two in a row from the same spot to step back; miss two in a row to step forward. Continue for 30 total shots. The spot you finish on is your in-game shooting range.",
    category: "shooting" as const,
    difficulty: "beginner" as const,
    duration: 600,
    reps: 30,
    equipment: ["Basketball", "Hoop"],
    tips: ["Start at the first hash", "Two makes in a row: take one step back", "Two misses in a row: take one step forward"],
    trackShots: true,
  },
  {
    key: "elbow-jumpers",
    title: "Elbow Jumpers",
    description: "Take 10 shots at each elbow. Start at the block and spin the ball out to the elbow. Plant your inside foot on the elbow as you catch the ball, then turn, square your shoulders to the basket, and shoot.",
    category: "shooting" as const,
    difficulty: "beginner" as const,
    duration: 480,
    reps: 20,
    equipment: ["Basketball", "Hoop"],
    tips: ["10 shots at each elbow", "Plant your inside foot as you catch", "Square your shoulders before shooting"],
    trackShots: true,
  },
  {
    key: "mid-range-pull-ups",
    title: "Mid-Range Pull-ups",
    description: "Take 8 shots from each of the 5 spots around the court. Start from behind the 3-point line and take 4 shots dribbling left and 4 dribbling right.",
    category: "shooting" as const,
    difficulty: "intermediate" as const,
    duration: 720,
    reps: 40,
    equipment: ["Basketball", "Hoop"],
    tips: ["8 shots at each of 5 spots", "Split each spot: 4 left, 4 right"],
    trackShots: true,
  },
  {
    key: "catch-shoot-threes",
    title: "Catch & Shoot 3's",
    description: "Take 5 shots from each of the 5 spots around the court. Use a rebounder for catch-and-shoot reps, or take stationary shots if training alone.",
    category: "shooting" as const,
    difficulty: "intermediate" as const,
    duration: 600,
    reps: 25,
    equipment: ["Basketball", "Hoop"],
    tips: ["5 shots at each of 5 spots", "Catch-and-shoot with a rebounder, stationary when solo"],
    trackShots: true,
  },
  {
    key: "game-free-throws",
    title: "Free Throws",
    description: "Take 10 free throws, practicing as if you were in a game and following your regular free-throw routine.",
    category: "shooting" as const,
    difficulty: "beginner" as const,
    duration: 300,
    reps: 10,
    equipment: ["Basketball", "Hoop"],
    tips: ["Use your regular pre-shot routine", "Treat every rep like a game free throw"],
    trackShots: true,
  },
  {
    key: "finishing-ball-handling",
    title: "Finishing & Ball Handling",
    description: "Complete 10 regular layups and 10 inside-hand layups on each side. Then start at the top of the key and zig-zag through 5 cone sets, using a crossover, between-the-legs, or behind-the-back move at each cone.",
    category: "finishing" as const,
    difficulty: "beginner" as const,
    duration: 900,
    reps: 40,
    equipment: ["Basketball", "Hoop", "Cones"],
    tips: ["10 regular layups", "10 inside-hand layups on each side", "5 zig-zag cone sets with a change of direction at each cone"],
    trackShots: false,
  },
] as const;

export const DAY_TWO_RANGE_WORKOUT_ID = "playr1-onboarding-day2-find-your-shooting-range";

export async function ensureDayTwoRangeWorkout() {
  const metricRows = await db.select().from(metricTemplates);
  const makesId = metricRows.find((metric) => metric.name === "shots-made")?.id;
  const attemptsId = metricRows.find((metric) => metric.name === "shot-attempts")?.id;
  const coneSetsId = metricRows.find((metric) => metric.name === "cone-sets")?.id;
  if (!makesId || !attemptsId || !coneSetsId) throw new Error("Day 2 workout metric templates are missing");
  const spotRounds: Record<string, Array<[string | undefined, number]>> = {
    "find-range": [[undefined, 30]],
    "elbow-jumpers": [["left-elbow", 10], ["right-elbow", 10]],
    "mid-range-pull-ups": [["left-corner-mid-range", 8], ["wing-left-mid-range", 8], ["top-of-key-3-point", 8], ["wing-right-mid-range", 8], ["right-corner-mid-range", 8]],
    "catch-shoot-threes": [["corner-left", 5], ["wing-left", 5], ["top-of-key", 5], ["wing-right", 5], ["corner-right", 5]],
    "game-free-throws": [["free-throw", 10]],
    "finishing-ball-handling": [[undefined, 40]],
  };
  const extraPresetMetrics: Record<string, Record<string, number>> = {
    "finishing-ball-handling": { [coneSetsId]: 5 },
  };
  const savedDrills: Array<{ drill: Drill; reps: number; duration: number }> = [];
  const metricAssociations: Array<{ drillId: string; metricTemplateId: string; isRequired: boolean; sortOrder: number }> = [];
  for (const item of dayTwoRangeWorkoutDrills) {
    const rounds = spotRounds[item.key];
    const catalogTitle = item.key === "mid-range-pull-ups" ? "Mid Range Pull-ups" : item.title;
    const [drill] = await db.select().from(drills).where(and(eq(drills.title, catalogTitle), isNull(drills.userId))).limit(1);
    if (!drill || !DRILL_TAG_CATALOG_IDS.has(drill.id)) continue;

    savedDrills.push({ drill, reps: item.reps, duration: Math.ceil(item.duration / 60) });
    if (rounds) {
      metricAssociations.push(
        { drillId: drill.id, metricTemplateId: makesId, isRequired: false, sortOrder: 0 },
        { drillId: drill.id, metricTemplateId: attemptsId, isRequired: true, sortOrder: 1 },
      );
      if (extraPresetMetrics[item.key]) {
        metricAssociations.push({ drillId: drill.id, metricTemplateId: coneSetsId, isRequired: true, sortOrder: 2 });
      }
    }
  }

  const [existingWorkout] = await db.select().from(workouts).where(eq(workouts.id, DAY_TWO_RANGE_WORKOUT_ID)).limit(1);
  if (!existingWorkout) {
    await db.insert(workouts).values({
      id: DAY_TWO_RANGE_WORKOUT_ID,
      name: "Find Your Shooting Range",
      description: "A 125-shot shooting session with 40 bonus layups and 5 cone sets. Discover your in-game range, build your mid-range game, and finish with your free-throw routine.",
      userId: null,
      category: "shooting",
      estimatedDuration: 55,
      isFavorite: false,
    });
  }

  const existingLinks = await db.select({ id: workoutDrills.id }).from(workoutDrills).where(eq(workoutDrills.workoutId, DAY_TWO_RANGE_WORKOUT_ID)).limit(1);
  if (existingLinks.length === 0) {
    await db.insert(workoutDrills).values(savedDrills.map(({ drill, reps, duration }, sortOrder) => ({
      workoutId: DAY_TWO_RANGE_WORKOUT_ID,
      drillId: drill.id,
      sortOrder,
      defaultDuration: duration,
      defaultReps: reps,
      coachingNotes: drill.description,
    })));
  }
  await db.delete(drillMetrics).where(inArray(drillMetrics.drillId, savedDrills.filter(({ drill }) => spotRounds[dayTwoRangeWorkoutDrills.find((item) => item.title === drill.title)?.key ?? ""]).map(({ drill }) => drill.id)));
  if (metricAssociations.length) await db.insert(drillMetrics).values(metricAssociations as any);
  console.log("Day 2 Find Your Shooting Range workout is ready");
}

const dayThreeVolumeDrills = [
  { title: "Catch & Shoot 3's", description: "Shoot 20 catch-and-shoot threes from each of the five spots: both corners, both wings, and the top of the key. Use a rebounder, or shoot stationary when training alone.", duration: 900, rounds: [["corner-left", 20], ["wing-left", 20], ["top-of-key", 20], ["wing-right", 20], ["corner-right", 20]] },
  { title: "Mid Range Pull-ups", description: "At each of five mid-range spots, take four pull-ups off a left-hand dribble and four off a right-hand dribble.", duration: 720, rounds: [["left-corner-mid-range", 8], ["wing-left-mid-range", 8], ["top-of-key-3-point", 8], ["wing-right-mid-range", 8], ["right-corner-mid-range", 8]] },
  { title: "Free Throws", description: "Take 25 free throws, practicing as if you were in a game and following your regular free-throw routine.", duration: 420, rounds: [["free-throw", 25]] },
  { title: "Elbow Jumpers", description: "Take 10 shots at each elbow. Start at the block, spin the ball out to the elbow, plant your inside foot, square your shoulders, and shoot.", duration: 480, rounds: [["elbow-left", 10], ["elbow-right", 10]] },
  { title: "Curling Wing 3's", description: "Take 10 shots at each wing. Start at the top of the key, spin the ball to a wing, plant your inside foot, square your shoulders, and shoot.", duration: 600, rounds: [["wing-left", 10], ["wing-right", 10]] },
  { title: "Make X 3's in a Row", description: "Choose one of the five three-point spots and set your X target (3–5 is a good start). Track every attempt until you make X in a row or reach your 5- or 10-minute limit.", duration: 600, rounds: [[undefined, undefined]] },
] as const;

export const DAY_THREE_VOLUME_WORKOUT_ID = "playr1-onboarding-day3-volume-workout";

async function ensureDayThreeVolumeWorkout() {
  const metricRows = await db.select().from(metricTemplates);
  const makesId = metricRows.find((metric) => metric.name === "shots-made")?.id;
  const attemptsId = metricRows.find((metric) => metric.name === "shot-attempts")?.id;
  if (!makesId || !attemptsId) throw new Error("Day 3 shooting metric templates are missing");
  const savedDrills: Array<{ drill: Drill; reps: number; duration: number }> = [];
  const metricAssociations: Array<{ drillId: string; metricTemplateId: string; isRequired: boolean; sortOrder: number }> = [];
  for (const item of dayThreeVolumeDrills) {
    let [drill] = await db.select().from(drills).where(and(eq(drills.title, item.title), isNull(drills.userId))).limit(1);
    if (!drill || !DRILL_TAG_CATALOG_IDS.has(drill.id)) continue;

    const totalReps = item.rounds.reduce((total, [, attempts]) => total + (attempts ?? 0), 0);
    savedDrills.push({ drill, reps: totalReps, duration: Math.ceil(item.duration / 60) });
    metricAssociations.push(
      { drillId: drill.id, metricTemplateId: makesId, isRequired: true, sortOrder: 0 },
      { drillId: drill.id, metricTemplateId: attemptsId, isRequired: true, sortOrder: 1 },
    );
  }
  await db.delete(drillMetrics).where(inArray(drillMetrics.drillId, savedDrills.map(({ drill }) => drill.id)));
  await db.insert(drillMetrics).values(metricAssociations as any);
  const [existing] = await db.select().from(workouts).where(eq(workouts.id, DAY_THREE_VOLUME_WORKOUT_ID)).limit(1);
  if (!existing) await db.insert(workouts).values({
    id: DAY_THREE_VOLUME_WORKOUT_ID, name: "Volume Workout",
    description: "A 200-shot workout built around repeatable shooting volume and a three-point streak challenge.",
    userId: null, category: "shooting", estimatedDuration: 60, isFavorite: false,
  });
  const links = await db.select({ id: workoutDrills.id }).from(workoutDrills).where(eq(workoutDrills.workoutId, DAY_THREE_VOLUME_WORKOUT_ID)).limit(1);
  if (!links.length) await db.insert(workoutDrills).values(savedDrills.map(({ drill, reps, duration }, sortOrder) => ({
    workoutId: DAY_THREE_VOLUME_WORKOUT_ID, drillId: drill.id, sortOrder,
    defaultDuration: duration, defaultReps: reps, coachingNotes: drill.description,
  })));
}

export async function ensureShootingBaselineWorkout() {
  const balanced = getShootingBaselineOption("standard");
  const titles = Object.values(SHOOTING_BASELINE_DRILL_TITLES);
  const catalogDrills = await db.select().from(drills)
    .where(and(isNull(drills.userId), inArray(drills.title, titles)));
  const selectedDrills = titles.map((title) => {
    const drill = catalogDrills.find((candidate) => candidate.title === title);
    if (!drill || !DRILL_TAG_CATALOG_IDS.has(drill.id)) {
      throw new Error(`Shooting Baseline requires the catalog drill "${title}".`);
    }
    return drill;
  });
  const estimatedDuration = selectedDrills.reduce(
    (total, drill) => total + Math.max(1, Math.ceil((drill.duration ?? 0) / 60)),
    0,
  );

  const workoutValues = {
    name: "Shooting Baseline",
    description: "Set your starting shooting percentages with Catch & Shoot 3's, Mid Range Pull-ups, and Free Throws.",
    userId: null,
    category: "shooting" as const,
    estimatedDuration,
    isFavorite: false,
  };
  const [existingWorkout] = await db.select().from(workouts)
    .where(eq(workouts.id, SHOOTING_BASELINE_WORKOUT_ID)).limit(1);
  if (existingWorkout) {
    await db.update(workouts).set(workoutValues)
      .where(eq(workouts.id, SHOOTING_BASELINE_WORKOUT_ID));
  } else {
    await db.insert(workouts).values({
      id: SHOOTING_BASELINE_WORKOUT_ID,
      ...workoutValues,
    });
  }

  const existingLinks = await db.select().from(workoutDrills)
    .where(eq(workoutDrills.workoutId, SHOOTING_BASELINE_WORKOUT_ID));
  for (const [sortOrder, drill] of selectedDrills.entries()) {
    const key = (Object.entries(SHOOTING_BASELINE_DRILL_TITLES)
      .find(([, title]) => title === drill.title)?.[0] as ShootingBaselineDrillKey | undefined);
    if (!key) throw new Error(`Shooting Baseline has no shot target configured for "${drill.title}".`);
    const values = {
      sortOrder,
      defaultDuration: Math.max(1, Math.ceil((drill.duration ?? 0) / 60)),
      defaultSets: null,
      defaultReps: balanced[key],
      coachingNotes: drill.description,
    };
    const existingLink = existingLinks.find((entry) => entry.drillId === drill.id);
    if (existingLink) {
      await db.update(workoutDrills).set(values)
        .where(eq(workoutDrills.id, existingLink.id));
    } else {
      await db.insert(workoutDrills).values({
        workoutId: SHOOTING_BASELINE_WORKOUT_ID,
        drillId: drill.id,
        ...values,
      });
    }
  }
}

type DayFiveWorkoutDrillSeed = {
  title: string;
  description: string;
  duration: number;
  reps: number;
  rounds: Array<[string, number]>;
  diagramData: any;
  reuseExisting?: boolean;
};

const dayFiveGameLikeDrills: DayFiveWorkoutDrillSeed[] = [
  {
    title: "Ball Screen Drill #1",
    description: "Start from the wing a few steps beyond the 3-point line. Dribble toward the middle, simulate a ball screen, and take one of three shots: pull-up three, pull-up mid-range, or side-step mid-range. Complete on both sides.",
    duration: 600, reps: 30, rounds: [["wing-left", 15], ["wing-right", 15]],
    diagramData: { version: 1, elements: [{ id: "s1", type: "start", x: 18, y: 43 }, { id: "c1", type: "screen", x: 33, y: 48 }, { id: "a1", type: "arrow", x: 53, y: 34, startX: 18, startY: 43, controlX: 36, controlY: 56, endX: 53, endY: 34 }, { id: "p1", type: "shot", x: 53, y: 34, shots: 15 }, { id: "p2", type: "shot", x: 82, y: 34, shots: 15 }] },
  },
  {
    title: "Corner to Corner 3's",
    description: "Start in one corner and alternate shots between corners until you reach 20 total shots. Keep running until the drill is complete to simulate quick corner threes and conditioning.",
    duration: 480, reps: 20, rounds: [["corner-left", 10], ["corner-right", 10]],
    diagramData: { version: 1, elements: [{ id: "s1", type: "start", x: 12, y: 87 }, { id: "p1", type: "shot", x: 12, y: 87, shots: 10 }, { id: "p2", type: "shot", x: 88, y: 87, shots: 10 }, { id: "a1", type: "arrow", x: 88, y: 87, startX: 12, startY: 87, endX: 88, endY: 87 }, { id: "a2", type: "arrow", x: 12, y: 90, startX: 88, startY: 90, endX: 12, endY: 90 }] },
    reuseExisting: true,
  },
  {
    title: "Duncan Robinson Drill",
    description: "Start on the wing and spin the ball out to the corner. Chase it and, just before you catch it, plant your inside foot and square to the basket. Drag that foot into a slide that gathers your feet, then shoot.",
    duration: 600, reps: 30, rounds: [["corner-left", 15], ["corner-right", 15]],
    diagramData: { version: 1, elements: [{ id: "s1", type: "start", x: 12, y: 52 }, { id: "s2", type: "start", x: 88, y: 52 }, { id: "p1", type: "shot", x: 12, y: 86, shots: 10 }, { id: "p2", type: "shot", x: 88, y: 86, shots: 10 }, { id: "a1", type: "arrow", x: 12, y: 86, startX: 12, startY: 52, endX: 12, endY: 86 }, { id: "a2", type: "arrow", x: 88, y: 86, startX: 88, startY: 52, endX: 88, endY: 86 }] },
    reuseExisting: true,
  },
  {
    title: "Transition 3's",
    description: "Start near half court. Spin the ball toward the 3-point line and sprint to it as if catching in transition. Use comfortable footwork to catch the ball and shoot.",
    duration: 600, reps: 30, rounds: [["corner-left", 10], ["top-of-key", 10], ["corner-right", 10]],
    diagramData: { version: 1, elements: [{ id: "s1", type: "start", x: 50, y: 6 }, { id: "p1", type: "shot", x: 12, y: 80, shots: 10 }, { id: "p2", type: "shot", x: 50, y: 54, shots: 10 }, { id: "p3", type: "shot", x: 88, y: 80, shots: 10 }, { id: "a1", type: "arrow", x: 12, y: 80, startX: 50, startY: 6, endX: 12, endY: 80 }, { id: "a2", type: "arrow", x: 50, y: 54, startX: 50, startY: 6, endX: 50, endY: 54 }, { id: "a3", type: "arrow", x: 88, y: 80, startX: 50, startY: 6, endX: 88, endY: 80 }] },
  },
  {
    title: "Ball Screen Drill #2",
    description: "Start near half court and simulate a high ball screen. Come off the screen, immediately snake in the opposite direction, then finish with one of three shots. Complete on both sides.",
    duration: 600, reps: 30, rounds: [["wing-left", 15], ["wing-right", 15]],
    diagramData: { version: 1, elements: [{ id: "s1", type: "start", x: 20, y: 8 }, { id: "c1", type: "screen", x: 34, y: 38 }, { id: "p1", type: "shot", x: 24, y: 52, shots: 15 }, { id: "p2", type: "shot", x: 76, y: 52, shots: 15 }, { id: "a1", type: "arrow", x: 24, y: 52, startX: 20, startY: 8, controlX: 40, controlY: 30, endX: 24, endY: 52 }, { id: "a2", type: "arrow", x: 76, y: 52, startX: 80, startY: 8, controlX: 60, controlY: 30, endX: 76, endY: 52 }] },
  },
  {
    title: "Pressure Free Throws",
    description: "Shoot a free throw. Each make adds one point and each miss subtracts two. Continue until you reach 10 points to win or reach −5 points and lose.",
    duration: 300, reps: 10, rounds: [["free-throw", 10]],
    diagramData: { version: 1, elements: [{ id: "p1", type: "shot", x: 50, y: 55, shots: 10 }] },
  },
];

export async function ensureDayFiveGameLikeWorkout() {
  const metricRows = await db.select().from(metricTemplates);
  const makesId = metricRows.find((metric) => metric.name === "shots-made")?.id;
  const attemptsId = metricRows.find((metric) => metric.name === "shot-attempts")?.id;
  if (!makesId || !attemptsId) throw new Error("Day 5 shooting metric templates are missing");

  const saved: Array<{ drill: Drill; reps: number; duration: number; description: string }> = [];
  for (const item of dayFiveGameLikeDrills) {
    const catalogTitle = item.title === "Mid-Range Pull-ups" ? "Mid Range Pull-ups" : item.title;
    const [drill] = await db.select().from(drills).where(and(eq(drills.title, catalogTitle), isNull(drills.userId))).limit(1);
    if (!drill || !DRILL_TAG_CATALOG_IDS.has(drill.id)) continue;

    saved.push({ drill, reps: item.reps, duration: Math.ceil(item.duration / 60), description: item.description });
  }

  const existing = await db.select().from(workouts).where(eq(workouts.id, DAY_FIVE_GAME_LIKE_WORKOUT_ID)).limit(1);
  if (!existing.length) await db.insert(workouts).values({
    id: DAY_FIVE_GAME_LIKE_WORKOUT_ID, name: "Workout #3: Game-Like Reps",
    description: "A 140-shot workout for game-like reps and advanced shooting skills.",
    userId: null, category: "shooting", estimatedDuration: 53, isFavorite: false,
  });
  const oldLinks = await db.select({ id: workoutDrills.id }).from(workoutDrills).where(eq(workoutDrills.workoutId, DAY_FIVE_GAME_LIKE_WORKOUT_ID)).limit(1);
  if (!oldLinks.length) await db.insert(workoutDrills).values(saved.map((entry, sortOrder) => ({
    workoutId: DAY_FIVE_GAME_LIKE_WORKOUT_ID, drillId: entry.drill.id, sortOrder,
    defaultDuration: entry.duration, defaultReps: entry.reps, coachingNotes: entry.description,
  })));
  else {
    for (const [sortOrder, entry] of saved.entries()) {
      await db.update(workoutDrills).set({
        sortOrder,
        defaultDuration: entry.duration,
        defaultReps: entry.reps,
        coachingNotes: entry.description,
      }).where(and(
        eq(workoutDrills.workoutId, DAY_FIVE_GAME_LIKE_WORKOUT_ID),
        eq(workoutDrills.drillId, entry.drill.id),
      ));
    }
  }

  const seededMetricAssociations = saved.flatMap(({ drill }) => [
    { drillId: drill.id, metricTemplateId: makesId, isRequired: false, sortOrder: 0 },
    { drillId: drill.id, metricTemplateId: attemptsId, isRequired: true, sortOrder: 1 },
  ]);
  const seededDrillIds = saved.map(({ drill }) => drill.id);
  await db.delete(drillMetrics).where(inArray(drillMetrics.drillId, seededDrillIds));
  if (seededMetricAssociations.length) await db.insert(drillMetrics).values(seededMetricAssociations as any);
  console.log("Day 5 Game-Like Reps workout is ready");
}

const sampleBenchmarks = [
  { category: "ball-handling" as const, ageGroup: "12-14", averageScore: "6.2", averageMinutesPerWeek: 45, topPercentileScore: "8.5", sampleSize: 1250 },
  { category: "ball-handling" as const, ageGroup: "15-17", averageScore: "6.8", averageMinutesPerWeek: 60, topPercentileScore: "9.0", sampleSize: 2100 },
  { category: "ball-handling" as const, ageGroup: "18-24", averageScore: "7.2", averageMinutesPerWeek: 75, topPercentileScore: "9.2", sampleSize: 1800 },
  { category: "shooting" as const, ageGroup: "12-14", averageScore: "5.8", averageMinutesPerWeek: 50, topPercentileScore: "8.0", sampleSize: 1250 },
  { category: "shooting" as const, ageGroup: "15-17", averageScore: "6.5", averageMinutesPerWeek: 65, topPercentileScore: "8.8", sampleSize: 2100 },
  { category: "shooting" as const, ageGroup: "18-24", averageScore: "7.0", averageMinutesPerWeek: 80, topPercentileScore: "9.0", sampleSize: 1800 },
  { category: "defense" as const, ageGroup: "12-14", averageScore: "6.0", averageMinutesPerWeek: 30, topPercentileScore: "8.2", sampleSize: 1250 },
  { category: "defense" as const, ageGroup: "15-17", averageScore: "6.5", averageMinutesPerWeek: 40, topPercentileScore: "8.5", sampleSize: 2100 },
];

const ARCHETYPE_DEFINITIONS = [
  {
    id: "sharpshooter",
    name: "Sharpshooter",
    tagline: "Give me an inch of space, and it's already going in.",
    description: "The Sharpshooter is a player whose scoring threat from range forces defenses to make impossible choices. Their dedication to shot mechanics, off-ball movement, and repetition is what separates them from average scorers.",
    traits: ["Elite shooting range", "Catch-and-shoot mastery", "Shot creation off the dribble"],
    colorTheme: "blue",
    primaryHex: "#3b82f6",
    drillCategories: ["shooting", "workouts"],
    displayOrder: 1,
  },
  {
    id: "slasher",
    name: "Shot Creator",
    tagline: "I don't need a screen. I make my own daylight.",
    description: "The Shot Creator has mastered the art of generating their own offense. They use advanced ball handling, footwork, and change of pace to manufacture clean looks that other players can't create.",
    traits: ["Advanced ball handling", "One-on-one scoring", "Shot-making off the dribble"],
    colorTheme: "orange",
    primaryHex: "#f97316",
    drillCategories: ["finishing", "ball-handling", "workouts"],
    displayOrder: 2,
  },
  {
    id: "playmaker",
    name: "Swiss Army Knife",
    tagline: "Whatever the team needs tonight, that's what I'll do.",
    description: "The Swiss Army Knife is the glue every team needs. They bring basketball IQ, positional versatility, and an unselfish approach that makes every lineup they're in better.",
    traits: ["Basketball IQ", "Positional versatility", "Selflessness"],
    colorTheme: "slate",
    primaryHex: "#94a3b8",
    drillCategories: ["passing", "ball-handling"],
    displayOrder: 8,
  },
  {
    id: "two-way-lockdown",
    name: "Lockdown Defender",
    tagline: "Whoever you're guarding tonight is having a rough night.",
    description: "The Lockdown Defender has put in the defensive reps to neutralize the best offensive threats on any team. They understand that winning starts with stops and have made elite defense their identity.",
    traits: ["Lateral quickness", "On-ball pressure", "Defensive IQ"],
    colorTheme: "red",
    primaryHex: "#ef4444",
    drillCategories: ["defense", "workouts"],
    displayOrder: 4,
  },
  {
    id: "floor-general",
    name: "Floor General",
    tagline: "The game runs through my hands and through my head.",
    description: "The Floor General is the engine of every team they play on. They combine elite ball handling with an encyclopedic knowledge of the game, dictating tempo and reading defenses to put teammates in the best positions.",
    traits: ["Tempo control", "Court vision", "Leadership under pressure"],
    colorTheme: "teal",
    primaryHex: "#14b8a6",
    drillCategories: ["ball-handling", "passing", "film-session"],
    displayOrder: 3,
  },
  {
    id: "stretch-big",
    name: "Stretch Big",
    tagline: "I'm taller than you and I can shoot over you.",
    description: "The Stretch Big has broken the mold of what a big player looks like. They've developed a reliable outside shot to pull opposing bigs off the floor while anchoring their team's defense inside.",
    traits: ["Mid-range and 3pt shooting", "Post footwork", "Floor spacing"],
    colorTheme: "sky",
    primaryHex: "#0ea5e9",
    drillCategories: ["shooting", "defense", "workouts"],
    displayOrder: 10,
  },
  {
    id: "versatile-wing",
    name: "Playmaking Wing",
    tagline: "I make the right play look easy.",
    description: "The Playmaking Wing uses their positional size and basketball IQ to impact games as both a scorer and a facilitator. They make every lineup they're in more dangerous and harder to guard.",
    traits: ["Positional size", "Secondary playmaking", "Lineup versatility"],
    colorTheme: "indigo",
    primaryHex: "#6366f1",
    drillCategories: ["shooting", "defense", "finishing", "ball-handling"],
    displayOrder: 6,
  },
  {
    id: "glass-cleaner",
    name: "Athletic Slasher",
    tagline: "If there's a gap, I'm already through it.",
    description: "The Athletic Slasher uses speed, explosiveness, and relentless attacking mentality to create scoring opportunities in transition and off penetration. They're a problem that defenses can't solve without fouling.",
    traits: ["First-step burst", "Finishing through contact", "Transition scoring"],
    colorTheme: "green",
    primaryHex: "#22c55e",
    drillCategories: ["workouts", "finishing", "defense"],
    displayOrder: 5,
  },
  {
    id: "rim-protector",
    name: "Rim Protector",
    tagline: "Nothing gets through, No Easy Buckets",
    description: "The Rim Protector anchors the defense with elite shot-blocking instincts and physical presence. Their ability to erase mistakes and alter shots makes their entire team more confident defensively.",
    traits: ["Shot-blocking instincts", "Rebounding", "Defensive anchor presence"],
    colorTheme: "amber",
    primaryHex: "#f59e0b",
    drillCategories: ["workouts", "defense"],
    displayOrder: 9,
  },
  {
    id: "two-way-player",
    name: "Two-Way Player",
    tagline: "I'm here for two reasons 3 & D",
    description: "The Two-Way Player refuses to be a liability on either end of the floor. They've built their game to contribute reliably in both scoring and defense, becoming one of the most valuable and coachable players in any lineup.",
    traits: ["Defensive versatility", "Offensive reliability", "Conditioning & consistency"],
    colorTheme: "purple",
    primaryHex: "#a855f7",
    drillCategories: ["defense", "shooting", "workouts"],
    displayOrder: 7,
  },
];

const communityDemoPlayers = [
  { key: "maya", id: "playr1-demo-maya", firstName: "Maya", lastName: "Torres", city: "Brooklyn", state: "NY", age: 17, skillLevel: "advanced" as const, positions: ["PG"], archetype: "Floor General", headline: "Reads the floor early and makes the extra pass.", bio: "Maya is building a complete lead-guard game around pace, poise, and making the right read. Her current focus is creating advantages without forcing the play.", schoolName: "Brooklyn Arts Academy", teamName: "Brooklyn Select 17U", gradeLevel: "junior", jerseyNumber: 4, aspiration: "college", heightFeet: 5, heightInches: 8, weight: 142, wingspan: "5'10\"", gradYear: 2027, gpa: "3.8", instagram: "@maya.torres" },
  { key: "jalen", id: "playr1-demo-jalen", firstName: "Jalen", lastName: "Brooks", city: "Atlanta", state: "GA", age: 19, skillLevel: "intermediate" as const, positions: ["SG"], archetype: "Shot Creator", headline: "Building a more consistent three-level scoring game.", bio: "Jalen is turning his natural scoring instincts into a more dependable offensive package. He is tracking shot quality, footwork, and decision-making one rep at a time.", schoolName: "Georgia State University", teamName: "Atlanta Metro Hoops", gradeLevel: "college-freshman", jerseyNumber: 11, aspiration: "college", heightFeet: 6, heightInches: 2, weight: 178, wingspan: "6'5\"", gradYear: 2025, gpa: "3.4", instagram: "@jalen.brooks" },
  { key: "imani", id: "playr1-demo-imani", firstName: "Imani", lastName: "Reed", city: "Chicago", state: "IL", age: 16, skillLevel: "beginner" as const, positions: ["SF"], archetype: "Two-Way Player", headline: "Chasing stronger habits on both ends of the floor.", bio: "Imani is learning how to impact every possession with effort, communication, and simple decisions. Her next step is building confidence with the ball in her hands.", schoolName: "Southside Prep", teamName: "Chicago Rise 16U", gradeLevel: "sophomore", jerseyNumber: 22, aspiration: "high-school", heightFeet: 5, heightInches: 7, weight: 135, wingspan: "5'9\"", gradYear: 2028, gpa: "3.7", instagram: "@imani.reed" },
  { key: "noah", id: "playr1-demo-noah", firstName: "Noah", lastName: "Williams", city: "Dallas", state: "TX", age: 21, skillLevel: "advanced" as const, positions: ["PF"], archetype: "Rim Protector", headline: "Turning defense and rebounding into a bigger role.", bio: "Noah brings physicality, communication, and second-effort energy to every lineup. He is sharpening his face-up game while continuing to own the paint defensively.", schoolName: "Dallas College", teamName: "North Texas Select", gradeLevel: "college-sophomore", jerseyNumber: 35, aspiration: "professional-non-nba", heightFeet: 6, heightInches: 7, weight: 218, wingspan: "7'0\"", gradYear: 2026, gpa: "3.2", instagram: "@noah.williams" },
  { key: "zoe", id: "playr1-demo-zoe", firstName: "Zoe", lastName: "Carter", city: "Los Angeles", state: "CA", age: 18, skillLevel: "intermediate" as const, positions: ["C"], archetype: "Glass Cleaner", headline: "Making every possession count around the rim.", bio: "Zoe is becoming the player teammates trust to finish possessions. Her current block is centered on rebounding angles, physical finishes, and conditioning.", schoolName: "Westside High", teamName: "LA Flight 18U", gradeLevel: "senior", jerseyNumber: 15, aspiration: "college", heightFeet: 6, heightInches: 1, weight: 176, wingspan: "6'4\"", gradYear: 2026, gpa: "3.5", instagram: "@zoe.carter" },
  { key: "cam", id: "playr1-demo-cam", firstName: "Cam", lastName: "Foster", city: "Philadelphia", state: "PA", age: 20, skillLevel: "beginner" as const, positions: ["SG"], archetype: "Hustle Guard", headline: "Starting with fundamentals and showing up consistently.", bio: "Cam is rebuilding a relationship with the game through repeatable fundamentals and consistent sessions. The goal is simple: become more comfortable every time he steps on the floor.", schoolName: "Community College of Philadelphia", teamName: "Philly Open Run", gradeLevel: "college-freshman", jerseyNumber: 3, aspiration: "recreational", heightFeet: 5, heightInches: 11, weight: 165, wingspan: "6'1\"", gradYear: 2027, gpa: "3.1", instagram: "@cam.foster" },
  { key: "riley", id: "playr1-demo-riley", firstName: "Riley", lastName: "Chen", city: "Seattle", state: "WA", age: 17, skillLevel: "intermediate" as const, positions: ["PG"], archetype: "Floor General", headline: "Learning to control the game with pace.", bio: "Riley is building confidence as a primary ball-handler and looking for players who care about the details between games.", schoolName: "Rainier Prep", teamName: "Seattle Select", gradeLevel: "junior", jerseyNumber: 2, aspiration: "college", heightFeet: 5, heightInches: 9, weight: 148, wingspan: "6'0\"", gradYear: 2027, gpa: "3.6", instagram: "@riley.chen" },
  { key: "aaliyah", id: "playr1-demo-aaliyah", firstName: "Aaliyah", lastName: "Morgan", city: "Charlotte", state: "NC", age: 18, skillLevel: "advanced" as const, positions: ["SF"], archetype: "Two-Way Player", headline: "Turning defensive activity into offensive chances.", bio: "Aaliyah is focused on making winning plays without needing the ball every possession. Her current work is closeouts, cutting, and finishing through contact.", schoolName: "Queen City Academy", teamName: "Charlotte Flight", gradeLevel: "senior", jerseyNumber: 24, aspiration: "college", heightFeet: 5, heightInches: 11, weight: 158, wingspan: "6'1\"", gradYear: 2026, gpa: "3.8", instagram: "@aaliyah.morgan" },
  { key: "diego", id: "playr1-demo-diego", firstName: "Diego", lastName: "Ramirez", city: "Miami", state: "FL", age: 19, skillLevel: "intermediate" as const, positions: ["SG"], archetype: "Shot Creator", headline: "Making the first step and the second read sharper.", bio: "Diego is expanding his scoring package while learning when to get off the ball and make the simple play.", schoolName: "Miami Dade College", teamName: "305 Hoops", gradeLevel: "college-freshman", jerseyNumber: 7, aspiration: "college", heightFeet: 6, heightInches: 0, weight: 172, wingspan: "6'3\"", gradYear: 2027, gpa: "3.3", instagram: "@diego.ramirez" },
  { key: "marcus", id: "playr1-demo-marcus", firstName: "Marcus", lastName: "Lee", city: "Houston", state: "TX", age: 21, skillLevel: "advanced" as const, positions: ["PF"], archetype: "Rim Protector", headline: "Owning the paint and creating extra possessions.", bio: "Marcus is sharpening his defensive communication and face-up game while building a more reliable conditioning base.", schoolName: "Houston Community College", teamName: "H-Town Select", gradeLevel: "college-sophomore", jerseyNumber: 44, aspiration: "professional-non-nba", heightFeet: 6, heightInches: 6, weight: 214, wingspan: "6'11\"", gradYear: 2026, gpa: "3.0", instagram: "@marcus.lee" },
  { key: "sienna", id: "playr1-demo-sienna", firstName: "Sienna", lastName: "Patel", city: "San Jose", state: "CA", age: 16, skillLevel: "beginner" as const, positions: ["PG"], archetype: "Hustle Guard", headline: "Building a stronger foundation one session at a time.", bio: "Sienna is new to organized basketball and is using consistent reps to become more comfortable handling, passing, and defending.", schoolName: "South Bay Prep", teamName: "Silicon Valley Sparks", gradeLevel: "sophomore", jerseyNumber: 10, aspiration: "high-school", heightFeet: 5, heightInches: 5, weight: 126, wingspan: "5'7\"", gradYear: 2028, gpa: "3.9", instagram: "@sienna.patel" },
  { key: "elijah", id: "playr1-demo-elijah", firstName: "Elijah", lastName: "Grant", city: "Detroit", state: "MI", age: 18, skillLevel: "intermediate" as const, positions: ["SF"], archetype: "Playmaking Wing", headline: "Making the right play from the wing.", bio: "Elijah is working on reading help defenders and turning rebounds into fast-break opportunities for his team.", schoolName: "Motor City Prep", teamName: "Detroit Drive", gradeLevel: "senior", jerseyNumber: 20, aspiration: "college", heightFeet: 6, heightInches: 3, weight: 190, wingspan: "6'6\"", gradYear: 2026, gpa: "3.5", instagram: "@elijah.grant" },
  { key: "kai", id: "playr1-demo-kai", firstName: "Kai", lastName: "Thompson", city: "Phoenix", state: "AZ", age: 20, skillLevel: "advanced" as const, positions: ["C"], archetype: "Glass Cleaner", headline: "Winning the work nobody wants to do.", bio: "Kai is building a dependable interior game around screening, rebounding, and finishing strong when the defense collapses.", schoolName: "Phoenix College", teamName: "Valley United", gradeLevel: "college-sophomore", jerseyNumber: 31, aspiration: "college", heightFeet: 6, heightInches: 8, weight: 225, wingspan: "7'1\"", gradYear: 2027, gpa: "3.2", instagram: "@kai.thompson" },
  { key: "harper", id: "playr1-demo-harper", firstName: "Harper", lastName: "Nguyen", city: "Portland", state: "OR", age: 17, skillLevel: "intermediate" as const, positions: ["SG"], archetype: "Sharpshooter", headline: "Creating clean looks with better footwork.", bio: "Harper is tracking shot quality and learning to get into the next action instead of standing after the pass.", schoolName: "Rose City Academy", teamName: "Portland North", gradeLevel: "junior", jerseyNumber: 13, aspiration: "college", heightFeet: 5, heightInches: 10, weight: 150, wingspan: "6'0\"", gradYear: 2027, gpa: "3.7", instagram: "@harper.nguyen" },
  { key: "jordan", id: "playr1-demo-jordan", firstName: "Jordan", lastName: "Price", city: "New Orleans", state: "LA", age: 19, skillLevel: "beginner" as const, positions: ["PF"], archetype: "Hustle Guard", headline: "Finding a rhythm and staying with the work.", bio: "Jordan is coming back to basketball with a simple focus: show up, move well, and build a dependable base of skills.", schoolName: "NOLA Community College", teamName: "Crescent City Run", gradeLevel: "college-freshman", jerseyNumber: 6, aspiration: "recreational", heightFeet: 6, heightInches: 1, weight: 185, wingspan: "6'4\"", gradYear: 2028, gpa: "3.1", instagram: "@jordan.price" },
] as const;

const communityDemoChallenges = [
  { id: "playr1-demo-challenge-streak", name: "The Consistency Run", goalType: "streak_days" as const, goalAmount: 14, durationDays: 21, startDaysAgo: 3, endDaysFromNow: 18, creatorKey: "maya", audience: "friends" as const, emoji: "🔥", color: "#f97316" },
  { id: "playr1-demo-challenge-defense", name: "Own Your Role", goalType: "streak_days" as const, goalAmount: 21, durationDays: 30, startDaysAgo: 8, endDaysFromNow: 22, creatorKey: "maya", audience: "friends" as const, emoji: "🛡️", color: "#6366f1" },
  { id: "playr1-demo-challenge-sessions", name: "Weekend Work", goalType: "training_sessions" as const, goalAmount: 10, durationDays: 14, startDaysAgo: 2, endDaysFromNow: 12, creatorKey: "maya", audience: "friends" as const, emoji: "🏀", color: "#22c55e" },
  { id: "playr1-demo-challenge-public-shooting", name: "Corner Three Club", goalType: "shots_made" as const, goalAmount: 100, durationDays: 14, startDaysAgo: 1, endDaysFromNow: 13, creatorKey: "jalen", audience: "public" as const, emoji: "🎯", color: "#06b6d4" },
  { id: "playr1-demo-challenge-public-conditioning", name: "Run the Floor", goalType: "workout_minutes" as const, goalAmount: 240, durationDays: 21, startDaysAgo: 5, endDaysFromNow: 16, creatorKey: "noah", audience: "public" as const, emoji: "⚡", color: "#eab308" },
  { id: "playr1-demo-challenge-public-free-throws", name: "Free Throw Ladder", goalType: "shots_made" as const, goalAmount: 150, durationDays: 18, startDaysAgo: 2, endDaysFromNow: 16, creatorKey: "imani", audience: "public" as const, emoji: "🏹", color: "#a855f7" },
  { id: "playr1-demo-challenge-public-handles", name: "Handle the Pressure", goalType: "training_sessions" as const, goalAmount: 8, durationDays: 14, startDaysAgo: 4, endDaysFromNow: 10, creatorKey: "zoe", audience: "public" as const, emoji: "💫", color: "#f43f5e" },
] as const;

type DevelopmentTrainingFixture = {
  key: string;
  daysAgo: number;
  drillTitle: string;
  duration: number;
  score: number;
  notes: string;
  sessionKey?: string;
  shotLocation?: ShotLocation;
  shotsMade?: number;
  shotsAttempted?: number;
};

const developmentTrainingHistory: DevelopmentTrainingFixture[] = [
  { key: "today-form", daysAgo: 0, drillTitle: "Form Shooting", duration: 16, score: 8, shotLocation: "block-left", shotsMade: 34, shotsAttempted: 50, notes: "Quiet feet and a high, repeatable release." },
  { key: "today-free-throws", daysAgo: 0, sessionKey: "today-shooting-lab", drillTitle: "Free Throw Routine", duration: 14, score: 8, shotLocation: "free-throw", shotsMade: 16, shotsAttempted: 20, notes: "Stayed with the same breath and routine." },
  { key: "today-catch-shoot", daysAgo: 0, sessionKey: "today-shooting-lab", drillTitle: "Catch and Shoot", duration: 20, score: 7, shotLocation: "corner-left", shotsMade: 21, shotsAttempted: 35, notes: "Good pace; keep the dip compact under fatigue." },
  { key: "two-days-defense", daysAgo: 2, drillTitle: "Defensive Stance", duration: 18, score: 7, notes: "Focused on staying square through the second slide." },
  { key: "five-days-crossover", daysAgo: 5, sessionKey: "five-days-handle-finish", drillTitle: "Basic Crossover", duration: 15, score: 8, notes: "Sharp change of direction from a lower stance." },
  { key: "five-days-layups", daysAgo: 5, sessionKey: "five-days-handle-finish", drillTitle: "Layup Fundamentals", duration: 20, score: 8, shotLocation: "block-right", shotsMade: 28, shotsAttempted: 36, notes: "Finished through contact on the right side." },
  { key: "five-days-layups-round-two", daysAgo: 5, sessionKey: "five-days-handle-finish", drillTitle: "Layup Fundamentals", duration: 18, score: 9, shotLocation: "block-left", shotsMade: 25, shotsAttempted: 34, notes: "Second round: better touch with the left hand." },
  { key: "eight-days-pull-up", daysAgo: 8, drillTitle: "Pull-Up Jumper", duration: 24, score: 7, shotLocation: "mid-range-left", shotsMade: 18, shotsAttempted: 32, notes: "Working on stopping under control before rising." },
  { key: "eleven-days-passing", daysAgo: 11, sessionKey: "eleven-days-guard-work", drillTitle: "Chest Pass Fundamentals", duration: 17, score: 8, notes: "Snapped the pass and stepped into the target." },
  { key: "eleven-days-handle", daysAgo: 11, sessionKey: "eleven-days-guard-work", drillTitle: "Between the Legs", duration: 22, score: 7, notes: "Added speed after each clean five-rep sequence." },
  { key: "fourteen-days-shooting", daysAgo: 14, sessionKey: "fourteen-days-shot-volume", drillTitle: "Shooting Workout - 200 Makes", duration: 42, score: 8, shotLocation: "top-of-key", shotsMade: 68, shotsAttempted: 120, notes: "Volume day. Legs felt good through the final spots." },
  { key: "fourteen-days-closeouts", daysAgo: 14, sessionKey: "fourteen-days-shot-volume", drillTitle: "Closeout Drill", duration: 16, score: 7, notes: "High hands without giving up the drive." },
  { key: "seventeen-days-film", daysAgo: 17, drillTitle: "Reading Pick and Roll", duration: 26, score: 8, notes: "Paused on the pocket-pass reads and tagged the low man." },
  { key: "twenty-one-days-floater", daysAgo: 21, drillTitle: "Floater", duration: 19, score: 6, shotLocation: "block-right", shotsMade: 17, shotsAttempted: 30, notes: "More arc on the runner; keep the eyes up." },
];

async function seedDevelopmentTrainingHistory(userIds: string[]) {
  if (process.env.NODE_ENV === "production" || userIds.length === 0) return;

  const seededDrills = await db.select({
    id: drills.id,
    title: drills.title,
  }).from(drills).where(isNull(drills.userId));
  const drillByTitle = new Map(seededDrills.map((drill) => [drill.title, drill.id]));
  const baseDate = new Date();
  baseDate.setHours(12, 0, 0, 0);

  for (const userId of userIds) {
    const rows = developmentTrainingHistory.flatMap((fixture, fixtureIndex) => {
      const drillId = drillByTitle.get(fixture.drillTitle);
      if (!drillId) return [];
      const completedAt = new Date(baseDate);
      completedAt.setDate(baseDate.getDate() - fixture.daysAgo);
      completedAt.setMinutes(fixtureIndex);
      return [{
        id: `playr1-dev-training-${userId}-${fixture.key}`,
        userId,
        drillId,
        workoutSessionId: fixture.sessionKey ? `playr1-dev-session-${userId}-${fixture.sessionKey}` : null,
        duration: fixture.duration,
        score: fixture.score,
        notes: fixture.notes,
        shotLocation: fixture.shotLocation,
        shotsMade: fixture.shotsMade,
        shotsAttempted: fixture.shotsAttempted,
        completedAt,
      }];
    });

    if (rows.length === 0) continue;
    await db.insert(trainingLogs).values(rows).onConflictDoUpdate({
      target: trainingLogs.id,
      set: {
        userId: sql`EXCLUDED.user_id`,
        drillId: sql`EXCLUDED.drill_id`,
        workoutSessionId: sql`EXCLUDED.workout_session_id`,
        duration: sql`EXCLUDED.duration`,
        score: sql`EXCLUDED.score`,
        notes: sql`EXCLUDED.notes`,
        shotLocation: sql`EXCLUDED.shot_location`,
        shotsMade: sql`EXCLUDED.shots_made`,
        shotsAttempted: sql`EXCLUDED.shots_attempted`,
        completedAt: sql`EXCLUDED.completed_at`,
      },
    });
  }

  console.log(`Development training history synced for ${userIds.length} local player account(s)`);
}

async function seedCommunityDemo() {
  if (process.env.NODE_ENV === "production") return;

  const demoIds = communityDemoPlayers.map((player) => player.id);
  const realUsers = await db
    .select({ id: users.id })
    .from(users)
    .where(and(notInArray(users.id, demoIds), eq(users.role, "player")))
    .limit(50);

  if (realUsers.length === 0) {
    console.log("Community demo skipped: no signed-in player exists yet");
    return;
  }

  await seedDevelopmentTrainingHistory(realUsers.map((user) => user.id));

  await db.insert(users).values(communityDemoPlayers.map((player) => ({
    id: player.id,
    email: `${player.key}@community-demo.playr1.local`,
    firstName: player.firstName,
    lastName: player.lastName,
    role: "player",
  }))).onConflictDoNothing();

  for (const player of communityDemoPlayers) {
    await db.insert(userProfiles).values({
      id: `playr1-demo-profile-${player.key}`,
      userId: player.id,
      displayName: `${player.firstName} ${player.lastName}`,
      age: player.age,
      city: player.city,
      state: player.state,
      country: "USA",
      skillLevel: player.skillLevel,
      fullProfileCompleted: true,
    }).onConflictDoUpdate({
      target: userProfiles.userId,
      set: {
        displayName: `${player.firstName} ${player.lastName}`,
        age: player.age,
        city: player.city,
        state: player.state,
        country: "USA",
        skillLevel: player.skillLevel,
        fullProfileCompleted: true,
      },
    });

    await db.insert(careerProfiles).values({
      id: `playr1-demo-career-${player.key}`,
      userId: player.id,
      positions: [...player.positions],
      teamName: player.teamName,
      schoolName: player.schoolName,
      gradeLevel: player.gradeLevel,
      jerseyNumber: player.jerseyNumber,
      aspiration: player.aspiration,
      skillBallHandling: player.skillLevel === "advanced" ? 8 : player.skillLevel === "intermediate" ? 6 : 4,
      skillShooting: player.skillLevel === "advanced" ? 8 : player.skillLevel === "intermediate" ? 7 : 4,
      skillDefense: player.skillLevel === "advanced" ? 8 : player.skillLevel === "intermediate" ? 6 : 5,
      skillAthletics: player.skillLevel === "advanced" ? 8 : player.skillLevel === "intermediate" ? 6 : 5,
      skillBasketballIQ: player.skillLevel === "advanced" ? 8 : player.skillLevel === "intermediate" ? 6 : 5,
      assessmentArchetype: player.archetype,
    }).onConflictDoUpdate({
      target: careerProfiles.userId,
      set: {
        positions: [...player.positions],
        teamName: player.teamName,
        schoolName: player.schoolName,
        gradeLevel: player.gradeLevel,
        jerseyNumber: player.jerseyNumber,
        aspiration: player.aspiration,
        skillBallHandling: player.skillLevel === "advanced" ? 8 : player.skillLevel === "intermediate" ? 6 : 4,
        skillShooting: player.skillLevel === "advanced" ? 8 : player.skillLevel === "intermediate" ? 7 : 4,
        skillDefense: player.skillLevel === "advanced" ? 8 : player.skillLevel === "intermediate" ? 6 : 5,
        skillAthletics: player.skillLevel === "advanced" ? 8 : player.skillLevel === "intermediate" ? 6 : 5,
        skillBasketballIQ: player.skillLevel === "advanced" ? 8 : player.skillLevel === "intermediate" ? 6 : 5,
        assessmentArchetype: player.archetype,
      },
    });

    await db.insert(playerProfiles).values({
      id: `playr1-demo-public-${player.key}`,
      userId: player.id,
      slug: `community-${player.key}`,
      headline: player.headline,
      bio: player.bio,
      heightFeet: player.heightFeet,
      heightInches: player.heightInches,
      weight: player.weight,
      wingspan: player.wingspan,
      schoolName: player.schoolName,
      gradYear: player.gradYear,
      gpa: player.gpa,
      socialInstagram: player.instagram,
      isPublic: true,
      isPrivate: false,
      showStats: true,
      showAchievements: true,
      showVideos: true,
      showPersonalRecords: true,
      showPhysical: true,
      showAcademic: true,
      showSocialLinks: true,
      showHighlightReel: true,
      showLocation: true,
      showSkills: true,
      showArchetype: true,
    }).onConflictDoUpdate({
      target: playerProfiles.userId,
      set: {
        slug: `community-${player.key}`,
        headline: player.headline,
        bio: player.bio,
        heightFeet: player.heightFeet,
        heightInches: player.heightInches,
        weight: player.weight,
        wingspan: player.wingspan,
        schoolName: player.schoolName,
        gradYear: player.gradYear,
        gpa: player.gpa,
        socialInstagram: player.instagram,
        isPublic: true,
        isPrivate: false,
        showStats: true,
        showAchievements: true,
        showVideos: true,
        showPersonalRecords: true,
        showPhysical: true,
        showAcademic: true,
        showSocialLinks: true,
        showHighlightReel: true,
        showLocation: true,
        showSkills: true,
        showArchetype: true,
      },
    });

    const streak = player.key === "maya" ? 12 : player.key === "jalen" ? 9 : player.key === "imani" ? 7 : player.key === "noah" ? 16 : player.key === "zoe" ? 5 : 3;
    const [existingStreak] = await db.select({ id: userStreaks.id }).from(userStreaks).where(eq(userStreaks.userId, player.id));
    if (existingStreak) {
      await db.update(userStreaks).set({ currentStreak: streak, longestStreak: Math.max(streak + 3, 18), updatedAt: new Date() }).where(eq(userStreaks.id, existingStreak.id));
    } else {
      await db.insert(userStreaks).values({
        id: `playr1-demo-streak-${player.key}`,
        userId: player.id,
        currentStreak: streak,
        longestStreak: Math.max(streak + 3, 18),
        lastCompletedDate: new Date().toISOString().slice(0, 10),
      });
    }
  }

  await db.delete(friendActivityFeed).where(like(friendActivityFeed.userId, "playr1-demo-%"));
  const demoActivities = [
    { key: "maya", type: "completed_workout" as const, ageHours: 2, title: "Finished a shooting workout", description: "Spot-up shooting · 42 min", metadata: { statLabel: "42 min", statValue: "42" } },
    { key: "jalen", type: "completed_personal_challenge" as const, ageHours: 9, title: "Completed a personal challenge", description: "Made 100 left-hand finishes", metadata: { statLabel: "Challenge", statValue: "100 finishes" } },
    { key: "imani", type: "started_program" as const, ageHours: 25, title: "Started a new program", description: "Building a stronger two-way foundation", metadata: { statLabel: "Program", statValue: "Two-Way Foundation" } },
    { key: "noah", type: "completed_program" as const, ageHours: 46, title: "Finished a training program", description: "Rim Protection: 4-week block", metadata: { statLabel: "Program", statValue: "Rim Protection" } },
    { key: "zoe", type: "three_point_challenge_score" as const, ageHours: 68, title: "Logged a 3-point challenge score", description: "New best from the corner", metadata: { statLabel: "Best", statValue: "18 makes" } },
    { key: "cam", type: "group_challenge_progress" as const, ageHours: 91, title: "Made progress on a group challenge", description: "Weekend Work · 4 of 10 sessions", metadata: { statLabel: "Progress", statValue: "40%" } },
    { key: "maya", type: "project_milestone_completed" as const, ageHours: 118, title: "Completed a Project milestone", description: "Earn a Bigger Role · Film 3 games", metadata: { statLabel: "Project", statValue: "Milestone complete" } },
    { key: "jalen", type: "game_logged" as const, ageHours: 143, title: "Logged a game", description: "Atlanta Metro Hoops · W 68–61", metadata: { statLabel: "Line", statValue: "22 PTS · 6 REB · 4 AST" } },
    { key: "imani", type: "game_day" as const, ageHours: 166, title: "Has a game today", description: "Southside Prep tips at 6:30 PM", metadata: { statLabel: "Game day", statValue: "Tonight · 6:30 PM" } },
    { key: "noah", type: "completed_workout" as const, ageHours: 192, title: "Finished a defensive workout", description: "Closeouts and rebounding · 55 min", metadata: { statLabel: "55 min", statValue: "55" } },
    { key: "zoe", type: "game_logged" as const, ageHours: 214, title: "Logged a game", description: "LA Flight 18U · W 54–49", metadata: { statLabel: "Line", statValue: "14 PTS · 12 REB" } },
    { key: "cam", type: "completed_personal_challenge" as const, ageHours: 242, title: "Completed a personal challenge", description: "Made 50 controlled right-hand finishes", metadata: { statLabel: "Challenge", statValue: "50 finishes" } },
    { key: "maya", type: "game_logged" as const, ageHours: 250, title: "Logged a game", description: "Brooklyn Select 17U · W 61–57", metadata: { statLabel: "Line", statValue: "11 PTS · 8 AST" } },
    { key: "cam", type: "started_program" as const, ageHours: 360, title: "Started a fundamentals block", description: "An older activity kept outside the rolling week", metadata: { statLabel: "Program", statValue: "Fundamentals Reset" } },
  ];
  await db.insert(friendActivityFeed).values(demoActivities.map((activity, index) => ({
    id: `playr1-demo-activity-${activity.key}-${activity.type}-${index}`,
    userId: communityDemoPlayers.find((player) => player.key === activity.key)!.id,
    activityType: activity.type,
    title: activity.title,
    description: activity.description,
    metadata: { demo: true, ...activity.metadata },
    createdAt: new Date(Date.now() - activity.ageHours * 60 * 60 * 1000),
  }))).onConflictDoNothing();

  const now = new Date();
  const challengePlayers = communityDemoPlayers.slice(0, 6);
  for (const challenge of communityDemoChallenges) {
    const startsAt = new Date(now.getTime() - challenge.startDaysAgo * 86400000);
    const endsAt = new Date(now.getTime() + challenge.endDaysFromNow * 86400000);
    await db.insert(groupChallenges).values({
      id: challenge.id,
      creatorId: communityDemoPlayers.find((player) => player.key === challenge.creatorKey)?.id || communityDemoPlayers[0].id,
      name: challenge.name,
      goalType: challenge.goalType,
      goalAmount: challenge.goalAmount,
      durationDays: challenge.durationDays,
      startsAt,
      endsAt,
      audience: challenge.audience,
      emoji: challenge.emoji,
      color: challenge.color,
    }).onConflictDoNothing();
    await db.update(groupChallenges).set({
      startsAt,
      endsAt,
      creatorId: communityDemoPlayers.find((player) => player.key === challenge.creatorKey)?.id || communityDemoPlayers[0].id,
      audience: challenge.audience,
      emoji: challenge.emoji,
      color: challenge.color,
    }).where(eq(groupChallenges.id, challenge.id));
  }

  const addFriendship = async (userId: string, demoId: string) => {
    const [existing] = await db.select({ id: friendships.id }).from(friendships).where(or(
      and(eq(friendships.requesterId, userId), eq(friendships.addresseeId, demoId)),
      and(eq(friendships.requesterId, demoId), eq(friendships.addresseeId, userId)),
    ));
    if (!existing) {
      await db.insert(friendships).values({ requesterId: userId, addresseeId: demoId, status: "accepted" });
    }
    await db.insert(userFollows).values({ followerId: userId, followingId: demoId }).onConflictDoNothing({
      target: [userFollows.followerId, userFollows.followingId],
    });
  };

  const addMember = async (challengeId: string, userId: string, status: "accepted" | "invited", progress: number) => {
    const [existing] = await db.select({ id: groupChallengeMembers.id }).from(groupChallengeMembers).where(and(
      eq(groupChallengeMembers.challengeId, challengeId),
      eq(groupChallengeMembers.userId, userId),
    ));
    if (!existing) {
      await db.insert(groupChallengeMembers).values({
        challengeId,
        userId,
        status,
        progress,
        joinedAt: status === "accepted" ? new Date() : null,
      });
    }
  };

  for (const [challengeIndex, challenge] of communityDemoChallenges.slice(3).entries()) {
    const creator = communityDemoPlayers.find((player) => player.key === challenge.creatorKey);
    if (creator) {
      await addMember(challenge.id, creator.id, "accepted", (challengeIndex + 1) * 20);
    }
    for (const [playerIndex, player] of challengePlayers.slice(0, 3).entries()) {
      await addMember(challenge.id, player.id, "accepted", (challengeIndex + playerIndex + 1) * 10);
    }
  }

  for (const realUser of realUsers) {
    for (const player of challengePlayers) await addFriendship(realUser.id, player.id);
    await addMember(communityDemoChallenges[0].id, realUser.id, "accepted", 0);
    await addMember(communityDemoChallenges[1].id, realUser.id, "accepted", 0);
    await addMember(communityDemoChallenges[2].id, realUser.id, "invited", 0);
  }
  for (const [index, player] of challengePlayers.entries()) {
    await addMember(communityDemoChallenges[0].id, player.id, "accepted", [12, 9, 7, 16, 5, 3][index]);
    await addMember(communityDemoChallenges[1].id, player.id, "accepted", [18, 15, 11, 21, 8, 6][index]);
    await addMember(communityDemoChallenges[2].id, player.id, "accepted", 0);
    for (let session = 0; session < Math.min(8, index + 3); session++) {
      await db.insert(trainingLogs).values({
        id: `playr1-demo-training-${player.key}-${session}`,
        userId: player.id,
        duration: 35 + session * 5,
        score: 7 + (session % 3),
        notes: "Community demo training session",
        completedAt: new Date(now.getTime() - (session + 1) * 86400000),
      }).onConflictDoNothing();
    }
  }

  console.log(`Community demo seeded for ${realUsers.length} local player account(s)`);
}

async function seedCommunityAnalyticsDemo() {
  if (process.env.NODE_ENV === "production") return;

  const demoIds = communityDemoPlayers.map((player) => player.id);
  const available = await db
    .select({ id: users.id })
    .from(users)
    .where(or(inArray(users.id, demoIds), eq(users.role, "player")))
    .limit(24);
  const playerIds = Array.from(new Set(available.map((user) => user.id)));
  if (playerIds.length < 4) {
    console.log("Community analytics demo skipped: not enough player accounts are available yet");
    return;
  }

  const prefix = "playr1-demo-community-analytics-";
  await db.delete(groupChallengeMembers).where(like(groupChallengeMembers.id, `${prefix}%`));
  await db.delete(groupChallenges).where(like(groupChallenges.id, `${prefix}%`));
  await db.delete(friendships).where(like(friendships.id, `${prefix}%`));
  await db.delete(userFollows).where(like(userFollows.id, `${prefix}%`));

  const now = new Date();
  const dayMs = 24 * 60 * 60 * 1000;
  const relationshipRows: Array<typeof userFollows.$inferInsert> = [];
  const friendshipRows: Array<typeof friendships.$inferInsert> = [];

  // Spread the fixture across the usual reporting windows so the admin
  // dashboard shows a meaningful trend instead of only rows created today.
  for (let index = 0; index < 84; index++) {
    const follower = playerIds[index % playerIds.length];
    const following = playerIds[(index * 5 + 3) % playerIds.length];
    if (follower === following) continue;
    const createdAt = new Date(now.getTime() - ((index * 11) % 365) * dayMs);
    relationshipRows.push({
      id: `${prefix}follow-${index}`,
      followerId: follower,
      followingId: following,
      createdAt,
    });
  }
  for (let index = 0; index < 42; index++) {
    const requester = playerIds[index % playerIds.length];
    const addressee = playerIds[(index * 3 + 2) % playerIds.length];
    if (requester === addressee) continue;
    const createdAt = new Date(now.getTime() - ((index * 17 + 4) % 365) * dayMs);
    friendshipRows.push({
      id: `${prefix}friendship-${index}`,
      requesterId: requester,
      addresseeId: addressee,
      status: "accepted",
      createdAt,
      updatedAt: createdAt,
    });
  }
  if (relationshipRows.length > 0) {
    await db.insert(userFollows).values(relationshipRows).onConflictDoNothing({
      target: [userFollows.followerId, userFollows.followingId],
    });
  }
  if (friendshipRows.length > 0) await db.insert(friendships).values(friendshipRows);

  const goalTypes = [
    { key: "shots_made" as const, label: "Make It Rain", amount: 100, color: "#f97316", emoji: "🎯" },
    { key: "shot_attempts" as const, label: "Volume Up", amount: 160, color: "#06b6d4", emoji: "🏀" },
    { key: "workout_minutes" as const, label: "Put In The Minutes", amount: 180, color: "#22c55e", emoji: "⏱️" },
    { key: "streak_days" as const, label: "Stay Ready", amount: 14, color: "#a855f7", emoji: "🔥" },
    { key: "training_sessions" as const, label: "Next Rep", amount: 10, color: "#3b82f6", emoji: "💪" },
  ];
  const audiences = ["friends", "followers", "public"] as const;
  const challengeRows: Array<typeof groupChallenges.$inferInsert> = [];
  const memberRows: Array<typeof groupChallengeMembers.$inferInsert> = [];

  for (let index = 0; index < 36; index++) {
    const goal = goalTypes[index % goalTypes.length];
    const audience = audiences[index % audiences.length];
    const durationDays = [7, 14, 21, 30, 45][index % 5];
    const startsDaysAgo = [1, 4, 9, 18, 35, 62, 110, 180, 280][index % 9];
    const startsAt = new Date(now.getTime() - startsDaysAgo * dayMs);
    const endsAt = new Date(startsAt.getTime() + durationDays * dayMs);
    const createdAt = new Date(startsAt.getTime() - (1 + (index % 6)) * dayMs);
    const challengeId = `${prefix}challenge-${index}`;
    challengeRows.push({
      id: challengeId,
      creatorId: playerIds[index % playerIds.length],
      name: `${goal.label} ${index + 1}`,
      goalType: goal.key,
      goalAmount: goal.amount,
      durationDays,
      startsAt,
      endsAt,
      audience,
      color: goal.color,
      emoji: goal.emoji,
      createdAt,
    });

    const memberCount = 3 + (index % Math.min(8, playerIds.length - 2));
    for (let memberIndex = 0; memberIndex < memberCount; memberIndex++) {
      const userId = playerIds[(index + memberIndex + 1) % playerIds.length];
      const accepted = (index + memberIndex) % 7 !== 0;
      const joinedAt = new Date(startsAt.getTime() + Math.min(memberIndex, 2) * dayMs);
      memberRows.push({
        id: `${prefix}member-${index}-${memberIndex}`,
        challengeId,
        userId,
        status: accepted ? "accepted" : "invited",
        progress: accepted
          ? ((index + memberIndex) % 4 === 0 ? Math.floor(goal.amount * 0.55) : goal.amount)
          : 0,
        joinedAt: accepted ? joinedAt : null,
        createdAt: joinedAt,
      });
    }
  }
  await db.insert(groupChallenges).values(challengeRows);
  await db.insert(groupChallengeMembers).values(memberRows);
  console.log(`Community analytics demo synced (${relationshipRows.length} follows, ${friendshipRows.length} friendships, ${challengeRows.length} challenges)`);
}

async function seedCommunityFeedbackDemo() {
  if (process.env.NODE_ENV === "production") return;

  const demoIds = communityDemoPlayers.map((player) => player.id);
  const available = await db
    .select({ id: users.id })
    .from(users)
    .where(or(inArray(users.id, demoIds), eq(users.role, "player")))
    .limit(24);
  const playerIds = Array.from(new Set(available.map((user) => user.id)));
  if (playerIds.length === 0) {
    console.log("Community feedback demo skipped: no player accounts are available yet");
    return;
  }

  const prefix = "playr1-demo-community-feedback-";
  await db.delete(feedbackPosts).where(like(feedbackPosts.id, `${prefix}%`));

  const statuses = ["open", "in-review", "planned", "done", "closed"] as const;
  const feedbackFixtures = [
    { title: "Add more left-hand finishing drills", content: "The finishing library has great right-hand work, but I would love a short progression for left-hand layups, inside-hand finishes, and reverse finishes. It would help newer players build confidence without guessing what to do next.", category: "feature-request" },
    { title: "Make challenge invites easier to find", content: "I accepted a challenge invite from a friend but had to look through two screens to find it. Could invited challenges appear near the top of Community with a clear Join button and the start date?", category: "suggestion" },
    { title: "Show weekly progress on the Hub", content: "The Hub tells me what to do today, but I cannot quickly see how many sessions I completed this week. A small weekly progress ring would make it easier to stay accountable.", category: "feature-request" },
    { title: "Video pauses when switching drills on mobile", content: "On an iPhone, moving from one drill video to the next sometimes leaves the previous audio playing for a second. The page eventually catches up, but the transition feels confusing.", category: "bug" },
    { title: "Compare shooting sessions over time", content: "I want to compare my last five shooting sessions by makes, attempts, and percentage. Seeing the trend would make the logged numbers much more useful than looking at one session at a time.", category: "feature-request" },
    { title: "Let players reorder a training plan", content: "Some days I have access to a hoop and other days I only have space for ball handling. Reordering the plan would let me keep the same goal while adapting the session to what is available.", category: "suggestion" },
    { title: "Create more defensive footwork content", content: "Please add more closeout, drop-step, and slide-to-sprint drills. Defensive work is one of the easiest things to skip when the library is mostly organized around scoring.", category: "feature-request" },
    { title: "Save filters in the drill library", content: "I keep filtering for beginner shooting drills and then lose the filter every time I open a drill. Saving the last selected category and level would make repeat sessions faster.", category: "general" },
    { title: "Add reminders for active challenges", content: "A reminder one or two days before an active challenge ends would help me finish the ones I already joined. It would be especially useful for challenges with a streak goal.", category: "suggestion" },
    { title: "Make the community feed easier to scan", content: "The feed is useful, but completed workouts, new friendships, and challenge progress look very similar. Small activity labels or filters would make it easier to find the updates I care about.", category: "general" },
  ];
  const now = new Date();
  const dayMs = 24 * 60 * 60 * 1000;
  const rows: Array<typeof feedbackPosts.$inferInsert> = Array.from({ length: 30 }, (_, index) => ({
    id: `${prefix}${index}`,
    userId: playerIds[index % playerIds.length],
    title: `${feedbackFixtures[index % feedbackFixtures.length].title}${index >= feedbackFixtures.length ? ` (${index + 1})` : ""}`,
    content: feedbackFixtures[index % feedbackFixtures.length].content,
    category: feedbackFixtures[index % feedbackFixtures.length].category,
    status: statuses[index % statuses.length],
    voteCount: (index * 3) % 11,
    createdAt: new Date(now.getTime() - ((index * 9) % 120) * dayMs),
    updatedAt: new Date(now.getTime() - ((index * 6) % 60) * dayMs),
  }));

  await db.insert(feedbackPosts).values(rows);
  console.log(`Community feedback demo synced (${rows.length} posts across ${statuses.length} statuses)`);
}

async function seedCoachPAndJournalAnalyticsDemo() {
  if (process.env.NODE_ENV === "production") return;

  const demoIds = communityDemoPlayers.map((player) => player.id);
  const available = await db
    .select({ id: users.id })
    .from(users)
    .where(inArray(users.id, demoIds));
  if (available.length < 8) {
    console.log("Coach P and Journal analytics demo skipped: community demo players are not available yet");
    return;
  }

  const playerIds = available.map((user) => user.id);
  const prefix = "playr1-demo-coach-p-request-";
  await db.delete(coachPRequests).where(like(coachPRequests.id, `${prefix}%`));
  await db.delete(journalEntries).where(like(journalEntries.id, "playr1-demo-journal-entry-%"));
  await db.delete(coachPUsage).where(inArray(coachPUsage.userId, playerIds));

  const paidIds = new Set(playerIds.slice(0, 6));
  await db.update(users).set({ subscriptionPlan: "free", subscriptionStatus: "free" }).where(inArray(users.id, playerIds));
  await db.update(users).set({ subscriptionPlan: "pro", subscriptionStatus: "active" }).where(inArray(users.id, Array.from(paidIds)));

  const now = new Date();
  const dayMs = 24 * 60 * 60 * 1000;
  const coachTopics = [
    "How can I stay balanced when I attack left?",
    "What should I focus on during my next shooting session?",
    "How do I recover after a bad game?",
    "Can you help me build a defensive footwork routine?",
    "How can I make better reads out of the pick and roll?",
    "What is one adjustment for finishing through contact?",
  ];
  const requestRows: Array<typeof coachPRequests.$inferInsert> = [];
  for (let index = 0; index < 240; index++) {
    const userIndex = index % playerIds.length;
    const ageDays = (index * 7) % 430;
    requestRows.push({
      id: `${prefix}${index}`,
      userId: playerIds[userIndex],
      operation: index % 13 === 0 ? "summary" : "chat",
      status: index % 47 === 0 ? "error" : "completed",
      model: index % 3 === 0 ? "gpt-5-mini" : "gpt-4o-mini",
      contextMode: ["core", "training", "game", "journal"][index % 4],
      promptTokens: 420 + (index % 8) * 75,
      cachedPromptTokens: index % 3 === 0 ? 120 : 0,
      completionTokens: 180 + (index % 6) * 40,
      totalTokens: 600 + (index % 8) * 75 + (index % 6) * 40,
      estimatedCostUsd: Number((0.002 + (index % 7) * 0.0008).toFixed(6)),
      inputCostUsd: Number((0.001 + (index % 4) * 0.0003).toFixed(6)),
      outputCostUsd: Number((0.001 + (index % 5) * 0.0004).toFixed(6)),
      modelMs: 650 + (index % 9) * 115,
      totalMs: 1050 + (index % 11) * 150,
      errorMessage: index % 47 === 0 ? "Development fixture timeout" : null,
      createdAt: new Date(now.getTime() - ageDays * dayMs),
    });
  }
  await db.insert(coachPRequests).values(requestRows);

  const monthKey = now.toISOString().slice(0, 7);
  await db.insert(coachPUsage).values(playerIds.map((userId, index) => ({
    userId,
    monthKey,
    questionCount: index < 6 ? 8 + index : index < 10 ? 3 : 1 + (index % 2),
  })));

  const journalPromptIds = ["pw1", "pw2", "pg1", "op1"];
  const journalThemes = [
    "I stayed patient on the left side and made the extra pass instead of forcing a drive.",
    "My footwork felt more controlled today, especially when I slowed down before the change of direction.",
    "The biggest gap was finishing through contact. I lost balance when the defender met me early.",
    "I want to bring the same communication and defensive energy into the next game.",
    "My confidence improved when I focused on one read at a time instead of trying to solve the whole possession.",
  ];
  const aiMessages = [
    "You are building useful patience. Keep the same balance cue and pair it with one left-hand finishing series next session.",
    "The adjustment is clear: slow down before the change of direction, then accelerate only after your hips are loaded.",
    "Treat contact as information rather than a surprise. Practice two controlled finishes where you absorb the bump and keep your eyes on the rim.",
    "Your communication is a repeatable strength. Set a goal to call the coverage early on three defensive possessions next game.",
    "Confidence is showing up when your attention stays on the next read. Use that same narrow focus during shooting and closeout work.",
  ];
  const journalRows: Array<typeof journalEntries.$inferInsert> = [];
  for (let index = 0; index < 180; index++) {
    const prompt = JOURNAL_PROMPTS.find((item) => item.id === journalPromptIds[index % journalPromptIds.length])!;
    const assisted = index % 3 !== 0;
    const theme = journalThemes[index % journalThemes.length];
    journalRows.push({
      id: `playr1-demo-journal-entry-${index}`,
      userId: playerIds[index % playerIds.length],
      type: index % 3 === 0 ? "open" : index % 2 === 0 ? "post-workout" : "post-game",
      mood: 2 + (index % 4),
      responses: [{ promptId: prompt.id, question: prompt.question, answer: theme }],
      thoughts: `${theme} I will carry one specific cue into the next session.`,
      aiCoachFeedback: assisted ? aiMessages[index % aiMessages.length] : null,
      aiFollowUpQuestion: assisted ? "What is the smallest action that would make this adjustment visible next time?" : null,
      aiFollowUpAnswer: assisted ? "I will name the cue before the drill starts and track whether I used it." : null,
      createdAt: new Date(now.getTime() - ((index * 5) % 420) * dayMs),
    });
  }
  await db.insert(journalEntries).values(journalRows);
  console.log(`Coach P and Journal analytics demo synced (${requestRows.length} requests, ${journalRows.length} journal entries)`);
}

async function seedAnalyticsDemo() {
  if (process.env.NODE_ENV === "production") return;

  const demoIds = communityDemoPlayers.map((player) => player.id);
  const available = await db.select({ id: users.id }).from(users).where(inArray(users.id, demoIds));
  if (available.length === 0) {
    console.log("Analytics demo skipped: community demo players are not available yet");
    return;
  }

  const availableIds = new Set(available.map((user) => user.id));
  const now = new Date();
  const dayMs = 24 * 60 * 60 * 1000;
  const pages = [
    "/hub", "/drills", "/training-log", "/programs", "/coach-p",
    "/community", "/profile", "/career", "/game-day", "/my-trainer",
  ];
  const actionEvents = [
    "drill_viewed", "drill_log_completed", "daily_challenge_started",
    "program_view", "program_item_complete", "coach_p_question",
    "journal_entry_saved", "community_feed_view", "friend_request_sent",
    "event_view", "project_view", "project_milestone_completed",
  ];

  // Rebuild only development fixture rows so repeated workflow starts do not
  // accumulate stale timestamps or stale activation paths.
  await db.delete(analyticsEvents).where(
    and(
      inArray(analyticsEvents.userId, Array.from(availableIds)),
      like(analyticsEvents.id, "playr1-demo-analytics-%"),
    ),
  );

  const rows: Array<{
    id: string;
    userId: string;
    event: string;
    page: string;
    metadata: Record<string, any>;
    createdAt: Date;
  }> = [];

  const addEvent = (
    player: typeof communityDemoPlayers[number],
    event: string,
    page: string,
    date: Date,
    sequence: number,
    sessionId: string,
    metadata: Record<string, any> = {},
  ) => {
    rows.push({
      id: `playr1-demo-analytics-${player.key}-${date.getTime()}-${sequence}-${event}`,
      userId: player.id,
      event,
      page,
      metadata: { demo: true, sessionId, ...metadata },
      createdAt: date,
    });
  };

  for (const [index, player] of communityDemoPlayers.entries()) {
    if (!availableIds.has(player.id)) continue;

    // Spread demo signups across the last ten weeks so cohort and Day-N
    // retention have multiple eligible cohorts instead of one dense row.
    const cohortAgeDays = 7 + (index % 10) * 7;
    const signupAt = new Date(now.getTime() - cohortAgeDays * dayMs);
    await db.update(users).set({ createdAt: signupAt, updatedAt: now }).where(eq(users.id, player.id));

    addEvent(player, "signup", "/welcome", signupAt, 0, `signup-${player.key}`);

    // Give the activation funnel a realistic first session: most players
    // complete onboarding, and a smaller majority take a meaningful action.
    const completedOnboarding = index % 5 !== 4;
    const completedFirstAction = completedOnboarding && index % 3 !== 2;
    const activationSession = `activation-${player.key}`;
    addEvent(player, "app_open", "/welcome", new Date(signupAt.getTime() + 1 * 60 * 1000), 1, activationSession);
    addEvent(player, "page_view", "/welcome", new Date(signupAt.getTime() + 2 * 60 * 1000), 2, activationSession, { path: "/welcome" });
    if (completedOnboarding) {
      addEvent(player, "onboarding_completed", "/career", new Date(signupAt.getTime() + 8 * 60 * 1000), 3, activationSession);
    }
    if (completedFirstAction) {
      addEvent(player, "drill_viewed", "/drills", new Date(signupAt.getTime() + 14 * 60 * 1000), 4, activationSession);
      addEvent(player, "drill_log_completed", "/training-log", new Date(signupAt.getTime() + 22 * 60 * 1000), 5, activationSession);
    }

    // Different cadence profiles create visibly different low, medium, high,
    // and at-risk groups in the admin dashboard.
    const profile = index % 6;
    const isAtRisk = profile === 3;
    const isHigh = profile === 0 || profile === 5;
    const cadence = isHigh ? 1 : profile === 1 ? 2 : profile === 2 ? 4 : profile === 4 ? 7 : 1;

    for (let daysAgo = 0; daysAgo <= 89; daysAgo++) {
      const activeForProfile = isAtRisk
        ? daysAgo >= 18 && daysAgo <= 35
        : daysAgo % cadence === 0;
      if (!activeForProfile) continue;

      const sessionCount = isHigh || profile === 1 ? 2 : 1;
      for (let sessionIndex = 0; sessionIndex < sessionCount; sessionIndex++) {
        const sessionDate = new Date(now.getTime() - daysAgo * dayMs);
        sessionDate.setHours(8 + ((index + sessionIndex * 5) % 10), 10 + (index % 35), 0, 0);
        sessionDate.setTime(sessionDate.getTime() + sessionIndex * 90 * 60 * 1000);
        if (sessionDate < signupAt) continue;
        const sessionId = `${player.key}-${daysAgo}-${sessionIndex}`;
        const page = pages[(index + daysAgo + sessionIndex) % pages.length];
        let sequence = 0;

        addEvent(player, "app_open", page, sessionDate, sequence++, sessionId);
        addEvent(player, "page_view", page, new Date(sessionDate.getTime() + 1_000), sequence++, sessionId, { path: page });
        addEvent(player, "app_heartbeat", page, new Date(sessionDate.getTime() + 5 * 60 * 1000), sequence++, sessionId);

        const eventCount = isHigh ? 7 : profile === 1 ? 5 : profile === 4 ? 2 : 3;
        for (let eventIndex = 0; eventIndex < eventCount; eventIndex++) {
          const event = actionEvents[(index + daysAgo + eventIndex) % actionEvents.length];
          const eventPage = pages[(index + eventIndex) % pages.length];
          addEvent(
            player,
            event,
            eventPage,
            new Date(sessionDate.getTime() + (eventIndex + 1) * 75 * 1000),
            sequence++,
            sessionId,
            { demoActionIndex: eventIndex },
          );
        }
        addEvent(player, "app_heartbeat", page, new Date(sessionDate.getTime() + 10 * 60 * 1000), sequence++, sessionId);
      }
    }

    // Give the preset funnels clean, sequential paths for a portion of players.
    const funnelDate = new Date(now.getTime() - Math.max(2, index % 18) * dayMs);
    const funnelSession = `funnel-${player.key}`;
    addEvent(player, "drill_viewed", "/drills", new Date(funnelDate.getTime() + 1_000), 0, funnelSession);
    addEvent(player, "drill_log_completed", "/training-log", new Date(funnelDate.getTime() + 2 * 60 * 1000), 1, funnelSession);
    addEvent(player, "daily_challenge_started", "/hub", new Date(funnelDate.getTime() + 4 * 60 * 1000), 2, funnelSession);
    if (index % 3 === 0) {
      addEvent(player, "page_view", "/my-trainer", new Date(funnelDate.getTime() + 6 * 60 * 1000), 3, funnelSession);
      addEvent(player, "page_view", `/t/demo-trainer-${index % 4}`, new Date(funnelDate.getTime() + 8 * 60 * 1000), 4, funnelSession);
      addEvent(player, "booking_completed", "/my-trainer", new Date(funnelDate.getTime() + 10 * 60 * 1000), 5, funnelSession);
    }
  }

  if (rows.length > 0) {
    // Keep each insert below the hosted Postgres driver's bind-parameter limit.
    for (let offset = 0; offset < rows.length; offset += 400) {
      await db.insert(analyticsEvents).values(rows.slice(offset, offset + 400)).onConflictDoNothing();
    }
  }
  console.log(`Analytics demo synced (${rows.length.toLocaleString()} events across ${available.length} demo players)`);
}

async function seedTrainingAnalyticsDemo() {
  if (process.env.NODE_ENV === "production") return;

  const demoIds = communityDemoPlayers.map((player) => player.id);
  const available = await db.select({ id: users.id }).from(users).where(inArray(users.id, demoIds));
  if (available.length === 0) {
    console.log("Training analytics demo skipped: community demo players are not available yet");
    return;
  }

  const prefix = "playr1-demo-training-analytics-";
  const availableIds = available.map((user) => user.id);
  const now = new Date();
  const dayMs = 24 * 60 * 60 * 1000;

  // Rebuild only this fixture's rows so every restart reflects the same
  // current-looking training history instead of accumulating stale records.
  await db.delete(programItemCompletions).where(like(programItemCompletions.id, `${prefix}%`));
  await db.delete(programEnrollments).where(like(programEnrollments.id, `${prefix}%`));
  await db.delete(programItems).where(like(programItems.id, `${prefix}%`));
  await db.delete(programs).where(like(programs.id, `${prefix}%`));
  await db.delete(workoutDrills).where(like(workoutDrills.id, `${prefix}%`));
  await db.delete(workouts).where(like(workouts.id, `${prefix}%`));
  await db.delete(trainingLogMetrics).where(like(trainingLogMetrics.id, `${prefix}%`));
  await db.delete(trainingLogs).where(like(trainingLogs.id, `${prefix}%`));
  await db.delete(analyticsEvents).where(like(analyticsEvents.id, `${prefix}%`));

  const seededDrills = await db.select({
    id: drills.id,
    title: drills.title,
    category: drills.category,
  }).from(drills).where(isNull(drills.userId));
  if (seededDrills.length < 8) {
    console.log("Training analytics demo skipped: not enough system drills are available yet");
    return;
  }

  const metricRows = await db.select({
    id: metricTemplates.id,
    name: metricTemplates.name,
  }).from(metricTemplates);
  const metricByName = new Map(metricRows.map((metric) => [metric.name, metric.id]));
  const drillById = new Map(seededDrills.map((drill) => [drill.id, drill]));
  const drillIds = seededDrills.slice(0, 20).map((drill) => drill.id);
  const shootingMetricId = metricByName.get("shots-made");
  const attemptsMetricId = metricByName.get("shot-attempts");
  const dribblesMetricId = metricByName.get("dribbles");

  const workoutDefinitions = [
    { key: "handle-lab", name: "Handle Lab: Change of Pace", category: "ball-handling", description: "A focused handle session built around control, pace changes, and creating space.", drillOffset: 0, duration: 28 },
    { key: "scoring-lab", name: "Three-Level Scoring Lab", category: "shooting", description: "Form shots, pull-ups, and finishing reps that build a dependable scoring package.", drillOffset: 4, duration: 36 },
    { key: "defensive-engine", name: "Defensive Engine", category: "defense", description: "Footwork, closeouts, and reaction work for players who want to win more possessions.", drillOffset: 8, duration: 30 },
    { key: "guard-reads", name: "Guard Reads & Decisions", category: "passing", description: "A decision-making workout for handling pressure and making the next play early.", drillOffset: 12, duration: 32 },
    { key: "finishing-contact", name: "Finish Through Contact", category: "finishing", description: "Finishing angles, touch, and balance around the rim.", drillOffset: 2, duration: 26 },
    { key: "game-day-prep", name: "Game-Day Prep", category: "workouts", description: "A compact full-court tune-up for game speed, touch, and confidence.", drillOffset: 6, duration: 24 },
  ];

  const coreWorkoutIds = [
    DAY_TWO_RANGE_WORKOUT_ID,
    DAY_THREE_VOLUME_WORKOUT_ID,
    DAY_FIVE_GAME_LIKE_WORKOUT_ID,
  ];

  const workoutDrillRows = workoutDefinitions.flatMap((workout) =>
    Array.from({ length: 4 }, (_, index) => {
      const drillId = drillIds[(workout.drillOffset + index) % drillIds.length];
      return {
        id: `${prefix}workout-drill-${workout.key}-${index}`,
        workoutId: `${prefix}workout-${workout.key}`,
        drillId,
        sortOrder: index,
        defaultDuration: Math.max(5, Math.round(workout.duration / 4)),
        defaultSets: 3,
        defaultReps: 10 + index * 5,
      };
    }),
  );

  const programDefinitions = [
    { key: "guard-foundation", title: "Guard Foundation", tagline: "Build the habits that make the game slow down.", description: "A four-week progression for ball-handlers who want better control, reads, and finishing decisions.", lengthDays: 28, difficulty: "beginner", tags: ["ball-handling", "passing"], minutes: 30, accent: "#f97316" },
    { key: "scoring-confidence", title: "Scoring Confidence", tagline: "More quality reps. More answers under pressure.", description: "A three-week scoring block that connects footwork, shooting rhythm, and finishing through contact.", lengthDays: 21, difficulty: "intermediate", tags: ["shooting", "finishing"], minutes: 35, accent: "#fb7185" },
    { key: "two-way-impact", title: "Two-Way Impact", tagline: "Make winning plays on both ends.", description: "A structured defensive and finishing plan for players ready to expand their role.", lengthDays: 28, difficulty: "intermediate", tags: ["defense", "finishing"], minutes: 32, accent: "#22c55e" },
    { key: "game-ready-sharpness", title: "Game-Ready Sharpness", tagline: "Keep your edge when the schedule gets busy.", description: "A compact high-intensity plan that keeps skills, conditioning, and decision-making connected.", lengthDays: 14, difficulty: "advanced", tags: ["workouts", "shooting"], minutes: 28, accent: "#38bdf8" },
  ];

  const programRows = programDefinitions.map((program) => ({
    id: `${prefix}program-${program.key}`,
    slug: `${prefix}${program.key}`,
    title: program.title,
    tagline: program.tagline,
    description: program.description,
    isPro: false,
    accentColor: program.accent,
    authorType: "system" as const,
    lengthDays: program.lengthDays,
    cadence: "userPaced" as const,
    difficulty: program.difficulty as any,
    categoryTags: program.tags,
    estimatedMinutesPerDay: program.minutes,
    visibility: "public" as const,
    isPublished: true,
    isFeatured: program.key === "scoring-confidence",
    enrollmentCount: 0,
  }));
  await db.insert(programs).values(programRows as any);

  const programItemRows = programDefinitions.flatMap((program, programIndex) =>
    Array.from({ length: 10 }, (_, index) => {
      const workout = workoutDefinitions[(programIndex + index) % workoutDefinitions.length];
      const workoutId = `${prefix}workout-${workout.key}`;
      const itemId = `${prefix}item-${program.key}-${index + 1}`;
      return {
        id: itemId,
        programId: `${prefix}program-${program.key}`,
        dayNumber: index * 2 + 1,
        orderInDay: 0,
        itemType: "workout" as const,
        title: workout.name,
        notes: index % 3 === 0 ? "Stay honest with the pace, then write one note about the hardest rep." : "Complete the reps with control before adding speed.",
        workoutSpec: workoutDrillRows
          .filter((row) => row.workoutId === workoutId)
          .map((row) => ({ drillId: row.drillId, sets: 3, reps: row.defaultReps })),
        estimatedMinutes: workout.duration,
      };
    }),
  );
  await db.insert(programItems).values(programItemRows as any);

  const logRows: any[] = [];
  const metricValueRows: any[] = [];
  const sessionRows: Array<{ id: string; userId: string; day: number; workoutId: string | null; mode: "track" | "complete"; drillCount: number; duration: number }> = [];
  let logIndex = 0;

  for (const [userIndex, userId] of availableIds.entries()) {
    for (let day = 0; day < 28; day++) {
      if ((day + userIndex) % (userIndex % 4 === 0 ? 1 : userIndex % 3 === 0 ? 4 : 2) !== 0) continue;
      const sessionCount = (userIndex + day) % 5 === 0 ? 2 : 1;

      for (let sessionIndex = 0; sessionIndex < sessionCount; sessionIndex++) {
        const sessionId = `${prefix}session-${userIndex}-${day}-${sessionIndex}`;
        const workoutId = (userIndex + day + sessionIndex) % 3 === 0
          ? coreWorkoutIds[(userIndex + day + sessionIndex) % coreWorkoutIds.length]
          : null;
        const drillCount = workoutId ? 4 : 2 + ((userIndex + day) % 2);
        const sessionMode = (userIndex + day + sessionIndex) % 4 === 0 ? "track" : "complete";
        const sessionDuration = 24 + drillCount * 6 + ((userIndex + sessionIndex) % 3) * 4;
        sessionRows.push({ id: sessionId, userId, day, workoutId, mode: sessionMode, drillCount, duration: sessionDuration });

        for (let drillIndex = 0; drillIndex < drillCount; drillIndex++) {
          const drillId = drillIds[(userIndex * 3 + day + drillIndex) % drillIds.length];
          const completedAt = new Date(now.getTime() - day * dayMs - (userIndex * 7 + drillIndex) * 60 * 1000);
          const logId = `${prefix}log-${logIndex++}`;
          const drill = drillById.get(drillId);
          const isShooting = drill?.category === "shooting" || drill?.category === "finishing" || drill?.category === "workouts";
          const shotsAttempted = isShooting ? 30 + ((userIndex + day + drillIndex) % 5) * 10 : null;
          const shotsMade = shotsAttempted ? Math.round(shotsAttempted * (0.48 + ((userIndex + drillIndex) % 4) * 0.06)) : null;
          logRows.push({
            id: logId,
            userId,
            drillId,
            workoutSessionId: sessionId,
            duration: Math.max(8, Math.round(sessionDuration / drillCount)),
            reps: 10 + ((day + drillIndex) % 5) * 5,
            sets: 3,
            score: 6 + ((userIndex + day + drillIndex) % 5),
            notes: sessionMode === "track" ? "Tracked reps and finished with one adjustment for the next session." : "Quick completion logged after focused game-speed reps.",
            shotsAttempted,
            shotsMade,
            completedAt,
          });

          if (isShooting && shootingMetricId && attemptsMetricId) {
            metricValueRows.push(
              { id: `${prefix}metric-made-${logIndex}`, trainingLogId: logId, metricId: shootingMetricId, value: String(shotsMade ?? 0), createdAt: completedAt },
              { id: `${prefix}metric-attempts-${logIndex}`, trainingLogId: logId, metricId: attemptsMetricId, value: String(shotsAttempted ?? 0), createdAt: completedAt },
            );
          } else if (dribblesMetricId && drill?.category === "ball-handling") {
            metricValueRows.push({ id: `${prefix}metric-dribbles-${logIndex}`, trainingLogId: logId, metricId: dribblesMetricId, value: String(80 + ((day + userIndex) % 6) * 10), createdAt: completedAt });
          }
        }
      }
    }
  }

  await db.insert(trainingLogs).values(logRows);
  if (metricValueRows.length > 0) await db.insert(trainingLogMetrics).values(metricValueRows as any);

  const enrollmentRows: any[] = [];
  const completionRows: any[] = [];
  for (const [userIndex, userId] of availableIds.entries()) {
    for (let programIndex = 0; programIndex < programDefinitions.length; programIndex++) {
      if ((userIndex + programIndex) % 4 === 3) continue;
      const program = programDefinitions[programIndex];
      const status = (userIndex + programIndex) % 5 === 0 ? "completed" : (userIndex + programIndex) % 3 === 0 ? "abandoned" : "active";
      const enrollmentId = `${prefix}enrollment-${userIndex}-${program.key}`;
      const startedAt = new Date(now.getTime() - (6 + ((userIndex * 3 + programIndex * 4) % 22)) * dayMs);
      const completedCount = status === "completed" ? 10 : status === "abandoned" ? 4 + (userIndex % 3) : 2 + ((userIndex + programIndex) % 6);
      enrollmentRows.push({
        id: enrollmentId,
        userId,
        programId: `${prefix}program-${program.key}`,
        startedAt,
        currentDay: Math.min(program.lengthDays, completedCount * 2),
        completedAt: status === "completed" ? new Date(startedAt.getTime() + 10 * dayMs) : null,
        status,
      });
      for (let itemIndex = 0; itemIndex < completedCount; itemIndex++) {
        completionRows.push({
          id: `${prefix}completion-${userIndex}-${program.key}-${itemIndex}`,
          enrollmentId,
          programItemId: `${prefix}item-${program.key}-${itemIndex + 1}`,
          completedAt: new Date(startedAt.getTime() + (itemIndex + 1) * dayMs),
          score: String(6 + ((userIndex + itemIndex) % 4)),
          notes: itemIndex % 3 === 0 ? "Strong control under fatigue." : null,
        });
      }
    }
  }
  await db.insert(programEnrollments).values(enrollmentRows as any);
  if (completionRows.length > 0) await db.insert(programItemCompletions).values(completionRows as any);

  const eventRows: any[] = [];
  let eventIndex = 0;
  const addEvent = (userId: string, event: string, page: string, createdAt: Date, metadata: Record<string, any> = {}) => {
    eventRows.push({
      id: `${prefix}event-${eventIndex++}`,
      userId,
      event,
      page,
      metadata: { demo: true, ...metadata },
      createdAt,
    });
  };

  for (const [userIndex, userId] of availableIds.entries()) {
    for (let day = 0; day < 28; day++) {
      if ((day + userIndex) % (userIndex % 3 === 0 ? 1 : 2) !== 0) continue;
      const eventDate = new Date(now.getTime() - day * dayMs - userIndex * 12 * 60 * 1000);
      const viewedDrill = drillIds[(userIndex + day) % drillIds.length];
      addEvent(userId, "drill_viewed", "/drills", eventDate, { drillId: viewedDrill });
      addEvent(userId, "drill_viewed", "/drills", new Date(eventDate.getTime() + 2 * 60 * 1000), { drillId: drillIds[(userIndex + day + 1) % drillIds.length] });
      addEvent(userId, "drill_viewed", "/drills", new Date(eventDate.getTime() + 3 * 60 * 1000), { drillId: drillIds[(userIndex + day + 2) % drillIds.length] });
      addEvent(userId, "drill_viewed", "/drills", new Date(eventDate.getTime() + 4 * 60 * 1000), { drillId: drillIds[(userIndex + day + 3) % drillIds.length] });
      addEvent(userId, "drill_viewed", "/drills", new Date(eventDate.getTime() + 5 * 60 * 1000), { drillId: drillIds[(userIndex + day + 4) % drillIds.length] });
      if (day % 3 === 0) addEvent(userId, "program_view", "/programs", new Date(eventDate.getTime() + 4 * 60 * 1000), { programId: `${prefix}program-${programDefinitions[(userIndex + day) % programDefinitions.length].key}` });
       if (day % 5 === 0) addEvent(userId, "workout_viewed", "/training-log", new Date(eventDate.getTime() + 5 * 60 * 1000), { workoutId: coreWorkoutIds[(userIndex + day) % coreWorkoutIds.length] });
      if (day % 7 === 0) {
        addEvent(userId, "workout_started", "/training-log", new Date(eventDate.getTime() + 6 * 60 * 1000), {
           workoutId: coreWorkoutIds[(userIndex + day + 2) % coreWorkoutIds.length],
          drillCount: 4,
          abandoned: true,
        });
      }
    }
  }

  for (const session of sessionRows) {
    const sessionDate = new Date(now.getTime() - session.day * dayMs - (session.userId.length % 17) * 60 * 1000);
    addEvent(session.userId, "training_session_completed", "/training-log", sessionDate, {
      sessionId: session.id,
      mode: session.mode,
      drillCount: session.drillCount,
      duration: session.duration,
      workoutId: session.workoutId,
    });
    if (session.workoutId) {
      addEvent(session.userId, "workout_started", "/training-log", new Date(sessionDate.getTime() - 8 * 60 * 1000), {
        workoutId: session.workoutId,
        drillCount: session.drillCount,
      });
    }
  }

  for (const enrollment of enrollmentRows) {
    addEvent(enrollment.userId, "program_enrollment_created", "/programs", enrollment.startedAt, { programId: enrollment.programId });
  }
  for (const completion of completionRows) {
    const enrollment = enrollmentRows.find((row) => row.id === completion.enrollmentId);
    addEvent(enrollment.userId, "program_item_complete", "/program-today", completion.completedAt, { programId: enrollment.programId, programItemId: completion.programItemId });
  }

  for (let offset = 0; offset < eventRows.length; offset += 400) {
    await db.insert(analyticsEvents).values(eventRows.slice(offset, offset + 400) as any);
  }

  await db.execute(sql`
    UPDATE programs
    SET enrollment_count = (
      SELECT COUNT(*)::int
      FROM program_enrollments
      WHERE program_enrollments.program_id = programs.id
    ),
    updated_at = NOW()
    WHERE id LIKE ${`${prefix}%`}
  `);

  console.log(`Training analytics demo synced (${logRows.length.toLocaleString()} logs, ${eventRows.length.toLocaleString()} events, ${programDefinitions.length} programs)`);
}

export async function seedDatabase() {
  console.log("Seeding database...");
  
  try {
    // Schema migration: replace old preset columns with single preset_rounds JSONB column
    await db.execute(sql`
      ALTER TABLE drills
        DROP COLUMN IF EXISTS default_rounds,
        DROP COLUMN IF EXISTS default_shot_locations,
        DROP COLUMN IF EXISTS default_metric_values,
        ADD COLUMN IF NOT EXISTS preset_rounds jsonb;
    `);

    // Schema migration: add new player_profiles columns for highlight reel & card customization
    await db.execute(sql`
      ALTER TABLE player_profiles
        ADD COLUMN IF NOT EXISTS show_highlight_reel boolean DEFAULT true,
        ADD COLUMN IF NOT EXISTS card_show_player_card boolean DEFAULT true,
        ADD COLUMN IF NOT EXISTS card_show_archetype boolean DEFAULT true,
        ADD COLUMN IF NOT EXISTS card_show_bio boolean DEFAULT true,
        ADD COLUMN IF NOT EXISTS card_show_socials boolean DEFAULT true,
        ADD COLUMN IF NOT EXISTS card_show_highlight_reel boolean DEFAULT true,
        ADD COLUMN IF NOT EXISTS card_show_measurements boolean DEFAULT false,
        ADD COLUMN IF NOT EXISTS card_show_academic boolean DEFAULT false;
    `);

    // Check if drills already exist
    const existingDrills = await db.select().from(drills).limit(1);
    
    if (existingDrills.length === 0) {
      console.log("Inserting sample drills...");
      await db.insert(drills).values(sampleDrills);
      console.log(`Inserted ${sampleDrills.length} drills`);
    } else {
      console.log("Drills already exist, skipping seed");
    }
    // Check if benchmarks already exist
    const existingBenchmarks = await db.select().from(benchmarks).limit(1);
    
    if (existingBenchmarks.length === 0) {
      console.log("Inserting sample benchmarks...");
      await db.insert(benchmarks).values(sampleBenchmarks);
      console.log(`Inserted ${sampleBenchmarks.length} benchmarks`);
    } else {
      console.log("Benchmarks already exist, skipping seed");
    }

    const existingAttributes = await db.select().from(evaluationAttributes).limit(1);
    if (existingAttributes.length === 0) {
      console.log("Inserting default evaluation attributes...");
      await db.insert(evaluationAttributes).values([
        { name: "Ball Handling", category: "Offense", scaleType: "1-10", isDefault: true },
        { name: "Shooting", category: "Offense", scaleType: "1-10", isDefault: true },
        { name: "Finishing", category: "Offense", scaleType: "1-10", isDefault: true },
        { name: "Passing", category: "Offense", scaleType: "1-10", isDefault: true },
        { name: "Court Vision", category: "Offense", scaleType: "1-5", isDefault: true },
        { name: "Defense", category: "Defense", scaleType: "1-10", isDefault: true },
        { name: "Rebounding", category: "Defense", scaleType: "1-5", isDefault: true },
        { name: "Basketball IQ", category: "Intangibles", scaleType: "1-5", isDefault: true },
        { name: "Athleticism", category: "Intangibles", scaleType: "1-10", isDefault: true },
        { name: "Effort", category: "Intangibles", scaleType: "word", isDefault: true, wordOptions: JSON.stringify(["Needs Work", "Developing", "Solid", "Strong", "Elite"]) },
      ]);
      console.log("Inserted default evaluation attributes");
    } else {
      console.log("Evaluation attributes already exist, skipping seed");
    }

    const canonicalShotLocations = [
      { slug: "free-throw",            label: "Free Throw",             classification: "free-throw", sortOrder: 0  },
      { slug: "block-left",            label: "Block Left",             classification: "2-pointer",  sortOrder: 1  },
      { slug: "block-right",           label: "Block Right",            classification: "2-pointer",  sortOrder: 2  },
      { slug: "post-shots",            label: "Post Shots",             classification: "2-pointer",  sortOrder: 3  },
      { slug: "floaters",              label: "Floaters",               classification: "2-pointer",  sortOrder: 4  },
      { slug: "left-corner-mid-range", label: "Corner Left (MR)",      classification: "2-pointer",  sortOrder: 5  },
      { slug: "right-corner-mid-range",label: "Corner Right (MR)",     classification: "2-pointer",  sortOrder: 6  },
      { slug: "wing-left-mid-range",   label: "Wing Left (MR)",        classification: "2-pointer",  sortOrder: 7  },
      { slug: "wing-right-mid-range",  label: "Wing Right (MR)",       classification: "2-pointer",  sortOrder: 8  },
      { slug: "top-of-key-3-point",    label: "Top of Key (MR)",       classification: "2-pointer",  sortOrder: 9  },
      { slug: "corner-left",           label: "Corner Left (3)",       classification: "3-pointer",  sortOrder: 10 },
      { slug: "corner-right",          label: "Corner Right (3)",      classification: "3-pointer",  sortOrder: 11 },
      { slug: "wing-left",             label: "Wing Left (3)",         classification: "3-pointer",  sortOrder: 12 },
      { slug: "wing-right",            label: "Wing Right (3)",        classification: "3-pointer",  sortOrder: 13 },
      { slug: "top-of-key",            label: "Top of Key (3)",        classification: "3-pointer",  sortOrder: 14 },
      { slug: "form-shot-left",        label: "Form Shots Left Block", classification: "2-pointer",  sortOrder: 15 },
      { slug: "form-shots-right",      label: "Form Shots Right Block",classification: "2-pointer",  sortOrder: 16 },
      { slug: "form-shots-1st-hash",   label: "Form Shots 1st Hash",  classification: "2-pointer",  sortOrder: 17 },
      { slug: "left-hand-layup",       label: "Left Hand Layup",      classification: "2-pointer",  sortOrder: 18 },
      { slug: "right-hand-layup",      label: "Right Hand Layup",     classification: "2-pointer",  sortOrder: 19 },
      { slug: "elbow-left",            label: "Left Elbow",            classification: "2-pointer",  sortOrder: 20 },
      { slug: "elbow-right",           label: "Right Elbow",           classification: "2-pointer",  sortOrder: 21 },
    ];
    const canonicalSlugs = canonicalShotLocations.map(l => l.slug);
    for (const loc of canonicalShotLocations) {
      await db.insert(shotLocations).values({ ...loc, active: true } as any).onConflictDoUpdate({
        target: shotLocations.slug,
        set: { label: sql`EXCLUDED.label`, classification: sql`EXCLUDED.classification`, sortOrder: sql`EXCLUDED.sort_order`, active: sql`true` },
      });
    }
    // Deactivate any shot locations not in the canonical list
    if (canonicalSlugs.length > 0) {
      await db.update(shotLocations).set({ active: false }).where(notInArray(shotLocations.slug, canonicalSlugs));
    }
    console.log("Shot locations synced");

    const existingShotTypes = await db.select().from(shotTypes).limit(1);
    if (existingShotTypes.length === 0) {
      console.log("Inserting default shot types...");
      await db.insert(shotTypes).values([
        { name: "3-pointer", label: "3 Pointer", sortOrder: 0 },
        { name: "mid-range", label: "Mid Range", sortOrder: 1 },
        { name: "free-throw", label: "Free Throw", sortOrder: 2 },
        { name: "floater", label: "Floater", sortOrder: 3 },
        { name: "post-shot", label: "Post Shot", sortOrder: 4 },
        { name: "form-shot", label: "Form Shot", sortOrder: 5 },
        { name: "layup", label: "Layup", sortOrder: 6 },
      ]);
      console.log("Inserted default shot types");
    } else {
      console.log("Shot types already exist, skipping seed");
    }

    const canonicalMetrics = [
      { name: "dribbles",      label: "Dribbles",       type: "number" as const, unit: "dribbles" },
      { name: "passes",        label: "Passes",          type: "number" as const, unit: "passes"   },
      { name: "pass-attempts", label: "Pass Attempts",   type: "number" as const, unit: "passes"   },
      { name: "shots-made",    label: "Shots Made",      type: "number" as const, unit: "shots"    },
      { name: "shot-attempts", label: "Shot Attempts",   type: "number" as const, unit: "shots"    },
      { name: "time",          label: "Time",            type: "timer"  as const, unit: "seconds"  },
      { name: "cone-sets",     label: "Cone Sets",       type: "number" as const, unit: "sets"     },
    ];
    const canonicalMetricNames = canonicalMetrics.map(m => m.name);
    const existingMetrics = await db.select().from(metricTemplates);
    const existingMetricNames = new Set(existingMetrics.map((metric) => metric.name));
    const missingMetrics = canonicalMetrics.filter((metric) => !existingMetricNames.has(metric.name));
    if (missingMetrics.length) {
      console.log(`Adding ${missingMetrics.length} missing metric templates...`);
      await db.insert(metricTemplates).values(missingMetrics as any).onConflictDoNothing();
    } else console.log("Metric templates already synced");

    if (process.env.NODE_ENV === "production") {
      await seedCanonicalDrillCatalog();
    }

    // Always ensure drill-metric associations exist for admin (system) drills
    const existingDrillMetrics = await db.select().from(drillMetrics).limit(1);
    if (existingDrillMetrics.length === 0) {
      console.log("Seeding drill-metric associations...");
      const allTemplates = await db.select().from(metricTemplates);
      const tmByName = Object.fromEntries(allTemplates.map(t => [t.name, t.id]));
      const adminDrills = await db.select().from(drills).where(isNull(drills.userId));

      // Metric assignments per category
      const categoryMetrics: Record<string, { name: string; isRequired: boolean }[]> = {
        "shooting":     [
          { name: "shots-made",    isRequired: true  },
          { name: "shot-attempts", isRequired: true  },
          { name: "time",          isRequired: false },
        ],
        "finishing":    [
          { name: "shots-made",    isRequired: true  },
          { name: "shot-attempts", isRequired: true  },
          { name: "time",          isRequired: false },
        ],
        "ball-handling":[
          { name: "dribbles",      isRequired: false },
          { name: "time",          isRequired: true  },
        ],
        "passing":      [
          { name: "passes",        isRequired: false },
          { name: "pass-attempts", isRequired: false },
          { name: "time",          isRequired: true  },
        ],
        "defense":      [
          { name: "time",          isRequired: true  },
        ],
        "workouts":     [
          { name: "shots-made",    isRequired: false },
          { name: "shot-attempts", isRequired: false },
          { name: "time",          isRequired: true  },
        ],
        "film-session": [
          { name: "time",          isRequired: true  },
        ],
      };

      const associations: { drillId: string; metricTemplateId: string; isRequired: boolean; sortOrder: number }[] = [];
      for (const drill of adminDrills) {
        const metrics = categoryMetrics[drill.category] ?? [{ name: "time", isRequired: true }];
        metrics.forEach((m, idx) => {
          const tmId = tmByName[m.name];
          if (tmId) associations.push({ drillId: drill.id, metricTemplateId: tmId, isRequired: m.isRequired, sortOrder: idx });
        });
      }
      if (associations.length > 0) {
        await db.insert(drillMetrics).values(associations as any).onConflictDoNothing();
        console.log(`Seeded ${associations.length} drill-metric associations`);
      }
    } else {
      console.log("Drill-metric associations already exist");
    }
    await ensureDayThreeVolumeWorkout();
    // Day 2 presets depend on canonical shot-location and metric-template rows,
    // so seed them only after those shared tables have been synchronized.
    await ensureDayTwoRangeWorkout();
    await ensureDayFiveGameLikeWorkout();
    await ensureShootingBaselineWorkout();

    const existingTeams = await db.select().from(teamClubs).limit(1);
    if (existingTeams.length === 0) {
      console.log("Inserting team clubs from data file...");
      const teamClubsData = JSON.parse(readFileSync(join(process.cwd(), "server", "data", "team-clubs-seed.json"), "utf-8"));
      const teamBatchSize = 50;
      for (let i = 0; i < teamClubsData.length; i += teamBatchSize) {
        const batch = teamClubsData.slice(i, i + teamBatchSize).map((t: any) => ({
          ...t,
          createdByUserId: "system",
        }));
        await db.insert(teamClubs).values(batch).onConflictDoNothing();
      }
      console.log(`Inserted ${teamClubsData.length} team clubs`);
    } else {
      console.log("Team clubs already exist, skipping seed");
    }

    const existingLeagues = await db.select().from(leagues).limit(1);
    if (existingLeagues.length === 0) {
      console.log("Inserting leagues from data file...");
      const leaguesData = JSON.parse(readFileSync(join(process.cwd(), "server", "data", "leagues-seed.json"), "utf-8"));
      await db.insert(leagues).values(leaguesData.map((l: any) => ({
        ...l,
        createdByUserId: "system",
      }))).onConflictDoNothing();
      console.log(`Inserted ${leaguesData.length} leagues`);
    } else {
      console.log("Leagues already exist, skipping seed");
    }

    // The catalog is now a single paid course. Seed it before dependent
    // training/demo records are created.
    await seedPrograms();

    // Seed archetypes (upsert so changes to definitions are applied on restart)
    for (const def of ARCHETYPE_DEFINITIONS) {
      await db.insert(archetypes).values(def).onConflictDoUpdate({
        target: archetypes.id,
        set: {
          name: def.name,
          tagline: def.tagline,
          description: def.description,
          traits: def.traits,
          colorTheme: def.colorTheme,
          primaryHex: def.primaryHex,
          drillCategories: def.drillCategories,
          displayOrder: def.displayOrder,
        },
      });
    }
    console.log(`Archetypes synced (${ARCHETYPE_DEFINITIONS.length})`);

    // Seed archetype roadmap items (only if none exist yet)
    const existingRoadmap = await db.select().from(archetypeRoadmapItems).limit(1);
    if (existingRoadmap.length === 0) {
      const roadmapSeed: Array<{
        archetypeId: string; tier: ArchetypeTier; sortOrder: number;
        itemType: ArchetypeRoadmapItemType; title: string; description: string;
        durationMins: number; repsOrSets: string | null; isGateChallenge: boolean;
      }> = [
        // ── SHARPSHOOTER ──────────────────────────────────────────────────
        { archetypeId:"sharpshooter", tier:"prospect", sortOrder:1, itemType:"drill", title:"Spot Shooting Fundamentals", description:"Learn proper 3-point form from 5 spots around the arc. Focus on balance, hop, and follow-through.", durationMins:20, repsOrSets:"5x10", isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"prospect", sortOrder:2, itemType:"drill", title:"Catch-and-Shoot Reps", description:"Practice catching off a pass and rising immediately into your shot. Minimize gather time.", durationMins:20, repsOrSets:"50 makes", isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"prospect", sortOrder:3, itemType:"workout", title:"Off-Ball Movement Circuit", description:"5 cut patterns to get open: V-cut, L-cut, backdoor, flare, curl. Chain them into a 10-minute flow.", durationMins:15, repsOrSets:"3 rounds", isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"prospect", sortOrder:4, itemType:"drill", title:"Free Throw Routine", description:"Build a consistent pre-shot routine at the line. Make 75% from the charity stripe.", durationMins:15, repsOrSets:"50 FTs", isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"prospect", sortOrder:5, itemType:"watch", title:"Study Splash Brothers Film", description:"Watch 20 min of Steph Curry / Klay Thompson off-ball clips. Identify spacing principles and trigger reads.", durationMins:20, repsOrSets:null, isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"prospect", sortOrder:6, itemType:"challenge", title:"Make 25 Consecutive Mid-Range Shots", description:"From 15 feet, make 25 in a row without missing. Start over on any miss.", durationMins:30, repsOrSets:"25 consecutive", isGateChallenge:true },
        // Rising
        { archetypeId:"sharpshooter", tier:"rising", sortOrder:1, itemType:"drill", title:"Pull-Up 3 Off the Dribble", description:"1-2 dribble pull-up from beyond the arc. Work both directions.", durationMins:25, repsOrSets:"60 makes", isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"rising", sortOrder:2, itemType:"drill", title:"Corner 3 Shooting Series", description:"50 corner threes each side. Track makes per session.", durationMins:20, repsOrSets:"100 total", isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"rising", sortOrder:3, itemType:"workout", title:"Shooting Off Screens", description:"Come off a chair or cone screen and rise into catch-and-shoot. Simulate real game looks.", durationMins:25, repsOrSets:"4 rounds", isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"rising", sortOrder:4, itemType:"drill", title:"3-Point Shooting Fatigue Test", description:"Sprint the court 3 times, immediately shoot from the arc. Simulate late-game effort.", durationMins:20, repsOrSets:"3x5 spots", isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"rising", sortOrder:5, itemType:"drill", title:"Step-Back 3 Footwork", description:"Jab step to create separation and hit a controlled step-back 3.", durationMins:20, repsOrSets:"3x15", isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"rising", sortOrder:6, itemType:"drill", title:"Logo 3 Challenge", description:"Shoot from the logo — 30-35 feet out. Build range and confidence.", durationMins:15, repsOrSets:"30 attempts", isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"rising", sortOrder:7, itemType:"watch", title:"Spacing & Movement Film Study", description:"Study how elite shooters create space off the ball. Focus on reading the help defender.", durationMins:25, repsOrSets:null, isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"rising", sortOrder:8, itemType:"workout", title:"Full Shooting Workout (Rising)", description:"Full session: spot shooting, pull-ups, off-screen, corner. Track makes vs attempts.", durationMins:45, repsOrSets:"200 attempts", isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"rising", sortOrder:9, itemType:"challenge", title:"Shoot 40% From 3 in a Live Drill", description:"In a 3-on-3 or 5-on-5 live setting, hit 40% of your 3-point attempts across a session.", durationMins:45, repsOrSets:"40%+ from 3", isGateChallenge:true },
        // Starter
        { archetypeId:"sharpshooter", tier:"starter", sortOrder:1, itemType:"drill", title:"HORSE From 3 — Win 3 Straight", description:"Play yourself in HORSE requiring only 3-point makes. Build shot variety.", durationMins:20, repsOrSets:"3 wins", isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"starter", sortOrder:2, itemType:"workout", title:"Pressure Shooting Circuit", description:"Partner counts down 5 seconds — you must shoot before zero. Simulate shot-clock pressure.", durationMins:30, repsOrSets:"5 rounds", isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"starter", sortOrder:3, itemType:"drill", title:"Transition 3 Off the Break", description:"Sprint from halfcourt, receive a pass in stride, and shoot a 3. No gather, immediate release.", durationMins:20, repsOrSets:"50 makes", isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"starter", sortOrder:4, itemType:"drill", title:"Pin-Down Screen Series", description:"Work pin-down cuts to catch and shoot in one motion from the wing.", durationMins:20, repsOrSets:"3x20", isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"starter", sortOrder:5, itemType:"watch", title:"Off-Ball IQ Film Review", description:"Study 3 game clips of yourself or a peer and identify 5 open-shot opportunities missed off the ball.", durationMins:30, repsOrSets:null, isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"starter", sortOrder:6, itemType:"workout", title:"Mikan Drill + Arc Shooting", description:"10 Mikan makes then immediately sprint to the arc for 5 catch-and-shoot attempts.", durationMins:25, repsOrSets:"6 rounds", isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"starter", sortOrder:7, itemType:"drill", title:"Hand-Off 3 Series", description:"Receive a dribble hand-off and immediately rise into a 3. Work both sides.", durationMins:20, repsOrSets:"4x15", isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"starter", sortOrder:8, itemType:"drill", title:"One-Leg Balance Shooting", description:"Focus on balance — shoot from one-leg staggered stance to develop leg strength and arc.", durationMins:15, repsOrSets:"3x20", isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"starter", sortOrder:9, itemType:"workout", title:"Full Shooting Workout (Starter)", description:"90-minute elite shooting session. All zones, all looks, track splits.", durationMins:90, repsOrSets:"300+ shots", isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"starter", sortOrder:10, itemType:"drill", title:"End-of-Quarter 3 Drill", description:"With 5 seconds on the clock, inbound and shoot a 3 — make 7 of 10 clutch attempts.", durationMins:20, repsOrSets:"7/10", isGateChallenge:false },
        { archetypeId:"sharpshooter", tier:"starter", sortOrder:11, itemType:"challenge", title:"Make 10 Straight 3s From 5 Spots", description:"2 consecutive makes from each of 5 spots. Any miss resets that spot. Finish all 5.", durationMins:45, repsOrSets:"10 consecutive per spot", isGateChallenge:true },

        // ── SLASHER ───────────────────────────────────────────────────────
        { archetypeId:"slasher", tier:"prospect", sortOrder:1, itemType:"drill", title:"First Step Explosion Drill", description:"From a triple-threat stance, explode into a one-dribble attack. Focus on low center of gravity and burst.", durationMins:15, repsOrSets:"4x10", isGateChallenge:false },
        { archetypeId:"slasher", tier:"prospect", sortOrder:2, itemType:"drill", title:"Layup Package: Both Hands", description:"Master basic layup angles — power layup, finger-roll, reverse — with both hands equally.", durationMins:20, repsOrSets:"60 makes", isGateChallenge:false },
        { archetypeId:"slasher", tier:"prospect", sortOrder:3, itemType:"workout", title:"Attack the Basket Circuit", description:"Drive from the wing and elbow using crossover, between-the-legs, and hesitation moves.", durationMins:25, repsOrSets:"3 rounds", isGateChallenge:false },
        { archetypeId:"slasher", tier:"prospect", sortOrder:4, itemType:"drill", title:"Floater Development", description:"The slasher's secret weapon: teardrop floater at 8–12 feet over a defender. Both hands.", durationMins:20, repsOrSets:"50 makes", isGateChallenge:false },
        { archetypeId:"slasher", tier:"prospect", sortOrder:5, itemType:"watch", title:"Study Elite Slashers Film", description:"Watch 20 min of Ja Morant or Derrick Rose highlights. Track how they create contact and finish.", durationMins:20, repsOrSets:null, isGateChallenge:false },
        { archetypeId:"slasher", tier:"prospect", sortOrder:6, itemType:"challenge", title:"Score 10 Layups in 3 Minutes", description:"Get to the rack and finish 10 layups (off dribble) in under 3 minutes, alternating hands.", durationMins:10, repsOrSets:"10 in 3 mins", isGateChallenge:true },
        // Rising
        { archetypeId:"slasher", tier:"rising", sortOrder:1, itemType:"drill", title:"Euro Step to Finish", description:"Attack middle, plant and euro step to finish on the opposite side. Vary the angle.", durationMins:20, repsOrSets:"3x20", isGateChallenge:false },
        { archetypeId:"slasher", tier:"rising", sortOrder:2, itemType:"workout", title:"Contact Layup Reps", description:"Have a partner add light contest. Finish through and around contact without flinching.", durationMins:25, repsOrSets:"5 rounds", isGateChallenge:false },
        { archetypeId:"slasher", tier:"rising", sortOrder:3, itemType:"drill", title:"Jab Series + Drive Combo", description:"Jab step to set up the drive — cross, same, or rocker step. React to the defender's feet.", durationMins:20, repsOrSets:"4x15", isGateChallenge:false },
        { archetypeId:"slasher", tier:"rising", sortOrder:4, itemType:"drill", title:"Spin Move to Finish", description:"Off an initial drive, spin off the defender and finish with opposite hand or floater.", durationMins:20, repsOrSets:"3x15", isGateChallenge:false },
        { archetypeId:"slasher", tier:"rising", sortOrder:5, itemType:"drill", title:"Pick-and-Roll Attack", description:"Use a ball screen to attack downhill. Practice the space between staying low and rising through contact.", durationMins:25, repsOrSets:"4 rounds", isGateChallenge:false },
        { archetypeId:"slasher", tier:"rising", sortOrder:6, itemType:"workout", title:"Speed Dribbling & Control", description:"Full-court speed dribble control — stay in control at top speed using inside hand.", durationMins:20, repsOrSets:"10 trips", isGateChallenge:false },
        { archetypeId:"slasher", tier:"rising", sortOrder:7, itemType:"drill", title:"Free Throw Focus", description:"Slashers live at the line. Shoot 100 FTs building a rhythmic, repeatable routine.", durationMins:20, repsOrSets:"100 FTs", isGateChallenge:false },
        { archetypeId:"slasher", tier:"rising", sortOrder:8, itemType:"watch", title:"Finish Angle Film Study", description:"Study angles to the rim and how elite slashers choose power vs finesse based on defender position.", durationMins:25, repsOrSets:null, isGateChallenge:false },
        { archetypeId:"slasher", tier:"rising", sortOrder:9, itemType:"challenge", title:"Score 5 Euro Steps on a Live Defender", description:"In 3-on-3, successfully execute 5 euro steps to finish in the same game or session.", durationMins:45, repsOrSets:"5 live euro steps", isGateChallenge:true },

        // ── PLAYMAKER ─────────────────────────────────────────────────────
        { archetypeId:"playmaker", tier:"prospect", sortOrder:1, itemType:"drill", title:"Ball Handling Foundation", description:"Two-ball dribbling, stationary — alternating, simultaneous, crossover patterns. Control before speed.", durationMins:15, repsOrSets:"5 min", isGateChallenge:false },
        { archetypeId:"playmaker", tier:"prospect", sortOrder:2, itemType:"drill", title:"Pass and Go Patterns", description:"Wall passing — chest, bounce, overhead, wrap. 100 clean passes per hand.", durationMins:20, repsOrSets:"100 each", isGateChallenge:false },
        { archetypeId:"playmaker", tier:"prospect", sortOrder:3, itemType:"drill", title:"Pick-and-Roll Read Series", description:"Call a P&R with a partner. Read: pop, roll, or trail — make the right pass each time.", durationMins:25, repsOrSets:"4 rounds", isGateChallenge:false },
        { archetypeId:"playmaker", tier:"prospect", sortOrder:4, itemType:"watch", title:"Point Guard IQ Film", description:"Watch 20 min of Chris Paul or LeBron James at PG. Identify when they pass vs shoot vs drive.", durationMins:20, repsOrSets:null, isGateChallenge:false },
        { archetypeId:"playmaker", tier:"prospect", sortOrder:5, itemType:"workout", title:"Half-Court Offense Walkthrough", description:"Walk through 3 half-court sets — motion, horns, high-low. Understand every player's role.", durationMins:30, repsOrSets:"3 sets", isGateChallenge:false },
        { archetypeId:"playmaker", tier:"prospect", sortOrder:6, itemType:"challenge", title:"Record 10 Assists in a Pickup Game", description:"In one session of pickup basketball, accumulate 10 genuine assists (passes directly leading to a score).", durationMins:60, repsOrSets:"10 assists", isGateChallenge:true },

        // ── TWO-WAY LOCKDOWN ──────────────────────────────────────────────
        { archetypeId:"two-way-lockdown", tier:"prospect", sortOrder:1, itemType:"drill", title:"Defensive Stance & Slides", description:"Wide base, chest to the ball. Slide laterally 10 feet each direction without crossing feet.", durationMins:15, repsOrSets:"10 min", isGateChallenge:false },
        { archetypeId:"two-way-lockdown", tier:"prospect", sortOrder:2, itemType:"drill", title:"Ball Pressure Drill", description:"Crowd the ball handler and contest every dribble with active hands. No reaching.", durationMins:15, repsOrSets:"4x2 min", isGateChallenge:false },
        { archetypeId:"two-way-lockdown", tier:"prospect", sortOrder:3, itemType:"workout", title:"Close-Out Technique", description:"Sprint from the paint and close out with a high hand on a shooter. Controlled, not over-running.", durationMins:20, repsOrSets:"5 rounds", isGateChallenge:false },
        { archetypeId:"two-way-lockdown", tier:"prospect", sortOrder:4, itemType:"drill", title:"Deny the Wing", description:"Position correctly to deny a perimeter pass. Shadow your man for 5 possessions without a catch.", durationMins:20, repsOrSets:"3 rounds", isGateChallenge:false },
        { archetypeId:"two-way-lockdown", tier:"prospect", sortOrder:5, itemType:"watch", title:"DPOY Film Study", description:"Watch 20 min of Jrue Holiday or Kawhi Leonard on-ball defense. Track their footwork patterns.", durationMins:20, repsOrSets:null, isGateChallenge:false },
        { archetypeId:"two-way-lockdown", tier:"prospect", sortOrder:6, itemType:"challenge", title:"Hold Your Man to 0 Points for 3 Possessions", description:"In a live drill, completely contain your matchup for 3 straight possessions with no points allowed.", durationMins:20, repsOrSets:"3 straight stops", isGateChallenge:true },

        // ── FLOOR GENERAL ─────────────────────────────────────────────────
        { archetypeId:"floor-general", tier:"prospect", sortOrder:1, itemType:"drill", title:"Coach the Play — Call It Out", description:"Watch 3 film plays, then verbally call out the correct decision before it happens.", durationMins:20, repsOrSets:"10 plays", isGateChallenge:false },
        { archetypeId:"floor-general", tier:"prospect", sortOrder:2, itemType:"workout", title:"Voice Leadership Drill", description:"Run a 5-on-5 and narrate every defensive assignment and transition out loud. Lead verbally.", durationMins:30, repsOrSets:"3 possessions", isGateChallenge:false },
        { archetypeId:"floor-general", tier:"prospect", sortOrder:3, itemType:"drill", title:"Set Play Execution x5", description:"Run 5 different half-court sets as the initiator with no mistakes in player assignments.", durationMins:25, repsOrSets:"5 sets", isGateChallenge:false },
        { archetypeId:"floor-general", tier:"prospect", sortOrder:4, itemType:"drill", title:"Clock Management Drill", description:"Simulate end-of-quarter scenarios — 8 seconds, run a play. Practice reading when to go slow.", durationMins:20, repsOrSets:"10 scenarios", isGateChallenge:false },
        { archetypeId:"floor-general", tier:"prospect", sortOrder:5, itemType:"watch", title:"Coach Huddle Film Study", description:"Watch 15 min of timeout film. Observe how coaches draw up plays and how point guards execute them.", durationMins:20, repsOrSets:null, isGateChallenge:false },
        { archetypeId:"floor-general", tier:"prospect", sortOrder:6, itemType:"challenge", title:"Lead Your Team to a 10-Point Run", description:"Be the floor general who orchestrates a 10-0 run in a pickup game — all decisions through you.", durationMins:45, repsOrSets:"10-0 run", isGateChallenge:true },

        // ── STRETCH BIG ───────────────────────────────────────────────────
        { archetypeId:"stretch-big", tier:"prospect", sortOrder:1, itemType:"drill", title:"Post Footwork Foundation", description:"Drop step, up-and-under, and hook shot footwork from the block. Each move 20 times each side.", durationMins:20, repsOrSets:"3x20", isGateChallenge:false },
        { archetypeId:"stretch-big", tier:"prospect", sortOrder:2, itemType:"drill", title:"Mid-Range Elbow Game", description:"Catch and shoot from the elbow extended. The big's bread and butter mid-range.", durationMins:20, repsOrSets:"60 makes", isGateChallenge:false },
        { archetypeId:"stretch-big", tier:"prospect", sortOrder:3, itemType:"workout", title:"Stretch 3 for Bigs", description:"Start shooting from 18 feet, progress to 22, then 24 feet. Build range progressively.", durationMins:25, repsOrSets:"3 zones", isGateChallenge:false },
        { archetypeId:"stretch-big", tier:"prospect", sortOrder:4, itemType:"drill", title:"Screen Setting + Pop", description:"Set a hard ball screen then pop to the 3-point line. Catch and shoot in rhythm.", durationMins:20, repsOrSets:"4x15", isGateChallenge:false },
        { archetypeId:"stretch-big", tier:"prospect", sortOrder:5, itemType:"watch", title:"Stretch Big Film Study", description:"Watch Karl-Anthony Towns or Nikola Jokic. Track how they space the floor and force bigs to guard them out.", durationMins:20, repsOrSets:null, isGateChallenge:false },
        { archetypeId:"stretch-big", tier:"prospect", sortOrder:6, itemType:"challenge", title:"Hit 5 Straight 3s as a Big", description:"As a power forward or center, make 5 consecutive 3-pointers from the arc to prove your range.", durationMins:20, repsOrSets:"5 consecutive", isGateChallenge:true },

        // ── VERSATILE WING ────────────────────────────────────────────────
        { archetypeId:"versatile-wing", tier:"prospect", sortOrder:1, itemType:"drill", title:"3-Level Scoring Reps", description:"Score from 3 zones in one session — paint finish, mid-range pull-up, 3-pointer. 20 makes each.", durationMins:30, repsOrSets:"20 per zone", isGateChallenge:false },
        { archetypeId:"versatile-wing", tier:"prospect", sortOrder:2, itemType:"drill", title:"Multi-Position Defense", description:"Guard the point guard for 3 possessions, then switch to guarding the power forward. No breaks.", durationMins:20, repsOrSets:"3 each position", isGateChallenge:false },
        { archetypeId:"versatile-wing", tier:"prospect", sortOrder:3, itemType:"workout", title:"Positional Versatility Circuit", description:"Play 10 min at guard, 10 min at forward, 10 min at center in 3-on-3 scenarios.", durationMins:30, repsOrSets:"3 positions", isGateChallenge:false },
        { archetypeId:"versatile-wing", tier:"prospect", sortOrder:4, itemType:"drill", title:"Handle + Finish Off the Drive", description:"Drive from wing with 2-3 dribbles using crossover and hesitation, then finish strong.", durationMins:20, repsOrSets:"4x15", isGateChallenge:false },
        { archetypeId:"versatile-wing", tier:"prospect", sortOrder:5, itemType:"watch", title:"Swiss Army Film Study", description:"Watch LeBron James or Scottie Barnes — track how they make 3 different plays in a single game.", durationMins:20, repsOrSets:null, isGateChallenge:false },
        { archetypeId:"versatile-wing", tier:"prospect", sortOrder:6, itemType:"challenge", title:"Score, Assist, and Steal in One Session", description:"In pickup or practice, register at least one score, one assist, and one steal in a single session.", durationMins:45, repsOrSets:"All 3 in 1 session", isGateChallenge:true },

        // ── GLASS CLEANER ─────────────────────────────────────────────────
        { archetypeId:"glass-cleaner", tier:"prospect", sortOrder:1, itemType:"drill", title:"Box-Out Fundamentals", description:"Make first contact, pivot into your man, and hold position for 3 seconds. Repeat 20 times.", durationMins:15, repsOrSets:"3x20", isGateChallenge:false },
        { archetypeId:"glass-cleaner", tier:"prospect", sortOrder:2, itemType:"drill", title:"Mikan Drill — 50 Makes", description:"Classic Mikan: alternating layups off the glass at close range. Build hands and timing.", durationMins:15, repsOrSets:"50 makes", isGateChallenge:false },
        { archetypeId:"glass-cleaner", tier:"prospect", sortOrder:3, itemType:"workout", title:"Rebounding Angles Study", description:"Walk through missed shot trajectories from each zone. Position yourself at the 45° angle to the corner.", durationMins:20, repsOrSets:"5 zones", isGateChallenge:false },
        { archetypeId:"glass-cleaner", tier:"prospect", sortOrder:4, itemType:"drill", title:"Outlet Pass Drill", description:"After securing the rebound, immediately pivot and hit an outlet pass in stride. 30 reps each side.", durationMins:15, repsOrSets:"3x20", isGateChallenge:false },
        { archetypeId:"glass-cleaner", tier:"prospect", sortOrder:5, itemType:"watch", title:"Rebounding IQ Film", description:"Watch Dennis Rodman or Draymond Green film. Track their pre-shot movement and anticipation.", durationMins:20, repsOrSets:null, isGateChallenge:false },
        { archetypeId:"glass-cleaner", tier:"prospect", sortOrder:6, itemType:"challenge", title:"Grab 10 Rebounds in a Game", description:"In a pickup or practice game, secure 10 rebounds (offensive or defensive) in a single game.", durationMins:45, repsOrSets:"10 rebounds", isGateChallenge:true },
      ];

      await db.insert(archetypeRoadmapItems).values(roadmapSeed).onConflictDoNothing();
      console.log(`Archetype roadmap seeded (${roadmapSeed.length} items)`);
    } else {
      console.log("Archetype roadmap already seeded, skipping");
    }

    // ─── Streak Challenge seed ───────────────────────────────────────────────
    const existingStreak = await db.select().from(streakChallenges).where(eq(streakChallenges.slug, "fifty-in-a-row")).limit(1);
    if (existingStreak.length === 0) {
      await db.insert(streakChallenges).values({
        slug: "fifty-in-a-row",
        title: "50-in-a-Row 3-Point Challenge",
        description: "How many consecutive 3-pointers can you make without a miss? Log your best streak, climb the leaderboard, and push for as many as you can. Join Nick in the premier PLAYR1 community challenge tracking your 3 point streak record alongside the community.",
        metric: "consecutive_makes",
        metricLabel: "Consecutive 3-Pointers Made",
        defaultGoal: 10,
        accentColor: "#f97316",
        rules: "Shoot from behind the 3-point line until you miss. Log every session honestly and see how many you can make in a row. You can attempt it multiple times with your best scoring counting on the leaderboard. Optional: record your attempt and share the link to be featured in creator content.",
        isActive: true,
      });
      console.log("Streak challenge 'fifty-in-a-row' seeded");
    } else {
      console.log("Streak challenge 'fifty-in-a-row' already exists, skipping");
    }

    await seedCommunityDemo();
    await seedCommunityAnalyticsDemo();
    await seedCommunityFeedbackDemo();
    await seedCoachPAndJournalAnalyticsDemo();
    await seedAnalyticsDemo();
    await seedTrainingAnalyticsDemo();
    // Remove retired program rows after all development fixtures have run so
    // analytics fixtures cannot recreate visible legacy programs.
    await retainOnlyMechanicalFoundationCourse();
    console.log("Database seeding complete!");

    const adminEmail = process.env.ADMIN_EMAIL;
    if (adminEmail) {
      const [adminUser] = await db.select().from(users).where(eq(users.email, adminEmail.toLowerCase()));
      if (adminUser) {
        const [existingProfile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, adminUser.id));
        if (existingProfile) {
          if (!existingProfile.isAdmin) {
            await db.update(userProfiles).set({ isAdmin: true }).where(eq(userProfiles.userId, adminUser.id));
            console.log(`Admin privileges granted to ${adminEmail}`);
          }
        } else {
          await db.insert(userProfiles).values({ userId: adminUser.id, isAdmin: true });
          console.log(`Admin profile created for ${adminEmail}`);
        }
      }
    }
  } catch (error) {
    console.error("Error seeding database:", error);
    throw error;
  }
}
