import type { Drill } from "@shared/schema";

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function findCoachPDrillTitleLine(line: string, drills: Drill[]): Drill | null {
  const title = line
    .trim()
    .replace(/^(?:[-*+•]\s+|\d+[.)]\s+)/, "")
    .replace(/^#{1,6}\s+/, "")
    .replace(/^(?:Bold drill title|Drill title):\s*/i, "")
    .replace(/^\*\*(.+)\*\*$/, "$1")
    .trim()
    .toLocaleLowerCase();
  return drills.find((drill) => drill.title.trim().toLocaleLowerCase() === title) ?? null;
}

export function findCoachPDrillMentions(content: string, drills: Drill[]): Drill[] {
  if (!content.trim() || drills.length === 0) return [];
  const occupiedRanges: Array<{ start: number; end: number }> = [];
  const references: Array<{ start: number; drill: Drill }> = [];
  const candidates = [...drills]
    .filter((drill) => drill.title.trim().length >= 3)
    .sort((left, right) => right.title.length - left.title.length);

  for (const drill of candidates) {
    const title = drill.title.trim();
    const matcher = new RegExp(`(^|[^A-Za-z0-9])${escapeRegExp(title)}(?=$|[^A-Za-z0-9])`, "gi");
    let match: RegExpExecArray | null;
    while ((match = matcher.exec(content)) !== null) {
      const start = match.index + (match[1]?.length ?? 0);
      const end = start + title.length;
      if (occupiedRanges.some((range) => start < range.end && end > range.start)) continue;
      occupiedRanges.push({ start, end });
      references.push({ start, drill });
    }
  }

  const seenIds = new Set<string>();
  return references
    .sort((left, right) => left.start - right.start)
    .map(({ drill }) => drill)
    .filter((drill) => {
      if (seenIds.has(drill.id)) return false;
      seenIds.add(drill.id);
      return true;
    });
}
