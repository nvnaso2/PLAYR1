import { z } from "zod";
import type { DailyProWorkoutDrill } from "@shared/daily-pro-workout";
import type { Drill } from "@shared/schema";
import {
  getWorkoutSkillTags,
  WORKOUT_BUILDER_SKILL_OPTIONS,
} from "@shared/workout-builder-taxonomy";
import type { WorkoutCoverDrill } from "@shared/workout-cover";

export type CoachPWorkoutCatalogDrill = {
  id: string;
  title: string;
};

export type CoachPWorkoutDrillPreview = {
  drillId: string;
  title: string;
  durationMinutes: number;
  sets: number | null;
  reps: number | null;
  coachingNotes: string;
  coverDrill?: WorkoutCoverDrill;
};

export type CoachPWorkoutPreview = {
  name: string;
  purpose: string;
  selectionRationale: string;
  successMeasure: string;
  estimatedDuration: number;
  drills: CoachPWorkoutDrillPreview[];
};

export type CoachPWorkoutResponse = {
  response: string;
  followUpQuestion: string | null;
  workout: CoachPWorkoutPreview | null;
};

export type CoachPProWorkoutDrill = DailyProWorkoutDrill
  & Partial<Pick<Drill, "thumbnailUrl" | "diagramData" | "trackShots">>
  & {
  tips?: string[] | null;
};

export type CoachPProWorkoutProfileContext = {
  improvementFocus?: string | null;
  primaryGoal?: string | null;
  positions?: string[] | null;
  currentSituation?: string | null;
  experienceYears?: number | string | null;
  sessionLengthMinutes?: number | null;
  skillRankings?: Partial<Record<"best" | "secondBest" | "worst" | "improveMost", string>>;
  variationKey?: string | null;
};

