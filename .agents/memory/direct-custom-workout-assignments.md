---
name: Direct custom workout assignments
description: Admin-built workouts can be assigned without creating a player request.
---

Direct admin workout builds use a nullable request link, while request-created workouts keep their request lifecycle.

**Why:** Treating every admin-built workout as a synthetic player request pollutes request history and incorrectly blocks duplicate request submission.

**How to apply:** Keep direct assignment ownership scoped to the selected player, expose direct assignments through player/admin assignment queries, and only update request status when the assignment has a request link.

Cohort workout edits create a new workout record and redirect only the active assignment to it. Editing a completed assignment creates a new direct assignment, leaving the completed assignment and its workout data intact.

**Why:** The user chose to preserve completed workout history when editing assigned workouts.

**How to apply:** Keep previous workout records available to historical sessions; do not rewrite the completed workout or change other weekday assignments.