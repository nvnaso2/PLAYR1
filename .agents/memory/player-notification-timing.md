---
name: Player notification timing
description: Product rules for local-time player workout summaries and reminders.
---

Player workout summaries run Monday at 12 PM local time and cover the previous local Monday-to-Monday week. Send a gentle workout prompt when no workout was logged. Send a Hub weekly-goal streak reminder Sunday at 12 PM local time only when the player still needs workouts. Send a suggested-drill reminder at local noon after at least 48 hours without a completed workout log, once per inactivity period. Use the player's saved IANA time zone. Do not base training reminders on app logins or daily challenges.

**Why:** The user wants reminders tied to training behavior and the Hub's weekly goal; Sunday is the selected late-week window for the streak reminder.

**How to apply:** Preserve these windows and triggers when changing player notification jobs. Keep the admin weekly digest on its separate existing schedule.
