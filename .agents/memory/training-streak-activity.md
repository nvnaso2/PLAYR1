---
name: Training streak activity
description: Defines how workout completion modes affect streaks without weakening Daily Challenge semantics.
---

Any successfully saved workout counts toward the player's training streak once per server-authoritative day, whether it uses Quick Complete or detailed stat tracking. Daily Challenge completion remains separate and only occurs when the assigned challenge drill is actually completed.

**Why:** Completion-only workouts should receive the same engagement credit as tracked workouts, while client-supplied dates must not allow streak fabrication or early challenge completion.

**How to apply:** Keep streak updates idempotent and monotonic, derive the streak date on the server, and do not make metric entry a prerequisite for streak credit.

The Hub header streak increments once for every completed workout session. The streak carries across weeks only when each finished week meets the training frequency saved in setup; a missed completed week resets the count. Current-week workouts appear in the streak immediately, without waiting for the week to end. Keep the existing daily streak semantics for Daily Challenge and other systems unless the user explicitly asks to change them too.

**Why:** The user wants immediate motivation from each workout while keeping the weekly target as the condition for preserving the streak. Counting sessions avoids treating every drill in one workout as a separate workout.

**How to apply:** Keep the compact Hub trigger to the flame, workout count, and a thin weekly-progress bar with numeric progress. Use a white-to-bold-orange-to-red flame progression with no glow; increase flame size by stage. Animate with a slow, mostly still rise, slight lean, and subtle stretch rather than a fast shake. Avoid tiny flame icons and rounded ember particles; use a few sharp athletic streak accents synchronized to the rise. Keep the appearance guide clickable with simple color swatches and a separate preview that cannot change the real streak tier. Keep one clean popover surface without nested cards; explain progress as “X workouts / Y goal” and include current/best counts plus the reset rule. Show stage ranges beside the swatches. Restrict this logic to the Hub indicator; do not reinterpret the shared daily streak or challenge records. Use a workout session's shared ID to count it once, and deduplicate older ungrouped logs by local training day.