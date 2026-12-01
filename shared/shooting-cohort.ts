import { z } from "zod";

export const SHOOTING_COHORT_STATUSES = [
  "active",
  "needs_review",
  "waitlisted",
  "invited",
  "withdrawn",
  "declined",
  "removed",
] as const;

export type ShootingCohortStatus = typeof SHOOTING_COHORT_STATUSES[number];
export const SHOOTING_COHORT_INITIAL_APPLICATION_STATUS = "needs_review" as const;
export const ADMIN_SHOOTING_COHORT_STATUSES = ["active", "invited", "waitlisted", "needs_review"] as const;
export type AdminShootingCohortStatus = typeof ADMIN_SHOOTING_COHORT_STATUSES[number];

export function getShootingCohortStartDate(application: {
  cohortStartAt?: string | Date | null;
  acceptedAt?: string | Date | null;
  appliedAt?: string | Date | null;
} | null | undefined): string | null {
  const startDate = application?.cohortStartAt ?? application?.acceptedAt ?? application?.appliedAt;
  if (!startDate) return null;
  return startDate instanceof Date ? startDate.toISOString() : startDate;
}

export function getShootingCohortWeekNumber(
  activityDate: string | Date,
  cohortStartDate: string | Date,
): number | null {
  const activity = new Date(activityDate).getTime();
  const start = new Date(cohortStartDate).getTime();
  if (!Number.isFinite(activity) || !Number.isFinite(start)) return null;

  const elapsedDays = Math.floor((activity - start) / 86_400_000);
  return Math.min(8, Math.max(1, Math.floor(elapsedDays / 7) + 1));
}

export function getShootingCohortSenderDisplayName(
  displayName: string | null | undefined,
  isAdmin: boolean | null | undefined,
): string {
  const trimmedName = displayName?.trim();
  if (trimmedName) return trimmedName;
  return isAdmin ? "PLAYR1 Founder" : "PLAYR1 player";
}

export const SHOOTING_COHORT_FOCUS_AREAS = [
  "catch-and-shoot",
  "off-the-dribble",
  "movement-shooting",
  "shooting-range",
  "free-throws",
  "pressure-consistency",
] as const;

export const SHOOTING_COHORT_FOCUS_LABELS: Record<typeof SHOOTING_COHORT_FOCUS_AREAS[number], string> = {
  "catch-and-shoot": "Catch-and-shoot",
  "off-the-dribble": "Off-the-dribble",
  "movement-shooting": "Movement shooting",
  "shooting-range": "Shooting range",
  "free-throws": "Free throws",
  "pressure-consistency": "Consistency under pressure",
};