export function recoverLegacyCoachPProWorkoutPreview(
  content: string,
  catalog: Drill[],
): { response: string; workout: CoachPWorkoutPreview } | null {
  const marker = content.indexOf("\n\n# ");
  if (marker < 0) return null;
  const response = content.slice(0, marker).trim();
  const details = content.slice(marker + 2).trim();
  const name = details.match(/^#\s+(.+)$/m)?.[1]?.trim();
  const purpose = details.match(/^Purpose:\s*(.+)$/m)?.[1]?.trim();
  const selectionRationale = details.match(/^Why these drills:\s*(.+)$/m)?.[1]?.trim();
  const successMeasure = details.match(/^Success measure:\s*(.+)$/m)?.[1]?.trim();
  const rationaleEnd = details.indexOf("\n\n", details.indexOf("Why these drills:"));
  const successStart = details.lastIndexOf("\n\nSuccess measure:");
  if (!response || !name || !purpose || !selectionRationale || !successMeasure || rationaleEnd < 0 || successStart < 0) return null;

  const drillsByTitle = new Map<string, Drill>();
  for (const drill of catalog) {
    const normalizedTitle = drill.title.trim().toLocaleLowerCase();
    if (!drillsByTitle.has(normalizedTitle)) drillsByTitle.set(normalizedTitle, drill);
  }
  const drillLines = details.slice(rationaleEnd + 2, successStart).split("\n").filter(Boolean);
  if (!drillLines.length) return null;
  const drills: CoachPWorkoutDrillPreview[] = [];
  for (const line of drillLines) {
    const match = line.match(/^\d+\.\s+(.+?)\s+—\s+(\d+(?:\.\d+)?)\s+min(?:,\s+(\d+)\s+sets)?(?:,\s+(\d+)\s+reps)?(?:\s+—\s+(.+))?$/);
    if (!match) return null;
    const [, title, rawDuration, rawSets, rawReps, coachingNotes] = match;
    const drill = drillsByTitle.get(title.trim().toLocaleLowerCase());
    if (!drill) return null;
    const durationMinutes = Number(rawDuration);
    const sets = rawSets ? Number(rawSets) : null;
    const reps = rawReps ? Number(rawReps) : null;
    const coverDrill: WorkoutCoverDrill = {
      drill: {
        id: drill.id,
        title: drill.title,
        description: drill.description,
        category: drill.category,
        difficulty: drill.difficulty,
        skillTags: drill.skillTags,
        trackShots: drill.trackShots ?? false,
        diagramData: drill.diagramData ?? null,
        thumbnailUrl: drill.thumbnailUrl ?? null,
      },
      defaultDuration: durationMinutes,
      defaultSets: sets,
      defaultReps: reps,
      coachingNotes: coachingNotes ?? null,
    };
    drills.push({
      drillId: drill.id,
      title: drill.title,
      durationMinutes,
      sets,
      reps,
      coachingNotes: coachingNotes ?? "",
      coverDrill,
    });
  }

  return {
    response,
    workout: {
      name,
      purpose,
      selectionRationale,
      successMeasure,
      estimatedDuration: drills.reduce((total, drill) => total + drill.durationMinutes, 0),
      drills,
    },
  };
}

export type CoachPWorkoutIntakeOption = {
  label: string;
  value: string;
};

export type CoachPWorkoutIntakeQuestion = {
  id: "durationMinutes" | "setting" | "primaryFocus" | "secondaryFocuses";
  question: string;
  selection: "single" | "multiple";
  options: CoachPWorkoutIntakeOption[];
  minSelections?: number;
  maxSelections?: number;
};

export type CoachPWorkoutIntake = {
  intro: string;
  questions: CoachPWorkoutIntakeQuestion[];
};

export type CoachPWorkoutAnswers = {
  durationMinutes: number;
  setting: "solo" | "partner" | "group";
  primaryFocus: string;
  secondaryFocuses: string[];
};

const FOCUS_OPTIONS: CoachPWorkoutIntakeOption[] = [
  { label: "Finishing at the rim", value: "finishing" },
  { label: "Shooting and shot-making", value: "shooting" },
  { label: "Ball-handling and creating space", value: "ball-handling" },
  { label: "Passing and playmaking", value: "playmaking" },
  { label: "Perimeter defense", value: "perimeter-defense" },
  { label: "Footwork and change of direction", value: "footwork" },
  { label: "Athleticism and movement", value: "athleticism" },
  { label: "Decision-making and game reads", value: "decision-making" },
];

export const COACH_P_WORKOUT_INTAKE: CoachPWorkoutIntake = {
  intro: "Before I build your one focused workout, choose a few details so I can make it fit your session and your game.",
  questions: [
    {
      id: "primaryFocus",
      question: "What is the primary thing you want to work on?",
      selection: "single",
      options: FOCUS_OPTIONS,
    },
    {
      id: "durationMinutes",
      question: "How long should the workout be?",
      selection: "single",
      options: [
        { label: "20 minutes", value: "20" },
        { label: "30 minutes", value: "30" },
        { label: "45 minutes", value: "45" },
        { label: "60 minutes", value: "60" },
      ],
    },
    {
      id: "setting",
      question: "What kind of workout is this?",
      selection: "single",
      options: [
        { label: "Solo", value: "solo" },
        { label: "With a partner", value: "partner" },
        { label: "Small group", value: "group" },
      ],
    },
    {
      id: "secondaryFocuses",
      question: "Choose exactly two secondary focuses.",
      selection: "multiple",
      options: FOCUS_OPTIONS,
      minSelections: 2,
      maxSelections: 2,
    },
  ],
};

const FOCUS_SIGNAL_PATTERNS: Array<{ focus: string; pattern: RegExp }> = [
  { focus: "shooting", pattern: /\b(shoot|shooting|shot-making|shot selection|three-point|3-point|jumper)\b/i },
  { focus: "finishing", pattern: /\b(finish|finishing|rim|layup|contact scoring)\b/i },
  { focus: "ball-handling", pattern: /\b(ball[\s-]+handling|handle|handles|turnover|first step|creating space)\b/i },
  { focus: "decision-making", pattern: /\b(decision-making|decision making|basketball iq|game read|read the game|awareness)\b/i },
  { focus: "playmaking", pattern: /\b(pass|passing|playmaking|playmaker)\b/i },
  { focus: "perimeter-defense", pattern: /\b(defen|defend|defense|defensive|perimeter|on-ball)\b/i },
  { focus: "footwork", pattern: /\b(footwork|change of direction|balance|pivot)\b/i },
  { focus: "athleticism", pattern: /\b(athletic|speed|quickness|conditioning|movement)\b/i },
];

export function recommendCoachPWorkoutFocus(signals: Array<string | null | undefined>): string | null {
  for (const signal of signals) {
    if (typeof signal !== "string") continue;
    const match = FOCUS_SIGNAL_PATTERNS.find(({ pattern }) => pattern.test(signal));
    if (match) return match.focus;
  }
  return null;
}

function getWorkoutGoalInfinitive(goal: string | null | undefined): string | null {
  const normalized = goal?.trim().replace(/[.!?]+$/, "").replace(/\s+/g, " ");
  if (!normalized) return null;
  if (/\bteam\b|\btry\s?out\b/i.test(normalized)) return "to make the team at your tryout";

  const withoutFirstPerson = normalized
    .replace(/^(?:i want to|i'd like to|i am trying to|i'm trying to|my goal is to)\s+/i, "")
    .trim();
  if (!withoutFirstPerson) return null;
  const lower = withoutFirstPerson[0].toLowerCase() + withoutFirstPerson.slice(1);
  return /^to\b/i.test(lower) ? lower : `to ${lower}`;
}

function getCoachPWorkoutTitle(goal: string | null | undefined, focus: string | null): string {
  if (/\bteam\b|\btry\s?out\b/i.test(goal ?? "")) return "Team Tryout Prep";
  if (/\b(ppg|points|scoring|score)\b/i.test(goal ?? "")) return "Scoring Development";
  if (focus) {
    const label = WORKOUT_BUILDER_SKILL_OPTIONS.find((option) => option.value === focus)?.label ?? focus;
    return `${label} Development`;
  }
  return "All-Around Skill Builder";
}

function getDrillBenefit(
  drill: CoachPProWorkoutDrill,
  positions: string[] | null | undefined,
  focus?: string | null,
): string {
  const skill = getWorkoutSkillTags(drill).find((tag) =>
    ["shooting", "finishing", "ball-handling"].includes(tag),
  );
  const role = (positions ?? []).join(" ").toLowerCase();
  const isGuard = /\b(pg|sg|point guard|shooting guard|guard)\b/.test(role);
  const isFrontcourt = /\b(pf|c|power forward|center|forward)\b/.test(role);

  if (skill === "shooting") return "build repeatable shot mechanics and scoring range";
  if (skill === "finishing") {
    if (isFrontcourt) return "build soft touch and efficient finishes around the rim";
    if (isGuard) return "improve touch and control when attacking the rim off the dribble";
    return "improve touch and control around the rim";
  }
  if (skill === "ball-handling") {
    if (focus === "finishing" && isGuard) return "create separation and a cleaner driving angle for your finishes";
    if (focus === "finishing" && isFrontcourt) return "protect the ball and attack gaps before finishing near the rim";
    if (isGuard) return "sharpen your change of pace and create space off the dribble";
    if (isFrontcourt) return "build confident ball control before attacking from the frontcourt";
    return "improve ball control and create space";
  }
  return "reinforce the skill this drill targets";
}

export function createCoachPProWorkoutPreview(
  drills: CoachPProWorkoutDrill[],
  profile: CoachPProWorkoutProfileContext,
): { response: string; workout: CoachPWorkoutPreview } {
  if (drills.length === 0) throw new Error("The Pro Workout Builder found no matching catalog drills.");

  const drillDurationMinutes = (drill: CoachPProWorkoutDrill) => {
    const duration = drill.duration && drill.duration > 0 ? drill.duration : 5 * 60;
    return Math.max(1, Math.ceil((duration * Math.max(1, drill.presetRounds?.length ?? 0)) / 60));
  };
  const focus = recommendCoachPWorkoutFocus([
    profile.improvementFocus,
    profile.skillRankings?.improveMost,
    profile.primaryGoal,
  ]);
  const skillLabel = (skill: string) =>
    WORKOUT_BUILDER_SKILL_OPTIONS.find((option) => option.value === skill)?.label ?? skill;
  const profileSkill = focus && ["shooting", "finishing", "ball-handling"].includes(focus)
    ? skillLabel(focus)
    : null;
  const selectedSkills = [...new Set(drills.flatMap((drill) => getWorkoutSkillTags(drill)))]
    .filter((skill) => ["shooting", "finishing", "ball-handling"].includes(skill))
    .map(skillLabel);
  const estimatedDuration = drills.reduce((total, drill) => total + drillDurationMinutes(drill), 0);
  const durationBySkill = new Map<string, number>();
  drills.forEach((drill) => {
    const skill = getWorkoutSkillTags(drill)
      .find((tag) => ["shooting", "finishing", "ball-handling"].includes(tag));
    if (skill) durationBySkill.set(skill, (durationBySkill.get(skill) ?? 0) + drillDurationMinutes(drill));
  });
  const skillBreakdown = ["shooting", "finishing", "ball-handling"]
    .filter((skill) => durationBySkill.has(skill))
    .map((skill) => `${durationBySkill.get(skill)} min ${skillLabel(skill).toLowerCase()}`)
    .join(", ");
  const selectedSkillDescription = selectedSkills.length > 0
    ? selectedSkills.map((skill) => skill.toLowerCase()).join(", ")
    : "the selected skills";
  const supportingSelectedSkills = selectedSkills
    .filter((skill) => skill !== profileSkill)
    .map((skill) => skill.toLowerCase());
  const profileGoal = profile.primaryGoal?.trim();
  const lengthReason = profile.sessionLengthMinutes
    ? `Your saved ${profile.sessionLengthMinutes}-minute session preference guided the Pro Builder’s nearest supported duration.`
    : "Your profile doesn’t include a session length, so I used the Pro Builder’s 30-minute default.";
  const levelReason = profile.experienceYears != null
    ? `Your ${profile.experienceYears}-year experience entry guided the difficulty.`
    : profile.currentSituation
      ? "Your recorded playing situation guided the difficulty cap, while position and skill rankings guided the balance."
      : "With no experience entry, the Pro Builder used its intermediate default and balanced from your position and skill rankings.";
  const primaryDrill = drills.find((drill) =>
    focus && getWorkoutSkillTags(drill).some((skill) => skill === focus),
  ) ?? drills[0];
  const supportingSkillOrder = focus === "finishing"
    ? ["ball-handling", "shooting"]
    : focus === "ball-handling"
      ? ["finishing", "shooting"]
      : ["ball-handling", "finishing"];
  const secondaryDrill = drills.find((drill) =>
    drill.id !== primaryDrill.id
    && supportingSkillOrder.some((preferredSkill) =>
      getWorkoutSkillTags(drill).some((skill) => skill === preferredSkill),
    ),
  ) ?? drills.find((drill) => drill.id !== primaryDrill.id);
  const goalInfinitive = getWorkoutGoalInfinitive(profileGoal);
  const objective = goalInfinitive
    ? `your goal ${goalInfinitive}`
    : profileSkill
      ? `your ${profileSkill.toLowerCase()} priority`
      : "your all-around development";
  const objectiveStatement = goalInfinitive
    ? `your goal is ${goalInfinitive}`
    : profileSkill
      ? `your profile prioritizes ${profileSkill.toLowerCase()} development`
      : "your profile points to all-around development";
  const firstDrillReason = getDrillBenefit(primaryDrill, profile.positions, focus);
  const secondDrillReason = secondaryDrill
    ? getDrillBenefit(secondaryDrill, profile.positions, focus)
    : null;
  const responseVariants = [
    secondaryDrill
      ? `Since ${objectiveStatement}, **${primaryDrill.title}** helps ${firstDrillReason}, while **${secondaryDrill.title}** helps ${secondDrillReason}.`
      : `Since ${objectiveStatement}, **${primaryDrill.title}** helps ${firstDrillReason}.`,
    secondaryDrill
      ? `I matched **${primaryDrill.title}** to ${firstDrillReason} with **${secondaryDrill.title}** to ${secondDrillReason}—a mix shaped around ${objective}.`
      : `I chose **${primaryDrill.title}** to ${firstDrillReason}, based on ${objective}.`,
    secondaryDrill
      ? `For ${objective}, I paired **${primaryDrill.title}** to ${firstDrillReason} with **${secondaryDrill.title}** to ${secondDrillReason}.`
      : `For ${objective}, **${primaryDrill.title}** helps ${firstDrillReason}.`,
  ];
  const variationKey = profile.variationKey ?? `${profileGoal ?? ""}|${drills.map((drill) => drill.id).join("|")}`;
  const variationIndex = [...variationKey].reduce((total, character) => total + character.charCodeAt(0), 0) % responseVariants.length;
  const response = responseVariants[variationIndex];
  const workoutDrills = drills.map((drill) => {
    const skillTags = getWorkoutSkillTags(drill).filter((skill) => ["shooting", "finishing", "ball-handling"].includes(skill));
    const drillSkill = skillTags[0];
    const directlySupportsFocus = skillTags.some((skill) => skill === focus);
    const profileFitNote = directlySupportsFocus
      ? `Directly supports your ${profileSkill?.toLowerCase() ?? "development"} priority.`
      : drillSkill
        ? `Builds ${skillLabel(drillSkill).toLowerCase()} ${profileSkill ? `alongside your ${profileSkill.toLowerCase()} priority` : "as part of a balanced session"}.`
        : "Keeps your all-around development in the session.";
    const cue = drill.tips?.find((tip) => typeof tip === "string" && tip.trim())?.trim();
    const coachingNotes = [profileFitNote, cue ? `Coach cue: ${cue}` : null].filter(Boolean).join(" ");
    const durationMinutes = drillDurationMinutes(drill);
    const coverDrill: WorkoutCoverDrill = {
      drill: {
        id: drill.id,
        title: drill.title,
        description: drill.description,
        category: drill.category,
        difficulty: drill.difficulty,
        skillTags: drill.skillTags,
        trackShots: drill.trackShots ?? false,
        diagramData: drill.diagramData ?? null,
        thumbnailUrl: drill.thumbnailUrl ?? null,
      },
      defaultDuration: durationMinutes,
      defaultSets: null,
      defaultReps: null,
      coachingNotes,
    };

    return {
      drillId: drill.id,
      title: drill.title,
      durationMinutes,
      sets: null,
      reps: null,
      coachingNotes,
      coverDrill,
    };
  });
  const purpose = `A ${estimatedDuration}-minute workout with ${skillBreakdown}. ${
    profileSkill && selectedSkills.includes(profileSkill) && supportingSelectedSkills.length > 0
      ? `It centers your ${profileSkill.toLowerCase()} priority, supported by ${supportingSelectedSkills.join(" and ")}.`
      : profileGoal
        ? `It combines ${selectedSkillDescription} to support your goal.`
        : `It balances ${selectedSkillDescription} for all-around development.`
  }`;

  return {
    response,
    workout: {
      name: getCoachPWorkoutTitle(profileGoal, focus),
      purpose,
      selectionRationale: [
        profileSkill && profile.improvementFocus?.trim()
          ? `Your profile identifies ${profile.improvementFocus.trim()} as an improvement priority, so the Pro Builder weighted matching drills more heavily.`
          : profileGoal
            ? `The Pro Builder used your stated goal (${profileGoal}) alongside your ranked skills and position to guide the drill balance.`
            : "The Pro Builder used your ranked skills and playing position to guide the drill balance.",
        levelReason,
        lengthReason,
      ].join(" "),
      successMeasure: `Complete all ${drills.length} selected drills in about ${estimatedDuration} minutes, following each drill’s saved rounds and tracking cues.`,
      estimatedDuration,
      drills: workoutDrills,
    },
  };
}

export function createCoachPWorkoutIntake(options: {
  intro?: string;
  recommendedFocus?: string | null;
} = {}): CoachPWorkoutIntake {
  const recommended = FOCUS_OPTIONS.find((option) => option.value === options.recommendedFocus);
  return {
    intro: options.intro?.trim() || COACH_P_WORKOUT_INTAKE.intro,
    questions: COACH_P_WORKOUT_INTAKE.questions.map((question) => {
      if (question.id !== "primaryFocus" || !recommended) {
        return { ...question, options: [...question.options] };
      }
      return {
        ...question,
        question: `Your player information points to ${recommended.label}. Is that your focus for this workout?`,
        options: [recommended, ...question.options.filter((option) => option.value !== recommended.value)],
      };
    }),
  };
}

export function formatCoachPWorkoutIntake(intake: CoachPWorkoutIntake = COACH_P_WORKOUT_INTAKE): string {
  return [
    intake.intro,
    ...intake.questions.map((question, index) =>
      `${index + 1}. ${question.question} ${question.options.map((option) => option.label).join(", ")}`
    ),
  ].join("\n\n");
}

export function normalizeCoachPWorkoutAnswers(input: unknown): CoachPWorkoutAnswers {
  if (!input || typeof input !== "object") throw new Error("Coach P workout preferences are required.");
  const value = input as Record<string, unknown>;
  const durationMinutes = Number(value.durationMinutes);
  if (![20, 30, 45, 60].includes(durationMinutes)) {
    throw new Error("Choose a valid workout duration.");
  }
  const setting = value.setting;
  if (setting !== "solo" && setting !== "partner" && setting !== "group") {
    throw new Error("Choose a valid workout setting.");
  }
  const focusValues = new Set(FOCUS_OPTIONS.map((option) => option.value));
  const primaryFocus = typeof value.primaryFocus === "string" ? value.primaryFocus : "";
  const secondaryFocuses = Array.isArray(value.secondaryFocuses)
    ? value.secondaryFocuses.filter((focus): focus is string => typeof focus === "string")
    : [];
  if (!focusValues.has(primaryFocus)) throw new Error("Choose a valid primary focus.");
  if (
    secondaryFocuses.length !== 2
    || new Set(secondaryFocuses).size !== 2
    || secondaryFocuses.some((focus) => !focusValues.has(focus) || focus === primaryFocus)
  ) {
    throw new Error("Choose two different secondary focuses.");
  }
  return {
    durationMinutes,
    setting,
    primaryFocus,
    secondaryFocuses,
  };
}

const rawWorkoutDrillSchema = z.object({
  drillId: z.string().trim().min(1).optional(),
  id: z.string().trim().min(1).optional(),
  durationMinutes: z.coerce.number().optional(),
  duration: z.coerce.number().optional(),
  timeMinutes: z.coerce.number().optional(),
  sets: z.coerce.number().optional().nullable(),
  reps: z.coerce.number().optional().nullable(),
  coachingNotes: z.string().optional(),
  notes: z.string().optional(),
}).passthrough();

const rawWorkoutSchema = z.object({
  name: z.string().optional(),
  title: z.string().optional(),
  purpose: z.string().optional(),
  description: z.string().optional(),
  selectionRationale: z.string().optional(),
  whyTheseDrills: z.string().optional(),
  successMeasure: z.string().optional(),
  success: z.string().optional(),
  estimatedDuration: z.coerce.number().optional(),
  durationMinutes: z.coerce.number().optional(),
  drills: z.array(rawWorkoutDrillSchema).optional(),
  exercises: z.array(rawWorkoutDrillSchema).optional(),
}).passthrough();

const rawResponseSchema = z.object({
  response: z.string().optional(),
  explanation: z.string().optional(),
  message: z.string().optional(),
  followUpQuestion: z.string().optional().nullable(),
  question: z.string().optional().nullable(),
  workout: rawWorkoutSchema.nullable().optional(),
}).passthrough();

function cleanText(value: unknown, field: string, maxLength: number): string {
  if (typeof value !== "string") throw new Error(`Coach P workout is missing ${field}.`);
  const text = value.trim().slice(0, maxLength);
  if (!text) throw new Error(`Coach P workout is missing ${field}.`);
  return text;
}

function boundedInteger(value: unknown, fallback: number, min: number, max: number): number {
  const numeric = typeof value === "number" && Number.isFinite(value) ? Math.round(value) : fallback;
  return Math.max(min, Math.min(max, numeric));
}

function optionalInteger(value: unknown, min: number, max: number): number | null {
  if (value == null || value === "") return null;
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return null;
  return Math.max(min, Math.min(max, Math.round(numeric)));
}

/**
 * Parse and normalize model output while resolving every drill against the
 * server-owned catalog. The client never gets to choose which drills exist.
 */
export function normalizeCoachPWorkoutResponse(
  output: unknown,
  catalog: CoachPWorkoutCatalogDrill[],
): CoachPWorkoutResponse {
  let parsedOutput = output;
  if (typeof output === "string") {
    const text = output.trim();
    if (!text) throw new Error("Coach P returned empty workout output.");
    try {
      parsedOutput = JSON.parse(text);
    } catch {
      throw new Error("Coach P returned malformed workout output.");
    }
  }

  const parsed = rawResponseSchema.safeParse(parsedOutput);
  if (!parsed.success) throw new Error("Coach P returned malformed workout output.");
  const response = cleanText(
    parsed.data.response ?? parsed.data.explanation ?? parsed.data.message,
    "a coaching explanation",
    2000,
  );
  const rawFollowUp = parsed.data.followUpQuestion ?? parsed.data.question;
  const followUpQuestion = typeof rawFollowUp === "string" && rawFollowUp.trim()
    ? rawFollowUp.trim().slice(0, 500)
    : null;

  if (!parsed.data.workout) {
    if (!followUpQuestion) throw new Error("Coach P returned no workout or focused follow-up.");
    return { response, followUpQuestion, workout: null };
  }

  const rawWorkout = parsed.data.workout;
  const rawDrills = rawWorkout.drills ?? rawWorkout.exercises ?? [];
  if (rawDrills.length === 0) throw new Error("Coach P workout contains no drills.");
  const catalogById = new Map(catalog.map((drill) => [drill.id, drill]));
  const drills = rawDrills.map((rawDrill, index) => {
    const drillId = rawDrill.drillId ?? rawDrill.id;
    const catalogDrill = drillId ? catalogById.get(drillId) : undefined;
    if (!catalogDrill) {
      throw new Error(`Coach P selected an unavailable drill at position ${index + 1}.`);
    }
    const coachingNotes = typeof (rawDrill.coachingNotes ?? rawDrill.notes) === "string"
      ? String(rawDrill.coachingNotes ?? rawDrill.notes).trim().slice(0, 500)
      : "";
    if (!coachingNotes) {
      throw new Error(`Coach P is missing the reason for drill ${index + 1}.`);
    }
    return {
      drillId: catalogDrill.id,
      title: catalogDrill.title,
      durationMinutes: boundedInteger(
        rawDrill.durationMinutes ?? rawDrill.duration ?? rawDrill.timeMinutes,
        5,
        1,
        120,
      ),
      sets: optionalInteger(rawDrill.sets, 1, 20),
      reps: optionalInteger(rawDrill.reps, 1, 500),
      coachingNotes,
    };
  });

  const estimatedDuration = boundedInteger(
    rawWorkout.estimatedDuration ?? rawWorkout.durationMinutes,
    drills.reduce((sum, drill) => sum + drill.durationMinutes, 0),
    1,
    240,
  );

  return {
    response,
    followUpQuestion: null,
    workout: {
      name: cleanText(rawWorkout.name ?? rawWorkout.title, "a workout name", 120),
      purpose: cleanText(rawWorkout.purpose ?? rawWorkout.description, "a workout purpose", 500),
      selectionRationale: cleanText(
        rawWorkout.selectionRationale ?? rawWorkout.whyTheseDrills,
        "a drill-selection explanation",
        800,
      ),
      successMeasure: cleanText(rawWorkout.successMeasure ?? rawWorkout.success, "a success measure", 500),
      estimatedDuration,
      drills,
    },
  };
}