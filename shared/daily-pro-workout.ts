import type { DifficultyLevel, Drill } from "./schema";
import { getConfirmedWorkoutBuilderDrills } from "./workout-builder-catalog";
import {
  matchesWorkoutBuilderDrillTags,
  WORKOUT_BUILDER_FORMATS_BY_SKILL,
  WORKOUT_BUILDER_SKILL_OPTIONS,
  type WorkoutBuilderSkillTag,
} from "./workout-builder-taxonomy";

export type DailyProWorkoutProfile = {
  userId?: string | null;
  variationKey?: string | null;
  positions?: string[] | null;
  currentSituation?: string | null;
  experienceYears?: number | string | null;
  sessionLengthMinutes?: number | null;
  maxDrillShare?: number | null;
  prioritizeVariety?: boolean;
  primaryGoal?: string | null;
  skillRankings?: Partial<Record<"best" | "secondBest" | "worst" | "improveMost", string>>;
};

export type DailyProWorkoutDrill = Pick<
  Drill,
  | "id"
  | "category"
  | "difficulty"
  | "isAiGenerated"
  | "userId"
  | "title"
  | "description"
  | "duration"
  | "skillTags"
  | "workoutTags"
  | "presetRounds"
>;

const LEVEL_WEIGHT: Record<DifficultyLevel, number> = {
  beginner: 0,
  intermediate: 1,
  advanced: 2,
  elite: 3,
};
const BUILDER_LEVELS: DifficultyLevel[] = ["beginner", "intermediate", "advanced"];

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function seededRandom(seed: string): () => number {
  let state = hashString(seed) || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function dayOrdinal(dateKey: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    throw new Error("Daily Pro workouts require a YYYY-MM-DD date key.");
  }
  const timestamp = Date.parse(`${dateKey}T00:00:00.000Z`);
  if (!Number.isFinite(timestamp)) {
    throw new Error("Daily Pro workouts require a valid calendar date.");
  }
  return Math.floor(timestamp / 86_400_000);
}

