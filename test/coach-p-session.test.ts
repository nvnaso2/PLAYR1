import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getActiveCoachPConversationId, setActiveCoachPConversationId } from "../client/src/lib/coach-p-session";

describe("Coach P in-app conversation state", () => {
  it("remembers the active conversation in module memory until cleared", () => {
    setActiveCoachPConversationId("chat-1");
    assert.equal(getActiveCoachPConversationId(), "chat-1");
    setActiveCoachPConversationId(null);
    assert.equal(getActiveCoachPConversationId(), null);
  });
});
