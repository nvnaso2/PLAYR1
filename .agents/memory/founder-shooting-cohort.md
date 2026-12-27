---
name: Shooting Cohort
description: Product rules for Shooting Cohort intake, workouts, messaging, and admin management
---

Shooting Cohort is the Hub entry to a free, ongoing founder-led shooting cohort. Any player may apply regardless of age. Every new application starts in Needs Review; only explicit admin acceptance activates membership, subject to capacity.

Accepted members get a dedicated portal and individually assigned workouts. Application intake follows the PLAYR1 onboarding pill-field style and asks for name, age/grade, positions, teams and roles; training frequency, practice days, session length, next planned session, hoop access, and weekly shot volume; selected focus areas plus a freeform shooting priority; Georgia/city and conditional in-person or video/phone preferences; current and goal 3-point/free-throw percentages with practice/game context; and basketball goals. Keep older answers when players edit their applications, and allow players to apply regardless of age. The current eight-week progress protocol tracks Catch & Shoot, On the Move, Free Throws, and player-rated confidence (1–10); show all four as lines at the Day 1, Day 28, and Day 56 checkpoints, scale confidence visually to the percentage axis while displaying it as /10, and keep earlier assessment records intact. The cohort's primary target is 40% from three in games.

Keep the application in a contained, opaque dark modal rather than a near-full-screen transparent sheet. On mobile, place Age and Grade Level on the same row and keep the Add a team action visually restrained.

**Why:** The user found the transparent, nearly full-page form too long and difficult to scan, especially with Age occupying a full row.

**How to apply:** Keep scrolling inside the form panel, use mobile space efficiently, and preserve every application question and validation rule.

Manage the Shooting Cohort in its own admin destination, not inside Player Inbox. Keep the admin page to Applications and Profiles: pending applications remain oldest-first, while accepted players move into Profiles. The Profiles landing view contains only a compact list of player cards and a small circular search control. Clicking an application or profile card opens its details in a modal popup without replacing the list. Each active player's profile brings together private intake answers, progress, assigned workouts, player-specific film feedback, and direct coaching actions. Build a workout from the selected profile with an explicit cohort week. Keep private messaging outside the profile popup and available from its separate admin area. Do not expose the legacy shared cohort chat or restore the removed top-level Film Review and Custom Requests tabs. Show outstanding counts for applications needing review or waitlisted, unread player-submitted film clips, and submitted/in-progress custom requests; show their sum beside Shooting Cohort in the admin menu. Opening a player's clips acknowledges them. Film feedback is visible only to the submitting player. Accepted and Invited reserve seats; preserve oldest-first pending order. Free cohort membership unlocks cohort-related Custom Requests even though the general Custom Requests feature remains Pro-gated. Keep application answers admin-only; players see their shooting results and dated progress in Baseline Assessment. Match cohort administration to the dashboard's dark, neutral, orange-accented UI while preserving counts and controls.

**Why:** The user wants to personally review each application before access is granted and to see accepted players in a separate Profiles list.

**How to apply:** Keep new submissions in Needs Review, move them to Profiles only after explicit acceptance, and continue applying seat-capacity checks during acceptance.

**Why:** The user wants the Profiles landing view to be as minimal as Applications while keeping player tools available on selection.

**How to apply:** Keep search collapsed to its circular icon, show only player cards in the list, and preserve the existing detail view after selection.

**Why:** The user wants to inspect records without navigating away from the Applications or Profiles lists.

**How to apply:** Keep both lists visible behind their detail modals and preserve their existing review and coaching actions.

**Why:** The user wants player messaging handled outside the profile popup.

**How to apply:** Keep the existing separate admin messaging area and routes, but do not add a private-message action to the cohort profile modal.

No guardian consent rule is required for under-18 membership or messaging.

