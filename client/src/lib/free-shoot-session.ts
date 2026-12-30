export type FreeShootShotRecord = {
  made: number;
  attempted: number;
};

export type FreeShootShots = Record<string, FreeShootShotRecord>;

export type FreeShootSummary = {
  made: number;
  attempted: number;
  percentage: number;
};

export type FreeShootTrainingLogEntry = {
  drillId: string;
  duration: number;
  workoutSessionId: string;
  shotLocation: string;
  shotsAttempted: number;
  shotsMade: number;
  metrics: [];
};

export function isValidFreeShootShotBatch(made: number, attempted: number): boolean {
  return Number.isSafeInteger(made)
    && Number.isSafeInteger(attempted)
    && made >= 0
    && attempted > 0
    && made <= attempted;
}

export function applyFreeShootShotBatch(
  current: FreeShootShotRecord | undefined,
  batch: FreeShootShotRecord,
): FreeShootShotRecord {
  if (!isValidFreeShootShotBatch(batch.made, batch.attempted)) {
    throw new Error("Shot attempts must be a positive whole number and at least the number of makes.");
  }
  return {
    made: (current?.made ?? 0) + batch.made,
    attempted: (current?.attempted ?? 0) + batch.attempted,
  };
}

export function undoFreeShootShotBatch(
  current: FreeShootShotRecord | undefined,
  batch: FreeShootShotRecord,
): FreeShootShotRecord | undefined {
  if (!current) return undefined;
  const made = Math.max(0, current.made - batch.made);
  const attempted = Math.max(0, current.attempted - batch.attempted);
  return made === 0 && attempted === 0 ? undefined : { made, attempted };
}

export function summarizeFreeShootShots(shots: FreeShootShots): FreeShootSummary {
  const totals = Object.values(shots).reduce(
    (summary, zone) => ({
      made: summary.made + zone.made,
      attempted: summary.attempted + zone.attempted,
    }),
    { made: 0, attempted: 0 },
  );
  return {
    ...totals,
    percentage: totals.attempted > 0 ? Math.round((totals.made / totals.attempted) * 100) : 0,
  };
}

export function isValidFreeShootDuration(minutes: number): boolean {
  return Number.isSafeInteger(minutes) && minutes >= 1 && minutes <= 300;
}

export function buildFreeShootTrainingLogEntries(
  shots: FreeShootShots,
  drillId: string,
  duration: number,
  workoutSessionId: string,
): FreeShootTrainingLogEntry[] {
  if (!drillId.trim()) throw new Error("Choose the drill for this session.");
  if (!isValidFreeShootDuration(duration)) throw new Error("Workout duration must be between 1 and 300 minutes.");
  const zones = Object.entries(shots);
  if (zones.length === 0) throw new Error("Add at least one court-zone result before saving.");
  if (zones.some(([, totals]) => !isValidFreeShootShotBatch(totals.made, totals.attempted))) {
    throw new Error("Each court zone must have valid makes and shot attempts.");
  }

  return zones.map(([shotLocation, totals], index) => ({
    drillId,
    duration: index === 0 ? duration : 0,
    workoutSessionId,
    shotLocation,
    shotsAttempted: totals.attempted,
    shotsMade: totals.made,
    metrics: [],
  }));
}
