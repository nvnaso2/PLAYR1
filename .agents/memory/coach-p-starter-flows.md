---
name: Coach P starter flows
description: Product requirements for Coach P's starter prompts, daily question, and end-to-end behavior
---

Coach P's five starter prompts are: Build my next workout, Add 5ppg to my next game, Get me more playing time, Review my last training session, and Prepare for my next game. Show two side by side at once: keep Build my next workout as the orange card and change the white card daily among the other four prompts. The empty-chat question sits below the Coach P icon and reuses the Hub's deterministic daily prompt: choose a five-question bank from the player's onboarding "improve most" skill, then select by the player's local date; use a general five-question bank if the skill is missing or unsupported. Both rotations are date-based and make no AI call. The normal workout builder uses its preference intake and only server-owned Drill Library items. The first-run welcome chat is separate: start with a grounded profile snapshot from setup, profile/assessment, training, and all saved lead-magnet results as self-reported context, then immediately generate a catalog-backed 30-minute solo starter workout using focus-relevant evidence. State missing-duration/setting defaults honestly, keep the preview available while chat continues, and require explicit saving before training. Session review covers the latest session or a player-requested session or timeframe. Game preparation uses available player and game context without inventing schedule details.

**Why:** The user specified the five visible actions, the daily two-at-a-time prompt change with one orange and one white card, and a real profile-based daily question consistent with the Hub. Both rotations should be predictable without relying on AI.

**How to apply:** Keep the regular preference-based builder distinct from the welcome-specific snapshot-and-workout flow. Give the welcome snapshot all saved lead-magnet attempts, but limit drill choices to evidence relevant to the workout focus. Keep the workout chat open after generation and preserve catalog validation and explicit save/start behavior. Use the same local date key for the two daily rotations, but keep their content-selection rules separate. Keep the composer center black with a darker PLAYR1-orange glass edge, and do not dim the empty white send button.

## Guided profile insights

Analyze My Profile is a conversation, not a workout request or a list of profile attributes. Use only the onboarding preview's initial training frequency/session length, Day 1 shooting baseline, and Day 2 answers (situation, goal, positions, ranked skills, years played). Exclude richer account profiles, assessments, quizzes, training history, games, and other stats. Connect allowed evidence into useful basketball insights, then ask three adaptive chat questions one at a time and synthesize the answers. The whole flow uses one Coach P credit.

**Why:** The onboarding preview includes richer test-account data than a typical player will have, so Coach P must reflect only the information the real onboarding collects.

**How to apply:** Pass only the three approved onboarding sources into the insight flow and suppress all other player-specific sources server-side. Use one Coach P credit for the complete exchange, do not create a workout, and do not claim permanent model training.