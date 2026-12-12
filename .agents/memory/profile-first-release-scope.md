---
name: Profile and Hub scope
description: Profile leads with the player's sports card and concise career/trophy views, while shortcuts and Pro offers have clear destinations
---

Keep My Season, My PLAYR1 Project, and Game Day out of the Profile and Hub entry points while preserving their pages and routes.

The Profile and Profile Hub stats views keep season and game stats available within one Stats card. Career mode shows a Season Log where players can add or select seasons; selecting a season switches to Season mode and its Game Log. Add Game stays in that log. A Manage toggle reveals edit and delete controls and season status management; keep game edit/delete controls hidden otherwise. The Profile tab is the player’s main career view: lead with the existing sports trading card, then Career Stats and a single Trophy Room button. The button opens a dedicated Trophy Room with custom trophy-style awards, automatically calculated game/season highs, player-entered default streak records, and player-created custom records. Keep challenges outside the Trophy Room and place Player Development after the button. Preserve career/profile records; `/career` redirects to Profile Hub.

For Career Stats, use a Career/Season switcher, defaulting to Career. In Career mode, keep an empty fixed-width slot to the left of the switcher; show the season selector in that slot only in Season mode. Keep Averages/Totals in the same top toolbar row.

**Why:** the user clarified that season and game logs, their add actions, and their management controls belong together inside the stats card and switch with Career/Season. A separate bottom management panel does not match this design.

**How to apply:** render the Season Log in Career mode and the selected season’s Game Log in Season mode inside the same stats card on both Profile and Profile Hub. Keep Career as the default, put the season selector in its fixed toolbar slot only in Season mode, and keep Averages/Totals in the same top toolbar row. Do not delete stored seasons or games.

On the Profile tab, keep Share and the compact gold-glow Trophy Room button together above Career Stats in every state; do not show a separate Trophy Room section below Stats or a Challenges in Progress section. Keep the Season Log toggle state when players leave and return to Profile. Keep the orange “Your Milestones” eyebrow without a feature banner. Group saved personal records, custom records, and player-entered bests in one gold-accented Personal Records area with prominent scores; keep calculated Game & Season Bests separate and orange. Let Stats use the available Profile width, keep Averages and Totals in the top controls on one row, and make the Career-mode Season Log collapsible.

**Why:** the user wants the Profile tab to keep one consistent Share/Trophy Room action pair through navigation and loading states, without a duplicate lower section or in-progress challenge panel. The Season Log's visibility choice should survive leaving and returning. Saved personal records should scan as one medal-themed collection, calculated highs should remain distinct in orange, and changing Career/Season must not displace Averages/Totals.

**How to apply:** render the Share/Trophy Room pair independently of card loading or profile setup, place it above Career Stats, and remove duplicate Trophy Room blocks below Stats and the Challenges in Progress block. Persist the Season Log's expanded/collapsed preference so it is restored after navigation. Preserve the existing record queries, forms, and CRUD behavior. Use orange for calculated game/season highs and gold for personal records. Keep Averages/Totals with the top Stats controls on one row, size and constrain the selected-season label/selector to prevent movement, and preserve the Season Log's management actions while adding its show/hide control.

Keep the player's trading card on the page background without a separate frame or instruction line. Keep the Hub's Complete Your Profile action in its black area, with a white border, a Start Training-style icon, and a concise orange Complete Profile CTA matching the glowing PLAYR1 Pro button; omit supporting copy.

**Why:** the user wants the Hub profile action to use the bright, glowing orange PLAYR1 Pro button treatment and match the Start Training icon styling, with a white outline around the black action area.

**How to apply:** preserve the profile-edit destination and black action area, use the same compact black/orange icon treatment as Start Training, and use the established orange gradient pill treatment for the Complete Profile CTA.

Use an onboarding-style, numbered seven-page editor for Profile edits, with compact controls, page title/count, a page-jump menu, and small Back/Continue buttons. Keep each page short enough for mobile without scrolling. Cover player identity, development, skill ratings, training, team/location, physical/academic details, and About. On the About page, let players choose up to three career stats for the player card. Remove the public-links page and retire the older full public-profile view; keep the current card-only public view and its sharing route. Derive the card name from the player's first and last name; do not offer a profile-photo control, separate display name, editable URL, guardian email, or PLAYR1 Moment field. Remove the old visibility, community, and season pages from this wizard, but preserve stored values, including legacy social/highlight data. Keep account credentials and notifications in Settings, and historical shooting baselines in Progress. Omit Basketball Pathway from the editor without clearing stored values or requiring it to complete the profile. Keep school under Academics and synchronize it to both career and player-profile records.

