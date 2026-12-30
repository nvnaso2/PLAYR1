import type { ReactNode } from "react";
import { getWorkoutSkillTags, orderWorkoutDrillEntries } from "@shared/workout-builder-taxonomy";
import { DrillDiagramPreview } from "@/components/drill-diagram-preview";
import { getWorkoutCoverDrills } from "@/lib/workout-cover-content";
import type { WorkoutCoverDrill } from "@shared/workout-cover";
import { getEstimatedDrillDurationMinutes } from "@shared/drill-duration";
import { getWorkoutPreviewSummary } from "@/lib/workout-preview-summary";
export type { WorkoutCoverDrill } from "@shared/workout-cover";

type WorkoutCoverProps = {
  name: string;
  description?: string | null;
  number: string;
  status?: string | null;
  estimatedDuration?: number | null;
  drills: WorkoutCoverDrill[];
  drillCount?: number;
  presentation?: "preview" | "detail";
  showAllDrills?: boolean;
  headerAction?: ReactNode;
  coachingNotesLabel?: string;
  emptyMessage?: string;
};

function drillTargetLabel(entry: WorkoutCoverDrill) {
  const { defaultDuration, defaultSets, defaultReps, drill } = entry;
  const unit = drill.trackShots ? "shots" : "reps";
  const variation = entry.variationId
    ? drill.drillVariations?.find((item) => item.id === entry.variationId)
    : undefined;
  const target = variation?.title
    ?? (defaultReps == null
      ? null
      : defaultSets && defaultSets > 1
        ? `${defaultSets} sets · ${defaultReps} ${unit}`
        : `${defaultReps} ${unit}`);
  const estimatedMinutes = drill.category === "ball-handling"
    ? 1
    : defaultDuration ?? getEstimatedDrillDurationMinutes(drill);
  const duration = estimatedMinutes == null ? null : `${estimatedMinutes} min`;
  return { target, duration };
}

