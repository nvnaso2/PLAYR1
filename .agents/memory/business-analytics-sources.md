---
name: Business analytics sources
description: Source boundaries and honest fallback behavior for financial analytics
---

Business analytics should keep billing truth, product state, and operating-cost telemetry separate: Stripe sync is the source for paid invoices, prices, subscription history, and processing estimates; the application users table is the source for the current free/paid/Infinity access mix; Coach P request records are the source for tracked AI cost estimates. Replit hosting, object storage, and database billing must be labeled unavailable unless a real usage or billing source is connected.

The Admin Analytics screen currently displays locally generated one-year values, including lead-magnet responses. Do not show visible labels such as “sample,” “estimate,” or “Year 1” on that screen. Keep these values client-side and never persist them as actual business data.

**Why:** The user wants a populated analytics presentation without visible sample-data labels, while synthetic values must remain separate from real business records.

**How to apply:** Preserve the current client-side presentation dataset and omit provenance badges or explanatory sample copy. If the app switches back to live reporting, keep synthetic values out of backend records and distinguish data sources in implementation, not in this screen’s visible labels.