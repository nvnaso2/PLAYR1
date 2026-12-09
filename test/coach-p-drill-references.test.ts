import assert from "node:assert/strict";
import test from "node:test";
import { findCoachPDrillMentions, findCoachPDrillTitleLine } from "../client/src/lib/coach-p-drill-references";

const drills = [
  { id: "pull-up", title: "2 Dribble Pull Ups" },
  { id: "ball-screen", title: "Ball Screen Drill #1" },
  { id: "base-screen", title: "Ball Screen Drill" },
  { id: "catch-shoot", title: "2 Foot Catch & Shoot 3's" },
] as any;

test("matches a standalone bold drill title to a catalog entry", () => {
  assert.equal(findCoachPDrillTitleLine("**2 Dribble Pull Ups**", drills)?.id, "pull-up");
  assert.equal(findCoachPDrillTitleLine("Ball Screen Drill", drills)?.id, "base-screen");
  assert.equal(findCoachPDrillTitleLine("- Bold drill title: 2 Foot Catch & Shoot 3's", drills)?.id, "catch-shoot");
});

test("finds exact catalog mentions, preserving order and preferring longer overlapping titles", () => {
  const found = findCoachPDrillMentions(
    "Use Ball Screen Drill #1. Then return to 2 Dribble Pull Ups and repeat.",
    drills,
  );

  assert.deepEqual(found.map((drill) => drill.id), ["ball-screen", "pull-up"]);
});

test("does not match drill-title fragments inside unrelated words", () => {
  const found = findCoachPDrillMentions("The set has 12 Dribble Pull Ups listed.", drills);
  assert.deepEqual(found, []);
});
