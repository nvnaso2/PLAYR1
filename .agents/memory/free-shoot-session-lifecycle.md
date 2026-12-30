---
name: Free Shoot session lifecycle
description: How Free Shoot drafts move between active practice, pause, and training history.
---

Free Shoot's Save and exit action stores an unfinished session in the shared paused-workout dock. The session should not create Training History records until the player resumes and explicitly saves it.

**Why:** Players asked for Free Shoot to behave like other active workouts and remain resumable; the user confirmed this paused-until-final-save behavior.

**How to apply:** Keep Free Shoot draft restoration in the shared workout draft and dock lifecycle. Write training-log records only on the final Save session action.
