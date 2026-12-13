---
name: Personal challenge focus
description: The requested player challenge categories, metrics, record behavior, and placement of the 3 Point Challenge.
---

The player Challenges page is centered on personal challenges. The categories are Shooting, Finishing, and Ball Handling; the metrics are Makes, Dribbles, Shots, and Time. Keep support for multiple active challenges, with one featured as the main progress tracker. Show Personal Records and Past Challenges as separate tabs, defaulting to Personal Records. The default records are Most Shots Made in a Month, Most 3-Pointers Made in a Row, and Most Free Throws Made in a Row; players can set their current best for each and create custom records. In this tab, show those defaults and user-created custom records, not the automatically generated game, season, training, or challenge records; hide those rows without deleting their stored data. When completed history is empty, development may show clearly labeled sample entries, but never persist or show those samples in production. Completing a personal challenge also earns a personal record. Keep the 3 Point Challenge out of the player Challenges page and under Admin > Active Builds.

**Why:** The user wants personal challenges to be the primary path for earning records, a separate history for completed challenges, a focused personal-record list that does not remove generated history, and a way to preview empty history without fake saved data. The 3 Point Challenge is parked outside the player-focused page.

**How to apply:** Keep the category and metric choices consistent anywhere players create challenges. Ensure challenge completion produces a saved record and refreshes the challenge and record views.
