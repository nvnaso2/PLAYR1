import assert from "node:assert/strict";
import test from "node:test";
import {
  getCoachPEditPrefix,
  getCoachPQuotaLabel,
  getCoachPSendDecision,
  isCoachPRequestCancelled,
  removeTrailingCoachPAssistantDraft,
  replaceCoachPEditedTurn,
} from "../shared/coach-p-chat-controls";

test("Coach P quota label shows server numbers and hides unlimited usage", () => {
  assert.equal(getCoachPQuotaLabel({ used: 2, limit: 3, remaining: 1 }), "2/3");
  assert.equal(getCoachPQuotaLabel({ used: 12, limit: null, remaining: null }), null);
  assert.equal(getCoachPQuotaLabel(null), null);
});

test("the fourth limited request offers Pro without blocking exempt flows", () => {
  assert.equal(getCoachPSendDecision({ used: 2, limit: 3, remaining: 1 }), "send");
  assert.equal(getCoachPSendDecision({ used: 3, limit: 3, remaining: 0 }), "upgrade");
  assert.equal(getCoachPSendDecision({ used: 12, limit: null, remaining: null }), "send");
  assert.equal(getCoachPSendDecision({ used: 3, limit: 3, remaining: 0 }, true), "send");
});

test("editing a user turn preserves earlier messages and replaces the later history", () => {
  const history = [
    { role: "user" as const, content: "First question" },
    { role: "assistant" as const, content: "First answer" },
    { role: "user" as const, content: "Old follow-up" },
    { role: "assistant" as const, content: "Old response" },
  ];
  assert.deepEqual(getCoachPEditPrefix(history, 2), history.slice(0, 2));
  assert.deepEqual(replaceCoachPEditedTurn(history, 2, "Updated follow-up"), [
    ...history.slice(0, 2),
    { role: "user", content: "Updated follow-up" },
  ]);
  assert.equal(getCoachPEditPrefix(history, 1), null);
  assert.equal(replaceCoachPEditedTurn(history, 2, "  "), null);
});

test("cancelling generation removes only the partial assistant response", () => {
  const history = [
    { role: "user" as const, content: "Question" },
    { role: "assistant" as const, content: "Partial answer" },
  ];
  assert.deepEqual(removeTrailingCoachPAssistantDraft(history), history.slice(0, 1));
  assert.equal(isCoachPRequestCancelled({ name: "AbortError" }), true);
  assert.equal(isCoachPRequestCancelled(new Error("network failed")), false);
});
