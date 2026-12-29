export const COURSE_AVAILABILITY_ENV = "COURSES_AVAILABLE";

export function areCoursesAvailable(value: string | undefined = process.env[COURSE_AVAILABILITY_ENV]): boolean {
  return value?.trim().toLowerCase() === "true";
}

export function getCoursesUnavailableResponse(available: boolean) {
  return available ? null : {
    status: 503 as const,
    body: { message: "Courses are coming soon.", code: "COURSES_UNAVAILABLE" },
  };
}
