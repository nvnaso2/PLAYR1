---
name: Live drill catalog boundary
description: The player-facing production drill count and the correct filter for development imports.
---

The development admin review and player-facing library should share the same 164 curated global drill IDs; keep user-owned drills and separate workout-category records distinct.

**Why:** The user confirmed 164 as the correct library count and asked to remove the extra review-only drills without changing training logs, actual users, or production data.

**How to apply:** Keep startup seeding from adding non-catalog drills to admin review. Count user-owned and workout-category rows separately, verify the target environment, and never overwrite production for a drill-only cleanup.