The Hub tool is named “Shooting Cohort.” Keep the regular PLAYR1 bottom tabs unchanged; do not create cohort-specific bottom tabs. Active members use four top sections—Progress, Workouts, Film, and Messaging—with Progress as the default. Players without active access see the same portal shell with empty sections and an Apply button; do not send them to a separate promotional landing page. Keep the eight-week progress header without a separate top-right settings button for members. Give each section room to show its full tools, scrolling within the section while the regular app tabs remain visible. Progress is a four-metric Day 1/28/56 chart with sequential checkpoint entry; do not restore the removed weekly-results list. Workouts shows one Edit schedule action and current-week assigned sessions as regular Workout Library cards tagged with saved practice days; if no current-week assignments exist, show unscheduled assignments, and do not show player request controls or history. Hide search and filter controls in the cohort Workout Library browser. Film includes private uploads, per-video consent, and Founder feedback; Messaging is the private 1:1 Founder thread with an unread badge and a full-height layout that pins the composer above the app tabs. Keep the direct route back to the main app. Assigned workouts must open the regular workout player so completion remains in main training history. Admin assignments use a selected cohort week; label workouts using the member’s saved practice-day schedule.

**Why:** The user wants the Hub link to open the actual cohort portal, with no promotional landing screen for players who have not joined.

**How to apply:** Keep all member-only data and actions empty or unavailable until acceptance, and open the application only after the player presses Apply.

Keep the four top section choices as compact text tabs on the dark cohort background. All remain visible; only the selected label is bright with a small orange underline, not a large filled pill or light-colored navigation panel.

Keep the header focused on the date/greeting, eight-week timeline, and week/day status. Do not duplicate the week in a separate Week X / 8 badge or add an “8-week shooting lab” tagline. Hide sample/demo labels while retaining development-only sample data.

Avoid an orange glow on week-status elements. Give the cohort header and eight-week timeline enough vertical spacing to breathe.

Do not show player-facing workout request controls or request history in Workouts; keep request data and admin handling intact. Schedule preferences are editable from Workouts’ Edit schedule action with the compact Day 1 fields for training frequency, session length, and next planned session; keep account settings elsewhere.

**Why:** The player-facing Workouts area should contain only schedule editing and assigned library cards; custom request handling remains available to admins.

**How to apply:** Remove request buttons, forms, and request history from the player portal without deleting admin request workflows or stored requests.

Active applicants and members may edit their interest-survey answers without changing their application status. Keep cohort video submissions separate from the general Film Room; playback is limited to the active member and authorized admin reviewer through short-lived URLs. Founder feedback must only be visible to the submitting player. Each member video defaults to coaching-only; public use requires a separate opt-in per video that can later be revoked. Coach-sent film clips are separate private records with their notes attached and appear in the player's Film section, not chat; player submissions are listed on the admin profile, assigned to the week they were uploaded, and trigger an admin notification until opened. Keep existing clip attachments available in Film without deleting their message history, but keep cohort messages text-only. Keep cohort uploads reasonably sized and encourage compressed MP4 rather than adding a separate paid video host by default. Call timing remains undecided.

**Why:** The user wants coaching videos separated from conversations, player uploads visible from the admin profile, and a clear notification when a new clip needs review.

**How to apply:** Store coach clips separately from messages, preserve legacy attachment records for Film playback, assign clips to their activity week, and clear the unread player-clip notification when an admin opens that player's clips.

Remove the active-status “You’re In” card and place “Edit Interest Survey” in the profile/preferences area. Keep member tools behind the active-membership check.

Keep the shared PLAYR1 header visible above the member portal, but do not add a sidebar shortcut back to the main app while in Shooting Cohort. Keep the cohort shell within the app viewport and let the selected section scroll internally. Development-only sample data may be used to preview a week-three player, but never show fake cohort data in production.

Keep the private Founder messaging view on its original left-aligned Founder icon/name header with the “Private 1:1 · Founder” label and privacy badge; do not use the centered Apple Messages-style header or an in-chat back control.

