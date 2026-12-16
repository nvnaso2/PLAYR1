import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DrillLibraryCard } from "@/components/drill-library-card";
import { AdminDrillTagsHeader } from "@/components/admin-drill-tags-header";
import type { DrillTagSection } from "@/components/admin-drill-tag-section-tabs";
import type { Drill, DrillTagReviewNeed } from "@shared/schema";

type ReviewDrill = Drill & { tagReviewNeeds: DrillTagReviewNeed[] };
type CatalogView = Extract<DrillTagSection, "all" | "passing">;

const queryKey = ["/api/admin/drill-tag-review"];

export function AdminDrillTagCatalogView({ view }: { view: CatalogView }) {
  const [search, setSearch] = useState("");
  const { data: allDrills = [], isLoading, isError } = useQuery<ReviewDrill[]>({ queryKey });
  const drills = useMemo(() => allDrills
    .filter((drill) =>
      view === "all" || drill.category === "passing",
    )
    .map((drill) => ({ ...drill, tagReviewNeeds: drill.tagReviewNeeds ?? [] }))
    .sort((a, b) => a.title.localeCompare(b.title)), [allDrills, view]);
  const completed = drills.filter((drill) => drill.tagReviewNeeds.length === 0).length;
  const filteredDrills = drills.filter((drill) => drill.title.toLowerCase().includes(search.trim().toLowerCase()));

  return <main className="min-h-[100dvh] w-full bg-[#11100f] px-3 pb-10 pt-4 text-zinc-100 sm:px-6 sm:pt-6">
    <div className="mx-auto max-w-7xl space-y-5">
      <AdminDrillTagsHeader active={view} completed={completed} total={drills.length} />

      {isLoading && <p className="text-sm text-muted-foreground">Loading drills…</p>}
      {isError && <p role="alert" className="text-sm text-destructive">Could not load the drill catalog.</p>}

      {!isLoading && !isError && <>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="w-full sm:w-72">
            <span className="sr-only">Search drills</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search drills"
              className="h-10 w-full rounded-lg border border-white/10 bg-[#191817] px-3 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-orange-700"
            />
          </label>
        </div>
        {filteredDrills.length
          ? <section aria-label={`${view === "all" ? "All" : "Passing"} drill cards`} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredDrills.map((drill) => <DrillLibraryCard key={drill.id} drill={drill} href={`/drill/${drill.id}?from=admin-drill-tags`} />)}
          </section>
          : <div className="rounded-xl border border-dashed border-white/10 px-4 py-12 text-center text-sm text-zinc-400">No drills match that search.</div>}
      </>}
    </div>
  </main>;
}