**Why:** The user narrowed the editor to seven concise, non-scrolling pages, removed the unused public-links page and legacy full profile view, and chose the card's three career highlights as the useful replacement. Hidden settings and existing profile data must remain intact, and incomplete birth details must not silently change a player's parental protections.

**How to apply:** Keep Career edit shortcuts pointed to the shared wizard and avoid restoring a duplicate inline editor. Persist up to three selected player-card career stats in the existing card-stat field. Preserve hidden visibility/card settings, legacy social/highlight values, and omitted guardian-email or PLAYR1 Moment data when saving. Keep the card-only public route and its existing sharing permissions; do not restore the legacy full public profile. Generate the card identity from the account's first and last name. Preserve any stored Basketball Pathway value without displaying it or using it as a completion prerequisite. Derive minor status from known birth month/year; when birth year is missing, preserve the existing minor status rather than assuming the player is an adult.

Keep the four compact, icon-led shortcuts on Hub: 3 Point Challenge, Journal, Talk Through Your Game, and Game Insights. Do not also show the Challenge or Talk Through Your Game as separate Hub cards. Keep Game Insights linked to the four-tool library and avoid "diagnostic" in its tile and library copy.

Place the orange, oval PLAYR1 Pro button beside Edit Profile. It opens the shared offer dialog; locked Pro actions elsewhere in the app should open that same dialog. Keep Free-vs-Pro details, subscription management, the session-price comparison, and monthly/annual prices inside this compact black-and-orange popup, not a standalone subscription page or inline Profile content. Direct `/subscription` links and checkout returns should open the same popup over Profile.

**Why:** The user explicitly prefers the existing small popup and black aesthetic; expanding pricing into a full-page presentation was unwanted.

**How to apply:** Reuse the shared Pro offer dialog for pricing and subscription actions. Route direct `/subscription` and checkout-return visits through Profile Hub so the dialog opens over the existing app view; do not build a large pricing page. Preserve the card's flip/photo-upload behavior, career/profile data, public-profile routes, and existing award/record data. Keep season/game logs integrated in the Stats card with a Manage toggle for editing and deletion. Keep the player editor behind Edit Profile and route Career edit shortcuts into it. Continue treating the users record as the authoritative subscription source, with Pro Infinity excluded from Stripe portal actions.

Keep the established Profile header title “My Profile” and group Edit Profile, PLAYR1 Pro, and Settings in that header; do not move the actions below the card. Include ZIP/postal code in the multi-page Location editor and preserve it when saving.

**Why:** The user wants the full set of profile and onboarding information in one editor, including the location value captured during setup.

**How to apply:** Preserve the Profile header grouping and Settings route, and keep the ZIP/postal field connected to the saved user profile.

The Profile and Profile Hub Share action shares only the player's card front and back, not the full profile or a generic set of sharing choices. Include the interactive card link only when the profile is already public and card sharing is enabled; never change visibility to make sharing work. If file sharing is unavailable, download both card images.

**Why:** The user wants recipients to be able to view and flip the real card when the existing public settings allow it, while still sharing card images to Stories and messaging apps.

**How to apply:** Use the native share sheet for both card faces. Keep the public interactive card route card-only and pass it only data permitted by current profile visibility settings. Do not publish private cards or claim a canceled/failed share was sent.

On mobile, center the whole Edit Profile/PLAYR1 Pro, player-card, and Career Stats/Trophy Room group vertically in the app content area. Keep the current card and button scale moderate; shift the group as a unit rather than enlarging every control to fill space. Treat `/profile-hub` as the canonical Profile page and keep `/profile` as an alias, not a second layout.

**Why:** The user wants the Profile content centered in the available mobile area, not pushed upward by a large bottom gap or made oversized by stretching individual controls. Separate `/profile` and `/profile-hub` layouts caused the screen to change when returning from Trophy Room.

**How to apply:** Size Profile relative to the app shell's remaining content area, not the full device viewport minus an assumed nav height. Center the button/card/button stack as one fixed-size group, and reset the shared app scroller to the top when Profile mounts so navigation history cannot offset it. Route legacy `/profile` and Trophy Room returns to `/profile-hub`. Avoid transform scaling that causes overlap unless the wrapper reserves the transformed dimensions.