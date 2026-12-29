type CourseForInterest = {
  id: string;
  contentType: string;
  isPublished: boolean | null;
  visibility: string;
};

export async function createCourseInterest(input: {
  available: boolean;
  userId: string;
  course?: CourseForInterest;
  record: () => Promise<boolean>;
}) {
  if (input.available) {
    return { status: 409, body: { message: "Courses are available now.", code: "COURSES_AVAILABLE" } };
  }
  if (!input.course || input.course.contentType !== "course" || !input.course.isPublished || input.course.visibility !== "public") {
    return { status: 404, body: { message: "Course not found" } };
  }
  const created = await input.record();
  return { status: created ? 201 : 200, body: { interested: true, created } };
}
