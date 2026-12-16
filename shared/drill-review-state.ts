import type { Drill, DrillReviewStage, DrillTagReviewNeed } from "./schema";

export type DrillReviewCandidate = Omit<
  Pick<
    Drill,
    | "category"
    | "tagReviewStage"
    | "tagReviewNeeds"
    | "diagramData"
    | "skillTags"
    | "difficulty"
    | "duration"
    | "description"
    | "videoUrl"
    | "title"
  >,
  "difficulty"
> & { difficulty: string | null };

const NEED_ORDER: DrillTagReviewNeed[] = [
  "diagram",
  "tags-time-difficulty",
  "description",
  "video",
];

export function getMissingDrillReviewContent(
  drill: DrillReviewCandidate,
): DrillTagReviewNeed[] {
  const missing = new Set<DrillTagReviewNeed>();
  const hasDiagram = Boolean(
    drill.diagramData?.elements?.length
    && (drill.category !== "ball-handling" || drill.diagramData.mode === "ball-handling"),
  );

  if (!hasDiagram) missing.add("diagram");
  if (
    !drill.title.trim()
    || !drill.skillTags?.length
    || !drill.difficulty
    || !drill.duration
    || drill.duration <= 0
  ) {
    missing.add("tags-time-difficulty");
  }
  if (!drill.description?.trim()) missing.add("description");
  if (!drill.videoUrl?.trim()) missing.add("video");

  return NEED_ORDER.filter((need) => missing.has(need));
}

export function getDrillReviewNeeds(
  drill: DrillReviewCandidate,
): DrillTagReviewNeed[] {
  const needs = new Set<DrillTagReviewNeed>([
    ...(drill.tagReviewNeeds ?? []),
    ...getMissingDrillReviewContent(drill),
  ]);

  if (needs.size === 0 && drill.tagReviewStage !== "complete") {
    const stageNeed: Partial<Record<DrillReviewStage, DrillTagReviewNeed>> = {
      "diagram-tags": "tags-time-difficulty",
      "name-time": "tags-time-difficulty",
      description: "description",
      video: "video",
    };
    const fallback = stageNeed[drill.tagReviewStage];
    if (fallback) needs.add(fallback);
  }

  return NEED_ORDER.filter((need) => needs.has(need));
}

export function isDrillReviewComplete(drill: DrillReviewCandidate): boolean {
  return drill.tagReviewStage === "complete" && getDrillReviewNeeds(drill).length === 0;
}

export function getDrillReviewStageForNeeds(
  needs: DrillTagReviewNeed[],
): DrillReviewStage {
  if (needs.includes("diagram") || needs.includes("tags-time-difficulty")) {
    return "diagram-tags";
  }
  if (needs.includes("description")) return "description";
  if (needs.includes("video")) return "video";
  return "complete";
}

export function buildDrillReviewStateUpdate(
  drill: DrillReviewCandidate,
  requestedNeeds: DrillTagReviewNeed[],
):
  | {
      ok: true;
      tagReviewNeeds: DrillTagReviewNeed[];
      tagReviewStage: DrillReviewStage;
      tagsReviewed: boolean;
    }
  | { ok: false; missing: DrillTagReviewNeed[] } {
  const missing = getMissingDrillReviewContent(drill);
  if (requestedNeeds.length === 0 && missing.length > 0) {
    return { ok: false, missing };
  }

  const needs = new Set([...requestedNeeds, ...missing]);
  const tagReviewNeeds = NEED_ORDER.filter((need) => needs.has(need));
  const tagReviewStage = getDrillReviewStageForNeeds(tagReviewNeeds);
  return {
    ok: true,
    tagReviewNeeds,
    tagReviewStage,
    tagsReviewed: tagReviewStage !== "diagram-tags",
  };
}
