---
name: Live drill catalog boundary
description: The player-facing production drill count and the correct filter for development imports.
---

The development admin review and player-facing library should share the same 164 curated global drill IDs; keep user-owned drills and separate workout-category records distinct.

Drills created through the admin catalog form need persisted catalog membership in addition to the fixed imported-ID list, so they appear in Drill Tags immediately and in the player library after review is complete.

**Why:** The user confirmed 164 as the correct library count and asked to remove the extra review-only drills without changing training logs, actual users, or production data.

**How to apply:** Keep the imported ID list fixed for seeded catalog rows, mark newly admin-created global drills explicitly, and require that marker or a curated ID for catalog queries. Exclude user-owned and AI-generated drills. Count user-owned and workout-category rows separately, verify the target environment, and never overwrite production for a drill-only cleanup.

The saved `tagReviewNeeds` array is authoritative: an empty array means complete, and `["video"]` means only a video is missing. Derive `tagReviewStage` from that array; do not infer new review requirements from absent optional content.

**Why:** The catalog already had the expected outcomes saved, but stale stages and inferred missing-content checks incorrectly reclassified drills.

**How to apply:** Use saved needs for status display and completion. A player-library drill is ready when its saved needs are empty or contain only `video`; keep the stage and legacy reviewed flag synchronized when creating or editing a catalog drill.

Admin catalog create and edit actions should reuse the player-facing “Create Your Own Drill” form while saving catalog edits through admin endpoints, never as user-owned drills.

**Why:** The user wants one straightforward interface for building and maintaining drills, with catalog ownership preserved.

**How to apply:** Route admin create/edit actions through the shared form, hydrate existing drill data for edits, then return to the originating catalog view.
