import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, BookOpen, ChevronRight, Dumbbell } from "lucide-react";
import { Link, useLocation, useSearch } from "wouter";
import { Capacitor } from "@capacitor/core";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DrillCard } from "@/components/drill-card";
import { DrillLibraryAppIcon } from "@/components/drill-library-app-icon";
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
              <img
                src="/icons/icon-512x512.png"
                alt="PLAYR1 app icon"
                className="h-16 w-16 shrink-0 rounded-[1.2rem] border border-white/10 object-cover shadow-lg shadow-black/40"
              />
              <span className="min-w-0 text-left">
                <span className="block text-lg font-black tracking-tight text-white">PLAYR1</span>
                <span className="block text-sm text-zinc-400">Built by The PLAYR1 Project</span>
              </span>
            </div>
            <DialogTitle className="pt-5 text-2xl font-black tracking-tight">
              Keep building on your result
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-zinc-300">
              Start with <span className="font-semibold text-white">{selectedDrillTitle}</span>. Your quiz picked {uniqueDrills.length} drills for you to open in PLAYR1 and try, plus so much more in the app to help you keep improving.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 space-y-4">
            <div className="space-y-5">
              {[
                {
                  icon: <Dumbbell className="h-5 w-5 text-zinc-950" aria-hidden="true" />,
                  tile: "border border-white/80 bg-[linear-gradient(135deg,#fff,#f1f1ef_55%,#fff)] shadow-[0_0_0_1px_rgba(255,255,255,.24),0_0_18px_rgba(255,255,255,.18),0_0_34px_rgba(116,156,255,.16),0_0_42px_rgba(249,115,22,.10)]",
                  title: "Custom workouts for your goals",
                  detail: "Build sessions around the parts of your game you want to improve.",
                },
                {
                  icon: <BookOpen className="h-5 w-5 text-zinc-950" aria-hidden="true" />,
                  tile: "border border-sky-200/65 bg-gradient-to-br from-sky-300 via-sky-500 to-blue-700 shadow-[0_7px_22px_rgba(56,189,248,0.22)]",
                  title: "Courses that guide your progress",
                  detail: "Follow structured training and know what to work on next.",
                },
                {
                  icon: <DrillLibraryAppIcon className="h-10 w-10" />,
                  tile: "border border-orange-300/70 bg-gradient-to-br from-orange-300 via-orange-500 to-orange-700 shadow-[0_7px_22px_rgba(249,115,22,0.24)]",
                  title: "A full library of drills",
                  detail: "Open drill videos, diagrams, and coaching details in one place.",
                },
                {
                  icon: <BarChart3 className="h-5 w-5 text-zinc-950" aria-hidden="true" />,
                  tile: "border border-orange-300/70 bg-gradient-to-br from-orange-300 via-orange-500 to-orange-700 shadow-[0_7px_22px_rgba(249,115,22,0.24)]",
                  title: "Track reps and progress",
                  detail: "Log your work and see your training add up over time.",
                },
              ].map(({ icon, tile, title, detail }) => (
                <div key={title} className="flex items-start gap-3">
                  <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] ${tile}`}>
                    {icon}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-white">{title}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-zinc-400">{detail}</span>
                  </span>
                </div>
              ))}
            </div>
            <Button asChild variant="ghost" className="h-auto w-full rounded-xl bg-white px-5 py-3 text-black shadow-none hover:bg-zinc-200">
              <a href="https://apps.apple.com/uy/app/playr1/id6760975698" target="_blank" rel="noopener noreferrer">
                <svg className="mr-3 h-7 w-7 fill-current" viewBox="0 0 384 512" aria-hidden="true">
                  <path d="M318.7 268.7c-.2-36.7 16.4-64.3 50-84.7-18.8-26.9-47.2-41.7-85-44.6-36-2.8-75.1 20.9-89.9 20.9-15.6 0-50.2-19.9-77.7-19.9C59.3 141.3 0 183.1 0 268.6c0 25.3 4.6 51.5 13.8 78.5 12.3 36.7 56.6 126.7 102.9 125.2 24.2-.6 41.2-17.2 75.2-17.2 33 0 48.6 17.2 75.7 17.2 46.7-.7 86.8-82.5 98.5-119.2-62.6-29.5-47.4-82.8-47.4-84.4zM262.5 104.5c27.7-32.9 25.2-62.9 24.4-73.5-24.5 1.4-52.8 16.7-68.9 34.9-17.7 19.6-28.1 43.8-25.9 70.9 26.5 2 50.7-11.5 70.4-32.3z" />
                </svg>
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
