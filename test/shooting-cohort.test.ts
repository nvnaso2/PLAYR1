import assert from "node:assert/strict";
import test from "node:test";
import {
  canAssignShootingCohortSeat,
  getShootingCohortProjectionRanges,
  getShootingCohortYouTubeVideoId,
  isShootingCohortFilmAttachment,
  getAssessmentTotals,
  getShootingCohortStartDate,
  getNextShootingCohortProgressCheckpoint,
  projectShootingCohortProgress,
  getShootingCohortSenderDisplayName,
  SHOOTING_COHORT_INITIAL_APPLICATION_STATUS,
  shootingCohortApplicationSchema,
  shootingCohortAssessmentSchema,
  shootingCohortCoachClipSchema,
  shootingCohortProgressCheckInSchema,
  shootingCohortVideoSubmissionSchema,
  shootingCohortYouTubeVideoSubmissionSchema,
  shootingCohortWorkoutRequestSchema,
} from "../shared/shooting-cohort";

test("the cohort timeline can move independently of application history", () => {
  const appliedAt = "2026-11-30T17:29:39.189Z";
  const acceptedAt = "2026-11-30T18:06:19.213Z";
  const cohortStartAt = "2026-11-04T00:00:00.000Z";

  assert.equal(getShootingCohortStartDate({ appliedAt, acceptedAt, cohortStartAt }), cohortStartAt);
  assert.equal(getShootingCohortStartDate({ appliedAt, acceptedAt }), acceptedAt);
  assert.equal(getShootingCohortStartDate({ appliedAt }), appliedAt);
});

const validApplication = {
  fullName: "Taylor Brooks",
  age: 16,
  gradeLevel: "10th grade",
  teams: [{ name: "Metro Storm", role: "Starting guard" }],
  positions: ["Point Guard", "Shooting Guard"],
  trainingFrequency: 3,
  trainingFrequencyUnit: "week",
  practiceDays: ["Tuesday", "Saturday"],
  sessionMinutes: 45,
  nextTrainingAt: "2026-11-30T17:00",
  hoopAccess: "outdoor",
  weeklyShots: 250,
  focusAreas: ["catch-and-shoot", "off-the-dribble"],
  shootingFocus: "Improve my balance and make more catch-and-shoot threes.",
  livesInGeorgia: true,
  georgiaCity: "Atlanta",
  wantsInPersonTraining: true,
  wantsVideoOrPhoneCall: null,
  currentThreePointPercent: 32,
  currentThreePointContext: "game",
  goalThreePointPercent: 40,
  goalThreePointContext: "game",
  currentFreeThrowPercent: null,
  currentFreeThrowContext: null,
  goalFreeThrowPercent: 80,
  goalFreeThrowContext: "practice",
  basketballGoals: ["play-varsity", "get-better"],
  otherBasketballGoal: "",
  confidence: 3,
  goal: "Get more consistent on open shots late in games.",
  currentRoutine: "Two short sessions each week.",
};

const validAssessment = {
  type: "baseline",
  freeThrowsMade: 37,
  threePointResults: {
    leftCorner: 2,
    leftWing: 3,
    top: 4,
    rightWing: 4,
    rightCorner: 5,
  },
  midRangeResults: {
    leftCorner: 2,
    leftWing: 3,
    top: 4,
    rightWing: 5,
    rightCorner: 6,
  },
};

test("shooting cohort applications validate the approved survey fields", () => {
  assert.equal(shootingCohortApplicationSchema.safeParse(validApplication).success, true);
  assert.equal(shootingCohortApplicationSchema.safeParse({
    ...validApplication,
    focusAreas: ["catch-and-shoot", "off-the-dribble", "free-throws"],
  }).success, false);
  assert.equal(shootingCohortApplicationSchema.safeParse({
    ...validApplication,
    confidence: 6,
  }).success, false);
});

