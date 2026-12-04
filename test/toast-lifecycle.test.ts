import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_TOAST_DURATION, resolveToastDuration } from "../client/src/hooks/use-toast";

test("toasts use a three-second lifetime by default", () => {
  assert.equal(DEFAULT_TOAST_DURATION, 3000);
  assert.equal(resolveToastDuration(undefined), 3000);
});

test("an explicit toast duration overrides the shared default", () => {
  assert.equal(resolveToastDuration(8000), 8000);
  assert.equal(resolveToastDuration(0), 0);
});
