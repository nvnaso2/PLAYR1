import type { Drill, DrillTagReviewNeed, DrillReviewStage } from "@shared/schema";

export type DrillReviewCandidate = Pick<Drill, "tagReviewStage" | "tagReviewNeeds">;

const NEED_ORDER: DrillTagReviewNeed[] = [
  "diagram",
  "tags-time-difficulty",
  "description",
  "video",
];

export function getDrillReviewNeeds(drill: DrillReviewCandidate): DrillTagReviewNeed[] {
  const savedNeeds = drill.tagReviewNeeds ?? [];
  return NEED_ORDER.filter((need) => savedNeeds.includes(need));
}

export function isDrillReviewComplete(drill: DrillReviewCandidate): boolean {
  return getDrillReviewNeeds(drill).length === 0;
}

export function getDrillReviewStageForNeeds(needs: DrillTagReviewNeed[]): DrillReviewStage {
  if (needs.includes("diagram") || needs.includes("tags-time-difficulty")) return "diagram-tags";
  if (needs.includes("description")) return "description";
  if (needs.includes("video")) return "video";
  return "complete";
}

export function buildDrillReviewStateUpdate(
  _drill: DrillReviewCandidate,
  requestedNeeds: DrillTagReviewNeed[],
): {
  ok: true;
  tagReviewNeeds: DrillTagReviewNeed[];
  tagReviewStage: DrillReviewStage;
  tagsReviewed: boolean;
} {
  const tagReviewNeeds = NEED_ORDER.filter((need) => requestedNeeds.includes(need));
  const tagReviewStage = getDrillReviewStageForNeeds(tagReviewNeeds);

  return {
    ok: true,
    tagReviewNeeds,
    tagReviewStage,
    tagsReviewed: tagReviewStage !== "diagram-tags",
  };
}