export const shootingCohortApplicationSchema = z.object({
  fullName: z.string().trim().min(1).max(100),
  age: z.number().int().min(0).max(120),
  gradeLevel: z.string().trim().min(1).max(60),
  teams: z.array(z.object({
    name: z.string().trim().min(1).max(120),
    role: z.string().trim().min(1).max(120),
  })).max(8),
  positions: z.array(z.enum(["Point Guard", "Shooting Guard", "Small Forward", "Power Forward", "Center", "Combo"])).min(1).max(3),
  trainingFrequency: z.number().int().min(1).max(99),
  trainingFrequencyUnit: z.enum(["week", "month"]),
  practiceDays: z.array(z.enum(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"])).min(1).max(7),
  sessionMinutes: z.number().int().min(10).max(180),
  nextTrainingAt: z.string().trim().min(1).max(40).refine((value) => !Number.isNaN(new Date(value).getTime()), "Choose a valid date and time."),
  hoopAccess: z.enum(["indoor", "outdoor", "both", "limited"]),
  weeklyShots: z.number().int().min(0).max(10000),
  focusAreas: z.array(z.enum(SHOOTING_COHORT_FOCUS_AREAS)).min(1).max(2),
  shootingFocus: z.string().trim().min(8).max(1000),
  livesInGeorgia: z.boolean(),
  georgiaCity: z.string().trim().max(120).optional().default(""),
  wantsInPersonTraining: z.boolean().nullable().optional().default(null),
  wantsVideoOrPhoneCall: z.boolean().nullable().optional().default(null),
  currentThreePointPercent: z.number().min(0).max(100).nullable(),
  currentThreePointContext: z.enum(["practice", "game"]).nullable(),
  goalThreePointPercent: z.number().min(0).max(100).nullable(),
  goalThreePointContext: z.enum(["practice", "game"]).nullable(),
  currentFreeThrowPercent: z.number().min(0).max(100).nullable(),
  currentFreeThrowContext: z.enum(["practice", "game"]).nullable(),
  goalFreeThrowPercent: z.number().min(0).max(100).nullable(),
  goalFreeThrowContext: z.enum(["practice", "game"]).nullable(),
  basketballGoals: z.array(z.enum(["have-fun", "get-better", "play-varsity", "make-team", "play-college", "other"])).min(1).max(6),
  otherBasketballGoal: z.string().trim().max(300).optional().default(""),
  confidence: z.number().int().min(1).max(5).optional(),
  goal: z.string().trim().max(1000).optional(),
  currentRoutine: z.string().trim().max(1000).optional(),
}).superRefine((answers, context) => {
  if (answers.livesInGeorgia && !answers.georgiaCity.trim()) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["georgiaCity"], message: "Enter your Georgia city." });
  }
  if (answers.livesInGeorgia && answers.wantsInPersonTraining === null) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["wantsInPersonTraining"], message: "Choose yes or no." });
  }
  if (!answers.livesInGeorgia && answers.wantsVideoOrPhoneCall === null) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["wantsVideoOrPhoneCall"], message: "Choose yes or no." });
  }
  if (answers.basketballGoals.includes("other") && !answers.otherBasketballGoal.trim()) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["otherBasketballGoal"], message: "Add your basketball goal." });
  }
  for (const [valueKey, contextKey] of [
    ["currentThreePointPercent", "currentThreePointContext"],
    ["goalThreePointPercent", "goalThreePointContext"],
    ["currentFreeThrowPercent", "currentFreeThrowContext"],
    ["goalFreeThrowPercent", "goalFreeThrowContext"],
  ] as const) {
    if (answers[valueKey] !== null && answers[contextKey] === null) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: [contextKey], message: "Choose practice or game." });
    }
  }
});

export type ShootingCohortApplicationAnswers = z.infer<typeof shootingCohortApplicationSchema>;

export const SHOOTING_COHORT_TEST_SPOTS = [
  "leftCorner",
  "leftWing",
  "top",
  "rightWing",
  "rightCorner",
] as const;

export const SHOOTING_COHORT_SPOT_UP_LOCATIONS = SHOOTING_COHORT_TEST_SPOTS;
const threePointMakeCount = z.number().int().min(0).max(20);
const midRangeMakeCount = z.number().int().min(0).max(8);

export const shootingCohortAssessmentSchema = z.object({
  type: z.enum(["baseline", "retest"]),
  freeThrowsMade: z.number().int().min(0).max(50),
  threePointResults: z.object({
    leftCorner: threePointMakeCount,
    leftWing: threePointMakeCount,
    top: threePointMakeCount,
    rightWing: threePointMakeCount,
    rightCorner: threePointMakeCount,
  }),
  midRangeResults: z.object({
    leftCorner: midRangeMakeCount,
    leftWing: midRangeMakeCount,
    top: midRangeMakeCount,
    rightWing: midRangeMakeCount,
    rightCorner: midRangeMakeCount,
  }),
  notes: z.string().trim().max(1000).optional().default(""),
});

