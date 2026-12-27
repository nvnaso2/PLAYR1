import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { ArrowRight, Crown, Gift, RotateCcw } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { OnboardingPreviewMenu } from "@/components/onboarding-preview-menu";
import { ThreeForThreeIntroWorkoutCards } from "@/components/three-for-three-intro-workout-cards";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import logoLandscape from "@assets/PNG_image_auth_trimmed.png";
import introTrailer from "@assets/Welcome_To_PLAYR1_1781991119550.mp4";

export function OnboardingTrailerStep({ previewMode = false, popupPreview = false }: { previewMode?: boolean; popupPreview?: boolean }) {
  const [, navigate] = useLocation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const continuedRef = useRef(false);
  const [skipVisible, setSkipVisible] = useState(false);
  const [directPopupPreview] = useState(() =>
    previewMode
    && (popupPreview
      || (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("popup") === "3for3"))
  );
  const [videoEnded, setVideoEnded] = useState(directPopupPreview);
  const [continueError, setContinueError] = useState("");
  const finishWatching = () => {
    videoRef.current?.pause();
    setVideoEnded(true);
  };
  const replayTrailer = () => {
    const video = videoRef.current;
    if (!video) return;
    setVideoEnded(false);
    video.currentTime = 0;
    void video.play().catch(() => undefined);
  };
  const continueOnboarding = async () => {
    if (continuedRef.current) return;
    continuedRef.current = true;
    if (previewMode) {
      navigate("/admin/onboarding-preview?page=hub");
      return;
    }
    if (new URLSearchParams(window.location.search).get("onboarding") === "7day") {
      try {
        await apiRequest("POST", "/api/three-for-three/start", {});
        await queryClient.invalidateQueries({ queryKey: ["/api/player-setup"] });
        await queryClient.invalidateQueries({ queryKey: ["/api/three-for-three"] });
      } catch (error) {
        continuedRef.current = false;
        setContinueError(error instanceof Error ? error.message.replace(/^\d+:\s*/, "") : "Could not save your progress. Please try again.");
        return;
      }
      navigate("/hub");
      return;
    }
    navigate("/coach-p?welcomeWorkout=1");
  };

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setSkipVisible(true), 5000);
    if (directPopupPreview) {
      videoRef.current?.pause();
    } else {
      videoRef.current?.play().catch(() => undefined);
    }
    return () => window.clearTimeout(timeoutId);
  }, [directPopupPreview]);

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#090a0b] text-white" data-testid="onboarding-welcome-video-step">
      <video
        ref={videoRef}
        src={introTrailer}
        autoPlay={!directPopupPreview}
        controls
        muted
        playsInline
        preload="auto"
        onEnded={finishWatching}
        className="absolute inset-0 h-full w-full object-cover"
        aria-label="PLAYR1 welcome video"
      />
      {previewMode && <OnboardingPreviewMenu page={directPopupPreview ? "welcome-popup" : "welcome"} />}
      {skipVisible && !directPopupPreview && (
        <button
          type="button"
          onClick={finishWatching}
          className="absolute right-4 top-[calc(env(safe-area-inset-top,0px)+1rem)] inline-flex min-h-10 items-center gap-2 rounded-full border border-white/25 bg-[#101112]/80 px-4 text-[11px] font-extrabold uppercase tracking-[0.12em] text-white shadow-[0_8px_24px_rgba(0,0,0,.35)] backdrop-blur-md transition hover:border-orange-300/70 hover:bg-[#161718]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-200 sm:right-6"
          data-testid="button-skip-welcome-video"
        >
          Skip video
        </button>
      )}
      <Dialog open={videoEnded} onOpenChange={setVideoEnded}>
        <DialogContent className="max-w-[min(420px,calc(100vw-2rem))] overflow-hidden border border-orange-300/25 bg-[#080909] p-0 text-white shadow-[0_28px_100px_rgba(0,0,0,.8)] sm:rounded-[26px]" data-testid="dialog-three-for-three-intro">
          <div className="relative overflow-hidden px-5 pb-5 pt-7 sm:px-7 sm:pb-7 sm:pt-8">
            <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 h-56 w-56 rounded-full bg-orange-500/15 blur-3xl" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-16 h-48 w-48 rounded-full bg-orange-700/10 blur-3xl" />
            <DialogHeader className="relative items-center text-center">
              <img src={logoLandscape} alt="PLAYR1" className="mb-2 h-8 w-[156px] object-contain" />
              <DialogTitle className="font-heading text-[25px] font-black uppercase leading-none tracking-[-0.035em] sm:text-[29px]">Your 3 for 3 Challenge</DialogTitle>
              <DialogDescription className="mx-auto mt-2 max-w-[310px] text-[13px] leading-relaxed text-zinc-300 sm:text-sm">
                Complete three workouts in seven days and unlock a free week of PLAYR1 Pro.
              </DialogDescription>
            </DialogHeader>

            <ThreeForThreeIntroWorkoutCards />

            <div className="relative mt-3 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/[0.045] px-3.5 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,.12)] backdrop-blur-xl">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.08] text-white"><Gift className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-zinc-400">Your reward</p>
                <p className="mt-0.5 font-heading text-sm font-black uppercase tracking-wide text-white">7 days of PLAYR1 Pro</p>
              </div>
            </div>

            {continueError && <p role="alert" className="relative mt-3 rounded-xl border border-red-400/20 bg-red-400/[0.07] px-3 py-2 text-xs text-red-200">{continueError}</p>}
            <DialogFooter className="relative mt-5 flex-col gap-2 sm:flex-col">
              <Button type="button" onClick={continueOnboarding} className="min-h-12 w-full rounded-full border border-orange-200/80 bg-gradient-to-br from-orange-300 via-orange-500 to-orange-700 text-[11px] font-black uppercase tracking-[0.08em] text-zinc-950 shadow-[0_0_18px_rgba(249,115,22,.35)] transition hover:brightness-110 hover:shadow-[0_0_24px_rgba(249,115,22,.5)]" data-testid="button-continue-to-three-for-three">
                <span className="mr-1 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-orange-400/60 bg-[#150b06] text-orange-300">
                  <Crown className="h-4 w-4" aria-hidden="true" />
                </span>
                Start my challenge <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
              <Button type="button" variant="ghost" onClick={replayTrailer} className="min-h-9 w-full rounded-none bg-transparent text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400 shadow-none transition hover:bg-transparent hover:text-white" data-testid="button-rewatch-welcome-video">
                <RotateCcw className="mr-2 h-3.5 w-3.5" aria-hidden="true" /> Replay video
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}
