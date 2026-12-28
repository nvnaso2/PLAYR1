import { z } from "zod";
import type { DailyProWorkoutDrill } from "@shared/daily-pro-workout";
import type { Drill } from "@shared/schema";
import {
  getEstimatedDrillDurationMinutes,
  getEstimatedWorkoutDrillDurationMinutes,
} from "@shared/drill-duration";
import {
  getWorkoutSkillTags,
  WORKOUT_BUILDER_SKILL_OPTIONS,
} from "@shared/workout-builder-taxonomy";
import type { WorkoutCoverDrill } from "@shared/workout-cover";

export type CoachPWorkoutCatalogDrill = {
  id: string;
  title: string;
  category?: Drill["category"];
  duration?: number | null;
  presetRounds?: Drill["presetRounds"];
  skillTags?: string[] | null;
  workoutTags?: string[] | null;
  description?: string | null;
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
  workoutTarget?: CoachPWorkoutTarget | null;
};

export type CoachPWorkoutTarget = {
  kind: "goal" | "skill";
  value: string;
  focus: string | null;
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
        duration: drill.duration ?? null,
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
        { label: "15 minutes", value: "15" },
        { label: "20 minutes", value: "20" },
        { label: "30 minutes", value: "30" },
        { label: "45 minutes", value: "45" },
        { label: "60 minutes", value: "60" },
        { label: "75 minutes", value: "75" },
        { label: "90 minutes", value: "90" },
        { label: "120 minutes", value: "120" },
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
  { focus: "shooting", pattern: /\b(shoot|shooter|shooting|shot-making|shot selection|three-point|3-point|jumper)\b/i },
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

const COACH_P_BUILDER_SKILLS = new Set(["shooting", "finishing", "ball-handling"]);

export function chooseCoachPWorkoutTarget(
  profile: CoachPProWorkoutProfileContext,
  requestOrdinal = 0,
): CoachPWorkoutTarget | null {
  const goal = profile.primaryGoal?.trim() || null;
  const skillCandidate = [
    profile.improvementFocus?.trim(),
    profile.skillRankings?.improveMost?.trim(),
  ].find((value) => {
    const focus = value ? recommendCoachPWorkoutFocus([value]) : null;
    return focus !== null && COACH_P_BUILDER_SKILLS.has(focus);
  });
  const skillFocus = skillCandidate ? recommendCoachPWorkoutFocus([skillCandidate]) : null;

  if (goal && skillCandidate && skillFocus) {
    return Math.abs(requestOrdinal) % 2 === 0
      ? { kind: "goal", value: goal, focus: recommendCoachPWorkoutFocus([goal]) }
      : { kind: "skill", value: skillCandidate, focus: skillFocus };
  }
  if (goal) return { kind: "goal", value: goal, focus: recommendCoachPWorkoutFocus([goal]) };
  if (skillCandidate && skillFocus) return { kind: "skill", value: skillCandidate, focus: skillFocus };
  return null;
}

export function getCoachPWorkoutBuilderPreferences(
  profile: CoachPProWorkoutProfileContext,
  target: CoachPWorkoutTarget | null,
): {
  primaryGoal: string | null;
  skillRankings: CoachPProWorkoutProfileContext["skillRankings"];
} {
  const skillRankings = { ...profile.skillRankings };
  if (target?.kind === "goal") {
    delete skillRankings.improveMost;
    delete skillRankings.worst;
    return {
      primaryGoal: target.focus ?? target.value,
      skillRankings,
    };
  }
  if (target?.kind === "skill") {
    return {
      primaryGoal: null,
      skillRankings: { ...skillRankings, improveMost: target.focus ?? target.value },
    };
  }
  return { primaryGoal: profile.primaryGoal ?? null, skillRankings };
}

function getWorkoutGoalInfinitive(goal: string | null | undefined): string | null {
  const normalized = goal?.trim().replace(/[.!?]+$/, "").replace(/\s+/g, " ");
  if (!normalized) return null;
  if (/\b(try\s?out|trying out)\b/i.test(normalized)) return "to make the team at your tryout";

  const withoutFirstPerson = normalized
    .replace(/^(?:i want to|i'd like to|i am trying to|i'm trying to|my goal is to)\s+/i, "")
    .trim();
  if (!withoutFirstPerson) return null;
  const lower = withoutFirstPerson[0].toLowerCase() + withoutFirstPerson.slice(1);
  return /^to\b/i.test(lower) ? lower : `to ${lower}`;
}

function getCoachPWorkoutTitle(
  goal: string | null | undefined,
  focus: string | null,
  targetKind?: CoachPWorkoutTarget["kind"],
): string {
  if (targetKind !== "skill" && /\b(try\s?out|trying out)\b/i.test(goal ?? "")) return "Team Tryout Prep";
  if (targetKind !== "skill" && /\b(team|varsity)\b/i.test(goal ?? "")) return "Team Development";
  if (targetKind !== "skill" && /\b(ppg|points|scoring|score)\b/i.test(goal ?? "")) return "Scoring Development";
  if (focus) {
    const label = WORKOUT_BUILDER_SKILL_OPTIONS.find((option) => option.value === focus)?.label ?? focus;
    return `${label} Development`;
  }
  return "All-Around Skill Builder";
}

function formatNaturalList(values: string[]): string {
  if (values.length < 2) return values[0] ?? "your skills";
  if (values.length === 2) return `${values[0]} and ${values[1]}`;
  return `${values.slice(0, -1).join(", ")}, and ${values[values.length - 1]}`;
}

function getSkillContribution(skill: string): string {
  if (skill === "shooting") return "shot-making";
  if (skill === "finishing") return "finishing at the rim";
  if (skill === "ball-handling") return "ball control and space creation";
  return skill;
}

function getWorkoutTargetOutcome(targetFocus: string | null, skillValues: Set<string>): string {
  if (targetFocus === "shooting") {
    if (skillValues.has("ball-handling") && skillValues.has("finishing")) {
      return "connect shot-making with space creation and rim finishing";
    }
    if (skillValues.has("ball-handling")) return "combine shot-making with ball control and space creation";
    if (skillValues.has("finishing")) return "balance perimeter shot work with finishing at the rim";
    return "build focused shot-making reps";
  }
  if (targetFocus === "finishing") {
    if (skillValues.has("ball-handling")) return "combine rim finishing with ball control and space creation";
    if (skillValues.has("shooting")) return "combine rim finishing with perimeter shot work";
    return "build focused finishing reps at the rim";
  }
  if (targetFocus === "ball-handling") {
    if (skillValues.has("finishing") && skillValues.has("shooting")) {
      return "combine ball control with both shot-making and rim finishing";
    }
    if (skillValues.has("finishing")) return "combine ball control with finishing at the rim";
    if (skillValues.has("shooting")) return "combine ball control with shot-making";
    return "build focused ball control and space-creation reps";
  }
  const contributions = [...skillValues].map(getSkillContribution);
  return `cover ${formatNaturalList(contributions)}`;
}

function getTargetConnectionSentence(
  target: CoachPWorkoutTarget | null,
  focus: string | null,
  skillValues: Set<string>,
): string {
  const contributions = [...skillValues].map(getSkillContribution);
  if (contributions.length === 0) {
    return "This work builds the target through complementary practice.";
  }
  if (target?.kind === "goal") {
    const contributionList = formatNaturalList(contributions);
    if (/\b(try\s?out|trying out)\b/i.test(target.value)) {
      return `This work develops ${contributionList}, giving you more than one way to contribute at a tryout.`;
    }
    if (/\b(team|varsity)\b/i.test(target.value)) {
      return `This work develops ${contributionList}, giving you specific ways to contribute to your team.`;
    }
    if (/\b(ppg|points|scor|basket)\b/i.test(target.value)) {
      return `This work develops ${contributionList}, giving you more than one way to create and finish scoring chances.`;
    }
    return `This work develops ${contributionList} as specific steps toward that goal.`;
  }
  return `This work is designed to ${getWorkoutTargetOutcome(focus, skillValues)}.`;
}

function getDrillSpecificExplanation(
  drill: CoachPProWorkoutDrill,
  profile: CoachPProWorkoutProfileContext,
): string {
  const title = drill.title.trim();
  const description = drill.description?.replace(/\s+/g, " ").trim() ?? "";
  const source = `${title} ${description}`.toLowerCase();
  const position = (profile.positions ?? []).join(" ").toLowerCase();
  const isGuard = /\b(pg|sg|point guard|shooting guard|guard)\b/.test(position);
  const skill = getWorkoutSkillTags(drill).find((tag) =>
    ["shooting", "finishing", "ball-handling"].includes(tag),
  );

  if (/\bmikan\b/.test(source)) {
    return isGuard
      ? `**${title}** builds touch and both-hand control through alternating close-range finishes, giving you an option on either side once you reach the rim`
      : `**${title}** builds touch and both-hand control through alternating close-range finishes around the rim`;
  }
  if (/\b2nd hash\b/.test(source) && /\bform shots?\b/.test(source)) {
    return `**${title}** removes the jump to isolate your release, helping make your form more repeatable from that distance`;
  }
  if (/\bball screen\b/.test(source) && /\bpull.up\b|\bside.step\b/.test(source)) {
    return `**${title}** rehearses getting to a pull-up after a screen, so you practice creating a shot from a game-like action instead of a stationary spot`;
  }
  if (/\bball screen\b/.test(source) && /\breverse layup\b/.test(source)) {
    return `**${title}** links the screen move to a reverse finish, practicing how to turn a ball-screen attack into a close-range scoring angle`;
  }
  if (/\bball screen\b/.test(source) && /\bscoop layup\b/.test(source)) {
    return `**${title}** links the screen move to a scoop finish, building touch when you attack the rim from a driving angle`;
  }
  if (/\bball screen\b/.test(source) && /\bfloater\b/.test(source)) {
    return `**${title}** connects the screen attack to a floater, helping you finish over help without needing to reach the rim`;
  }
  if (
    skill === "shooting"
    && /\b(attack dribble|dribble toward|dribble to)\b/.test(source)
    && /\b(pull.up|jumper)\b/.test(source)
  ) {
    return `**${title}** links an attack dribble to a pull-up, training you to stop and set your feet before rising into the shot`;
  }
  if (
    skill === "shooting"
    && /\bdribble\b/.test(source)
    && /\bset your feet\b/.test(source)
  ) {
    return `**${title}** trains you to stop the dribble and set your feet before shooting, building balance and a repeatable release after movement`;
  }
  if (skill === "shooting" && /\bdribble\b/.test(source) && /\bpull.up\b/.test(source)) {
    return `**${title}** links a dribble sequence to a pull-up, helping you create a shot off the bounce instead of relying only on a stationary catch`;
  }
  if (
    skill === "shooting"
    && /\bstep back\b/.test(source)
    && /\bstep forward\b/.test(source)
    && /\b(make|miss).{0,35}\bin a row\b/.test(source)
  ) {
    return `**${title}** uses makes and misses to adjust your distance, helping you identify a range you can repeat instead of guessing from deep`;
  }
  if (/\bform shots?\b/.test(source) && /\bwithout jumping\b/.test(source)) {
    return `**${title}** isolates your release from your jump, helping you build a repeatable shooting motion`;
  }
  if (skill === "shooting" && /\b(form shooting|close.range shooting)\b/.test(source)) {
    return `**${title}** reinforces a repeatable close-range release before you add distance or game-speed movement`;
  }
  if (/\bcatch and shoot\b/.test(source) && /\bfootwork\b|\b1-2\b|\bone.two\b/.test(source)) {
    return `**${title}** links your catch to deliberate footwork, helping you get balanced and ready to release quickly`;
  }
  if (/\bfree throw\b/.test(source)) {
    return `**${title}** gives you repeated free-throw reps to build a consistent routine and hold your mechanics when the game slows down`;
  }
  if (skill === "finishing" && /\bcontact\b/.test(source)) {
    return `**${title}** trains you to keep balance and control through contact instead of letting the bump change your finish`;
  }
  if (skill === "finishing" && /\bcontrolled finishes?\b/.test(source)) {
    return `**${title}** builds touch and body control on finishes at the rim, helping you convert without rushing the final move`;
  }
  if (skill === "finishing" && /\bfloater\b/.test(source)) {
    return `**${title}** develops touch on a floater, giving you a way to score over help before you reach the rim`;
  }
  if (skill === "finishing" && /\b(off.hand|both hands|either hand|alternating hands|both sides)\b/.test(source)) {
    return `**${title}** builds control finishing with either hand, so a defender has fewer chances to force you away from your preferred side`;
  }
  if (skill === "ball-handling" && /\b(change of pace|hesitation|decelerate|speed up|slow down)\b/.test(source)) {
    return `**${title}** trains a change of pace to help you create separation without relying on a complicated move`;
  }
  if (skill === "ball-handling" && /\b(crossover|between the legs|behind the back|combo move|change direction)\b/.test(source)) {
    return `**${title}** repeats a change-of-direction handle to build control through the move and help you create space for your next action`;
  }
  if (skill === "ball-handling" && /\b(two balls|2 ball|tennis ball)\b/.test(source)) {
    return `**${title}** challenges your hand coordination while you dribble, helping build control when more than one thing competes for your attention`;
  }
  if (skill === "ball-handling" && /\bstationary\b/.test(source)) {
    return `**${title}** builds hand control and rhythm in place, giving you a steady base before adding movement or direction changes`;
  }
  if (skill === "shooting" && /\bhash\b|\bspot\b/.test(source)) {
    return `**${title}** repeats shots from a defined floor spot, helping you build a consistent setup and release from that location`;
  }

  if (skill === "shooting") {
    return `**${title}** trains the listed shot pattern, helping you make your setup and release more consistent`;
  }
  if (skill === "finishing") {
    return `**${title}** builds controlled touch on the finishing action named in the drill`;
  }
  if (skill === "ball-handling") {
    return `**${title}** builds control on the ball-handling action named in the drill`;
  }
  return description
    ? `**${title}** gives you focused reps on its listed action, supporting your all-around development`
    : `**${title}** adds focused reps to your all-around development`;
}

export function createCoachPProWorkoutPreview(
  drills: CoachPProWorkoutDrill[],
  profile: CoachPProWorkoutProfileContext,
): { response: string; workout: CoachPWorkoutPreview } {
  if (drills.length === 0) throw new Error("The Pro Workout Builder found no matching catalog drills.");

  const drillDurationPerRound = (drill: CoachPProWorkoutDrill) =>
    drill.category === "ball-handling"
      ? 1
      : getEstimatedDrillDurationMinutes(drill) ?? 5;
  const drillWorkoutDuration = (drill: CoachPProWorkoutDrill) =>
    getEstimatedWorkoutDrillDurationMinutes(drill, drillDurationPerRound(drill));
  const target = profile.workoutTarget ?? chooseCoachPWorkoutTarget(profile);
  const focus = target
    ? target.focus
    : recommendCoachPWorkoutFocus([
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
  const estimatedDuration = drills.reduce((total, drill) => total + drillWorkoutDuration(drill), 0);
  const durationBySkill = new Map<string, number>();
  drills.forEach((drill) => {
    const skill = getWorkoutSkillTags(drill)
      .find((tag) => ["shooting", "finishing", "ball-handling"].includes(tag));
    if (skill) durationBySkill.set(skill, (durationBySkill.get(skill) ?? 0) + drillWorkoutDuration(drill));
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
  const selectedSkillValues = new Set(drills.flatMap((drill) =>
    getWorkoutSkillTags(drill).filter((skill) => COACH_P_BUILDER_SKILLS.has(skill)),
  ));
  const targetInfinitive = target?.kind === "goal"
    ? getWorkoutGoalInfinitive(target.value)
    : null;
  const responseFocus = focus ?? recommendCoachPWorkoutFocus([
    profile.improvementFocus,
    profile.skillRankings?.improveMost,
  ]);
  const primaryDrill = drills.find((drill) =>
    responseFocus && getWorkoutSkillTags(drill).some((skill) => skill === responseFocus),
  ) ?? drills[0];
  const supportingSkillOrder = responseFocus === "finishing"
    ? ["ball-handling", "shooting"]
    : responseFocus === "ball-handling"
      ? ["finishing", "shooting"]
      : ["ball-handling", "finishing"];
  const secondaryDrill = drills.find((drill) =>
    drill.id !== primaryDrill.id
    && supportingSkillOrder.some((preferredSkill) =>
      getWorkoutSkillTags(drill).some((skill) => skill === preferredSkill),
    ),
  ) ?? drills.find((drill) => drill.id !== primaryDrill.id);
  const responseTarget = target?.kind === "goal" && targetInfinitive
    ? `your goal ${targetInfinitive}`
    : target?.kind === "skill" && profileSkill
      ? `your ${profileSkill.toLowerCase()} focus`
      : profileSkill
        ? `your ${profileSkill.toLowerCase()} priority`
        : "your all-around development";
  const primaryDrillReason = getDrillSpecificExplanation(primaryDrill, profile)
    .replace(/^\*\*[^*]+\*\*\s*/, "");
  const secondaryDrillReason = secondaryDrill
    ? getDrillSpecificExplanation(secondaryDrill, profile).replace(/^\*\*[^*]+\*\*\s*/, "")
    : null;
  const responseSkillValues = new Set([primaryDrill, secondaryDrill]
    .filter((drill): drill is CoachPProWorkoutDrill => Boolean(drill))
    .flatMap((drill) => getWorkoutSkillTags(drill).filter((skill) => COACH_P_BUILDER_SKILLS.has(skill))));
  const response = `For ${responseTarget}, I chose **${primaryDrill.title}** because it ${primaryDrillReason}${secondaryDrill && secondaryDrillReason ? `, and **${secondaryDrill.title}** because it ${secondaryDrillReason}` : ""}. ${getTargetConnectionSentence(target, focus, responseSkillValues)}`;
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
    const drillExplanation = getDrillSpecificExplanation(drill, profile)
      .replace(/^\*\*[^*]+\*\*\s*/, "");
    const coachingNotes = [
      profileFitNote,
      `Why it helps: ${drillExplanation}.`,
      cue ? `Coach cue: ${cue}` : null,
    ].filter(Boolean).join(" ");
    const durationMinutes = drillDurationPerRound(drill);
    const coverDrill: WorkoutCoverDrill = {
      drill: {
        id: drill.id,
        title: drill.title,
        description: drill.description,
        category: drill.category,
        difficulty: drill.difficulty,
        skillTags: drill.skillTags,
        duration: drill.duration ?? null,
        trackShots: drill.trackShots ?? false,
        diagramData: drill.diagramData ?? null,
        thumbnailUrl: drill.thumbnailUrl ?? null,
        presetRounds: drill.presetRounds ?? null,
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
    target?.kind === "skill" && profileSkill
      ? `It centers your ${profileSkill.toLowerCase()} target, with ${supportingSelectedSkills.length ? supportingSelectedSkills.join(" and ") : selectedSkillDescription} as supporting work.`
      : target?.kind === "goal" && targetInfinitive
        ? `It is built around your goal ${targetInfinitive}, using ${selectedSkillDescription} to work toward it.`
        : profileGoal
          ? `It combines ${selectedSkillDescription} to support your goal.`
          : `It balances ${selectedSkillDescription} for all-around development.`
  }`;

  return {
    response,
    workout: {
      name: getCoachPWorkoutTitle(profileGoal, focus, target?.kind),
      purpose,
      selectionRationale: [
        target?.kind === "goal"
          ? `This build prioritizes your goal (${target.value}) and uses your position and supporting profile skills to shape the drill balance.`
          : target?.kind === "skill" && profileSkill
            ? `This build centers on your ${profileSkill.toLowerCase()} target, with your goal, position, and other profile skills shaping supporting work.`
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
  if (![15, 20, 30, 45, 60, 75, 90, 120].includes(durationMinutes)) {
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

/**
 * Fit a validated AI draft to the requested time using the same per-round
 * duration rules as Training Log. Only selected drills are adjusted; if a
 * ball-handling-only plan is short, repeat a selected drill to add its
 * fixed one-minute rounds rather than overriding the player-facing estimate.
 */
export function fitCoachPWorkoutToRequestedDuration(
  workout: CoachPWorkoutPreview,
  catalog: CoachPWorkoutCatalogDrill[],
  requestedMinutes: number,
  primaryFocus?: string | null,
  secondaryFocuses: string[] = [],
): CoachPWorkoutPreview {
  const target = Math.max(15, Math.min(120, Math.round(requestedMinutes)));
  const drillById = new Map(catalog.map((drill) => [drill.id, drill]));
  let drills = workout.drills.map((drill) => ({ ...drill }));
  const metadataFor = (drillId: string) => drillById.get(drillId);
  const roundCountFor = (drillId: string) => Math.max(1, metadataFor(drillId)?.presetRounds?.length ?? 0);
  const isBallHandling = (drillId: string) => metadataFor(drillId)?.category === "ball-handling";
  const durationOf = (drill: CoachPWorkoutDrillPreview) => getEstimatedWorkoutDrillDurationMinutes(
    {
      category: metadataFor(drill.drillId)?.category ?? "workouts",
      duration: metadataFor(drill.drillId)?.duration ?? null,
      presetRounds: metadataFor(drill.drillId)?.presetRounds,
    },
    drill.durationMinutes,
  );
  const totalDuration = () => drills.reduce((total, drill) => total + durationOf(drill), 0);
  const requiredFocuses = [...new Set([primaryFocus, ...secondaryFocuses].filter((focus): focus is string => Boolean(focus)))];
  const matchesRequestedFocus = (drill: CoachPWorkoutDrillPreview, focus: string) => {
    const metadata = metadataFor(drill.drillId);
    const catalogText = [
      metadata?.category,
      ...(metadata?.skillTags ?? []),
      ...(metadata?.workoutTags ?? []),
      metadata?.title ?? drill.title,
      metadata?.description,
    ].filter(Boolean).join(" ").toLowerCase();
    const patterns: Record<string, RegExp> = {
      shooting: /\b(shoot|shot|jumper|three.point)\b/,
      finishing: /\b(finish|layup|rim|floater)\b/,
      "ball-handling": /\b(ball.handling|handle|dribbl)\b/,
      playmaking: /\b(pass|playmak)\b/,
      "perimeter-defense": /\b(defen|perimeter|closeout)\b/,
      footwork: /\b(footwork|pivot|balance)\b/,
      athleticism: /\b(athletic|speed|quickness|conditioning)\b/,
      "decision-making": /\b(decision|read|awareness|game iq)\b/,
    };
    const pattern = patterns[focus];
    return pattern ? pattern.test(catalogText) : false;
  };
  const minimumDuration = () => drills.reduce(
    (total, drill) => total + roundCountFor(drill.drillId),
    0,
  );

  // First shorten each adjustable drill before dropping selected work. If
  // even one minute per round cannot fit, trim only redundant focus coverage.
  while (minimumDuration() > target && drills.length > 1) {
    const removableIndex = [...drills.keys()].reverse().find((index) => {
      const drill = drills[index];
      return requiredFocuses.every((focus) =>
        !matchesRequestedFocus(drill, focus)
        || drills.filter((candidate) =>
          candidate !== drill && matchesRequestedFocus(candidate, focus),
        ).length > 0,
      );
    });
    if (removableIndex == null) break;
    drills.splice(removableIndex, 1);
  }

  const fixedDuration = () => drills.reduce(
    (total, drill) => total + (isBallHandling(drill.drillId) ? roundCountFor(drill.drillId) : 0),
    0,
  );
  const adjustableDrills = drills.filter((drill) => !isBallHandling(drill.drillId));
  const variableTarget = Math.max(
    adjustableDrills.reduce((total, drill) => total + roundCountFor(drill.drillId), 0),
    target - fixedDuration(),
  );

  if (adjustableDrills.length > 0) {
    const weights = adjustableDrills.map((drill) =>
      Math.max(1, drill.durationMinutes) * roundCountFor(drill.drillId),
    );
    const weightTotal = weights.reduce((total, weight) => total + weight, 0);
    adjustableDrills.forEach((drill, index) => {
      const perRoundTarget = variableTarget * weights[index] / weightTotal / roundCountFor(drill.drillId);
      drill.durationMinutes = Math.max(1, Math.floor(perRoundTarget));
    });

    // Add or remove one minute per preset round at a time, choosing the
    // adjustment that brings the player-visible total closest to the target.
    for (let pass = 0; pass < 240; pass += 1) {
      const current = totalDuration();
      if (current === target) break;
      const direction = current < target ? 1 : -1;
      const candidates = adjustableDrills
        .filter((drill) => direction > 0 ? drill.durationMinutes < 120 : drill.durationMinutes > 1)
        .map((drill) => {
          const roundCount = roundCountFor(drill.drillId);
          const nextTotal = current + direction * roundCount;
          return { drill, roundCount, nextTotal, difference: Math.abs(target - nextTotal) };
        })
        .filter((candidate) => candidate.difference < Math.abs(target - current))
        .sort((left, right) => left.difference - right.difference);
      const chosen = candidates[0];
      if (!chosen) break;
      chosen.drill.durationMinutes += direction;
    }
  } else if (totalDuration() < target && drills.length > 0) {
    // A ball-handling drill is always one minute per preset round. Repeat a
    // selected drill, preserving the requested focus and equipment needs.
    const repeatSource = [...drills].sort((left, right) =>
      roundCountFor(left.drillId) - roundCountFor(right.drillId),
    )[0];
    while (totalDuration() < target) {
      const before = totalDuration();
      const repeated = {
        ...repeatSource,
        coachingNotes: `${repeatSource.coachingNotes} Additional round to reach your requested session length.`.trim(),
      };
      drills.push(repeated);
      if (Math.abs(target - totalDuration()) >= Math.abs(target - before)) {
        drills.pop();
        break;
      }
    }
  }

  const estimatedDuration = totalDuration();
  if (Math.abs(estimatedDuration - target) > 10) {
    throw new Error("The selected drill rounds cannot fit the requested workout length. Try a different focus or session length.");
  }
  return {
    ...workout,
    purpose: workout.purpose.replace(/\b\d+\s*-\s*minute\b/gi, `${estimatedDuration}-minute`),
    successMeasure: `Complete the selected drills in about ${estimatedDuration} minutes, following each drill’s saved rounds and tracking cues.`,
    estimatedDuration,
    drills,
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