test("shooting cohort intake requires context for known percentages and details for conditional answers", () => {
  assert.equal(shootingCohortApplicationSchema.safeParse({
    ...validApplication,
    currentThreePointContext: null,
  }).success, false);
  assert.equal(shootingCohortApplicationSchema.safeParse({
    ...validApplication,
    georgiaCity: "",
  }).success, false);
  assert.equal(shootingCohortApplicationSchema.safeParse({
    ...validApplication,
    livesInGeorgia: false,
    georgiaCity: "",
    wantsInPersonTraining: null,
    wantsVideoOrPhoneCall: true,
  }).success, true);
});

test("cohort film submissions accept YouTube video links and reject other hosts", () => {
  const unlistedLink = "https://youtu.be/abcDEF123_-";
  assert.equal(getShootingCohortYouTubeVideoId(unlistedLink), "abcDEF123_-");
  assert.equal(getShootingCohortYouTubeVideoId("https://www.youtube.com/watch?v=abcDEF123_-"), "abcDEF123_-");
  assert.equal(getShootingCohortYouTubeVideoId("https://vimeo.com/123456789"), null);
  assert.equal(shootingCohortYouTubeVideoSubmissionSchema.safeParse({
    title: "Corner reps",
    videoUrl: unlistedLink,
    description: "Check my footwork.",
    publicUseConsent: false,
  }).success, true);
  assert.equal(shootingCohortYouTubeVideoSubmissionSchema.safeParse({
    title: "Corner reps",
    videoUrl: "https://vimeo.com/123456789",
  }).success, false);
  assert.equal(shootingCohortYouTubeVideoSubmissionSchema.safeParse({
    title: "Corner reps",
    videoUrl: "/objects/cohort-private/old-upload",
  }).success, false);
});

test("coach-sent cohort clips require YouTube links and keep notes with the clip", () => {
  const result = shootingCohortCoachClipSchema.safeParse({
    title: "Late closeout",
    videoUrl: "https://youtu.be/abcDEF123_-",
    coachNote: "Load your hips sooner.",
  });
  assert.equal(result.success, true);
  assert.equal(shootingCohortCoachClipSchema.safeParse({
    title: "Late closeout",
    videoUrl: "https://vimeo.com/123456789",
  }).success, false);
  assert.equal(shootingCohortCoachClipSchema.safeParse({
    title: "Late closeout",
    videoUrl: "/objects/cohort-private/upload",
  }).success, false);
});

test("cohort film attachment detection covers private uploads and YouTube links", () => {
  assert.equal(isShootingCohortFilmAttachment("/objects/cohort-private/private.mp4"), true);
  assert.equal(isShootingCohortFilmAttachment("https://youtu.be/abcDEF123_-"), true);
  assert.equal(isShootingCohortFilmAttachment("https://example.com/clip.mp4"), false);
  assert.equal(isShootingCohortFilmAttachment(null), false);
});

test("new shooting cohort applications wait for explicit admin review", () => {
  assert.equal(SHOOTING_COHORT_INITIAL_APPLICATION_STATUS, "needs_review");
});

test("admin status changes reserve seats only for accepted or invited applications", () => {
  assert.equal(canAssignShootingCohortSeat("needs_review", "active", 2, 3), true);
  assert.equal(canAssignShootingCohortSeat("needs_review", "active", 3, 3), false);
  assert.equal(canAssignShootingCohortSeat("waitlisted", "active", 10, 10), false);
  assert.equal(canAssignShootingCohortSeat("needs_review", "invited", 9, 10), true);
  assert.equal(canAssignShootingCohortSeat("invited", "active", 10, 10), true);
  assert.equal(canAssignShootingCohortSeat("active", "needs_review", 10, 10), true);
  assert.equal(canAssignShootingCohortSeat("needs_review", "waitlisted", 10, 10), true);
});

test("cohort chat sender names fall back safely when profile names are missing", () => {
  assert.equal(getShootingCohortSenderDisplayName(null, true), "PLAYR1 Founder");
  assert.equal(getShootingCohortSenderDisplayName(undefined, false), "PLAYR1 player");
  assert.equal(getShootingCohortSenderDisplayName("  Maya Torres  ", false), "Maya Torres");
});

