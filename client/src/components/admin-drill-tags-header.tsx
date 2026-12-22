import { useLocation } from "wouter";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminDrillTagSectionTabs, type DrillTagSection } from "@/components/admin-drill-tag-section-tabs";
import { AdminDrillCatalogSync } from "@/components/admin-drill-catalog-sync";

export function AdminDrillTagsHeader({
  active,
  completed,
  total,
}: {
  active: DrillTagSection;
  completed: number;
  total: number;
}) {
  const [, setLocation] = useLocation();

  const createDrill = () => {
    const returnTo = `${window.location.pathname}${window.location.search}`;
    const params = new URLSearchParams({ create: "1", catalog: "1", returnTo });
    if (active !== "all") params.set("category", active);
    setLocation(`/log?${params.toString()}`);
  };

  return (
    <header className="space-y-3">
      <div className="flex min-w-0 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <h1 className="truncate text-2xl font-black uppercase tracking-wide text-white sm:text-3xl" data-testid="text-drill-tags-title">
            Drill Tags
          </h1>
          <Button
            type="button"
            variant="ghost"
            onClick={createDrill}
            aria-label="Create drill"
            title="Create drill"
            data-testid="button-create-drill"
            className="h-9 shrink-0 gap-1.5 border border-white/10 bg-black/50 px-2.5 text-zinc-200 hover:border-orange-500/50 hover:bg-white/[0.04] hover:text-white focus:ring-2 focus:ring-white sm:px-3"
          >
            <Plus className="h-4 w-4 text-orange-500" />
            <span className="hidden text-xs font-semibold sm:inline">Create</span>
          </Button>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className="rounded-full border border-white/10 bg-black/50 px-3 py-1.5 text-[11px] font-semibold tabular-nums text-zinc-300" aria-label={`${completed} of ${total} drills completed`}>
            <span className="mr-1.5 uppercase tracking-wide text-zinc-500">Done</span>
            <span className="text-orange-500">{completed}</span>
            <span className="px-1 text-zinc-600">/</span>
            <span>{total}</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Back to Train"
            title="Back to Train"
            onClick={() => setLocation("/admin?tab=training")}
            data-testid="button-return-to-train"
            className="h-10 w-10 rounded-full border border-white/15 bg-black/60 p-0 text-zinc-300 shadow-sm backdrop-blur-xl transition hover:border-white/70 hover:bg-white/[0.06] hover:text-white hover:shadow-[0_0_14px_rgba(255,255,255,0.22)] focus:ring-2 focus:ring-white"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <AdminDrillTagSectionTabs active={active} />
        <AdminDrillCatalogSync />
      </div>
    </header>
  );
}
