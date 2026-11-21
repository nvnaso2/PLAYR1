import assert from "node:assert/strict";
import test from "node:test";
import { confidenceRealityResults } from "../client/src/lib/confidence-reality-check";
import { footworkResults } from "../client/src/lib/footwork-open-shots-diagnostic";
import { gameSpeedDrillBank } from "../client/src/lib/game-speed-shooting-diagnostic";
import { getRecommendedDrillId, findRecommendedDrill } from "../client/src/lib/lead-magnet-drill-matching";
import { shootingMechanicsResults } from "../client/src/lib/shooting-mechanics-diagnostic";
import { DRILL_TAG_CATALOG_IDS } from "../shared/drill-tag-catalog";

const recommendedTitles = [
  ...Object.values(confidenceRealityResults).flatMap((result) => result.drills?.map((drill) => drill.title) ?? []),
  ...Object.values(footworkResults).flatMap((result) => result.drills),
  ...Object.values(gameSpeedDrillBank).flatMap((questions) => Object.values(questions).map((drill) => drill.title)),
  ...Object.values(shootingMechanicsResults).flatMap((result) => result.drills),
];

test("every Game Insights recommendation maps to a curated library drill", () => {
  assert.equal(recommendedTitles.length, 58);
  for (const title of recommendedTitles) {
    const drillId = getRecommendedDrillId(title);
    assert.ok(drillId, `Missing library match for "${title}"`);
    assert.ok(DRILL_TAG_CATALOG_IDS.has(drillId), `Target for "${title}" is not in the curated library`);
    const match = findRecommendedDrill(title, [{ id: drillId, title: "Library drill" }]);
    assert.equal(match?.id, drillId, `Could not resolve "${title}" to its library card`);
  }
});

test("recommendations never fall back to stale title-only records", () => {
  const targetId = getRecommendedDrillId("Side Step");
  assert.ok(targetId);
  assert.equal(findRecommendedDrill("Side Step", [{ id: "legacy-side-step", title: "Side Step" }]), undefined);
  assert.equal(getRecommendedDrillId("Unmapped drill title"), undefined);
});
