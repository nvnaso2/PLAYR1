import assert from "node:assert/strict";
import test from "node:test";
import { confidenceRealityResults } from "../client/src/lib/confidence-reality-check";
import { footworkResults } from "../client/src/lib/footwork-open-shots-diagnostic";
import { gameSpeedDrillBank, gameSpeedOutcomeDrills } from "../client/src/lib/game-speed-shooting-diagnostic";
import { dedupeRecommendedDrills, getRecommendedDrillId, findRecommendedDrill } from "../client/src/lib/lead-magnet-drill-matching";
import { shootingMechanicsResults } from "../client/src/lib/shooting-mechanics-diagnostic";
import { DRILL_TAG_CATALOG_IDS } from "../shared/drill-tag-catalog";

const recommendedTitles = [
  ...Object.values(confidenceRealityResults).flatMap((result) => result.drills?.map((drill) => drill.title) ?? []),
  ...Object.values(footworkResults).flatMap((result) => result.drills),
  ...Object.values(gameSpeedDrillBank).flatMap((questions) => Object.values(questions).map((drill) => drill.title)),
  ...Object.values(gameSpeedOutcomeDrills).flatMap((drills) => drills.map((drill) => drill.title)),
  ...Object.values(shootingMechanicsResults).flatMap((result) => result.drills),
];

test("every Game Insights recommendation maps to a curated library drill", () => {
  assert.equal(recommendedTitles.length, 79);
  for (const title of recommendedTitles) {
    const drillId = getRecommendedDrillId(title);
    assert.ok(drillId, `Missing library match for "${title}"`);
    assert.ok(DRILL_TAG_CATALOG_IDS.has(drillId), `Target for "${title}" is not in the curated library`);
    const match = findRecommendedDrill(title, [{ id: drillId, title: "Library drill" }]);
    assert.equal(match?.id, drillId, `Could not resolve "${title}" to its library card`);
  }
});

test("duplicate aliases for one recommended drill render only once", () => {
  const guideHandRecommendations = dedupeRecommendedDrills([
    { title: "Gentle Guide Hand" },
    { title: "Guide Hand Leaves Early" },
  ]);
  assert.deepEqual(guideHandRecommendations, [{ title: "Gentle Guide Hand" }]);
  assert.equal(
    new Set(shootingMechanicsResults["guide-hand"].drills.map(getRecommendedDrillId)).size,
    shootingMechanicsResults["guide-hand"].drills.length,
  );
});

test("shooting mechanics outcomes use the requested canonical drills", () => {
  assert.deepEqual(shootingMechanicsResults["stay-on-line"].drills, [
    "1 Dribble Step Forwards",
    "Spins",
    "Turnarounds",
  ]);
  assert.ok(shootingMechanicsResults["floor-springboard"].drills.includes("Form Shots Balance & Floor"));
  assert.ok(shootingMechanicsResults["snap-wrist"].drills.includes("1 Hand Form Shots"));
  assert.ok(!shootingMechanicsResults["snap-wrist"].drills.some((title) => title.includes("Start From Logo")));
  assert.ok(shootingMechanicsResults["slow-smooth"].drills.includes("1 Dribble Step Forwards"));
});

test("recommendations never fall back to stale title-only records", () => {
  const targetId = getRecommendedDrillId("Side Step");
  assert.ok(targetId);
  assert.equal(findRecommendedDrill("Side Step", [{ id: "legacy-side-step", title: "Side Step" }]), undefined);
  assert.equal(getRecommendedDrillId("Unmapped drill title"), undefined);
});
