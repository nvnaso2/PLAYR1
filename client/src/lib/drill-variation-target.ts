export type DrillVariationShotTarget = "makes" | "attempts";

export function getDrillVariationShotTarget(title?: string | null): DrillVariationShotTarget | undefined {
  const normalized = title?.toLowerCase() ?? "";
  if (/\bmakes?\b/.test(normalized)) return "makes";
  if (/\bshots?\b|\battempts?\b/.test(normalized)) return "attempts";
  return undefined;
}
