import type { ReactNode } from "react";
import { Play } from "lucide-react";
import { WorkoutCover, type WorkoutCoverDrill } from "@/components/workout-cover";
import { getWorkoutPreviewSummary } from "@/lib/workout-preview-summary";

type WorkoutPreviewCardProps = {
  name: string;
  description?: string | null;
  number: string;
  estimatedDuration?: number | null;
  drills: WorkoutCoverDrill[];
  status?: string | null;
  drillCount?: number;
  className?: string;
  articleTestId?: string;
  startTestId?: string;
  startAriaLabel?: string;
  startLabel?: string;
  startIcon?: ReactNode;
  onStart: () => void;
  coverOverlay?: ReactNode;
  footerActions?: ReactNode;
  detailsLabel?: string;
  emptyMessage?: string;
};

export function WorkoutPreviewCard({
  name,
  description,
  number,
  estimatedDuration,
  drills,
  status,
  drillCount = drills.length,
  className = "",
  articleTestId,
  startTestId,
  startAriaLabel,
  startLabel = "Start",
  startIcon,
  onStart,
  coverOverlay,
  footerActions,
  detailsLabel,
  emptyMessage,
}: WorkoutPreviewCardProps) {
  const duration = drillCount > drills.length && estimatedDuration != null
    ? estimatedDuration
    : getWorkoutPreviewSummary(estimatedDuration, drills).duration;
  const details = detailsLabel ?? [
      `${drillCount} drill${drillCount === 1 ? "" : "s"}`,
      duration != null ? `${duration} min` : "Time not set",
    ].filter(Boolean).join(" · ");

  return (
    <article className={className || "w-full"} data-testid={articleTestId}>
      <button
        type="button"
        className="group relative block w-full overflow-hidden rounded-xl border border-[#3a3b35] bg-[#1b1c19] text-left transition hover:border-white/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        onClick={onStart}
        aria-label={startAriaLabel ?? `Start ${name}`}
        data-testid={startTestId}
      >
        <WorkoutCover
          name={name}
          description={description}
          number={number}
          status={status}
          estimatedDuration={duration}
          drills={drills}
          drillCount={drillCount}
          emptyMessage={emptyMessage}
        />
        {coverOverlay}
        <span className="pointer-events-none absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-[#151613]/90 px-2.5 py-1 text-[10px] font-semibold text-[#eee8dc] opacity-95 transition group-hover:bg-white group-hover:text-black">
          {startIcon ?? <Play className="h-3 w-3 fill-current" />}
          {startLabel}
        </span>
      </button>
      <div className="flex min-h-9 items-center justify-between gap-2 px-0.5">
        <span className="min-w-0 truncate text-[10px] text-muted-foreground">{details}</span>
        {footerActions && <div className="flex shrink-0 items-center gap-1">{footerActions}</div>}
      </div>
    </article>
  );
}
