---
name: Coach P starter flows
description: Product requirements for Coach P's starter prompts, daily question, and end-to-end behavior
---

Coach P's five starter prompts are: Build my next workout, Add 5ppg to my next game, Help Me Get More Playing Time, Review my last training session, and Prepare for my next game. Show exactly two side by side per Coach P tab opening: retain one prompt and rotate one prompt each visit, with an equal, unweighted chance for all five over time. Assign exactly one orange and one black-and-white glass treatment; the prompt identity must not determine its color. Coach P and Hub use one shared bank of 30 general basketball questions, independent of player profile; Coach P advances one question per tab opening using a session-scoped visit counter, while Hub rotates daily. Neither question surface makes an AI call. The normal workout builder uses its preference intake and only server-owned Drill Library items. The first-run welcome chat is separate: start with a grounded profile snapshot from setup, profile/assessment, training, and all saved lead-magnet results as self-reported context, then immediately generate a catalog-backed 30-minute solo starter workout using focus-relevant evidence. State missing-duration/setting defaults honestly, keep the preview available while chat continues, and require explicit saving before training. Session review covers the latest session or a player-requested session or timeframe. Game preparation uses the saved upcoming game and player context; if schedule details are missing, state an evening-game assumption and give an opponent-read checklist rather than inventing a matchup. Coach P must not proactively suggest a workout; workout-building should follow an explicit player request or the Build prompt.

**Why:** The user specified the five visible actions, equal random prompt rotation one card per tab visit, color independence, a shared 30-question bank with different rotation schedules, and workout building only by explicit request.

**How to apply:** Keep the regular preference-based builder distinct from the welcome-specific snapshot-and-workout flow. Give the welcome snapshot all saved lead-magnet attempts, but limit drill choices to evidence relevant to the workout focus. Keep the workout chat open after generation and preserve catalog validation and explicit save/start behavior. Keep the Coach P page visit question and Hub daily question on the same general bank; do not query player setup to choose either one. For starter cards, replace one of the two visible prompts at each Coach P tab visit with a uniformly selected non-visible prompt; retain one card, and randomize which prompt gets each color. For game prep, use actual scheduled timing/opponent records and role/game evidence, never invented scouting, and retain the full countdown, four if-then cues, halftime check, cue word, and closing log reminder. Preserve the active Coach P conversation across in-app tab switches, but reset to the starter home after a full app reload. During streaming, keep following the newest text only until the player scrolls away from the bottom. Keep the composer center black with a darker PLAYR1-orange glass edge. Use the up-arrow symbol for send buttons in both places.

When iterating on starter prompts, change only the prompt the user is currently discussing; preserve the other prompt flows and the Coach P page layout unless asked otherwise.

**Why:** The user asked to work through Coach P prompts one at a time after the broader page refresh was reverted.

**How to apply:** Scope each follow-up to its named prompt and avoid redesigning the wider chat interface.

The “Help Me Get More Playing Time” prompt should produce a concise 14-day trust plan: at most two coach's-eye bullets, one role, exactly three total priorities, one catalog-backed skill block, a respectful coach conversation, and a mindset cue. “Do This Today” is exactly one action. Frame the coach conversation around impact or earning a role, never conditional requests for minutes.

**Why:** The player supplied a detailed response brief focused on earning trust and contributing to team needs rather than simply scoring more.

**How to apply:** Ground observations in profile, role, logged minutes, game stats, and notes; distinguish evidence from interpretation; ask one focused question when key context is missing; use only available drill names for the short extra-work block; avoid adding checklists or tasks beyond the three priorities.

“Review my last training session” gives an evidence-led analysis of the latest workout, finds useful trends, and makes a skill-level-appropriate suggestion. It must not force a scorecard, full workout, or game-pressure progression.

**Why:** The player prefers adaptable coaching that distinguishes developing fundamentals from skills ready for game-like progression.

**How to apply:** Group logs by workout session, compare only comparable metrics, and progress from fundamentals to variability/pressure only when the data supports it. Keep suggestions concise and render named drills as library cards with goal-linked explanations.

Every Coach P reply that names a catalog drill should render its tappable library card linking to the preview/start action. Explain how the skill supports the player's current goal or role below the card; do not repeat the drill instructions.

**Why:** The player wants to open and start referenced drills from the conversation without losing the personalized coaching cues.

**How to apply:** Match exact catalog titles, place each card where the drill is referenced, then add the goal/role benefit and only useful execution cues or targets below it.

Coach P workout responses should focus on either the player's stated goal or a supported specific skill target, alternating between them when both are available. Explain why the selected drills fit that target and what each helps develop, then connect those benefits to the goal or skill.

**Why:** Generic summaries could apply to any workout and did not explain why Coach P chose those drills; the player wants specific drill benefits tied to the goal or skill.

**How to apply:** Use the chosen goal or skill to guide drill selection, name the most relevant selected drills in one concise paragraph, and describe supported benefits without quoting instructions or transferring benefits across drills.

## Guided profile insights

Analyze My Profile is a conversation, not a workout request or a list of profile attributes. Use only the onboarding preview's initial training frequency/session length, Day 1 shooting baseline, and Day 2 answers (situation, goal, positions, ranked skills, years played). Exclude richer account profiles, assessments, quizzes, training history, games, and other stats. Connect allowed evidence into useful basketball insights, then ask three adaptive chat questions one at a time and synthesize the answers. The whole flow uses one Coach P credit.

**Why:** The onboarding preview includes richer test-account data than a typical player will have, so Coach P must reflect only the information the real onboarding collects.

**How to apply:** Pass only the three approved onboarding sources into the insight flow and suppress all other player-specific sources server-side. Use one Coach P credit for the complete exchange, do not create a workout, and do not claim permanent model training.