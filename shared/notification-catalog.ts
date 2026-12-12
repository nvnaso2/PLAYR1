import type { NotificationCategory } from "./schema";

export type NotificationAudience = "player" | "admin";

export type NotificationCatalogItem = {
  id: string;
  audience: NotificationAudience;
  category: NotificationCategory;
  label: string;
  title: string;
  body: string;
  url: string;
  trigger: string;
};

export const NOTIFICATION_CATALOG: NotificationCatalogItem[] = [
  { id: "player-cohort-message", audience: "player", category: "cohortMessages", label: "Shooting Cohort message", title: "New Shooting Cohort Message", body: "Coach Alex: Your film review is ready to view.", url: "/shooting-cohort", trigger: "When the Shooting Cohort team sends an invitation, update, message, or film-review clip." },
  { id: "player-cohort-workout", audience: "player", category: "cohortWorkouts", label: "Shooting Cohort workouts", title: "Your cohort workouts are ready", body: "3 workouts are ready for your training week.", url: "/log", trigger: "When PLAYR1 assigns Shooting Cohort workouts or practice-day drills." },
  { id: "player-course", audience: "player", category: "courses", label: "New course", title: "New course published", body: "Finishing Under Pressure is now available in PLAYR1.", url: "/courses/finishing-under-pressure", trigger: "When a course is published; general training programs do not send a push." },
  { id: "player-weekly-summary", audience: "player", category: "weeklySummary", label: "Weekly summary", title: "Your PLAYR1 week", body: "4 workouts completed · 126 minutes trained", url: "/progress", trigger: "Weekly on Monday, only when you have completed work to report." },
  { id: "player-streak", audience: "player", category: "streakReminders", label: "Streak reminder", title: "Keep your streak alive", body: "You have a daily challenge waiting. Log today's attempt and keep building momentum.", url: "/community?tab=challenges", trigger: "Daily, when a daily challenge needs attention." },
  { id: "player-training-suggestion", audience: "player", category: "trainingSuggestions", label: "Training suggestion", title: "Ready for your next rep?", body: "You have not logged a workout in a few days. Pick a quick drill and keep your development moving.", url: "/hub", trigger: "Daily after at least five days without a completed workout." },
  { id: "admin-inbox", audience: "admin", category: "adminInbox", label: "PLAYR1 support inbox", title: "New PLAYR1 Support Message", body: "Jordan: I have a question about my training plan.", url: "/admin/support-messages", trigger: "When a player outside the Shooting Cohort sends a PLAYR1 support message." },
  { id: "admin-custom-workout", audience: "admin", category: "adminCustomWorkouts", label: "Custom workout request", title: "New custom workout request", body: "Jordan requested a custom workout: improve finishing through contact.", url: "/admin", trigger: "When a player submits a custom workout request, including a cohort workout request." },
  { id: "admin-feedback", audience: "admin", category: "adminFeedback", label: "Feedback post", title: "New feedback post", body: "Jordan: Add more left-hand finishing drills — It would help me train this weakness.", url: "/admin", trigger: "When a player submits feedback or an idea." },
  { id: "admin-cohort-message", audience: "admin", category: "adminCohortMessages", label: "Shooting Cohort player message", title: "New Shooting Cohort Message", body: "Jordan: I have a question about my Week 3 workout.", url: "/admin/shooting-cohort", trigger: "When an active Shooting Cohort player messages the cohort team." },
  { id: "admin-weekly-digest", audience: "admin", category: "adminWeeklyDigest", label: "Weekly admin summary", title: "PLAYR1 weekly report", body: "12 new users · 684 tracked app minutes · 3 feedback posts · $249.00 subscription revenue", url: "/admin", trigger: "Weekly on Monday, with growth, usage, subscription, and revenue totals." },
];

export const NOTIFICATION_AUDIENCE_LABELS: Record<NotificationAudience, string> = {
  player: "Player",
  admin: "Admin",
};