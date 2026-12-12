import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_TROPHY_RECORD_KEYS,
  TROPHY_RECORD_CATALOG,
} from "../shared/trophy-room-records";

test("Trophy Room starts with the three requested records", () => {
  const defaultRecords = DEFAULT_TROPHY_RECORD_KEYS.map((key) =>
    TROPHY_RECORD_CATALOG.find((record) => record.key === key),
  );

  assert.deepEqual(defaultRecords.map((record) => record?.title), [
    "Most Points in a Game",
    "Most 3s in a Game",
    "Best FG% in a Season",
  ]);
});

test("Trophy Room offers unique game and season options for tracked stats", () => {
  const keys = TROPHY_RECORD_CATALOG.map((record) => record.key);
  assert.equal(new Set(keys).size, keys.length);

  for (const key of [
    "points",
    "rebounds",
    "offensive_rebounds",
    "defensive_rebounds",
    "assists",
    "steals",
    "blocks",
    "turnovers",
    "fouls",
    "minutes",
    "fg_made",
    "fg_attempts",
    "threes_made",
    "three_attempts",
    "free_throws_made",
    "free_throw_attempts",
    "team_score",
    "opponent_score",
  ]) {
    assert.ok(TROPHY_RECORD_CATALOG.some((record) => record.key === `game.${key}`));
    assert.ok(TROPHY_RECORD_CATALOG.some((record) => record.key === `season.total.${key}`));
  }

  assert.ok(TROPHY_RECORD_CATALOG.some((record) => record.title === "Most Games Played in a Season"));
  assert.ok(TROPHY_RECORD_CATALOG.some((record) => record.title === "Best 3PT% in a Game"));
  assert.ok(TROPHY_RECORD_CATALOG.some((record) => record.title === "Best FT% in a Season"));
});
