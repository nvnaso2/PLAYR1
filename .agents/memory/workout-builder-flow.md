---
name: Workout builder flow
description: Captures the confirmed low-friction entry pattern for selecting drills and deciding what to do with them.
---

Start Workout and Create Workout use the same Drill Library cards but have distinct outcomes. Start Workout shows the selected count, a mutually exclusive Quick Complete / Track Stats toggle, and one Start Workout action. Create Workout from the plus menu hides the logging toggle, saves a named workout template, and returns to Training Log. Saving after completing an active workout remains a separate flow.

**Why:** The user clarified that players use the main Start Workout action to train now, while Create Workout from the plus menu is for saving a reusable workout without starting it.

**How to apply:** Keep both entry points on the shared drill-card selector, but expose only the action that matches the entry intent: Quick/Track plus Start for immediate training, or Save Workout for creating a reusable template.

The Training Log's Start Workout action reveals the Regular and Pro choices in place by splitting into two buttons; do not route through an explanatory choice page.

**Why:** The user clarified that the choice should stay on the same page, with only two separate buttons and no extra explanation.

**How to apply:** Keep the split inside the existing Start Workout tile; Regular opens the manual selector, and Pro opens the question-driven builder.

Style the expanded choices from the user's supplied references: Regular is black with a thick white border and only the PLAYR1 logo, with no orange or play icon. Pro is an orange square with a crown above the larger "PLAYR1 Pro" label. Avoid added basketball line art.

**Why:** The user rejected the added play symbol as visually worse and asked for the PLAYR1 logo alone.

**How to apply:** Keep the Regular and Pro identities visually distinct while retaining the in-place split and accessible button names. On outside click or Escape, animate both choices back into the original Start Workout button.

In the Pro builder, selected options and the build action should use a clean white/silver finish with dark text and a restrained white glow; avoid orange fills and warm off-white.

**Why:** The user rejected the orange selected states and asked for a more polished white than the earlier flat treatment.

**How to apply:** Use this finish for selected duration, skill, style, and level controls, plus the build action.

When multiple skills expand the Pro builder, scroll the choices inside the builder and keep Build My Workout pinned above the app's bottom navigation, with extra clearance for the raised Hub tab.

**Why:** The user wants to review multiple skill choices without losing access to the build action.

**How to apply:** Constrain scrolling to the choice area and keep the footer outside that scroll region with enough bottom padding to clear the raised navigation button.

Do not show a "Back to workout choices" button inside the Pro Workout Builder.

**Why:** The user asked to keep the builder focused on its workout questions instead of showing that return link.

**How to apply:** Omit the builder's visible return control while preserving the Day 4 direct-entry route.

All of a player's saved workout templates, including Coach P-generated workouts, should be visible in Training Log whether or not they are favorites, with a direct way to start each one. Keep favorite drills in their own section.

**Why:** The user noticed saved workouts were being created but were not discoverable because the Training Log only surfaced favorite workouts.

**How to apply:** Show the authenticated player's complete personal workout list and launch each saved template through the existing workout-start flow.

When a drill has saved shot-count variations, players choose the variation while building the workout, not by changing the shared drill. Carry its variation ID, target count, and duration into the workout and use "makes" targets for shot-make variations and "attempts" targets for shot-count variations.

**Why:** The user chose per-workout selection so players can set different shot counts without modifying the catalog drill.

**How to apply:** Prompt when a varied drill is selected, display the selected count in the workout, and persist it on that workout-drill entry for both saved and immediately started workouts.

Admin-created PLAYR1 workouts should use the same free drill-card selection builder as Start Workout, but save to the shared admin workout catalog rather than the signed-in admin's personal workout list.

**Why:** The admin specifically asked for the free builder's selection experience while keeping created workouts in the catalog that every player sees.

**How to apply:** Reuse the builder UI and selection behavior, gate catalog-save mode to admins, post to the admin catalog endpoint, then return to the Workouts page.

Detailed stat tracking should omit per-round notes and per-round challenge selectors. Show timer entry only for drills with a required timer metric; keep challenge assignment at the workout or drill level.

**Why:** The user asked to simplify round entry and show time only for actual required time drills.

**How to apply:** Keep each round focused on its required performance metrics and shot location, without optional notes or individual challenge controls.

The Day 4 Pro builder is a rules-based, non-AI workout generator. Ask for 15, 30, 45, 60, 75, 90, or 120 minutes; let players select Shooting, Finishing, and Ball Handling only; reveal the skill-specific formats; then ask Beginner, Intermediate, or Advanced. The builder formats are Shooting: Form, Balance, Drills, Volume, Live, Competitions, Conditioning; Finishing: Touch, Live, Volume, Floaters; Ball Handling: Basics, Combo Moves, Drills, Tennis Ball, 2 Ball, Moving. Generate drills from the selected skill and formats, cap the highest drill level at the selected level, favor that level while allowing lower levels, and group the generated list in Shooting, Finishing, Ball Handling order. Do not show an explanation for every drill. Keep the existing free drill-selection flow unchanged.

**Why:** The user narrowed the Pro builder to the three skills and exact format groups already used in Drill Tags. The broader shared taxonomy still supports Passing and other catalog/admin uses, so builder-only limits should not remove those tags globally.

**How to apply:** Keep the full shared taxonomy for library, admin, and schema compatibility, and use a validated builder-specific subset for the Pro builder. Treat development and production drill rows as separate data; never assume publishing code syncs catalog content or overwrite either catalog without a safe reconciliation.

For legacy drills without builder tags, the library and generator may infer skill/style tags from the title and description as a compatibility fallback. Explicit admin tags always take precedence.

**Why:** Existing catalog rows predate the tag fields, and the separate catalogs cannot be assumed to have matching records.

**How to apply:** Keep inference conservative and deterministic; use admin-maintained tags as the source of truth as catalogs are tagged.