export type ShootingCohortAssessmentInput = z.infer<typeof shootingCohortAssessmentSchema>;
export type ShootingCohortAssessmentType = ShootingCohortAssessmentInput["type"];
export type ShootingCohortThreePointResults = ShootingCohortAssessmentInput["threePointResults"];
export type ShootingCohortMidRangeResults = ShootingCohortAssessmentInput["midRangeResults"];
// Retained only for reading assessments recorded under the retired test format.
export type ShootingCohortSpotUpResults = Record<string, number>;
export type ShootingCohortOffDribbleResults = Record<string, number>;

export const shootingCohortProgressMetricsSchema = z.object({
  catchAndShoot: z.object({
    made: z.number().int().min(0),
    attempts: z.number().int().min(1),
  }),
  onTheMove: z.object({
    made: z.number().int().min(0),
    attempts: z.number().int().min(1),
  }),
  freeThrows: z.object({
    made: z.number().int().min(0),
    attempts: z.number().int().min(1),
  }),
  confidence: z.number().int().min(1).max(10).nullable().optional(),
}).superRefine((metrics, context) => {
  for (const key of ["catchAndShoot", "onTheMove", "freeThrows"] as const) {
    if (metrics[key].made > metrics[key].attempts) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: [key, "made"],
        message: "Makes cannot exceed attempts.",
      });
    }
  }
});

export const shootingCohortProgressCheckInSchema = z.object({
  type: z.enum(["baseline", "retest"]),
  weekNumber: z.number().int().min(0).max(8),
  metrics: shootingCohortProgressMetricsSchema,
  notes: z.string().trim().max(1000).optional().default(""),
});

export type ShootingCohortProgressMetrics = z.infer<typeof shootingCohortProgressMetricsSchema>;
export type ShootingCohortProgressCheckInInput = z.infer<typeof shootingCohortProgressCheckInSchema>;

export const SHOOTING_COHORT_PROGRESS_CHECKPOINTS = [
  { dayNumber: 1, weekNumber: 0, type: "baseline", label: "Day 1" },
  { dayNumber: 28, weekNumber: 4, type: "retest", label: "Day 28" },
  { dayNumber: 56, weekNumber: 8, type: "retest", label: "Day 56" },
] as const;

export type ShootingCohortProgressCheckpoint = typeof SHOOTING_COHORT_PROGRESS_CHECKPOINTS[number];

export function getNextShootingCohortProgressCheckpoint(
  records: ReadonlyArray<{ type: ShootingCohortProgressCheckInInput["type"]; weekNumber?: number | null }>,
): ShootingCohortProgressCheckpoint | null {
  return SHOOTING_COHORT_PROGRESS_CHECKPOINTS.find((checkpoint) => !records.some((record) =>
    checkpoint.type === "baseline"
      ? record.type === "baseline"
      : record.type === "retest" && record.weekNumber === checkpoint.weekNumber,
  )) ?? null;
}

export type ShootingCohortProjectedMetricValues = {
  catchAndShoot: number;
  onTheMove: number;
  freeThrows: number;
  confidence: number | null;
};

export type ShootingCohortProjectionSchedule = Pick<
  ShootingCohortApplicationAnswers,
  "practiceDays" | "sessionMinutes" | "weeklyShots" | "focusAreas"
>;

const SHOOTING_COHORT_PROJECTION_CEILINGS: Record<keyof ShootingCohortProjectedMetricValues, number> = {
  catchAndShoot: 95,
  onTheMove: 90,
  freeThrows: 99,
  confidence: 100,
};

const SHOOTING_COHORT_FOCUS_BY_METRIC: Record<
  keyof ShootingCohortProjectedMetricValues,
  ReadonlyArray<ShootingCohortApplicationAnswers["focusAreas"][number]>
> = {
  catchAndShoot: ["catch-and-shoot", "movement-shooting", "shooting-range"],
  onTheMove: ["off-the-dribble", "movement-shooting", "shooting-range"],
  freeThrows: ["free-throws", "pressure-consistency"],
  confidence: [],
};

/**
 * Produces a modest, diminishing-return forecast on the chart's 0–100 scale.
 * Confidence is supplied on that same scale (e.g. 7/10 => 70); when it has not
 * been measured yet, it remains absent instead of receiving a fabricated score.
 */
