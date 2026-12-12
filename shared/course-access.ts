export function getLockedCourseDays(totalDays: number, hasFullCourseAccess: boolean): number[] {
  if (hasFullCourseAccess) return [];
  const dayCount = Math.max(0, Math.floor(totalDays));
  return Array.from({ length: Math.max(0, dayCount - 1) }, (_, index) => index + 2);
}