function yearsPlayed(value: number | string | null | undefined): number | undefined {
  if (typeof value === "number") return Number.isFinite(value) && value >= 0 ? value : undefined;
  if (typeof value !== "string" || !value.trim()) return undefined;
  const range = value.trim().match(/^(\d+(?:\.\d+)?)\s*(?:to|-)\s*(\d+(?:\.\d+)?)$/i);
  if (range) return (Number(range[1]) + Number(range[2])) / 2;
  const parsed = Number(value.trim().replace(/\+$/, ""));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

function targetLevel(profile: DailyProWorkoutProfile): DifficultyLevel {
  const years = yearsPlayed(profile.experienceYears);
  if (years !== undefined) {
    if (years <= 1) return "beginner";
    if (years <= 4) return "intermediate";
    return "advanced";
  }

  const situation = profile.currentSituation?.toLowerCase() ?? "";
  if (/elementary|middle school|just playing for fun|intramural/.test(situation)) return "beginner";
  if (/college|professional|nba/.test(situation)) return "advanced";
  return "intermediate";
}

function selectedDuration(profile: DailyProWorkoutProfile): number {
  const requested = profile.sessionLengthMinutes;
  if (!Number.isFinite(requested) || requested == null) return 30;
  return Math.max(1, Math.min(240, Math.round(requested)));
}

function builderSkillForProfileValue(value?: string): WorkoutBuilderSkillTag | null {
  const normalized = value?.toLowerCase().replace(/[^a-z]/g, "") ?? "";
  if (normalized.includes("shoot")) return "shooting";
  if (normalized.includes("finish") || normalized.includes("layup")) return "finishing";
  if (normalized.includes("ball") || normalized.includes("handle")) return "ball-handling";
  return null;
}

function skillsFromPositions(positions: string[] | null | undefined): WorkoutBuilderSkillTag[] {
  const normalized = (positions ?? []).join(" ").toLowerCase();
  const skills: WorkoutBuilderSkillTag[] = [];
  if (/\bpg\b|point guard/.test(normalized)) skills.push("ball-handling", "shooting");
  if (/\bsg\b|shooting guard/.test(normalized)) skills.push("shooting", "ball-handling");
  if (/\bsf\b|small forward/.test(normalized)) skills.push("finishing", "shooting");
  if (/\bpf\b|power forward|\bc\b|center/.test(normalized)) skills.push("finishing");
  return [...new Set(skills)];
}

function weightedOrder<T extends DailyProWorkoutDrill>(
  drills: T[],
  level: DifficultyLevel,
  random: () => number,
): T[] {
  const pool = [...drills];
  const ordered: T[] = [];

  while (pool.length) {
    const weights = pool.map((drill) =>
      LEVEL_WEIGHT[drill.difficulty as DifficultyLevel] === LEVEL_WEIGHT[level] ? 4 : 1,
    );
    let pick = random() * weights.reduce((sum, weight) => sum + weight, 0);
    let index = weights.findIndex((weight) => {
      pick -= weight;
      return pick < 0;
    });
    if (index < 0) index = pool.length - 1;
    ordered.push(pool.splice(index, 1)[0]);
  }

  return ordered;
}

function drillDurationSeconds(drill: DailyProWorkoutDrill): number {
  if (!Number.isFinite(drill.duration) || drill.duration == null || drill.duration <= 0) return 0;
  const rounds = Math.max(1, drill.presetRounds?.length ?? 0);
  return drill.duration * rounds;
}

function takeClosestDuration<T extends DailyProWorkoutDrill>(
  pool: T[],
  desiredSeconds: number,
  selectedIds: Set<string>,
  random: () => number,
  prioritizeVariety = false,
): T | null {
  const candidates = pool
    .map((drill, index) => ({ drill, index }))
    .filter(({ drill }) => !selectedIds.has(drill.id) && drillDurationSeconds(drill) > 0)
    .slice(0, 8);
  if (!candidates.length) return null;

  const minimumDifference = Math.min(
    ...candidates.map(({ drill }) => Math.abs(drillDurationSeconds(drill) - desiredSeconds)),
  );
  const acceptableDifference = minimumDifference + (
    prioritizeVariety
      ? Math.max(4 * 60, desiredSeconds * 0.3)
      : Math.max(60, desiredSeconds * 0.12)
  );
  const nearMatches = candidates.filter(({ drill }) =>
    Math.abs(drillDurationSeconds(drill) - desiredSeconds) <= acceptableDifference,
  );
  const chosen = nearMatches[Math.floor(random() * nearMatches.length)];
  pool.splice(chosen.index, 1);
  selectedIds.add(chosen.drill.id);
  return chosen.drill;
}

export function selectDailyProWorkout<T extends DailyProWorkoutDrill>(
  drills: readonly T[],
  profile: DailyProWorkoutProfile,
  dateKey: string,
): T[] {
  const ordinal = dayOrdinal(dateKey);
  const level = targetLevel(profile);
  const durationMinutes = selectedDuration(profile);
  const requestedMaxDrillShare = profile.maxDrillShare;
  const maxDrillSeconds = Number.isFinite(requestedMaxDrillShare) && requestedMaxDrillShare != null
    ? durationMinutes * 60 * Math.max(0.1, Math.min(1, requestedMaxDrillShare))
    : Number.POSITIVE_INFINITY;
  const catalog = getConfirmedWorkoutBuilderDrills(drills);
  const skills = WORKOUT_BUILDER_SKILL_OPTIONS.map(({ value }) => value);
  const skillCandidates = Object.fromEntries(
    skills.map((skill) => {
      const formats = WORKOUT_BUILDER_FORMATS_BY_SKILL[skill].map(({ value }) => value);
      const timedMatches = catalog.filter((drill) =>
        matchesWorkoutBuilderDrillTags(drill, skill, formats)
        && drillDurationSeconds(drill) > 0,
      );
      const withinSingleDrillLimit = timedMatches.filter((drill) => drillDurationSeconds(drill) <= maxDrillSeconds);
      const eligible = withinSingleDrillLimit.length > 0 ? withinSingleDrillLimit : timedMatches;
      return [skill, eligible];
    }),
  ) as Record<WorkoutBuilderSkillTag, T[]>;

  const profileRankings = profile.skillRankings;
  const rankedPreferences = [
    profileRankings?.improveMost,
    profile.primaryGoal,
    profileRankings?.worst,
    profileRankings?.secondBest,
    profileRankings?.best,
  ].map((value) => builderSkillForProfileValue(value ?? undefined));
  const profileSkillOrder = [...new Set(rankedPreferences.filter((skill): skill is WorkoutBuilderSkillTag => Boolean(skill)))];
  const positionSkillOrder = skillsFromPositions(profile.positions);
  const profileSkillWeights = Object.fromEntries(skills.map((skill) => [skill, 1])) as Record<WorkoutBuilderSkillTag, number>;
  [
    [profileRankings?.improveMost, 4],
    [profile.primaryGoal, 2.5],
    [profileRankings?.worst, 3],
    [profileRankings?.secondBest, 1.5],
    [profileRankings?.best, 0.5],
  ].forEach(([value, bonus]) => {
    const skill = builderSkillForProfileValue(typeof value === "string" ? value : undefined);
    if (skill) profileSkillWeights[skill] += Number(bonus);
  });
  positionSkillOrder.forEach((skill, index) => {
    profileSkillWeights[skill] += index === 0 ? 1.5 : index === 1 ? 0.75 : 0.25;
  });
  const profileKey = [
    profile.userId ?? "",
    ...(profile.variationKey ? [`request:${profile.variationKey}`] : []),
    ...(profile.primaryGoal ? [`goal:${profile.primaryGoal}`] : []),
    profileRankings?.improveMost ?? "",
    profileRankings?.worst ?? "",
    profileRankings?.secondBest ?? "",
    profileRankings?.best ?? "",
    [...(profile.positions ?? [])].sort().join(","),
    level,
  ].join("|");
  const fallbackOffset = (ordinal + hashString(profileKey)) % skills.length;
  const rotatedFallback = [...skills.slice(fallbackOffset), ...skills.slice(0, fallbackOffset)];
  const skillOrder = [...new Set([...profileSkillOrder, ...positionSkillOrder, ...rotatedFallback])];
  const skillWeights = Object.fromEntries(
    skills.map((skill) => [skill, profileSkillWeights[skill]]),
  ) as Record<WorkoutBuilderSkillTag, number>;
  const skillQueues = Object.fromEntries(skills.map((skill) => {
    const candidates = skillCandidates[skill];
    const targetLevelIndex = BUILDER_LEVELS.indexOf(level);
    const targetLevelCandidates = candidates.filter((drill) =>
      LEVEL_WEIGHT[drill.difficulty as DifficultyLevel] <= LEVEL_WEIGHT[level],
    );
    let eligible = targetLevelCandidates;
    let fallbackTierIndex = targetLevelIndex + 1;

    // Keep the player's level when the library supports every core skill.
    // When it does not, step up only to the nearest catalog level available
    // for that skill rather than failing the whole workout.
    if (eligible.length === 0) {
      while (fallbackTierIndex < BUILDER_LEVELS.length && eligible.length === 0) {
        const fallbackLevel = BUILDER_LEVELS[fallbackTierIndex];
        eligible = candidates.filter((drill) => drill.difficulty === fallbackLevel);
        fallbackTierIndex += 1;
      }
    }

    // A ball-handling mix needs at least five minutes. If the target-level
    // drills cannot supply that much time, add the next available level(s).
    if (skill === "ball-handling") {
      const availableSeconds = () => eligible.reduce((total, drill) => total + drillDurationSeconds(drill), 0);
      while (availableSeconds() < 5 * 60 && fallbackTierIndex < BUILDER_LEVELS.length) {
        const fallbackLevel = BUILDER_LEVELS[fallbackTierIndex];
        eligible = [
          ...eligible,
          ...candidates.filter((drill) =>
            drill.difficulty === fallbackLevel && !eligible.some((current) => current.id === drill.id),
          ),
        ];
        fallbackTierIndex += 1;
      }
    }

    const random = seededRandom(`${profileKey}|${dateKey}|${skill}`);
    return [skill, weightedOrder(eligible, level, random)];
  })) as Record<WorkoutBuilderSkillTag, T[]>;
  if (skills.some((skill) => skillQueues[skill].length === 0)) return [];

  const totalWeight = skills.reduce((total, skill) => total + skillWeights[skill], 0);
  const targetSeconds = durationMinutes * 60;
  const usedSeconds = Object.fromEntries(skills.map((skill) => [skill, 0])) as Record<WorkoutBuilderSkillTag, number>;
  const workoutBySkill = Object.fromEntries(skills.map((skill) => [skill, [] as T[]])) as Record<WorkoutBuilderSkillTag, T[]>;
  const randomBySkill = Object.fromEntries(skills.map((skill) => [
    skill,
    seededRandom(`${profileKey}|${dateKey}|${skill}|duration`),
  ])) as Record<WorkoutBuilderSkillTag, () => number>;
  const selectedIds = new Set<string>();

  // Start with all three core skills, then add drills until the requested
  // session is reached or the approved catalog has no more timed options.
  for (const skill of skillOrder) {
    const desiredSeconds = Math.max(60, targetSeconds * skillWeights[skill] / totalWeight);
    const drill = takeClosestDuration(
      skillQueues[skill],
      desiredSeconds,
      selectedIds,
      randomBySkill[skill],
      profile.prioritizeVariety,
    );
    if (!drill) return [];
    workoutBySkill[skill].push(drill);
    usedSeconds[skill] += drillDurationSeconds(drill);
  }

  const minimumBallHandlingSeconds = 5 * 60;
  while (usedSeconds["ball-handling"] < minimumBallHandlingSeconds) {
    const drill = takeClosestDuration(
      skillQueues["ball-handling"],
      minimumBallHandlingSeconds - usedSeconds["ball-handling"],
      selectedIds,
      randomBySkill["ball-handling"],
      profile.prioritizeVariety,
    );
    if (!drill) return [];
    workoutBySkill["ball-handling"].push(drill);
    usedSeconds["ball-handling"] += drillDurationSeconds(drill);
  }

  let totalSeconds = skills.reduce((total, skill) => total + usedSeconds[skill], 0);
  while (totalSeconds < targetSeconds) {
    const availableSkills = skills
      .filter((skill) => skillQueues[skill].some((drill) => !selectedIds.has(drill.id)))
      .sort((left, right) =>
        usedSeconds[left] / skillWeights[left] - usedSeconds[right] / skillWeights[right]
        || skillOrder.indexOf(left) - skillOrder.indexOf(right),
      );
    const skill = availableSkills[0];
    if (!skill) break;
    const skillTarget = targetSeconds * skillWeights[skill] / totalWeight;
    const desiredSeconds = Math.max(60, skillTarget - usedSeconds[skill]);
    const drill = takeClosestDuration(
      skillQueues[skill],
      desiredSeconds,
      selectedIds,
      randomBySkill[skill],
      profile.prioritizeVariety,
    );
    if (!drill) break;
    workoutBySkill[skill].push(drill);
    const duration = drillDurationSeconds(drill);
    usedSeconds[skill] += duration;
    totalSeconds += duration;
  }

  return skills.flatMap((skill) => workoutBySkill[skill]);
}

export { selectedDuration as getDailyProWorkoutDuration };
