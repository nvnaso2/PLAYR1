export type HubCarouselPoint = { x: number; y: number };

export function getHubCarouselTrackOffsetPercent(activeIndex: number, slideCount: number): number {
  if (slideCount <= 1) return 0;
  const clampedIndex = Math.max(0, Math.min(activeIndex, slideCount - 1));
  return (clampedIndex / slideCount) * 100;
}

export function getHubCarouselSwipeDirection(
  start: HubCarouselPoint,
  end: HubCarouselPoint,
  minimumDistance = 40,
): "next" | "previous" | null {
  const deltaX = end.x - start.x;
  const deltaY = end.y - start.y;
  if (Math.abs(deltaX) < minimumDistance || Math.abs(deltaX) <= Math.abs(deltaY) * 1.2) {
    return null;
  }
  return deltaX < 0 ? "next" : "previous";
}