export function WorkoutCover({
  name,
  description,
  number,
  status,
  estimatedDuration,
  drills,
  drillCount = drills.length,
  presentation = "preview",
  showAllDrills = false,
  headerAction,
  coachingNotesLabel = "Coach note",
  emptyMessage = "Workout details unavailable",
}: WorkoutCoverProps) {
  const isDetailPresentation = presentation === "detail";
  const orderedDrills = orderWorkoutDrillEntries(drills);
  const coverDrills = showAllDrills ? orderedDrills : getWorkoutCoverDrills(orderedDrills);
  const adjustedEstimatedDuration = drillCount > orderedDrills.length && estimatedDuration != null
    ? estimatedDuration
    : getWorkoutPreviewSummary(estimatedDuration, orderedDrills).duration;
  const coverDescription = description?.trim()
    || [
      `${drillCount} drill${drillCount === 1 ? "" : "s"}`,
      adjustedEstimatedDuration ? `${adjustedEstimatedDuration} minute session` : null,
    ].filter(Boolean).join(" · ");

  return (
    <div
      className={`relative flex w-full flex-col overflow-hidden bg-white text-zinc-950 ${
        isDetailPresentation ? "p-4 sm:p-5" : "aspect-[3/4] p-2"
      }`}
      data-testid="workout-generated-cover"
      aria-label={`Workout ${number}: ${name}, showing ${coverDrills.length} of ${drillCount} drills`}
      style={{
        backgroundImage: isDetailPresentation
          ? "linear-gradient(135deg, transparent 0 72%, rgba(24,24,27,.045) 72% 73%, transparent 73%), linear-gradient(150deg, transparent 0 85%, rgba(24,24,27,.035) 85% 86%, transparent 86%)"
          : "radial-gradient(ellipse at 92% 4%, rgba(249,115,22,.08), transparent 24%), linear-gradient(135deg, transparent 0 72%, rgba(24,24,27,.045) 72% 73%, transparent 73%), linear-gradient(150deg, transparent 0 85%, rgba(24,24,27,.035) 85% 86%, transparent 86%)",
      }}
    >
      {status && (
        <span className={`absolute z-10 max-w-[55%] truncate rounded-full border border-orange-400/60 bg-black font-mono font-bold uppercase leading-none tracking-wide text-white shadow-sm ${
          isDetailPresentation ? "left-4 top-4 px-2.5 py-1.5 text-[9px] sm:left-5 sm:top-5" : "left-2 top-2 px-2 py-1 text-[7px]"
        }`}>
          {status}
        </span>
      )}

      <header className={`shrink-0 border-black ${
        isDetailPresentation
          ? `border-b-[5px] px-1 pb-3 ${status ? "pt-7" : "pt-1"}`
          : `border-b-[3px] px-1 pb-1 ${status ? "pt-5" : "pt-1"}`
      }`}>
        <div className="flex items-start gap-1.5">
          <div className="flex min-w-0 flex-1 items-start gap-1.5">
            <h4 className={`min-w-0 flex-1 line-clamp-2 font-heading font-black uppercase leading-[0.95] tracking-tight ${
              isDetailPresentation ? "text-3xl sm:text-4xl" : "text-[15px]"
            }`}>
              {name}
            </h4>
            <span className={`shrink-0 font-heading font-black leading-none tracking-tight text-orange-600 ${
              isDetailPresentation ? "text-3xl sm:text-4xl" : "text-[15px]"
            }`}>
              #{number}
            </span>
          </div>
          {headerAction}
        </div>
        <p className={`border-orange-500 font-bold leading-[1.25] text-zinc-800 ${
          isDetailPresentation
            ? "mt-3 line-clamp-4 border-l-4 pl-3 text-xs sm:text-sm"
            : "mt-1 line-clamp-2 border-l-2 pl-1.5 text-[6px]"
        }`}>
          {coverDescription || name}
        </p>
      </header>

      <div
        className={isDetailPresentation ? "mt-3 grid gap-3" : "mt-1 grid min-h-0 flex-1 gap-1"}
        style={isDetailPresentation ? undefined : { gridTemplateRows: `repeat(${Math.max(1, coverDrills.length)}, minmax(0, 1fr))` }}
      >
        {coverDrills.length === 0 && (
          <div className="flex min-h-20 items-center justify-center border border-dashed border-zinc-300 bg-white/75 px-3 text-center">
            <span className="font-mono text-[7px] font-bold uppercase tracking-wide text-zinc-500">
              {emptyMessage}
            </span>
          </div>
        )}
        {coverDrills.map((entry, index) => {
          const { target, duration } = drillTargetLabel(entry);
          return (
            <article
              key={`${entry.drill.id}-${index}`}
              className={`flex items-stretch overflow-hidden border border-zinc-300 bg-white shadow-[0_2px_6px_rgba(0,0,0,.16)] ${
                isDetailPresentation
                  ? "min-h-[145px] gap-3 p-3 sm:min-h-[165px] sm:gap-4 sm:p-4"
                  : "min-h-0 gap-1 p-1"
              }`}
              aria-label={`${entry.drill.title}${target ? `, ${target}` : ""}${duration ? `, ${duration}` : ""}`}
            >
              <div className={`flex shrink-0 items-center justify-center overflow-hidden bg-white ${
                isDetailPresentation ? "w-[38%]" : "h-full w-[38%]"
              }`} aria-hidden="true">
                {entry.drill.diagramData ? (
                  <DrillDiagramPreview diagramData={entry.drill.diagramData} className={isDetailPresentation ? "aspect-[1.15/1] w-full object-contain" : "h-full w-full object-contain"} />
                ) : entry.drill.thumbnailUrl ? (
                  <img src={entry.drill.thumbnailUrl} alt="" className={isDetailPresentation ? "aspect-[1.15/1] w-full object-contain" : "h-full w-full object-contain"} />
                ) : (
                  <div className="relative h-full w-full">
                    <DrillDiagramPreview
                      diagramData={{
                        version: 1,
                        mode: getWorkoutSkillTags(entry.drill).includes("ball-handling") ? "ball-handling" : "court",
                        elements: [],
                      }}
                      className={isDetailPresentation ? "aspect-[1.15/1] w-full object-contain" : "h-full w-full object-contain"}
                    />
                    <span className={`absolute bottom-1 left-1 rounded bg-white/90 px-1 py-0.5 font-mono font-bold uppercase text-zinc-500 ${
                      isDetailPresentation ? "text-[8px]" : "text-[5px]"
                    }`}>Diagram not added</span>
                  </div>
                )}
              </div>
              <div className={`flex min-w-0 flex-1 flex-col justify-center overflow-hidden ${isDetailPresentation ? "py-1" : ""}`}>
                <span className={`font-heading font-black uppercase leading-none text-orange-600 ${
                  isDetailPresentation ? "text-[10px] tracking-[0.2em] sm:text-xs" : "text-[7px]"
                }`}>
                  Drill #{index + 1}
                </span>
                <h5 className={`mt-1 line-clamp-2 font-heading font-black uppercase leading-[1.05] text-black ${
                  isDetailPresentation ? "text-sm sm:text-base" : "text-[9px] line-clamp-1"
                }`}>
                  {entry.drill.title}
                </h5>
                {entry.drill.description && (
                  <p className={`mt-1 font-medium leading-[1.3] text-zinc-700 ${
                    isDetailPresentation ? "line-clamp-4 text-[11px] sm:text-xs" : "line-clamp-2 text-[6px] leading-[1.15]"
                  }`}>
                    {entry.drill.description}
                  </p>
                )}
                {isDetailPresentation && entry.coachingNotes?.trim() && (
                  <p className="mt-1 line-clamp-3 text-[10px] italic leading-[1.3] text-zinc-600 sm:text-[11px]">
                    {coachingNotesLabel}: {entry.coachingNotes}
                  </p>
                )}
                {target && (
                  <p className={`mt-1 line-clamp-1 font-mono font-black uppercase leading-tight text-orange-700 ${
                    isDetailPresentation ? "text-[10px] sm:text-xs" : "text-[6px] leading-none"
                  }`}>
                    {entry.defaultSets && entry.defaultSets > 1 ? "Target" : "Total"} · {target}
                    {entry.drill.category === "ball-handling" && duration && ` · ~${duration}`}
                  </p>
                )}
                {!target && duration && (
                  <p className={`mt-1 line-clamp-1 font-mono font-black uppercase leading-tight text-orange-700 ${
                    isDetailPresentation ? "text-[10px] sm:text-xs" : "text-[6px] leading-none"
                  }`}>
                    Time · {duration}
                  </p>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
