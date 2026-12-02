import type { Drill, WorkoutDrill } from "@shared/schema";
import { DrillDiagramPreview } from "@/components/drill-diagram-preview";
import { getWorkoutCoverDrills } from "@/lib/workout-cover-content";

export type WorkoutCoverDrill = Pick<
  WorkoutDrill,
  "defaultDuration" | "defaultSets" | "defaultReps"
> & {
  drill: Drill;
};

type WorkoutCoverProps = {
  name: string;
  description?: string | null;
  number: string;
  status?: string | null;
  estimatedDuration?: number | null;
  drills: WorkoutCoverDrill[];
};

function drillTargetLabel(entry: WorkoutCoverDrill) {
  const { defaultDuration, defaultSets, defaultReps, drill } = entry;
  const unit = drill.trackShots ? "shots" : "reps";
  const target = defaultReps == null
    ? null
    : defaultSets && defaultSets > 1
      ? `${defaultSets} sets · ${defaultReps} ${unit}`
      : `${defaultReps} ${unit}`;
  const duration = defaultDuration == null ? null : `${defaultDuration} min`;
  return { target, duration };
}

export function WorkoutCover({
  name,
  description,
  number,
  status,
  estimatedDuration,
  drills,
}: WorkoutCoverProps) {
  const coverDrills = getWorkoutCoverDrills(drills);
  const coverDescription = description?.trim()
    || [
      `${drills.length} drill${drills.length === 1 ? "" : "s"}`,
      estimatedDuration ? `${estimatedDuration} minute session` : null,
    ].filter(Boolean).join(" · ");

  return (
    <div
      className="relative flex aspect-[3/4] w-full flex-col overflow-hidden bg-white p-2 text-zinc-950"
      data-testid="workout-generated-cover"
      aria-label={`Workout ${number}: ${name}, showing ${coverDrills.length} of ${drills.length} drills`}
      style={{
        backgroundImage: "radial-gradient(ellipse at 92% 4%, rgba(249,115,22,.08), transparent 24%), linear-gradient(135deg, transparent 0 72%, rgba(24,24,27,.045) 72% 73%, transparent 73%), linear-gradient(150deg, transparent 0 85%, rgba(24,24,27,.035) 85% 86%, transparent 86%)",
      }}
    >
      {status && (
        <span className="absolute left-2 top-2 z-10 max-w-[45%] truncate rounded-full border border-orange-400/60 bg-black px-2 py-1 font-mono text-[7px] font-bold uppercase leading-none tracking-wide text-white shadow-sm">
          {status}
        </span>
      )}

      <header className={`shrink-0 border-b-[3px] border-black px-1 pb-1 ${status ? "pt-5" : "pt-1"}`}>
        <div className="flex items-start gap-1.5">
          <h4 className="min-w-0 flex-1 line-clamp-2 font-heading text-[15px] font-black uppercase leading-[0.95] tracking-tight">
            {name}
          </h4>
          <span className="shrink-0 font-heading text-[15px] font-black leading-none tracking-tight text-orange-600">
            #{number}
          </span>
        </div>
        <p className="mt-1 line-clamp-2 border-l-2 border-orange-500 pl-1.5 text-[6px] font-bold leading-[1.2] text-zinc-800">
          {coverDescription || name}
        </p>
      </header>

      <div
        className="mt-1 grid min-h-0 flex-1 gap-1"
        style={{ gridTemplateRows: `repeat(${coverDrills.length}, minmax(0, 1fr))` }}
      >
        {coverDrills.map((entry, index) => {
          const { target, duration } = drillTargetLabel(entry);
          return (
            <article
              key={`${entry.drill.id}-${index}`}
              className="flex min-h-0 items-stretch gap-1 overflow-hidden border border-zinc-300 border-l-[3px] border-l-orange-500 bg-white p-1 shadow-[0_2px_6px_rgba(0,0,0,.16)]"
              aria-label={`${entry.drill.title}${target ? `, ${target}` : ""}${duration ? `, ${duration}` : ""}`}
            >
              <div className="flex h-full w-[34%] shrink-0 items-center justify-center overflow-hidden border-2 border-black bg-white p-0.5" aria-hidden="true">
                {entry.drill.diagramData ? (
                  <DrillDiagramPreview diagramData={entry.drill.diagramData} className="h-full w-full object-contain" />
                ) : entry.drill.thumbnailUrl ? (
                  <img src={entry.drill.thumbnailUrl} alt="" className="h-full w-full object-contain" />
                ) : (
                  <span className="font-heading text-lg font-black text-orange-600">{String(index + 1).padStart(2, "0")}</span>
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col justify-center overflow-hidden">
                <span className="font-heading text-[7px] font-black uppercase leading-none text-orange-600">
                  Drill #{index + 1}
                </span>
                <h5 className="mt-0.5 line-clamp-1 font-heading text-[9px] font-black uppercase leading-[1.05] text-black">
                  {entry.drill.title}
                </h5>
                {entry.drill.description && (
                  <p className="mt-0.5 line-clamp-2 text-[6px] font-medium leading-[1.15] text-zinc-700">
                    {entry.drill.description}
                  </p>
                )}
                {target && (
                  <p className="mt-0.5 line-clamp-1 font-mono text-[6px] font-black uppercase leading-none text-orange-700">
                    {entry.defaultSets && entry.defaultSets > 1 ? "Target" : "Total"} · {target}
                  </p>
                )}
                {!target && duration && (
                  <p className="mt-0.5 line-clamp-1 font-mono text-[6px] font-black uppercase leading-none text-orange-700">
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
