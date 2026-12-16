import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { DrillLibraryCard } from "@/components/drill-library-card";
import { AdminDrillTagsHeader } from "@/components/admin-drill-tags-header";
import type { Drill, DrillTagReviewNeed } from "@shared/schema";
import { getDrillReviewNeeds, isDrillReviewComplete } from "@shared/drill-review-state";
import type { DrillTagSection } from "@/components/admin-drill-tag-section-tabs";

type ReviewDrill = Drill & { tagReviewNeeds: DrillTagReviewNeed[] };
type CatalogView = Extract<DrillTagSection, "all" | "passing">;

const queryKey = ["/api/admin/drill-tag-review"];
const CATEGORY_DRILLS = new Set(["shooting", "finishing", "ball-handling", "passing"]);
const STATUS_ROWS: { id: DrillTagReviewNeed | "complete"; title: string }[] = [
  { id: "diagram", title: "Needs Diagram" },
  { id: "tags-time-difficulty", title: "Needs Tags, Time & Difficulty" },
  { id: "description", title: "Needs Description" },
  { id: "video", title: "Needs Video" },
  { id: "complete", title: "Completed Drills" },
];

export function AdminDrillTagCatalogView({ view }: { view: CatalogView }) {
  const [search, setSearch] = useState("");
  const [, setLocation] = useLocation();
  const { data: allDrills = [], isLoading, isError } = useQuery<ReviewDrill[]>({ queryKey });
  const drills = useMemo(() => allDrills
    .filter((drill) => view === "all"
      ? CATEGORY_DRILLS.has(drill.category)
      : drill.category === "passing")
    .map((drill) => ({ ...drill, tagReviewNeeds: drill.tagReviewNeeds ?? [] }))
    .sort((a, b) => a.title.localeCompare(b.title)), [allDrills, view]);
  const completed = drills.filter(isDrillReviewComplete).length;
  const filteredDrills = drills.filter((drill) => drill.title.toLowerCase().includes(search.trim().toLowerCase()));
  const openDrillEditor = (drill: ReviewDrill) => {
    const params = new URLSearchParams({
      create: "1",
      catalog: "1",
      editDrillId: drill.id,
      category: drill.category,
      returnTo: `${window.location.pathname}${window.location.search}`,
    });
    setLocation(`/log?${params.toString()}`);
  };

  return (
    <main className="flex h-[calc(100dvh-13rem)] min-h-[320px] w-full flex-col overflow-hidden bg-[#11100f] px-3 pb-3 pt-4 text-zinc-100 sm:px-6 sm:pt-6">
      <div className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col gap-5">
        <AdminDrillTagsHeader active={view} completed={completed} total={drills.length} />

        {isLoading && <p className="text-sm text-muted-foreground">Loading drills…</p>}
        {isError && <p role="alert" className="text-sm text-destructive">Could not load the drill catalog.</p>}

        {!isLoading && !isError && (
          <>
            <label className="block w-full shrink-0 sm:w-72">
              <span className="sr-only">Search drills</span>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search drills"
                className="h-10 w-full rounded-lg border border-white/10 bg-[#191817] px-3 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-orange-500"
              />
            </label>
            <div className="min-h-0 flex-1 space-y-7 overflow-y-auto overscroll-contain pb-16 pr-1">
              {STATUS_ROWS.map((row) => {
                const rowDrills = filteredDrills.filter((drill) => row.id === "complete"
                  ? isDrillReviewComplete(drill)
                  : getDrillReviewNeeds(drill).includes(row.id));
                return (
                  <section key={row.id} aria-label={`${row.title} drills`}>
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <h2 className="font-heading text-lg font-black uppercase tracking-wide text-white">{row.title}</h2>
                      <span className="text-xs text-muted-foreground">{rowDrills.length}</span>
                    </div>
                    {rowDrills.length ? (
                      <div className="flex snap-x items-start gap-3 overflow-x-auto pb-3">
                        {rowDrills.map((drill) => (
                          <div key={`${row.id}-${drill.id}`} className="h-fit w-[190px] shrink-0 self-start snap-start sm:w-[220px]">
                            <DrillLibraryCard drill={drill} href={`/drill/${drill.id}?from=admin-drill-tags`} fitContent onEdit={() => openDrillEditor(drill)} />
                          </div>
                        ))}
                      </div>
                    ) : <p className="text-sm text-muted-foreground">No drills in this status.</p>}
                  </section>
                );
              })}
            </div>
          </>
        )}

      </div>
    </main>
  );
}
