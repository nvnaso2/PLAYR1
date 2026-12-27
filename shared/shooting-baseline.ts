export type ShootingBaselineVariant = "full" | "standard" | "quick";
export type ShootingBaselineDrillKey = "threes" | "midrange" | "freeThrows";

export const SHOOTING_BASELINE_OPTIONS: Array<{
  id: ShootingBaselineVariant;
  name: string;
  threes: number;
  midrange: number;
  freeThrows: number;
}> = [
  { id: "full", name: "Full session", threes: 100, midrange: 40, freeThrows: 25 },
  { id: "standard", name: "Balanced", threes: 50, midrange: 40, freeThrows: 25 },
  { id: "quick", name: "Quick session", threes: 50, midrange: 20, freeThrows: 15 },
];

export const SHOOTING_BASELINE_DRILL_TITLES: Record<ShootingBaselineDrillKey, string> = {
  threes: "Catch & Shoot 3's",
  midrange: "Mid Range Pull-ups",
  freeThrows: "Free Throws",
};

export function getShootingBaselineOption(variant: unknown) {
  return SHOOTING_BASELINE_OPTIONS.find((option) => option.id === variant)
    ?? SHOOTING_BASELINE_OPTIONS.find((option) => option.id === "standard")!;
}

export function getShootingBaselineDrillKey(title: string): ShootingBaselineDrillKey | null {
  const normalizedTitle = title.toLowerCase().replace(/[^a-z0-9]/g, "");
  return (Object.entries(SHOOTING_BASELINE_DRILL_TITLES) as Array<[ShootingBaselineDrillKey, string]>)
    .find(([, drillTitle]) => drillTitle.toLowerCase().replace(/[^a-z0-9]/g, "") === normalizedTitle)?.[0] ?? null;
}
