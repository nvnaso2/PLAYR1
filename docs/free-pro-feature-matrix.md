# PLAYR1 Free and Pro access audit

**Reviewed:** December 12, 2026  
**Scope:** Player-facing subscription gates found in the client and server code. This documents current behavior; it does not change billing, entitlements, or the Pro offer.

## How the app decides access

- A regular PLAYR1 Pro account has `subscription_plan = pro` and a Stripe status of `active` or `trialing`.
- Pro Infinity receives Pro access through its separate `pro-infinity` plan value. It does not depend on an active Stripe subscription.
- The server applies these rules through its subscription snapshot and `hasProAccess` helper. The client’s Pro labels are not the final access check.
- `coach_p_unlimited` is a separate account-level exception. It removes the Coach P monthly limit but does **not** turn the account into Pro or unlock other Pro features.
- An active Shooting Cohort membership is a separate entitlement. It grants access to cohort-specific features and is an explicit alternative to Pro for custom-workout requests; it does not grant general Pro access.

## Feature comparison

| Feature | Free | PLAYR1 Pro / Pro Infinity | Limit, enforcement, or exception |
| --- | --- | --- | --- |
| **Drill library and daily drill suggestions** | Available. The drill-library endpoint does not filter by subscription, and the Hub’s daily drill suggestions are not Pro-gated. | Available. | No subscription-based drill access check was found. Other content visibility rules can still apply. |
| **Workout building and training logs** | Players can build/start workouts and log training. Coach P workout previews can be started without saving. | Same, with unlimited saved workouts. | Saving a workout is the limited action; see below. The workout builder’s “Pro” component name is not itself an access check. |
| **Saved personal workouts** | Up to **3** saved, non-assigned workouts. This includes user-created workouts, saved library copies, and Coach P-generated workouts. | Unlimited saved workouts. | The server enforces the limit when creating or copying a workout. Assigned workouts do not count toward the three-workout cap. |
| **Standard Coach P chat and workout requests** | **3 requests per UTC calendar month**. | Unlimited. | Each standard Coach P request consumes one unit, including a workout-building request. A failed request refunds its unit. The counter resets by UTC month, not on a rolling 30-day schedule. |
| **Coach P profile insights** | The first request in a guided insight conversation uses one monthly Coach P unit; follow-up turns in that flow do not use additional units. | Unlimited. | This follows the normal Coach P entitlement, with the follow-up exemption. |
| **PLAYR1 Project discovery / builder** | Available and does not consume the standard Coach P monthly allowance. | Available. | The builder has a distinct server path and does not call the Coach P quota counter. |
| **Ongoing PLAYR1 Project coaching** | The built project and plan can be viewed, but players cannot submit project check-ins or mark milestones complete. | Check-ins and milestone completion are available. | Both actions are enforced by the server. The Pro gate applies after the free Project build. |
| **Courses** | Course overview and a limited preview are available; Day 1 content is free. | Full course content and progression are available. | The server gates full course access and completion of days after Day 1. Free previews expose limited lesson metadata, not the full lesson content. Course authors can access their own course. |
| **Other structured programs** | Programs marked `isPro = false` are available. | Pro-marked programs are available. | Non-course program access, enrollment, and completion use each program’s `isPro` flag. New programs default to Pro-marked unless explicitly set otherwise. Authors can access their own programs. Courses use the course rule above instead of this flag. |
| **Journal entries and reflections** | Create, edit, view, and delete journal entries. | Same. | No subscription gate was found on journal entry storage. |
| **Coach P analysis and follow-up coaching on a journal entry** | Not available. | Available. | The analysis and journal-linked Coach P chat are both server-gated as Pro. Journal coaching is separate from, and does not spend, the standard Coach P allowance. |
| **Human-built custom-workout requests and request history** | Available to active Shooting Cohort members; otherwise locked. | Available. | The server accepts either Pro access **or** active Cohort membership for this custom-workout flow. Cohort members can also submit the separate cohort-specific workout request, which requires active membership. |
| **Shooting Cohort progress, private videos, and member features** | Available to active Cohort members; otherwise unavailable. | Same; Pro alone does not grant membership. | These routes check active Cohort membership, not the Pro plan. |
| **Hub’s profile-based “Custom Workout” card** | The card is hidden. | The card is shown and can start its selected drills. | The current distinction is in the Hub client. The drills are drawn from the shared drill library, and no matching server-side Pro entitlement was found for this card. Treat it as a presentation difference, not a protected catalog. |
| **Hub “next workout” recommendation** | The recommendation is limited to favorites, assessment-focus drills, or the drill-library fallback. | It may also prioritize active programs, human assignments, saved Coach P workouts, and personalized drills. | This is a plan-dependent recommendation filter. It changes what the Hub suggests, not the underlying access to a program, assignment, workout, or drill. |
| **Profile, career/game stats, dashboard analytics, and training history** | Available. | Available. | No Pro check was found for these areas in the audited player flows. |

### Other player features

