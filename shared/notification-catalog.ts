import type { NotificationCategory } from "./schema";

export type NotificationAudience = "player" | "admin";

export type SettingsNotificationSetting = {
  category: NotificationCategory;
  label: string;
};

export const SETTINGS_NOTIFICATION_GROUPS: {
  audience: NotificationAudience;
  title: string;
  items: readonly SettingsNotificationSetting[];
}[] = [
  {
    audience: "player",
    title: "Player notifications",
    items: [
      { category: "cohortMessages", label: "Messages from PLAYR1 Shooting Cohort" },
      { category: "cohortWorkouts", label: "Workouts and drills from PLAYR1 Shooting Cohort" },
      { category: "courses", label: "New course published" },
      { category: "weeklySummary", label: "Weekly completed-work summary" },
      { category: "streakReminders", label: "Streak continuation reminders" },
      { category: "trainingSuggestions", label: "Suggested drill and workout reminders" },
    ],
  },
  {
    audience: "admin",
    title: "Admin notifications",
    items: [
      { category: "adminCustomWorkouts", label: "Custom workout requests" },
      { category: "adminFeedback", label: "New feedback posts" },
      { category: "adminCohortMessages", label: "Player messages in Shooting Cohort" },
      { category: "adminWeeklyDigest", label: "Weekly growth, usage, subscription, and revenue summary" },
    ],
  },
];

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
  { id: "player-cohort-message", audience: "player", category: "cohortMessages", label: "Messages from PLAYR1 Shooting Cohort", title: "New Shooting Cohort Message", body: "Coach Alex: Your film review is ready to view.", url: "/shooting-cohort", trigger: "When the Shooting Cohort team sends an invitation, update, message, or film-review clip." },
  { id: "player-cohort-workout", audience: "player", category: "cohortWorkouts", label: "Workouts and drills from PLAYR1 Shooting Cohort", title: "Your cohort workouts are ready", body: "3 workouts are ready for your training week.", url: "/log", trigger: "When PLAYR1 assigns Shooting Cohort workouts or practice-day drills." },
  { id: "player-course", audience: "player", category: "courses", label: "New course published", title: "New course published", body: "Finishing Under Pressure is now available in PLAYR1.", url: "/courses/finishing-under-pressure", trigger: "When a course is published; general training programs do not send a push." },
  { id: "player-weekly-summary", audience: "player", category: "weeklySummary", label: "Weekly completed-work summary", title: "Your PLAYR1 week", body: "4 workouts completed · 126 minutes trained", url: "/progress", trigger: "Every Monday at 12 PM in the player's time zone; sends a recap or a nudge if no workouts were logged last week." },
  { id: "player-streak", audience: "player", category: "streakReminders", label: "Streak continuation reminders", title: "Finish this week's training goal", body: "One more workout to meet your weekly goal and keep your streak going.", url: "/hub", trigger: "Sunday at 12 PM in the player's time zone, only if the Hub weekly training goal is unfinished." },
  { id: "player-training-suggestion", audience: "player", category: "trainingSuggestions", label: "Suggested drill and workout reminders", title: "Ready for your next rep?", body: "No workout has been logged in 2 days. Pick a quick drill and get back to training.", url: "/hub", trigger: "At local noon after 48 hours without a completed workout log; once per inactivity period." },
  { id: "admin-custom-workout", audience: "admin", category: "adminCustomWorkouts", label: "Custom workout requests", title: "New Shooting Cohort workout request", body: "Jordan requested a custom workout: improve finishing through contact.", url: "/admin/shooting-cohort", trigger: "When an active Shooting Cohort player submits a custom workout request." },
  { id: "admin-feedback", audience: "admin", category: "adminFeedback", label: "New feedback posts", title: "New feedback post", body: "Jordan: Add more left-hand finishing drills — It would help me train this weakness.", url: "/admin", trigger: "When a player submits feedback or an idea." },
  { id: "admin-cohort-message", audience: "admin", category: "adminCohortMessages", label: "Player messages in Shooting Cohort", title: "New Shooting Cohort Message", body: "Jordan: I have a question about my Week 3 workout.", url: "/admin/shooting-cohort", trigger: "When an active Shooting Cohort player messages the cohort team; general support messages do not send a push." },
  { id: "admin-weekly-digest", audience: "admin", category: "adminWeeklyDigest", label: "Weekly growth, usage, subscription, and revenue summary", title: "PLAYR1 weekly report", body: "12 new users · 684 tracked app minutes · 3 feedback posts · $249.00 subscription revenue", url: "/admin", trigger: "Weekly on Monday, with growth, usage, subscription, and revenue totals." },
];

export const NOTIFICATION_AUDIENCE_LABELS: Record<NotificationAudience, string> = {
  player: "Player",
  admin: "Admin",
};