export function projectShootingCohortProgress(
  from: ShootingCohortProjectedMetricValues,
  schedule: ShootingCohortProjectionSchedule,
  elapsedDays: number,
): ShootingCohortProjectedMetricValues {
  const sessionsPerWeek = Math.max(1, Math.min(7, schedule.practiceDays.length));
  const sessionDurationFactor = Math.max(0.65, Math.min(1.35, schedule.sessionMinutes / 45));
  const shotVolumeFactor = 0.9 + Math.max(0, Math.min(1000, schedule.weeklyShots)) / 5000;
  const trainingDose = Math.pow(sessionsPerWeek, 0.7) * sessionDurationFactor * shotVolumeFactor;
  const weeks = Math.max(0, elapsedDays) / 7;

  const projectMetric = (metric: keyof ShootingCohortProjectedMetricValues, value: number) => {
    const current = Math.max(0, Math.min(100, value));
    const ceiling = Math.max(current, SHOOTING_COHORT_PROJECTION_CEILINGS[metric]);
    const focused = SHOOTING_COHORT_FOCUS_BY_METRIC[metric].some((focus) => schedule.focusAreas.includes(focus));
    const focusFactor = focused ? 1.08 : 1;
    const confidenceFactor = metric === "confidence" ? 0.65 : 1;
    const progress = 1 - Math.exp(-0.012 * trainingDose * focusFactor * confidenceFactor * weeks);
    return Math.round((current + (ceiling - current) * progress) * 10) / 10;
  };

  return {
    catchAndShoot: projectMetric("catchAndShoot", from.catchAndShoot),
    onTheMove: projectMetric("onTheMove", from.onTheMove),
    freeThrows: projectMetric("freeThrows", from.freeThrows),
    confidence: from.confidence === null ? null : projectMetric("confidence", from.confidence),
  };
}

export type ShootingCohortProjectionRange = {
  low: number;
  high: number;
};

/**
 * Returns a schedule-sensitive uncertainty band around the forecast. The band
 * widens with time and training dose so future checkpoints are shown as a range,
 * not as a promised point result.
 */
export function getShootingCohortProjectionRanges(
  from: ShootingCohortProjectedMetricValues,
  schedule: ShootingCohortProjectionSchedule,
  elapsedDays: number,
): Record<keyof ShootingCohortProjectedMetricValues, ShootingCohortProjectionRange | null> {
  const center = projectShootingCohortProgress(from, schedule, elapsedDays);
  const weeks = Math.max(0, elapsedDays) / 7;
  const sessionsPerWeek = Math.max(1, Math.min(7, schedule.practiceDays.length));
  const scheduleSpread = 1.2 + sessionsPerWeek * 0.35
    + Math.max(10, Math.min(180, schedule.sessionMinutes)) / 240
    + Math.max(0, Math.min(10000, schedule.weeklyShots)) / 4500;
  const uncertainty = Math.min(18, Math.sqrt(weeks) * scheduleSpread);

  return (Object.keys(from) as Array<keyof ShootingCohortProjectedMetricValues>).reduce(
    (ranges, metric) => {
      const forecast = center[metric];
      if (forecast === null || forecast === undefined) {
        ranges[metric] = null;
        return ranges;
      }
      const ceiling = SHOOTING_COHORT_PROJECTION_CEILINGS[metric];
      ranges[metric] = {
        low: Math.round(Math.max(0, forecast - uncertainty) * 10) / 10,
        high: Math.round(Math.min(ceiling, forecast + uncertainty) * 10) / 10,
      };
      return ranges;
    },
    {} as Record<keyof ShootingCohortProjectedMetricValues, ShootingCohortProjectionRange | null>,
  );
}

