import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import { DrillLibraryCard } from "@/components/drill-library-card";
import { AdminDrillTagsHeader } from "@/components/admin-drill-tags-header";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DrillForm } from "@/pages/admin";
import { queryClient } from "@/lib/queryClient";
import type { Drill, DrillTagReviewNeed } from "@shared/schema";
import { getDrillReviewNeeds, isDrillReviewComplete } from "@shared/drill-review-state";
import type { DrillTagSection } from "@/components/admin-drill-tag-section-tabs";
import { DrillLibraryMembershipLabel, isInPlayerDrillLibrary } from "@/components/drill-library-membership-label";

type ReviewDrill = Drill & { tagReviewNeeds: DrillTagReviewNeed[] };
type CatalogView = Extract<DrillTagSection, "all" | "passing">;
type LibraryScope = "all" | "library" | "outside";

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
  const [libraryScope, setLibraryScope] = useState<LibraryScope>("all");
  const [editing, setEditing] = useState<ReviewDrill | null>(null);
  const { data: allDrills = [], isLoading, isError } = useQuery<ReviewDrill[]>({ queryKey });
  const drills = useMemo(() => allDrills
    .filter((drill) => view === "all"
      ? CATEGORY_DRILLS.has(drill.category)
      : drill.category === "passing")
    .map((drill) => ({ ...drill, tagReviewNeeds: drill.tagReviewNeeds ?? [] }))
    .sort((a, b) => a.title.localeCompare(b.title)), [allDrills, view]);
  const inLibraryCount = drills.filter((drill) => isInPlayerDrillLibrary(drill.id)).length;
  const outsideLibraryCount = drills.length - inLibraryCount;
  const scopedDrills = libraryScope === "library"
    ? drills.filter((drill) => isInPlayerDrillLibrary(drill.id))
    : libraryScope === "outside"
      ? drills.filter((drill) => !isInPlayerDrillLibrary(drill.id))
      : drills;
  const completed = scopedDrills.filter(isDrillReviewComplete).length;
  const filteredDrills = scopedDrills.filter((drill) => drill.title.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <main className="min-h-[100dvh] w-full bg-[#11100f] px-3 pb-10 pt-4 text-zinc-100 sm:px-6 sm:pt-6">
      <div className="mx-auto max-w-7xl space-y-5">
        <AdminDrillTagsHeader active={view} completed={completed} total={drills.length} />

        {isLoading && <p className="text-sm text-muted-foreground">Loading drills…</p>}
        {isError && <p role="alert" className="text-sm text-destructive">Could not load the drill catalog.</p>}

        {!isLoading && !isError && (
          <>
            {view === "all" && (
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by player library">
                {([
                  ["all", `All ${drills.length}`],
                  ["library", `In Library ${inLibraryCount}`],
                  ["outside", `Not in Library ${outsideLibraryCount}`],
                ] as const).map(([scope, label]) => (
                  <button
                    key={scope}
                    type="button"
                    aria-pressed={libraryScope === scope}
                    onClick={() => setLibraryScope(scope)}
                    className={`min-h-9 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                      libraryScope === scope
                        ? "border-orange-500 bg-orange-500 text-black"
                        : "border-white/10 bg-black/40 text-zinc-300 hover:border-white/30 hover:text-white"
                    }`}
                    data-testid={`button-drill-library-scope-${scope}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            <label className="block w-full sm:w-72">
              <span className="sr-only">Search drills</span>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search drills"
                className="h-10 w-full rounded-lg border border-white/10 bg-[#191817] px-3 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-orange-500"
              />
            </label>
            <div className="space-y-7">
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
                          <div key={`${row.id}-${drill.id}`} className="relative h-fit w-[190px] shrink-0 self-start snap-start sm:w-[220px]">
                            <DrillLibraryCard drill={drill} href={`/drill/${drill.id}?from=admin-drill-tags`} fitContent />
                            <DrillLibraryMembershipLabel drillId={drill.id} />
                            <Button
                              type="button"
                              variant="secondary"
                              size="icon"
                              aria-label={`Edit ${drill.title}`}
                              title="Edit drill"
                              onClick={(event) => {
                                event.preventDefault();
                                event.stopPropagation();
                                setEditing(drill);
                              }}
                              className="absolute right-2 top-2 z-20 h-8 w-8 rounded-full border border-white/20 bg-black/85 text-white shadow-md backdrop-blur-sm hover:border-white/50 hover:bg-black"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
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

        <Dialog open={!!editing} onOpenChange={(open) => { if (!open) setEditing(null); }}>
          <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-3xl">
            <DialogHeader><DialogTitle>Edit Drill</DialogTitle></DialogHeader>
            {editing && (
              <DrillForm
                drill={editing}
                defaultCategory={view === "passing" ? "passing" : undefined}
                onCancel={() => setEditing(null)}
                onSuccess={() => {
                  setEditing(null);
                  void queryClient.invalidateQueries({ queryKey });
                }}
              />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </main>
  );
}
