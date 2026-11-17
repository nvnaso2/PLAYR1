---
name: Drill data publishing
description: Keep development drill edits and the production iOS catalog in sync safely.
---

The user expects drill edits made in the Replit app to appear in the live app automatically when the app is updated, without exporting or uploading files.

**Why:** The Xcode app uses the published production API, and keeping its drill stages and diagrams aligned with Replit is part of the expected release workflow.

**How to apply:** Replit's native development-data overwrite replaces the entire production database, not only drills; do not use it for a drill-only request without explicit consent. Publishing code alone does not copy rows, and the user rejects manual export/import. Do not treat `cap sync ios` as a database transfer; it copies app assets and code only.

Never bulk-copy live drill fields over development drill records without protecting newer Replit edits first. In particular, production may have older or blank diagram data, so a live-to-dev refresh can erase diagrams drawn in Replit even when the live catalog has matching drill titles.

**Why:** Development is where the user continues drill tagging, and production may lag behind recent diagram work.

**How to apply:** Before any production-to-development drill sync, compare per-drill diagram and stage state and use a non-destructive merge that never replaces populated development diagrams with blank or older live values.
