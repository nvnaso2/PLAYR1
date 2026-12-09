import assert from "node:assert/strict";
import test from "node:test";
import {
  getCurrentStarterPrompts,
  getNextStarterPrompts,
  getNextStarterPromptPair,
  STARTER_PROMPTS,
  type VisibleStarterPrompt,
} from "../client/src/lib/coach-p-starter-prompts";

test("the first visit randomly chooses two unique prompts and assigns one of each theme", () => {
  const pairCounts = new Map<string, number>();
  const themesByPrompt = new Map<string, Set<string>>();

  for (let orangeIndex = 0; orangeIndex < STARTER_PROMPTS.length; orangeIndex += 1) {
    const whiteCandidates = STARTER_PROMPTS.filter((_, index) => index !== orangeIndex);
    for (let whiteIndex = 0; whiteIndex < whiteCandidates.length; whiteIndex += 1) {
      const values = [(orangeIndex + 0.5) / STARTER_PROMPTS.length, (whiteIndex + 0.5) / whiteCandidates.length];
      const pair = getNextStarterPromptPair([], () => values.shift() ?? 0);
      assert.equal(pair.length, 2);
      assert.equal(pair[0].theme, "orange");
      assert.equal(pair[1].theme, "glass");
      assert.notEqual(pair[0].label, pair[1].label);
      assert.equal(pair[0].label, STARTER_PROMPTS[orangeIndex].label);
      assert.equal(pair[1].label, whiteCandidates[whiteIndex].label);

      const pairKey = pair.map((prompt) => prompt.label).sort().join("|");
      pairCounts.set(pairKey, (pairCounts.get(pairKey) ?? 0) + 1);
      for (const prompt of pair) {
        const themes = themesByPrompt.get(prompt.label) ?? new Set<string>();
        themes.add(prompt.theme);
        themesByPrompt.set(prompt.label, themes);
      }
    }
  }

  assert.equal(pairCounts.size, 10);
  assert.equal([...pairCounts.values()].every((count) => count === 2), true);
  assert.equal(themesByPrompt.size, STARTER_PROMPTS.length);
  assert.equal([...themesByPrompt.values()].every((themes) => themes.size === 2), true);
});

test("each tab visit rotates exactly one card without biasing by prompt type", () => {
  const previousPair: VisibleStarterPrompt[] = [
    { ...STARTER_PROMPTS[0], theme: "orange" },
    { ...STARTER_PROMPTS[1], theme: "glass" },
  ];
  const values = [0, 0];
  const nextPair = getNextStarterPromptPair(previousPair, () => values.shift() ?? 0);
  const retainedPrompt = nextPair.find((prompt) => previousPair.some((previous) => previous.label === prompt.label));
  const replacementPrompt = nextPair.find((prompt) => !previousPair.some((previous) => previous.label === prompt.label));

  assert.ok(retainedPrompt);
  assert.ok(replacementPrompt);
  assert.equal(nextPair.filter((prompt) => prompt.theme === "orange").length, 1);
  assert.equal(nextPair.filter((prompt) => prompt.theme === "glass").length, 1);
  assert.equal(retainedPrompt.theme, previousPair.find((prompt) => prompt.label === retainedPrompt.label)?.theme);
  assert.equal(replacementPrompt.theme, previousPair[0].theme);
});

test("the in-app tab-visit rotation keeps one card and replaces the other", () => {
  const previousPair = getCurrentStarterPrompts();
  const values = [0, 0];
  const nextPair = getNextStarterPrompts(() => values.shift() ?? 0);
  const retainedCount = nextPair.filter((prompt) => previousPair.some((previous) => previous.label === prompt.label)).length;

  assert.equal(previousPair.length, 2);
  assert.equal(nextPair.length, 2);
  assert.equal(retainedCount, 1);
  assert.equal(nextPair.filter((prompt) => prompt.theme === "orange").length, 1);
  assert.equal(nextPair.filter((prompt) => prompt.theme === "glass").length, 1);
});

test("Build my next workout keeps its workout behavior regardless of card theme", () => {
  const workoutPrompt = STARTER_PROMPTS.find((starter) => starter.label === "Build my next workout");

  assert.ok(workoutPrompt);
  assert.equal(workoutPrompt.prompt, "Build my next workout");
  assert.equal(workoutPrompt.workoutBuilder, true);
});

test("playing-time starter keeps the requested wording and normal chat behavior", () => {
  const prompt = STARTER_PROMPTS.find((starter) => starter.label === "Help Me Get More Playing Time");

  assert.ok(prompt);
  assert.equal(prompt.prompt, "Help Me Get More Playing Time");
  assert.equal(prompt.workoutBuilder, undefined);
});
