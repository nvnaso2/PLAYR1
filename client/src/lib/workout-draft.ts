export const WORKOUT_DRAFT_KEY = "playr1_workout_draft";
export const WORKOUT_DRAFT_CHANGE_EVENT = "playr1:workout-draft-changed";
export const WORKOUT_RETURN_TO_KEY = "playr1_workout_return_to";

export type WorkoutDraftMode = "complete" | "track";

export type WorkoutDraft = {
  version: 1;
  paused: boolean;
  workoutEntries: unknown[];
  workoutStartTime: number | null;
  elapsedOffsetMs: number;
  drillStartTimes: Record<string, number>;
  workoutMode: WorkoutDraftMode;
  quickCompletedDrillIds: string[];
  trackedEntryIndexes: number[];
  selectedTrackRoundByDrill: Record<string, number>;
  metricInputDrafts: Record<string, string>;
  activeWorkoutTemplateId: string | null;
  activeWorkoutName: string;
  pendingProgramCompletion: { enrollmentId: string; programItemId: string } | null;
  pendingCohortCheckIn: number | null;
  returnTo: string | null;
};

export type WorkoutDraftSummary = {
  workoutName: string;
  mode: WorkoutDraftMode;
  completedCount: number;
  totalCount: number;
  elapsedMs: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function numberRecord(value: unknown): Record<string, number> {
  if (!isRecord(value)) return {};
  return Object.entries(value).reduce<Record<string, number>>((record, [key, item]) => {
    if (typeof item === "number" && Number.isFinite(item)) record[key] = item;
    return record;
  }, {});
}

function stringRecord(value: unknown): Record<string, string> {
  if (!isRecord(value)) return {};
  return Object.entries(value).reduce<Record<string, string>>((record, [key, item]) => {
    if (typeof item === "string") record[key] = item;
    return record;
  }, {});
}

export function normalizeWorkoutReturnTo(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const path = value.trim();
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return null;
  return path;
}

function notifyDraftChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(WORKOUT_DRAFT_CHANGE_EVENT));
  }
}

export function parseWorkoutDraft(raw: string, now = Date.now()): WorkoutDraft | null {
  try {
    const value: unknown = JSON.parse(raw);
    if (!isRecord(value) || !Array.isArray(value.workoutEntries) || value.workoutEntries.length === 0) {
      return null;
    }

    const paused = value.paused === true;
    const storedStartTime = typeof value.workoutStartTime === "number" && Number.isFinite(value.workoutStartTime)
      ? value.workoutStartTime
      : null;
    const storedOffset = typeof value.elapsedOffsetMs === "number" && Number.isFinite(value.elapsedOffsetMs)
      ? Math.max(0, value.elapsedOffsetMs)
      : paused && storedStartTime !== null
        ? Math.max(0, now - storedStartTime)
        : 0;
    const pendingProgramCompletion = isRecord(value.pendingProgramCompletion)
      && typeof value.pendingProgramCompletion.enrollmentId === "string"
      && typeof value.pendingProgramCompletion.programItemId === "string"
      ? {
          enrollmentId: value.pendingProgramCompletion.enrollmentId,
          programItemId: value.pendingProgramCompletion.programItemId,
        }
      : null;

    return {
      version: 1,
      paused,
      workoutEntries: value.workoutEntries,
      workoutStartTime: paused ? null : storedStartTime,
      elapsedOffsetMs: storedOffset,
      drillStartTimes: numberRecord(value.drillStartTimes),
      workoutMode: value.workoutMode === "complete" ? "complete" : "track",
      quickCompletedDrillIds: Array.isArray(value.quickCompletedDrillIds)
        ? value.quickCompletedDrillIds.filter((id): id is string => typeof id === "string")
        : [],
      trackedEntryIndexes: Array.isArray(value.trackedEntryIndexes)
        ? value.trackedEntryIndexes.filter((index): index is number => Number.isInteger(index) && index >= 0)
        : [],
      selectedTrackRoundByDrill: numberRecord(value.selectedTrackRoundByDrill),
      metricInputDrafts: stringRecord(value.metricInputDrafts),
      activeWorkoutTemplateId: typeof value.activeWorkoutTemplateId === "string"
        ? value.activeWorkoutTemplateId
        : null,
      activeWorkoutName: typeof value.activeWorkoutName === "string" && value.activeWorkoutName.trim()
        ? value.activeWorkoutName
        : "Training session",
      pendingProgramCompletion,
      pendingCohortCheckIn: typeof value.pendingCohortCheckIn === "number" && Number.isFinite(value.pendingCohortCheckIn)
        ? value.pendingCohortCheckIn
        : null,
      returnTo: normalizeWorkoutReturnTo(value.returnTo),
    };
  } catch {
    return null;
  }
}

export function readWorkoutDraft(): WorkoutDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(WORKOUT_DRAFT_KEY);
    return raw ? parseWorkoutDraft(raw) : null;
  } catch {
    return null;
  }
}

export function saveWorkoutDraft(draft: WorkoutDraft): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(WORKOUT_DRAFT_KEY, JSON.stringify(draft));
    notifyDraftChanged();
    return true;
  } catch {
    return false;
  }
}

export function clearWorkoutDraft(): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.removeItem(WORKOUT_DRAFT_KEY);
    notifyDraftChanged();
    return true;
  } catch {
    return false;
  }
}

export function getWorkoutDraftSummary(draft: WorkoutDraft): WorkoutDraftSummary {
  const entries = draft.workoutEntries.map((value, index) => {
    const entry = isRecord(value) ? value : {};
    const key = typeof entry.courseEntryKey === "string"
      ? entry.courseEntryKey
      : typeof entry.drillId === "string"
        ? entry.drillId
        : `entry-${index}`;
    return { key, index };
  });
  const keys = new Set(entries.map(({ key }) => key));
  let completedCount = 0;

  if (draft.workoutMode === "complete") {
    const completedIds = new Set(draft.quickCompletedDrillIds);
    completedCount = [...keys].filter((key) => completedIds.has(key)).length;
  } else {
    const trackedIndexes = new Set(draft.trackedEntryIndexes);
    const completedKeys = new Set(
      [...keys].filter((key) =>
        entries
          .filter((entry) => entry.key === key)
          .every((entry) => trackedIndexes.has(entry.index)),
      ),
    );
    completedCount = completedKeys.size;
  }

  return {
    workoutName: draft.activeWorkoutName,
    mode: draft.workoutMode,
    completedCount,
    totalCount: keys.size,
    elapsedMs: draft.elapsedOffsetMs,
  };
}
