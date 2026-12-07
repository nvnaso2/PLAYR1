---
name: Coach P starter flows
description: Product requirements for Coach P's starter prompts, daily question, and end-to-end behavior
---

Coach P's five starter prompts are: Build my next workout, Add 5ppg to my next game, Help Me Get More Playing Time, Review my last training session, and Prepare for my next game. Show two side by side at once: keep Build my next workout as the orange card and change the white card daily among the other four prompts. Coach P and Hub use one shared bank of 30 general basketball questions, independent of player profile; Coach P advances one question per tab opening using a session-scoped visit counter, while Hub rotates daily. Neither question surface makes an AI call. The normal workout builder uses its preference intake and only server-owned Drill Library items. The first-run welcome chat is separate: start with a grounded profile snapshot from setup, profile/assessment, training, and all saved lead-magnet results as self-reported context, then immediately generate a catalog-backed 30-minute solo starter workout using focus-relevant evidence. State missing-duration/setting defaults honestly, keep the preview available while chat continues, and require explicit saving before training. Session review covers the latest session or a player-requested session or timeframe. Game preparation uses available player and game context without inventing schedule details. Coach P must not proactively suggest a workout; workout-building should follow an explicit player request or the Build prompt.

**Why:** The user specified the five visible actions, the daily two-at-a-time prompt change with one orange and one white card, a shared 30-question bank with different rotation schedules, and workout building only by explicit request.

**How to apply:** Keep the regular preference-based builder distinct from the welcome-specific snapshot-and-workout flow. Give the welcome snapshot all saved lead-magnet attempts, but limit drill choices to evidence relevant to the workout focus. Keep the workout chat open after generation and preserve catalog validation and explicit save/start behavior. Keep the Coach P page visit question and Hub daily question on the same general bank; do not query player setup to choose either one. Keep the composer center black with a darker PLAYR1-orange glass edge. Make the orange workout prompt visibly orange, and match the empty white Coach P send button to the Hub's glass send-button treatment. Use the up-arrow symbol for send buttons in both places.

When iterating on starter prompts, change only the prompt the user is currently discussing; preserve the other prompt flows and the Coach P page layout unless asked otherwise.

**Why:** The user asked to work through Coach P prompts one at a time after the broader page refresh was reverted.

**How to apply:** Scope each follow-up to its named prompt and avoid redesigning the wider chat interface.

Coach P workout responses must translate each named drill’s own cataloged action into a useful player benefit. Keep the benefit attached to its title; do not merely quote the description or assign a generic benefit from another selected drill.

**Why:** Generic skill-based explanations mixed actions across neighboring drill names, while verbatim catalog quotes felt boring and did not explain the player's benefit.

**How to apply:** Use the selected drill’s title and description as evidence, infer only the training outcome supported by its mechanics, and connect that outcome to the player's focus or role.

## Guided profile insights

Analyze My Profile is a conversation, not a workout request or a list of profile attributes. Use only the onboarding preview's initial training frequency/session length, Day 1 shooting baseline, and Day 2 answers (situation, goal, positions, ranked skills, years played). Exclude richer account profiles, assessments, quizzes, training history, games, and other stats. Connect allowed evidence into useful basketball insights, then ask three adaptive chat questions one at a time and synthesize the answers. The whole flow uses one Coach P credit.

**Why:** The onboarding preview includes richer test-account data than a typical player will have, so Coach P must reflect only the information the real onboarding collects.

**How to apply:** Pass only the three approved onboarding sources into the insight flow and suppress all other player-specific sources server-side. Use one Coach P credit for the complete exchange, do not create a workout, and do not claim permanent model training.