**Why:** The user split the crowded player Hub into four dedicated sections for more room, while keeping the regular PLAYR1 tabs and week-three development preview without fake production data. They prefer the top section choices compact and text-only on the dark background, with only the selected label highlighted, and want the week indicator black with more breathing room above the tabs.

**How to apply:** Preserve the four top sections and regular PLAYR1 bottom tabs when changing the player portal; never add cohort-specific bottom tabs or change the general Pro boundary for players outside the cohort.

For the player Progress section, match the Day 1 Hub chart style with percentage labels spaced by 5 or 10 points based on range, plus lighter dotted gridlines every 5 points. Render saved checkpoints as solid, logged results; show future checkpoints as translucent, schedule-based funnel ranges that widen over time rather than dotted forecast lines. Remove separate logged/projected and schedule-summary rows. Keep the four metric selector cards below the chart. The “Log Shooting” action should always launch the same regular stat-tracked workout for the next sequential checkpoint and save its results to both Training History and cohort progress. Use 100 Catch & Shoot threes, 50 free throws, and each On the Move drill’s saved library target. The full confidence test is available only during elapsed cohort Days 1, 28, and 56; do not offer weekly pulses or fabricate scores. Keep the chart action neutral black and white with no orange icon or glow.

**Why:** The user wants future outcomes shown as a flexible range rather than a precise-looking straight line, wants the chart to fit without redundant labels, chose the real workout player for checkpoint logging, and later set the full confidence test to Days 1, 28, and 56 with no weekly pulses.

**How to apply:** Keep these choices within the cohort Progress section; leave the regular Day 1 Hub graph unchanged, preserve the ordinary workout player and training history, keep the full test restricted to the three cohort checkpoints, and never fabricate a confidence score.

The player’s last-used Shooting Cohort section persists across visits. Keep Film simple: Upload opens a compact black modal requiring a YouTube video link, title, optional notes, and a separate optional social-content permission. Below it, show Founder-sent clips from the current cohort week as vertical previews; tapping one opens playback with the Founder’s notes. Keep the player’s submission history available with per-video permission revocation.

Show player-submitted clips as the same horizontal row of portrait preview cards used for Coach Reviews, with one card per clip in the selected week. Keep playback, submission notes, Founder feedback, and each clip’s permission control available from its card.

**Why:** The user wants player submissions to be as easy to browse as coach reviews, including when a week has multiple videos.

**How to apply:** Reuse the Coach Reviews preview treatment for player submissions and preserve the week filter and per-video controls.

Keep cohort application dates as application history. When an individual’s cohort timeline needs adjustment, use a separate cohort start date for its day/week calculations rather than rewriting the submitted or accepted dates.

**Why:** The user chose a separate cohort start date to preserve their actual application and acceptance history while moving the cohort timeline.

**How to apply:** Use the cohort start date for the member timeline, progress, workouts, videos, and confidence checkpoints; fall back to acceptance or application date when no separate date is set.

**Why:** The player wants separate space for the four cohort sections, a clean video-review workflow, and to return to the section they last used.

**How to apply:** Save only the active section choice between visits; do not change global app navigation or expose private cohort links outside the member/admin routes.

Keep the active member’s admin profile high-contrast black with white type and restrained orange accents; avoid pale orange/gray panels, thin separators, and bubble-like borders. Show the latest shooting check-in inside the progress chart, with separate buttons for sent/assigned workouts and player goals/routines.

**Why:** The user wants cohort administration to match PLAYR1’s dark, high-contrast look and keep progress history and player details in focused views.

**How to apply:** Keep check-in metrics off the profile summary and inside the progress chart; open workouts and goals/routines from their own profile buttons.

For the admin progress chart, show each metric’s latest saved record independently, even when confidence was updated after shooting. Label shooting results as percentages and full-test confidence as a score out of 100; keep the latest-results summary in one place.

**Why:** The user needs current values to remain visible across records saved on different dates and does not want duplicate summaries or mismatched units.

**How to apply:** Build latest shooting values from the newest shooting check-in and confidence from the newest full test, not from one shared latest-event row.