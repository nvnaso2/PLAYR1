---
name: Training streak activity
description: Defines how workout completion modes affect streaks without weakening Daily Challenge semantics.
---

Any successfully saved workout counts toward the player's training streak once per server-authoritative day, whether it uses Quick Complete or detailed stat tracking. Daily Challenge completion remains separate and only occurs when the assigned challenge drill is actually completed.

**Why:** Completion-only workouts should receive the same engagement credit as tracked workouts, while client-supplied dates must not allow streak fabrication or early challenge completion.

**How to apply:** Keep streak updates idempotent and monotonic, derive the streak date on the server, and do not make metric entry a prerequisite for streak credit.

The Hub header is a separate streak: it counts consecutive weeks in which the player meets the training frequency saved in their setup. Weekly progress increments once per completed workout session, not once per drill log; a week still in progress does not break the previous completed-week streak. Keep the existing daily streak semantics for Daily Challenge and other systems unless the user explicitly asks to change them too.

**Why:** The Hub should encourage consistent practice while allowing planned rest days and matching each player's stated cadence. Counting sessions avoids treating every drill in one workout as a separate workout.

**How to apply:** Restrict weekly-goal streak changes to the Hub indicator; do not reinterpret the shared daily streak or challenge records as weekly history. Use a workout session's shared ID to count it once, and deduplicate older ungrouped logs by local training day.