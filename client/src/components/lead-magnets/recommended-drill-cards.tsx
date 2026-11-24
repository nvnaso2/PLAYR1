import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, Apple, BookOpen, ChevronRight, Dumbbell, Target } from "lucide-react";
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
        <DialogContent className="max-h-[88dvh] overflow-y-auto border-white/10 bg-[#090909] text-white sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-4">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[1.2rem] bg-gradient-to-br from-orange-400 to-orange-700 shadow-lg shadow-orange-950/40">
                <Dumbbell className="h-8 w-8 text-black" strokeWidth={2.5} />
              </span>
              <span className="min-w-0 text-left">
                <span className="block text-lg font-black tracking-tight text-white">PLAYR1</span>
                <span className="block text-sm text-zinc-300">Basketball training by HANDLZ</span>
                <span className="mt-1 block text-xs text-zinc-500">Built around your game</span>
              </span>
            </div>
            <DialogTitle className="pt-5 text-2xl font-black tracking-tight">
              Keep building on your result
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-zinc-300">
              Start with <span className="font-semibold text-white">{selectedDrillTitle}</span>. Your quiz picked {uniqueDrills.length} drills for you—open them in PLAYR1 and build a custom training plan around what you want to improve.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 space-y-4">
            <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              {[
                { icon: Target, title: "Custom workouts for your goals", detail: "Build sessions around the parts of your game you want to improve." },
                { icon: BookOpen, title: "Courses that guide your progress", detail: "Follow structured training and know what to work on next." },
                { icon: Dumbbell, title: "A full library of drills", detail: "Open drill videos, diagrams, and coaching details in one place." },
                { icon: Activity, title: "Track reps and progress", detail: "Log your work and see your training add up over time." },
              ].map(({ icon: Icon, title, detail }) => (
                <div key={title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-500/10 text-orange-400">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-white">{title}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-zinc-400">{detail}</span>
                  </span>
                </div>
              ))}
            </div>
            <Button asChild className="h-auto w-full rounded-xl bg-white px-5 py-3 text-black hover:bg-zinc-200">
              <a href="https://apps.apple.com/uy/app/playr1/id6760975698" target="_blank" rel="noopener noreferrer">
                <Apple className="mr-3 h-7 w-7 fill-black" aria-hidden="true" />
                <span className="text-left">
                  <span className="block text-[10px] font-medium leading-tight">Download on the</span>
                  <span className="block text-lg font-bold leading-tight">App Store</span>
                </span>
              </a>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
