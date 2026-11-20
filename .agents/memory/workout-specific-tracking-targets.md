---
name: Workout-specific drill targets
description: How shared drill presets interact with workout-specific assignments and server seeding.
---

Treat a drill's preset rounds as the canonical library defaults. Apply a workout-specific `defaultReps` only to that workout entry, scaling the primary count while preserving per-location proportions and keeping the total exact. Onboarding seeders should create missing shared drills but not overwrite admin-managed drill content or presets; they may update their own workout assignment targets and must keep metric links idempotent.

**Why:** Shared catalog drills are reused in workouts with different targets, and startup seeds previously replaced admin-configured defaults or multiplied metric links.

**How to apply:** When changing workout templates or seeders, preserve canonical drill content and keep template targets scoped to the consuming workout.