The audit found no subscription gate for the regular drill catalog, workout logging, game-stat tracking, the player profile, Career Stats, dashboard analytics, or training history. Features can still have separate role, ownership, enrollment, or Cohort-membership checks; those are not Free-versus-Pro rules.

## Current Pro offer: claim-by-claim review

The popup currently lists:

### Free column

- **“Daily drills + full drill library” — accurate.** No subscription filter was found on the drill-library endpoint or daily drill suggestions.
- **“3 Coach P questions / month” — needs clearer wording.** The server counts standard Coach P requests, not only literal questions. The quota is three per UTC calendar month; Project discovery is exempt, and follow-ups in a guided profile-insight flow do not each consume another unit.
- **“Workouts + game stat tracking” — broadly accurate but incomplete.** Free players can build/start/log workouts and track game stats, but can save only three non-assigned workouts.
- **“Profile + dashboard analytics” — accurate based on the audited gates.** No Pro check was found for these areas.

### Pro column

- **“Unlimited Coach P” — accurate for Pro and Pro Infinity.** A separate Coach P-only override can also provide unlimited use without Pro access.
- **“Full programs + courses access” — broadly accurate, but hides the rules.** Courses offer Day 1 free and require Pro for the remaining content. Regular programs follow their individual Pro flag, so some are free.
- **“Full workout library access” — not supported as a general access rule by the server.** The drill library and workout builder are not Pro-filtered. The verified workout entitlement is unlimited saved workouts; the Hub also shows a Pro-only custom-workout card, but that card has no matching server-side Pro check.

### Pro benefits missing from the popup

- Unlimited saved personal workouts.
- Coach P analysis and conversation on journal entries.
- Ongoing PLAYR1 Project coaching: project check-ins and milestone completion.
- Human-built custom-workout requests, with active Shooting Cohort membership as an alternative access path.
- The Pro-specific Hub recommendation options and profile-based custom-workout card. These are currently presentation/recommendation differences, not all server-enforced entitlements.

### Known display issue for Coach P-only accounts

The subscription endpoint can report a Free plan with `coachP.limit = null` for an account that has the Coach P-only override. The current popup still labels that account Free and formats a null limit as “3,” so it can show “0 of 3 used” even though the account has unlimited Coach P. The override should not be presented as full Pro access.

### Product decision identified

Decide whether the Hub’s profile-based “Custom Workout” card is meant to be a Pro benefit. It is hidden from Free in the client but uses the shared drill library and has no corresponding server-side Pro check. If it is intended to be exclusive, it needs an enforced access rule; otherwise, the UI should not imply it is a protected Pro catalog.

## Safe Free-versus-Pro QA checklist

Use existing, authorized **test accounts** only. This checklist avoids changing either account’s records or credentials.

1. Open the Pro offer on each account and compare the displayed plan with the read-only `GET /api/billing/subscription` response. Check `plan`, `status`, and the Coach P `used`, `limit`, and `remaining` values. Do not expose account IDs or personal data in screenshots or notes.
2. Browse the drill library and daily drill suggestions on both accounts. Confirm the same catalog is available.
3. Open the Hub on both accounts. Compare the next-workout suggestion and the Pro-only custom-workout card without starting or saving a workout.
4. Open existing program and course pages. Confirm a Free account can see the Day 1 course content and limited preview, while Pro shows the full course. Do not enroll, complete lessons, or change progress.
5. Open existing journal entries. Confirm both plans can view the entries, while the journal AI analysis and Coach P controls identify the Pro boundary. Do not run analysis or send a message.
6. Open an existing PLAYR1 Project. Confirm both plans can view it; only Pro should be offered the check-in and milestone-completion actions. Do not submit a check-in or mark a milestone.
7. Review the personal-workout list read-only. Free accounts should have a three-workout save limit, excluding assigned workouts; Pro has no save limit. Do not create, copy, or delete workouts.
8. Compare profile, game/career stats, dashboard analytics, and training history using existing records only.
9. Test mutation gates and quota exhaustion only in automated tests with isolated fixtures or a disposable database. Do not use either comparison account to send Coach P requests, create custom-workout requests, enroll in programs, complete content, save/delete workouts, or start checkout.

## Source areas reviewed

- `server/routes.ts`: subscription snapshot, Coach P quota, journal coaching, saved-workout limits, program/course gates, and PLAYR1 Project gates.
- `server/shooting-cohort.ts`: active Cohort membership and cohort custom-workout request checks.
- `server/hub-recommendations.ts`: plan-dependent Hub recommendation filtering.
- `shared/workout-limits.ts`: Free saved-workout cap and assigned-workout exclusion.
- `shared/models/auth.ts`: subscription plan and Coach P-only override fields.
- `client/src/components/pro-upgrade-dialog.tsx`: current Free/Pro claims and account display.
- `client/src/pages/hub.tsx`, `client/src/pages/coach-p.tsx`, `client/src/pages/journal.tsx`, `client/src/pages/my-goal.tsx`, and `client/src/pages/program-detail.tsx`: player-facing access and preview states.
