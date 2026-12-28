import assert from "node:assert/strict";
import test from "node:test";
import { startApp } from "../client/src/lib/app-startup";

test("renders immediately and starts cache restoration after the scheduled first paint", async () => {
  const events: string[] = [];
  let scheduledRestore: (() => void) | undefined;
  let finishAuth!: () => void;
  const authRestoration = new Promise<void>((resolve) => {
    finishAuth = resolve;
  });

  startApp(
    () => events.push("render"),
    () => {
      events.push("auth-start");
      return authRestoration;
    },
    async () => {
      events.push("cache-restore");
    },
    (callback) => {
      scheduledRestore = callback;
    },
  );

  assert.deepEqual(events, ["render", "auth-start"]);
  assert.ok(scheduledRestore);
  scheduledRestore();
  assert.deepEqual(events, ["render", "auth-start", "cache-restore"]);

  finishAuth();
  await Promise.resolve();
});

test("startup reports restoration errors without preventing the shell render", async () => {
  const events: string[] = [];
  let scheduledRestore!: () => void;
  const originalError = console.error;
  console.error = () => undefined;
  try {
    startApp(
      () => events.push("render"),
      async () => {
        events.push("auth-start");
      },
      async () => {
        throw new Error("cache unavailable");
      },
      (callback) => {
        scheduledRestore = callback;
      },
    );

    assert.deepEqual(events, ["render", "auth-start"]);
    scheduledRestore();
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(events, ["render", "auth-start"]);
  } finally {
    console.error = originalError;
  }
});
