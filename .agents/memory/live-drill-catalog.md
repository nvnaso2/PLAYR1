---
name: Live drill catalog boundary
description: The player-facing production drill count and the correct filter for development imports.
---

The development player-facing library currently has 164 curated drill IDs, as confirmed by the user. A production catalog count of 105 was verified earlier; treat development and production counts as environment-specific. Keep the 76 drills outside the player library available for admin review.

**Why:** The user confirmed that 164 is the correct current Drill Library count and asked to review the 76 additional admin records. Past production checks found a smaller catalog, so conflating environments or the broader review pool creates misleading totals.

**How to apply:** Explain player-library and admin-review totals separately, and keep outside-library drills visible to admins. Verify the target environment before comparing or syncing catalogs, and never overwrite production as a drill-only update.
