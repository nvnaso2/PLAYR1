---
name: Daily custom workout duration
description: Player-facing rule for the Hub's personalized daily custom workout length.
---

The Hub's daily custom workout must follow the player's preferred session length saved in their profile. If the preference is missing, default to 30 minutes. If the saved value is less than 30 minutes, use 30 minutes as the minimum; preserve saved preferences of 30 minutes or longer.

**Why:** The user said the custom workout should use the player's preferred workout length from their profile and should never be shorter than 30 minutes.

**How to apply:** Enforce the minimum when selecting the Hub workout duration, not only when displaying its card. Keep the profile's saved preference as the input so longer preferences remain personalized.
