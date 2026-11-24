import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Dumbbell } from "lucide-react";
import { Link, useLocation, useSearch } from "wouter";
import { Capacitor } from "@capacitor/core";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DrillCard } from "@/components/drill-card";
import { DRILL_TAG_CATALOG_IDS } from "@/lib/drill-tag-catalog";
import { dedupeRecommendedDrills, findRecommendedDrill } from "@/lib/lead-magnet-drill-matching";
import type { Drill } from "@shared/schema";

export type RecommendedDrill = {
  title: string;
  description?: string;
};

export function RecommendedDrillCards({ drills }: { drills: RecommendedDrill[] }) {
  const [pathname] = useLocation();
  const search = useSearch();
  const [downloadPromptOpen, setDownloadPromptOpen] = useState(false);
  const [selectedDrillTitle, setSelectedDrillTitle] = useState("");
  const isNativeApp = Capacitor.isNativePlatform();
  const returnTo = `${pathname}${search ? `?${search}` : ""}`;
  const { data: catalogDrills = [] } = useQuery<Drill[]>({
    queryKey: ["/api/drills"],
  });
  const curatedDrills = catalogDrills.filter((drill) => DRILL_TAG_CATALOG_IDS.has(drill.id));
  const uniqueDrills = dedupeRecommendedDrills(drills);

  return (
    <div className="lm-recommended-drills" aria-label="Recommended drills">
      {uniqueDrills.map((drill) => {
        const catalogMatch = findRecommendedDrill(drill.title, curatedDrills);
        const openDrill = () => {
          setSelectedDrillTitle(drill.title);
          setDownloadPromptOpen(true);
        };

        return catalogMatch ? (
          <div key={drill.title}>
            {isNativeApp ? (
              <DrillCard
                drill={catalogMatch}
                viewMode="list"
                href={`/drill/${catalogMatch.id}?returnTo=${encodeURIComponent(returnTo)}`}
              />
            ) : (
              <button type="button" onClick={openDrill} className="block w-full rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400">
                <DrillCard drill={catalogMatch} viewMode="list" link={false} />
              </button>
            )}
          </div>
        ) : (
          isNativeApp ? (
            <Link
              key={drill.title}
              href="/drills"
              className="lm-recommended-drill-fallback group flex min-h-[82px] items-center gap-3 rounded-xl border border-white/10 bg-zinc-950/80 p-3 transition hover:border-white/25"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-zinc-200">
                <Dumbbell className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-white">{drill.title}</span>
                {drill.description && (
                  <span className="mt-1 block line-clamp-2 text-xs leading-relaxed text-zinc-400">
                    {drill.description}
                  </span>
                )}
                <span className="mt-1 block text-[10px] font-bold uppercase tracking-[.13em] text-zinc-500">
                  View available drills
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500 transition group-hover:text-white" />
            </Link>
          ) : (
            <button
              key={drill.title}
              type="button"
              onClick={openDrill}
              className="lm-recommended-drill-fallback group flex min-h-[82px] w-full items-center gap-3 rounded-xl border border-white/10 bg-zinc-950/80 p-3 text-left transition hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-zinc-200">
                <Dumbbell className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-white">{drill.title}</span>
                {drill.description && <span className="mt-1 block line-clamp-2 text-xs leading-relaxed text-zinc-400">{drill.description}</span>}
                <span className="mt-1 block text-[10px] font-bold uppercase tracking-[.13em] text-zinc-500">Download the app to open</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500 transition group-hover:text-white" />
            </button>
          )
        );
      })}
      <Dialog open={downloadPromptOpen} onOpenChange={setDownloadPromptOpen}>
        <DialogContent className="border-zinc-800 bg-zinc-950 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-black">Open {selectedDrillTitle} in PLAYR1</DialogTitle>
            <DialogDescription className="text-zinc-300">
              Download the PLAYR1 app to open drill details, videos, and diagrams.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Button asChild className="w-full bg-orange-500 font-bold text-black hover:bg-orange-400">
              <a href="https://apps.apple.com/uy/app/playr1/id6760975698" target="_blank" rel="noopener noreferrer">
                Download on the App Store
              </a>
            </Button>
            <p className="text-center text-xs text-zinc-500">
              The Android Google Play link isn’t available yet.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
