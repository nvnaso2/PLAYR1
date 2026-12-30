import assert from "node:assert/strict";
import test from "node:test";
import { isDrillLibraryReady } from "../shared/drill-review-state";

test("a drill enters the player library after review is complete except for video", () => {
  assert.equal(isDrillLibraryReady({ tagReviewStage: "complete", tagReviewNeeds: [] }), true);
  assert.equal(isDrillLibraryReady({ tagReviewStage: "video", tagReviewNeeds: ["video"] }), true);
  assert.equal(isDrillLibraryReady({ tagReviewStage: "description", tagReviewNeeds: ["description", "video"] }), false);
  assert.equal(isDrillLibraryReady({ tagReviewStage: "diagram-tags", tagReviewNeeds: ["diagram"] }), false);
});
