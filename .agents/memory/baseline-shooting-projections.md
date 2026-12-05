---
name: Baseline shooting projections
description: Product rule for Day 1 baseline-based shooting forecasts.
---

After a player logs a baseline, the Day 1 chart should start from their measured percentage for each shot type, project gradually diminishing gains over the next year, and scale progress by their stated training frequency. Players with more room below their category ceiling should see more potential improvement; higher starting percentages should have smaller projections. The user considers about 82% to 85% over a year a reasonable 3PT outcome at a few sessions per week, wants daily training from a low baseline to show generous improvement (roughly 60–70% FT), and considers projections above 95% unrealistic for 3PT and mid-range while FT may reach 99%.

The current shooting status should be visually prominent and distinct from a translucent, fluctuating forecast range. Zoom the chart to 5% boundaries around the player’s range, using 5% tick marks when the chart is zoomed in. Avoid presenting trivial 1% annual improvement as a precise outcome.

On the Hub, keep the shooting title and baseline action above a borderless, full-width graph, with the baseline button aligned to the right. Use a data-driven zoom even before a baseline is recorded, framing the default projected series rather than a fixed 20–100% scale. Give the chart more vertical room, retain an edit control beside training frequency/session length, and put that summary below the graph. Follow it with three vertically stacked, wide shot-type buttons that retain each type's current percentage and annual range, grouped toward the left rather than spread across the row.

**Why:** The user requested forecasts that respond to both the player's baseline and planned training frequency rather than showing the same path for everyone, and explicitly rejected a trivial 1% annual projection.

**How to apply:** Recalculate the chart from makes divided by attempts and the player's weekly-equivalent training frequency. Clearly mark the current baseline, show future outcomes as an illustrative range with modest variation, keep plotted data inside the chart, and do not present the result as guaranteed. Preserve the agreed full-width hierarchy, right-align the baseline action, keep the default domain based on plotted data, and keep the editable session summary and left-grouped filter buttons below the graph.

## Dashboard baseline history

For the Dashboard's Road to Elite Shooting chart, do not invent a projection before the first saved baseline. Preserve each new baseline with its date. With one baseline, start the chart on the left and project forward; with multiple baselines within the last year, center the newest result, show up to six months of measured history on the left, and project up to six months on the right. The Dashboard's time-range control changes the chart window, and a Today marker helps distinguish elapsed forecast time from the future.

**Why:** the user wants the chart to follow actual retests over time, use only the latest year of information, and show both measured history and a future estimate.

**How to apply:** keep the newest measurement as the forecast origin, exclude observations older than one year, use the selected Dashboard period to choose the visible interval, and label measured points separately from projected values and uncertainty.

For the Dashboard's Today and Week selections, keep the global time filters unchanged for other stats, but give the shooting chart a wider context because baseline retests are sparse: 30 days of history plus a 7-day forecast for Today, and 90 days of history plus a 30-day forecast for Week.

**Why:** the user approved expanding the chart context rather than removing the two dashboard filters.

**How to apply:** keep the latest baseline as the forecast origin, widen only the shooting chart's left-side history window, and retain a short forward projection for each selection.

For Dashboard sample-data reviews, use a clearly labeled, temporary preview and keep saved player baseline history untouched. The no-baseline state should retain an illustrative graph treatment, not imply that placeholder paths are measured player data.

**Why:** the user chose preview-only sample data to inspect the updated graph without replacing their actual saved results.

**How to apply:** keep sample history local to the development UI, label it as unsaved, and provide a direct switch back to the player's saved results.
