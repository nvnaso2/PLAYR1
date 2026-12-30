---
name: Training streak activity
description: Defines how workout completion modes affect streaks without weakening Daily Challenge semantics.
---

Any successfully saved workout counts on its validated session date, whether it uses Quick Complete or detailed stat tracking. Store the selected date separately from the timestamp and recalculate the current streak from unique workout dates plus Daily Challenge completion dates. Backdated sessions therefore fill their actual day instead of the day they were entered.

**Why:** The user explicitly chose to backfill streaks from the workout's selected session date. The date/time-zone validator still rejects future sessions, and a workout should not count on the logging day when its session date is in the past.

**How to apply:** Keep updates idempotent, recompute consecutive runs from distinct saved session dates, preserve the all-time longest record, and keep Daily Challenge completion drill-specific for the session date.

The Hub header streak remains a separate weekly-frequency measure: count each completed workout session once, carry it across weeks only when each finished week meets the training frequency saved in setup, and show current-week progress immediately. Daily Challenge completion remains drill-specific and uses the workout's session date, not the date the player entered it.

**Why:** The user wants immediate motivation from each workout while keeping the weekly target as the condition for preserving the streak. Counting sessions avoids treating every drill in one workout as a separate workout.

**How to apply:** Keep the compact Hub trigger to the flame, workout count, and a thin weekly-progress bar with numeric progress. Use a white-to-bold-orange-to-red flame progression with no glow; increase flame size by stage. Animate with a slow, mostly still rise, slight lean, and subtle stretch rather than a fast shake. Use a few sharp athletic streak accents synchronized to the rise. Keep the appearance guide compact and static: display the actual flame icon at each stage's color and size, with workout-count ranges, without buttons or a separate flame preview. Keep one clean popover surface without nested cards; explain progress as “X workouts / Y goal” and include current/best counts plus the reset rule. Restrict this logic to the Hub indicator; do not reinterpret the shared daily streak or challenge records. Use a workout session's shared ID to count it once, and deduplicate older ungrouped logs by local training day.