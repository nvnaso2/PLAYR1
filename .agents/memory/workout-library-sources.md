---
name: Workout Library sources
description: Source tabs and inclusion rules for the player's Workout Library.
---

The Workout Library has two sources: PLAYR1 workouts and user-created workouts. Do not add a community-created workouts source. Match its page structure to the Drill Library: title with search and create buttons, a source tab row, a count/filter row, and horizontal scrollable workout-card carousels.

Within each source, show All Workouts first, then skill-specific rows in Shooting, Finishing, Ball Handling order. Do not add a General row; general and multi-skill workouts remain visible in All Workouts. Use a single supported workout category as the primary skill row; otherwise infer a single skill from the drills. Order drill sequences by Shooting, Finishing, then Ball Handling, keeping other drills afterward.

My Workouts contains only workout templates the player authored. Saved PLAYR1 copies stay in Saved Workouts and do not appear in My Workouts. Do not include coach-assigned records in either personal list or count them against the saved-workout limit.

Free players can access only the original four PLAYR1 library workouts: Shooting Baseline, Find Your Shooting Range, Volume Workout, and Game-Like Reps. Any other PLAYR1 catalog workout requires Pro, including direct loading and saving a copy. This restriction does not apply to player-authored workouts or coach-assigned workouts.

Use a small bookmark action to save a PLAYR1 workout as a separate personal copy. Favorite state is separate and should not add a Favorite label to the cover. Hide analytics-demo workout fixtures from the player-facing library without deleting their records.

For source tabs, remove selected-pill rings/backgrounds; only the selected text labels such as Community and My Drills get a white glow. The PLAYR1 logo itself stays unglowed.

Use the white workout-cover card with a dark footer for player-facing workout lists. Show drill count and duration in the footer, use a bookmark instead of a heart, and keep the empty Saved Workouts state free of a special Volume Workout button.

When copying a catalog workout, treat zero drill targets as unspecified and store them as null. Volume Workout uses a zero-rep value for a drill whose target is player-defined in its coaching notes.

**Why:** The player rejected a generic vertical-list redesign and clarified category order, saved-template behavior, white text-only tab glow, and that analytics examples should not appear as real workouts. They approved the white workout cover and asked for that format consistently across player-facing workout cards. They also clarified that saved PLAYR1 copies belong in Saved Workouts, while My Workouts is reserved for player-authored templates. The user set a free-access boundary around the original four PLAYR1 workouts. The Volume Workout contains template drills that are not standalone-selectable, plus a zero-rep sentinel for a player-defined target; both must remain copyable.

**How to apply:** Keep source tabs and datasets separate, use the real PLAYR1 logo, preserve the Drill Library's header/search/create/count/filter layout, and keep assignments separate from saved templates. Enforce the core-four library boundary in catalog responses and server-side workout loading/copying. Catalog copies should trust their stored drill associations; normalize non-positive targets to null rather than rejecting the copy.