export function getShootingCohortYouTubeVideoId(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    let videoId: string | null = null;
    if (host === "youtu.be") {
      videoId = url.pathname.split("/").filter(Boolean)[0] ?? null;
    } else if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      videoId = url.searchParams.get("v")
        ?? url.pathname.match(/^\/(?:embed|shorts|live)\/([^/?#]+)/)?.[1]
        ?? null;
    }
    return videoId && /^[A-Za-z0-9_-]{11}$/.test(videoId) ? videoId : null;
  } catch {
    return null;
  }
}

export function isShootingCohortFilmAttachment(value: string | null | undefined): boolean {
  return Boolean(value && (
    value.startsWith("/objects/cohort-private/")
    || getShootingCohortYouTubeVideoId(value)
  ));
}

export const shootingCohortCoachClipSchema = z.object({
  title: z.string().trim().min(1).max(100),
  videoUrl: z.string().trim().min(1).max(2048).refine(
    (value) => Boolean(getShootingCohortYouTubeVideoId(value)),
    "Paste a valid YouTube video link.",
  ),
  coachNote: z.string().trim().max(4000).optional().default(""),
});

export type ShootingCohortCoachClipInput = z.infer<typeof shootingCohortCoachClipSchema>;

export const shootingCohortVideoSubmissionSchema = z.object({
  title: z.string().trim().min(1).max(100),
  videoUrl: z.string().trim().min(1).max(2048).refine(
    (value) => value.startsWith("/objects/cohort-private/") || Boolean(getShootingCohortYouTubeVideoId(value)),
    "Use a private cohort video or a valid YouTube link.",
  ),
  thumbnailUrl: z.string().trim().max(2048).startsWith("/objects/cohort-private/").optional().nullable(),
  description: z.string().trim().max(1000).optional().default(""),
  publicUseConsent: z.boolean().optional().default(false),
});

export type ShootingCohortVideoSubmissionInput = z.infer<typeof shootingCohortVideoSubmissionSchema>;

export const shootingCohortYouTubeVideoSubmissionSchema = shootingCohortVideoSubmissionSchema.extend({
  videoUrl: z.string().trim().url().max(2048).refine(
    (value) => Boolean(getShootingCohortYouTubeVideoId(value)),
    "Paste a valid YouTube video link.",
  ),
});

export const shootingCohortWorkoutRequestSchema = z.object({
  skills: z.array(z.enum(SHOOTING_COHORT_FOCUS_AREAS)).min(1).max(SHOOTING_COHORT_FOCUS_AREAS.length),
  availableTime: z.number().int().min(5).max(240),
  desiredOutcome: z.string().trim().min(3).max(1000),
  video: shootingCohortVideoSubmissionSchema.pick({ title: true, videoUrl: true, description: true }).optional(),
});

export type ShootingCohortWorkoutRequestInput = z.infer<typeof shootingCohortWorkoutRequestSchema>;

export function canAssignShootingCohortSeat(
  currentStatus: ShootingCohortStatus,
  nextStatus: AdminShootingCohortStatus,
  occupiedSeats: number,
  capacity: number,
): boolean {
  const currentReservesSeat = currentStatus === "active" || currentStatus === "invited";
  const nextReservesSeat = nextStatus === "active" || nextStatus === "invited";
  return !nextReservesSeat || currentReservesSeat || occupiedSeats < capacity;
}

export function getAssessmentTotals(assessment: Pick<ShootingCohortAssessmentInput, "freeThrowsMade" | "threePointResults" | "midRangeResults">) {
  const threePointMade = Object.values(assessment.threePointResults).reduce((total, made) => total + made, 0);
  const midRangeMade = Object.values(assessment.midRangeResults).reduce((total, made) => total + made, 0);
  return {
    freeThrows: { made: assessment.freeThrowsMade, attempted: 50, percent: assessment.freeThrowsMade * 2 },
    threePoint: { made: threePointMade, attempted: 100, percent: threePointMade },
    midRange: { made: midRangeMade, attempted: 40, percent: midRangeMade * 2.5 },
  };
}