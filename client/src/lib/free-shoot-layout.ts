export type FreeShootCourtSize = { width: number; height: number };

export function fitFreeShootCourt(availableWidth: number, availableHeight: number): FreeShootCourtSize {
  if (!Number.isFinite(availableWidth) || !Number.isFinite(availableHeight) || availableWidth <= 0 || availableHeight <= 0) {
    return { width: 0, height: 0 };
  }

  const scale = Math.min(availableWidth / 500, availableHeight / 470, 1);
  return { width: 500 * scale, height: 470 * scale };
}
