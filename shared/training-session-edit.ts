import { z } from "zod";

export const trainingSessionEditInputSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date."),
  time: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, "Choose a valid start time."),
  duration: z.number().int().min(1).max(300),
  timeZone: z.string().min(1).max(100),
});

export type TrainingSessionEditInput = z.infer<typeof trainingSessionEditInputSchema>;

export function isValidTrainingSessionDuration(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) >= 1 && Number(value) <= 300;
}

export type TrainingSessionEditResult =
  | { success: true; completedAt: Date; duration: number }
  | { success: false; message: string };

function dateKeyInTimeZone(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: string) => parts.find((value) => value.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function getDateParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const value = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return {
    year: value("year"),
    month: value("month"),
    day: value("day"),
    hour: value("hour"),
    minute: value("minute"),
    second: value("second"),
  };
}

function toDateInTimeZone(date: string, time: string, timeZone: string): Date | null {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const desiredAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  let timestamp = desiredAsUtc;

  // Correct the UTC guess by the difference between the requested wall time
  // and that instant's wall time in the selected zone.
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const parts = getDateParts(new Date(timestamp), timeZone);
    const representedAsUtc = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second,
    );
    const difference = desiredAsUtc - representedAsUtc;
    if (difference === 0) break;
    timestamp += difference;
  }

  const result = new Date(timestamp);
  const resolved = getDateParts(result, timeZone);
  if (
    resolved.year !== year
    || resolved.month !== month
    || resolved.day !== day
    || resolved.hour !== hour
    || resolved.minute !== minute
  ) {
    return null;
  }
  return result;
}

export function resolveTrainingSessionEdit(
  input: unknown,
  now = new Date(),
): TrainingSessionEditResult {
  const parsed = trainingSessionEditInputSchema.safeParse(input);
  if (!parsed.success) {
    const durationError = parsed.error.issues.find((issue) => issue.path[0] === "duration");
    return {
      success: false,
      message: durationError
        ? "Duration must be between 1 and 300 minutes."
        : parsed.error.issues[0]?.message ?? "Enter a valid session date and start time.",
    };
  }

  const { date, time, duration, timeZone } = parsed.data;
  const [year, month, day] = date.split("-").map(Number);
  const calendarDate = new Date(Date.UTC(year, month - 1, day));
  if (calendarDate.toISOString().slice(0, 10) !== date) {
    return { success: false, message: "Choose a valid date." };
  }

  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format(now);
    if (date > dateKeyInTimeZone(now, timeZone)) {
      return { success: false, message: "Workout dates cannot be after today." };
    }
    const completedAt = toDateInTimeZone(date, time, timeZone);
    if (!completedAt) {
      return { success: false, message: "Choose a valid start time for this date." };
    }
    return { success: true, completedAt, duration };
  } catch {
    return { success: false, message: "Choose a valid time zone." };
  }
}

export function isTrainingLogOwnedByUser(
  log: { userId: string } | null | undefined,
  userId: string,
): boolean {
  return Boolean(log && log.userId === userId);
}

export function buildTrainingSessionDurationUpdates<T extends {
  id: string;
  completedAt: Date | string | null;
}>(logs: readonly T[], duration: number): Array<{ id: string; duration: number }> {
  const sortedLogs = [...logs].sort((a, b) => {
    const timeDifference = new Date(a.completedAt ?? 0).getTime() - new Date(b.completedAt ?? 0).getTime();
    return timeDifference || a.id.localeCompare(b.id);
  });
  return sortedLogs.map((log, index) => ({
    id: log.id,
    duration: index === 0 ? duration : 0,
  }));
}
