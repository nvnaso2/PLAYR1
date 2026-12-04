---
name: Workout builder flow
description: Captures the confirmed low-friction entry pattern for selecting drills and deciding what to do with them.
---

Start Workout and Create Workout should both enter the same Drill Library card-selection experience. At the selection tray, show the selected count, a mutually exclusive Quick Complete / Track Stats toggle, and one Start Workout action. Do not offer Save before starting; saving can happen after completing the workout. Use the PLAYR1 logo orange for these primary controls.

**Why:** The user confirmed that visual drill cards and multi-select provide the right context, then requested one selected logging mode and moving Save after workout completion.

**How to apply:** Keep workout entry points converged on the shared library selector rather than creating new name-only drill pickers or divergent selection dialogs. Keep Quick Complete and Track Stats visible together, require one mode to be selected, and only offer the start action at the selection tray.

All of a player's saved workout templates, including Coach P-generated workouts, should be visible in Training Log whether or not they are favorites, with a direct way to start each one. Keep favorite drills in their own section.

**Why:** The user noticed saved workouts were being created but were not discoverable because the Training Log only surfaced favorite workouts.

**How to apply:** Show the authenticated player's complete personal workout list and launch each saved template through the existing workout-start flow.

Detailed stat tracking should omit per-round notes and per-round challenge selectors. Show timer entry only for drills with a required timer metric; keep challenge assignment at the workout or drill level.

**Why:** The user asked to simplify round entry and show time only for actual required time drills.

**How to apply:** Keep each round focused on its required performance metrics and shot location, without optional notes or individual challenge controls.

The Day 4 Pro builder is a rules-based, non-AI workout generator. Ask for 15, 30, 45, 60, 75, 90, or 120 minutes; let players select Shooting, Finishing, and Ball Handling only; reveal the skill-specific formats; then ask Beginner, Intermediate, or Advanced. The builder formats are Shooting: Form, Balance, Drills, Volume, Live, Competitions, Conditioning; Finishing: Touch, Live, Volume, Floaters; Ball Handling: Basics, Combo Moves, Drills, Tennis Ball, 2 Ball, Moving. Generate drills from the selected skill and formats, cap the highest drill level at the selected level, favor that level while allowing lower levels, and group the generated list in Shooting, Finishing, Ball Handling order. Do not show an explanation for every drill. Keep the existing free drill-selection flow unchanged.

**Why:** The user narrowed the Pro builder to the three skills and exact format groups already used in Drill Tags. The broader shared taxonomy still supports Passing and other catalog/admin uses, so builder-only limits should not remove those tags globally.

**How to apply:** Keep the full shared taxonomy for library, admin, and schema compatibility, and use a validated builder-specific subset for the Pro builder. Treat development and production drill rows as separate data; never assume publishing code syncs catalog content or overwrite either catalog without a safe reconciliation.

For legacy drills without builder tags, the library and generator may infer skill/style tags from the title and description as a compatibility fallback. Explicit admin tags always take precedence.

**Why:** Existing catalog rows predate the tag fields, and the separate catalogs cannot be assumed to have matching records.

**How to apply:** Keep inference conservative and deterministic; use admin-maintained tags as the source of truth as catalogs are tagged.