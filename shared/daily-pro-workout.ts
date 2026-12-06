import type { DifficultyLevel, Drill } from "./schema";
import { getConfirmedWorkoutBuilderDrills } from "./workout-builder-catalog";
import {
  getWorkoutFormatTags,
  getWorkoutSkillTags,
  matchesWorkoutBuilderDrillTags,
  WORKOUT_BUILDER_FORMATS_BY_SKILL,
  WORKOUT_BUILDER_SKILL_OPTIONS,
  type WorkoutBuilderSkillTag,
} from "./workout-builder-taxonomy";

export type DailyProWorkoutProfile = {
  userId?: string | null;
  positions?: string[] | null;
  currentSituation?: string | null;
  experienceYears?: number | string | null;
  sessionLengthMinutes?: number | null;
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
>;

const BUILDER_DURATIONS = [15, 30, 45, 60, 75, 90, 120] as const;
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
  return BUILDER_DURATIONS.reduce((closest, duration) =>
    Math.abs(duration - requested) < Math.abs(closest - requested) ? duration : closest,
  );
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

function estimatedDrillSeconds(drill: DailyProWorkoutDrill): number {
  return Math.max(5 * 60, drill.duration ?? 8 * 60);
}

export function allocateWeightedMinutes(
  requestedMinutes: number,
  rawWeights: readonly number[],
): number[] {
  if (!rawWeights.length) return [];

  const targetMinutes = Number.isFinite(requestedMinutes)
    ? Math.max(rawWeights.length, Math.round(requestedMinutes))
    : rawWeights.length;
  const weights = rawWeights.map((weight) => Number.isFinite(weight) && weight > 0 ? weight : 1);
  const totalWeight = weights.reduce((total, weight) => total + weight, 0);
  const exactMinutes = weights.map((weight) => (targetMinutes * weight) / totalWeight);
  const assignedMinutes = exactMinutes.map(Math.floor);
  let remainder = targetMinutes - assignedMinutes.reduce((total, minutes) => total + minutes, 0);
  const remainderOrder = exactMinutes
    .map((minutes, index) => ({ index, fraction: minutes - Math.floor(minutes) }))
    .sort((left, right) => right.fraction - left.fraction || left.index - right.index);

  for (let index = 0; remainder > 0; index = (index + 1) % remainderOrder.length) {
    assignedMinutes[remainderOrder[index].index] += 1;
    remainder -= 1;
  }

  for (let index = 0; index < assignedMinutes.length; index += 1) {
    if (assignedMinutes[index] > 0) continue;
    assignedMinutes[index] = 1;
    const donorIndex = assignedMinutes
      .map((minutes, candidateIndex) => ({ minutes, candidateIndex }))
      .filter(({ minutes }) => minutes > 1)
      .sort((left, right) => right.minutes - left.minutes || left.candidateIndex - right.candidateIndex)[0]
      ?.candidateIndex;
    if (donorIndex !== undefined) assignedMinutes[donorIndex] -= 1;
  }

  return assignedMinutes;
}

export function allocateDailyProWorkoutMinutes(
  drills: readonly DailyProWorkoutDrill[],
  requestedMinutes: number,
): number[] {
  return allocateWeightedMinutes(requestedMinutes, drills.map(estimatedDrillSeconds));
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

export function selectDailyProWorkout<T extends DailyProWorkoutDrill>(
  drills: readonly T[],
  profile: DailyProWorkoutProfile,
  dateKey: string,
): T[] {
  const ordinal = dayOrdinal(dateKey);
  const level = targetLevel(profile);
  const durationMinutes = selectedDuration(profile);
  const catalog = getConfirmedWorkoutBuilderDrills(drills);
  const allowedLevels = new Set(BUILDER_LEVELS.filter((candidate) => LEVEL_WEIGHT[candidate] <= LEVEL_WEIGHT[level]));
  const ranked = Object.fromEntries(
    WORKOUT_BUILDER_SKILL_OPTIONS.map(({ value: skill }) => {
      const formats = WORKOUT_BUILDER_FORMATS_BY_SKILL[skill].map(({ value }) => value);
      const eligible = catalog.filter((drill) =>
        allowedLevels.has(drill.difficulty as DifficultyLevel)
        && matchesWorkoutBuilderDrillTags(drill, skill, formats),
      );
      return [skill, eligible];
    }),
  ) as Record<WorkoutBuilderSkillTag, T[]>;

  const profileRankings = profile.skillRankings;
  const rankedPreferences = [
    profileRankings?.improveMost,
    profileRankings?.worst,
    profileRankings?.secondBest,
    profileRankings?.best,
  ].map((value) => builderSkillForProfileValue(value ?? undefined));
  const profileSkillOrder = [...new Set(rankedPreferences.filter((skill): skill is WorkoutBuilderSkillTag => Boolean(skill)))];
  const positionSkillOrder = skillsFromPositions(profile.positions);
  const allSkills = WORKOUT_BUILDER_SKILL_OPTIONS.map(({ value }) => value);
  const profileKey = [
    profile.userId ?? "",
    profileRankings?.improveMost ?? "",
    profileRankings?.worst ?? "",
    [...(profile.positions ?? [])].sort().join(","),
    level,
  ].join("|");
  const fallbackOffset = (ordinal + hashString(profileKey)) % allSkills.length;
  const rotatedFallback = [...allSkills.slice(fallbackOffset), ...allSkills.slice(0, fallbackOffset)];
  const skillOrder = [...new Set([...profileSkillOrder, ...positionSkillOrder, ...rotatedFallback])];
  const selectedSkill = skillOrder.find((skill) => ranked[skill].length);
  if (!selectedSkill) return [];

  const random = seededRandom(`${profileKey}|${dateKey}|${selectedSkill}`);
  const eligible = ranked[selectedSkill].filter((drill) =>
    getWorkoutSkillTags(drill).includes(selectedSkill) && getWorkoutFormatTags(drill).length > 0,
  );
  const ordered = weightedOrder(eligible, level, random);
  const targetSeconds = durationMinutes * 60;
  let usedSeconds = 0;
  const workout: T[] = [];

  for (const drill of ordered) {
    if (usedSeconds >= targetSeconds) break;
    workout.push(drill);
    usedSeconds += estimatedDrillSeconds(drill);
  }

  return workout;
}

export { selectedDuration as getDailyProWorkoutDuration };
