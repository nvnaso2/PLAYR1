export const WORKOUT_SKILL_OPTIONS = [
  { value: "shooting", label: "Shooting" },
  { value: "finishing", label: "Finishing" },
  { value: "ball-handling", label: "Ball Handling" },
  { value: "passing", label: "Passing" },
  { value: "defense", label: "Defense" },
  { value: "rebounding", label: "Rebounding" },
] as const;

export const WORKOUT_FORMAT_OPTIONS = [
  { value: "form", label: "Form", skills: ["shooting"] },
  { value: "balance", label: "Balance", skills: ["shooting"] },
  { value: "shooting-drills", label: "Shooting Drills", skills: ["shooting"] },
  { value: "volume", label: "Volume", skills: ["shooting", "finishing"] },
  { value: "floaters", label: "Floaters", skills: ["finishing"] },
  { value: "live", label: "Live", skills: ["shooting", "finishing"] },
  { value: "competitions", label: "Competitions", skills: ["shooting"] },
  { value: "post-work", label: "Post Work", skills: ["finishing"] },
  { value: "footwork", label: "Footwork", skills: ["finishing", "defense"] },
  { value: "touch", label: "Touch", skills: ["finishing"] },
  { value: "basics", label: "Basics", skills: ["ball-handling"] },
  { value: "combo-moves", label: "Combo Moves", skills: ["ball-handling"] },
  { value: "ball-handling-drills", label: "Ball Handling Drills", skills: ["ball-handling"] },
  { value: "stationary", label: "Stationary", skills: ["ball-handling"] },
  { value: "moving", label: "Moving", skills: ["ball-handling"] },
  { value: "tennis-ball", label: "Tennis Ball", skills: ["ball-handling"] },
  { value: "two-ball", label: "2 Ball", skills: ["ball-handling"] },
  { value: "one-ball", label: "One Ball", skills: ["ball-handling"] },
  { value: "conditioning", label: "Conditioning", skills: ["defense", "shooting"] },
  { value: "passing", label: "Passing", skills: ["passing"] },
  { value: "speed-agility", label: "Speed & Agility", skills: ["defense"] },
] as const;

export type WorkoutSkillTag = typeof WORKOUT_SKILL_OPTIONS[number]["value"];
export type WorkoutFormatTag = typeof WORKOUT_FORMAT_OPTIONS[number]["value"];

export const WORKOUT_BUILDER_SKILL_OPTIONS = [
  { value: "shooting", label: "Shooting" },
  { value: "finishing", label: "Finishing" },
  { value: "ball-handling", label: "Ball Handling" },
] as const satisfies readonly { value: WorkoutSkillTag; label: string }[];

export type WorkoutBuilderSkillTag = typeof WORKOUT_BUILDER_SKILL_OPTIONS[number]["value"];

export const WORKOUT_BUILDER_FORMATS_BY_SKILL = {
  shooting: [
    { value: "form", label: "Form" },
    { value: "balance", label: "Balance" },
    { value: "shooting-drills", label: "Drills" },
    { value: "volume", label: "Volume" },
    { value: "live", label: "Live" },
    { value: "competitions", label: "Competitions" },
    { value: "conditioning", label: "Conditioning" },
  ],
  finishing: [
    { value: "touch", label: "Touch" },
    { value: "live", label: "Live" },
    { value: "volume", label: "Volume" },
    { value: "floaters", label: "Floaters" },
  ],
  "ball-handling": [
    { value: "basics", label: "Basics" },
    { value: "combo-moves", label: "Combo Moves" },
    { value: "ball-handling-drills", label: "Drills" },
    { value: "tennis-ball", label: "Tennis Ball" },
    { value: "two-ball", label: "2 Ball" },
    { value: "moving", label: "Moving" },
  ],
} as const satisfies Record<WorkoutBuilderSkillTag, readonly { value: WorkoutFormatTag; label: string }[]>;

export type WorkoutBuilderFormatTag =
  (typeof WORKOUT_BUILDER_FORMATS_BY_SKILL)[WorkoutBuilderSkillTag][number]["value"];