test("shooting cohort baseline enforces 100 threes, 40 mid-range pull-ups, and 50 free throws", () => {
  const parsed = shootingCohortAssessmentSchema.safeParse(validAssessment);
  assert.equal(parsed.success, true);
  if (!parsed.success) return;

  assert.deepEqual(getAssessmentTotals(parsed.data), {
    freeThrows: { made: 37, attempted: 50, percent: 74 },
    threePoint: { made: 18, attempted: 100, percent: 18 },
    midRange: { made: 20, attempted: 40, percent: 50 },
  });
});

test("shooting cohort assessment rejects makes above the attempts for any category", () => {
  assert.equal(shootingCohortAssessmentSchema.safeParse({
    ...validAssessment,
    threePointResults: { ...validAssessment.threePointResults, top: 21 },
  }).success, false);
  assert.equal(shootingCohortAssessmentSchema.safeParse({
    ...validAssessment,
    midRangeResults: { ...validAssessment.midRangeResults, rightCorner: 9 },
  }).success, false);
  assert.equal(shootingCohortAssessmentSchema.safeParse({
    ...validAssessment,
    freeThrowsMade: 51,
  }).success, false);
});

test("cohort progress check-ins validate shooting measures and optional confidence quiz data", () => {
  const baseline = {
    type: "baseline",
    weekNumber: 0,
    metrics: {
      catchAndShoot: { made: 32, attempts: 100 },
      onTheMove: { made: 18, attempts: 60 },
      freeThrows: { made: 41, attempts: 50 },
      confidence: 7,
    },
  };
  assert.equal(shootingCohortProgressCheckInSchema.safeParse(baseline).success, true);
  assert.equal(shootingCohortProgressCheckInSchema.safeParse({
    ...baseline,
    metrics: { ...baseline.metrics, confidence: null },
  }).success, true);
  assert.equal(shootingCohortProgressCheckInSchema.safeParse({
    ...baseline,
    type: "retest",
    weekNumber: 8,
  }).success, true);
  assert.equal(shootingCohortProgressCheckInSchema.safeParse({
    ...baseline,
    metrics: { ...baseline.metrics, confidence: 11 },
  }).success, false);
  assert.equal(shootingCohortProgressCheckInSchema.safeParse({
    ...baseline,
    metrics: { ...baseline.metrics, catchAndShoot: { made: 101, attempts: 100 } },
  }).success, false);
  assert.equal(shootingCohortProgressCheckInSchema.safeParse({
    ...baseline,
    type: "retest",
    weekNumber: 9,
  }).success, false);
});

test("cohort progress checkpoints advance only after Day 1, Day 28, and Day 56 are saved", () => {
  const [dayOne, dayTwentyEight, dayFiftySix] = [
    { type: "baseline" as const, weekNumber: 0 },
    { type: "retest" as const, weekNumber: 4 },
    { type: "retest" as const, weekNumber: 8 },
  ];

  assert.equal(getNextShootingCohortProgressCheckpoint([])?.dayNumber, 1);
  assert.equal(getNextShootingCohortProgressCheckpoint([dayOne])?.dayNumber, 28);
  assert.equal(getNextShootingCohortProgressCheckpoint([{ type: "baseline", weekNumber: null }])?.dayNumber, 28);
  assert.equal(getNextShootingCohortProgressCheckpoint([dayOne, { type: "retest", weekNumber: 3 }])?.dayNumber, 28);
  assert.equal(getNextShootingCohortProgressCheckpoint([dayOne, dayTwentyEight])?.dayNumber, 56);
  assert.equal(getNextShootingCohortProgressCheckpoint([dayOne, dayTwentyEight, dayFiftySix]), null);
});

