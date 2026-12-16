---
name: PLAYR1 visual direction
description: User-approved inspiration for future PLAYR1 interface refinements.
---

Use the supplied clean mobile-app references as visual inspiration: clear hierarchy, generous but efficient spacing, simple controls, confident typography, and restrained decoration. Keep the PLAYR1 identity and choose color treatment per screen rather than copying any reference app wholesale.

For Settings and account controls, use the current transparent black glass treatment with white content and the established orange as an accent. The Profile and Profile Hub PLAYR1 Pro entry buttons use the supplied bright orange gradient pill treatment, with a dark crown and label and a soft orange glow; keep the shared upgrade dialog itself black glass.

For Trophy Room, use black-and-white translucent glass surfaces, the established darker orange as a restrained accent, and flat compact lists instead of nested bubble cards. Coordinate record-medal colors with the existing trophy finishes.

For the Training Log's four main action tiles only, keep the previous treatment: orange gradient for Start Workout, dark neutral cards with orange accents for Drill Library, Courses, and Free Shoot. The newer History, plus-menu, and saved-workout-card styling is acceptable.

For the Admin Hub, use the Analytics page's compact metric styling and keep recent signups as a flat list that scrolls in place so the phone view remains one screen. The live map should have no enclosing card or bubble; make it a bold globe with bright land, orange activity markers, a neutral charcoal ocean, a subtle mesh, and soft edge blending. Let the globe rotate slowly and allow direct pointer dragging; do not cover it with an empty-activity overlay. Clicking a country opens a compact, uniform black-and-white glass popup with its flag and first-open download totals; keep only titles, with no orange glow, tinted header, or explanatory copy. The U.S. popup also lists all 50 states.

For Admin Training Analytics, reuse the Analytics dashboard's exact compact metric-card, range-tab, chart-frame, and orange chart-carousel presentation rather than creating a similar-but-different variant.

For the app-header Feedback shortcut, use a white hover/focus glow rather than orange and a distinct icon in Admin mode.

**Why:** The user specified these treatments for these exact surfaces: only the four main Training Log tiles return to their previous styling, Settings and account controls use black glass, the Profile/Profile Hub Pro entry buttons match the supplied orange-gradient reference while the offer dialog stays black glass, Trophy Room uses compact glass surfaces, and the Admin Hub should match Analytics while keeping a spinning, draggable globe prominent without a surrounding bubble. Country details belong in a popup rather than expanding the page below the map; its treatment should stay black-and-white glass with concise titles and no orange glow. The user also explicitly asked for Training Analytics to look exactly like the existing Analytics dashboard, not merely use its general visual direction, and specified white feedback-button glow with different player/admin icons. An empty-activity overlay should not obstruct the globe.

**How to apply:** Change the four main action tiles independently from History, the plus menu, and saved-workout cards. Preserve the newer styling of those other elements unless the user asks otherwise. Use glass treatment for Settings, account controls, and Trophy Room. For the Admin Hub, make the globe itself the visual focal point instead of putting it inside a glass card; use bright land, orange live markers, charcoal rather than blue ocean, subtle motion, direct dragging, and a soft fade into the page. Do not show a no-activity overlay. Open country details in a black-and-white glass modal with the flag and concise titles only; include all 50 states when the U.S. is selected. Report first authenticated `app_open` as the download proxy, not as a confirmed store install. Use the orange-gradient pill only for the Profile/Profile Hub Pro entry buttons, not the shared offer dialog.