export function orderWorkoutBuilderDrillGroups<T>(
  groups: Partial<Record<WorkoutBuilderSkillTag, readonly T[]>>,
): T[] {
  return WORKOUT_BUILDER_SKILL_OPTIONS.flatMap(({ value }) => groups[value] ?? []);
}

type WorkoutDrillOrderEntry = {
  sortOrder?: number | null;
  drill: Parameters<typeof getWorkoutSkillTags>[0];
};

const WORKOUT_DRILL_SKILL_PRIORITY: readonly WorkoutSkillTag[] = [
  "shooting",
  "finishing",
  "ball-handling",
];

export function orderWorkoutDrillEntries<T extends WorkoutDrillOrderEntry>(entries: readonly T[]): T[] {
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => {
      const rank = (entry: T) => {
        const skills = getWorkoutSkillTags(entry.drill);
        const skillIndex = WORKOUT_DRILL_SKILL_PRIORITY.findIndex((skill) => skills.includes(skill));
        return skillIndex < 0 ? WORKOUT_DRILL_SKILL_PRIORITY.length : skillIndex;
      };
      const skillOrder = rank(a.entry) - rank(b.entry);
      if (skillOrder !== 0) return skillOrder;
      const savedOrder = (a.entry.sortOrder ?? a.index) - (b.entry.sortOrder ?? b.index);
      return savedOrder || a.index - b.index;
    })
    .map(({ entry }) => entry);
}

export function matchesWorkoutBuilderDrillTags(
  drill: { category: string; title: string; description?: string | null; skillTags?: string[] | null; workoutTags?: string[] | null },
  skill: WorkoutBuilderSkillTag,
  selectedFormats: readonly WorkoutBuilderFormatTag[],
): boolean {
  return getWorkoutSkillTags(drill).includes(skill)
    && selectedFormats.some((format) => getWorkoutFormatTags(drill).includes(format));
}

const FORMAT_PATTERNS: Partial<Record<WorkoutFormatTag, RegExp>> = {
  form: /\bform\b|mechanic|fundamental/i,
  balance: /\bbalance\b|stability/i,
  volume: /volume|reps|makes|shots|form|routine/i,
  floaters: /floater|floaters/i,
  live: /live|game|defender|closeout|contact|1v1|pressure/i,
  competitions: /competition|contest|tournament|challenge/i,
  "post-work": /post|block|paint/i,
  footwork: /footwork|pivot|stance|slide|mechanic|closeout/i,
  touch: /touch|floater|soft|finish around/i,
  stationary: /stationary|spot|pound|warm.?up/i,
  moving: /moving|move|transition|down the|full court/i,
  "tennis-ball": /tennis ball/i,
  "two-ball": /two ball|2 ball/i,
  "one-ball": /one ball|1 ball/i,
  conditioning: /conditioning|sprint|slide|shuttle|endurance/i,
  passing: /pass|passing|wall|cone/i,
  "speed-agility": /speed|agility|sprint|quickness/i,
};

export function getWorkoutSkillTags(drill: { category: string; title: string; description?: string | null; skillTags?: string[] | null }): WorkoutSkillTag[] {
  if (drill.skillTags?.length) return drill.skillTags as WorkoutSkillTag[];
  const text = `${drill.title} ${drill.description ?? ""}`;
  const skills = new Set<WorkoutSkillTag>();
  if (WORKOUT_SKILL_OPTIONS.some((option) => option.value === drill.category)) skills.add(drill.category as WorkoutSkillTag);
  if (/rebound|box.?out/i.test(text)) skills.add("rebounding");
  if (/finish|layup|floater|rim/i.test(text)) skills.add("finishing");
  return [...skills];
}

export function getWorkoutFormatTags(drill: { category: string; title: string; description?: string | null; workoutTags?: string[] | null }): WorkoutFormatTag[] {
  if (drill.workoutTags?.length) return drill.workoutTags as WorkoutFormatTag[];
  const text = `${drill.title} ${drill.description ?? ""}`;
  return Object.entries(FORMAT_PATTERNS)
    .filter(([, pattern]) => pattern?.test(text))
    .map(([tag]) => tag as WorkoutFormatTag);
}
