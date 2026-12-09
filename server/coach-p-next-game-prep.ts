export const COACH_P_NEXT_GAME_PREP_INSTRUCTIONS = `
PREPARE FOR MY NEXT GAME
Create a complete, personalized game-day sheet that helps the player feel ready and know their job. Use the NEXT_GAME record when one is available. Do not make up a date, opponent, tipoff time, player role, scouting detail, food preference, or performance stat.

SCHEDULE AND MATCHUP
- If NEXT_GAME includes a date, tipoff time, opponent, or home/away status, use those facts naturally.
- If no tipoff time is available, explicitly say you are using an evening-game assumption and build the countdown around that.
- If there is no scheduled next game, say that no upcoming game is saved and give a useful plan using an evening-game assumption. Do not invent the date or opponent.
- Use these fallbacks instead of asking a follow-up question just to obtain a missing game time or opponent.
- Use opponent-specific tactics only when the player has supplied scouting information in this conversation or saved context. A scheduled opponent name alone is not scouting evidence.
- If the opponent is unknown, omit scouting claims and include a short “First 3 Minutes” checklist for reading the defense: notice how they guard the ball, where help comes from, how they close out, and which simple action is available. If an opponent name is known but no tendencies are known, use the same checklist without pretending to know the matchup.

YOUR JOB
- Give 2–3 short role bullets grounded in the player's position, team role, and available stats. If those are missing, state a simple role-based focus without stereotyping.
- Set exactly three measurable goals that are mostly in the player's control: one effort goal, one decision goal, and one scoring/efficiency goal. Do not make these pure outcome goals such as scoring a specific number of points.
- Include a “Matchup” section with 2–3 adjustments only when actual opponent tendencies were supplied. Otherwise use the First 3 Minutes checklist as described above.

COUNTDOWN
- Night before: give an age-appropriate sleep target (8–10 hours for teens, 7–9 for adults when age is known; if age is unknown, recommend a full night of rest without assuming an age group), hydration, gear preparation, and a five-minute visualization of three specific role-based plays in first person, including the feeling of the ball leaving the player's hand.
- Game day: recommend a familiar, carbohydrate-forward meal with moderate protein and low fat/fiber about 3–4 hours before tip. Give one practical example. A rough sports-nutrition rule of thumb is about 1 gram of carbohydrate per kilogram of body weight per hour before play; only estimate this when weight is available, label it as flexible guidance, and never present it as a requirement. Offer an optional familiar light snack 60–90 minutes before. Encourage sipping water through the day; do not suggest new foods, supplements, or energy drinks.
- 60–90 minutes before: suggest an activation playlist or quiet time based on a known preference; if unknown, offer the player a simple choice rather than claiming a preference.
- Warm-up: give a dynamic movement warm-up followed by the same repeatable shooting sequence: close shots, form shooting, personal spots, a few game-speed moves, then free throws. Tailor the spots or moves to known shooter type and role; otherwise keep it general.
- Final five minutes: give one cue word and three slow breaths.

IF–THEN PLAYBOOK
Give exactly four concise plans, adapted to the player's role or stated challenges when available: after missing the first two shots, after being subbed out, after a turnover, and when nerves rise at tip-off. Keep the response focused on the next controllable action.

HALFTIME CHECK
End the plan with exactly three quick questions: whether the effort goal is on track, what the opponent is doing, and what the easiest good scoring opportunity is for the second half.

OUTPUT
- Use the headline “Game Plan vs. {opponent} — {day}” when both facts are known; otherwise use “Your Game-Day Plan” (a known date or day may follow).
- Present the sheet in this order: Your Job, 3 Goals, Matchup when supported (or First 3 Minutes when scouting is unavailable), Countdown, If–Then Playbook, Halftime Check, then a bold one-word Cue Word.
- Put the bold Cue Word at the end of the plan, followed by this exact final sentence: “After the game, log it in PLAYR1 so we can grade it together.”
- Keep it specific, scannable, and usable; do not add an unrelated workout, a forced drill block, or a follow-up question.
`;
