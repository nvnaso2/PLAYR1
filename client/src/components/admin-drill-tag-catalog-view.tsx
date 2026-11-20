import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DrillLibraryCard } from "@/components/drill-library-card";
import { AdminDrillTagSectionTabs, type DrillTagSection } from "@/components/admin-drill-tag-section-tabs";
import { DRILL_TAG_CATALOG_IDS } from "@/lib/drill-tag-catalog";
import type { Drill, DrillTagReviewNeed } from "@shared/schema";

type ReviewDrill = Drill & { tagReviewNeeds: DrillTagReviewNeed[] };
type CatalogView = Extract<DrillTagSection, "all" | "all-shooting" | "passing">;

const queryKey = ["/api/admin/drill-tag-review"];

export function AdminDrillTagCatalogView({ view }: { view: CatalogView }) {
  const [search, setSearch] = useState("");
  const { data: allDrills = [], isLoading, isError } = useQuery<ReviewDrill[]>({ queryKey });
  const drills = useMemo(() => allDrills
    .filter((drill) =>
      DRILL_TAG_CATALOG_IDS.has(drill.id)
      && (
        view === "all"
        || drill.category === (view === "all-shooting" ? "shooting" : "passing")
      ),
    )
    .map((drill) => ({ ...drill, tagReviewNeeds: drill.tagReviewNeeds ?? [] }))
    .sort((a, b) => a.title.localeCompare(b.title)), [allDrills, view]);
  const completed = drills.filter((drill) => drill.tagReviewNeeds.length === 0).length;
  const filteredDrills = drills.filter((drill) => drill.title.toLowerCase().includes(search.trim().toLowerCase()));
  const title = view === "all" ? "All Drills" : view === "all-shooting" ? "All Shooting" : "Passing";

  return <main className="min-h-[100dvh] w-full bg-[#11100f] px-3 pb-10 pt-4 text-zinc-100 sm:px-6 sm:pt-6">
    <div className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-bold sm:text-2xl">Drill Tags · {title}</h1>
          <div className="mt-3"><AdminDrillTagSectionTabs active={view} /></div>
        </div>
        <div className="rounded-xl border border-border/60 bg-muted/30 px-4 py-2 text-right">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Completed</p>
          <p className="text-lg font-bold tabular-nums"><span className="text-primary">{completed}</span> / {drills.length}</p>
        </div>
      </header>

      {isLoading && <p className="text-sm text-muted-foreground">Loading {title.toLowerCase()}…</p>}
      {isError && <p role="alert" className="text-sm text-destructive">Could not load the drill catalog.</p>}

      {!isLoading && !isError && <>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">{drills.length - completed} still need review</p>
          <label className="w-full sm:w-72">
            <span className="sr-only">Search drills</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search drills"
              className="h-10 w-full rounded-lg border border-white/10 bg-[#191817] px-3 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-orange-400"
            />
          </label>
        </div>
        {filteredDrills.length
          ? <section aria-label={`${title} cards`} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredDrills.map((drill) => <DrillLibraryCard key={drill.id} drill={drill} href={`/drill/${drill.id}?from=admin-drill-tags`} />)}
          </section>
          : <div className="rounded-xl border border-dashed border-white/10 px-4 py-12 text-center text-sm text-zinc-400">No drills match that search.</div>}
      </>}
    </div>
  </main>;
}