test("cohort projections use the player's schedule, taper gains, and stay within realistic ceilings", () => {
  const baseline = { catchAndShoot: 54, onTheMove: 42, freeThrows: 76, confidence: null };
  const fourWeek = projectShootingCohortProgress(baseline, validApplication, 28);
  const eightWeek = projectShootingCohortProgress(baseline, validApplication, 56);
  const fourWeekRanges = getShootingCohortProjectionRanges(baseline, validApplication, 28);
  const eightWeekRanges = getShootingCohortProjectionRanges(baseline, validApplication, 56);
  const intensiveSchedule = projectShootingCohortProgress(baseline, {
    ...validApplication,
    practiceDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    sessionMinutes: 60,
    weeklyShots: 1000,
  }, 28);

  assert.ok(fourWeek.catchAndShoot > baseline.catchAndShoot);
  assert.ok(eightWeek.catchAndShoot > fourWeek.catchAndShoot);
  assert.ok(fourWeek.catchAndShoot - baseline.catchAndShoot > eightWeek.catchAndShoot - fourWeek.catchAndShoot);
  assert.ok(intensiveSchedule.catchAndShoot > fourWeek.catchAndShoot);
  assert.ok(eightWeek.catchAndShoot < 95);
  assert.ok(eightWeek.onTheMove < 90);
  assert.ok(eightWeek.freeThrows < 99);
  assert.equal(eightWeek.confidence, null);
  assert.ok(fourWeekRanges.catchAndShoot);
  assert.ok(eightWeekRanges.catchAndShoot);
  assert.ok(eightWeekRanges.catchAndShoot!.high - eightWeekRanges.catchAndShoot!.low
    > fourWeekRanges.catchAndShoot!.high - fourWeekRanges.catchAndShoot!.low);
  assert.equal(fourWeekRanges.confidence, null);
  assert.deepEqual(projectShootingCohortProgress({
    catchAndShoot: 95,
    onTheMove: 90,
    freeThrows: 99,
    confidence: null,
  }, validApplication, 56), {
    catchAndShoot: 95,
    onTheMove: 90,
    freeThrows: 99,
    confidence: null,
  });
});

test("cohort workout requests require a skill, duration, details, and optional private video", () => {
  const request = {
    skills: ["catch-and-shoot", "free-throws"],
    availableTime: 45,
    desiredOutcome: "Build consistency on catch-and-shoot reps late in workouts.",
  };
  assert.equal(shootingCohortWorkoutRequestSchema.safeParse(request).success, true);
  assert.equal(shootingCohortWorkoutRequestSchema.safeParse({
    ...request,
    video: {
      title: "Live rep",
      videoUrl: "/objects/cohort-private/request-clip",
      description: "",
    },
  }).success, true);
  assert.equal(shootingCohortWorkoutRequestSchema.safeParse({ ...request, skills: [] }).success, false);
  assert.equal(shootingCohortWorkoutRequestSchema.safeParse({ ...request, availableTime: 0 }).success, false);
  assert.equal(shootingCohortWorkoutRequestSchema.safeParse({
    ...request,
    video: { title: "Public", videoUrl: "/objects/uploads/public-video", description: "" },
  }).success, false);
});

test("cohort video records accept private uploads and validated YouTube links", () => {
  const validSubmission = {
    title: "Corner catch and shoot",
    videoUrl: "/objects/cohort-private/clip-123",
    description: "Check my footwork on the catch.",
  };
  assert.equal(shootingCohortVideoSubmissionSchema.safeParse(validSubmission).success, true);
  assert.equal(shootingCohortVideoSubmissionSchema.parse(validSubmission).publicUseConsent, false);
  assert.equal(shootingCohortVideoSubmissionSchema.safeParse({
    ...validSubmission,
    publicUseConsent: true,
  }).success, true);
  assert.equal(shootingCohortVideoSubmissionSchema.safeParse({
    ...validSubmission,
    videoUrl: "https://youtu.be/abcDEF123_-",
  }).success, true);
  assert.equal(shootingCohortVideoSubmissionSchema.safeParse({
    ...validSubmission,
    videoUrl: "/objects/uploads/public-library-video",
  }).success, false);
});