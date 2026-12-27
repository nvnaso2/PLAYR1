import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { ArrowRight } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { OnboardingPreviewMenu } from "@/components/onboarding-preview-menu";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import introTrailer from "@assets/Welcome_To_PLAYR1_1781991119550.mp4";

export function OnboardingTrailerStep({ previewMode = false }: { previewMode?: boolean }) {
  const [, navigate] = useLocation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const continuedRef = useRef(false);
  const [skipVisible, setSkipVisible] = useState(false);
  const [directPopupPreview] = useState(() =>
    previewMode
    && typeof window !== "undefined"
    && new URLSearchParams(window.location.search).get("popup") === "3for3"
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
        autoPlay
        controls
        muted
        playsInline
        preload="auto"
        onEnded={finishWatching}
        className="absolute inset-0 h-full w-full object-cover"
        aria-label="PLAYR1 welcome video"
      />
      {previewMode && <OnboardingPreviewMenu page="welcome" />}
      {skipVisible && (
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
        <DialogContent className="max-w-sm overflow-hidden border border-orange-300/20 bg-[linear-gradient(145deg,#171615,#0b0c0d_62%)] p-5 text-white shadow-[0_24px_80px_rgba(0,0,0,.65)] sm:p-6" data-testid="dialog-three-for-three-intro">
          <DialogHeader>
            <p className="mb-1 text-[9px] font-black uppercase tracking-[0.22em] text-orange-300">PLAYR1 · Challenge</p>
            <DialogTitle className="font-heading text-xl font-black uppercase tracking-[-0.02em]">Your 3 for 3 Challenge</DialogTitle>
            <DialogDescription className="text-[13px] leading-relaxed text-zinc-300">
              Finish all three workouts within seven days to earn one extra week of Pro. This one-time reward does not renew or charge you.
            </DialogDescription>
          </DialogHeader>
          {continueError && <p role="alert" className="rounded-lg border border-red-400/20 bg-red-400/[0.07] px-3 py-2 text-xs text-red-200">{continueError}</p>}
          <DialogFooter className="mt-1 gap-2 sm:flex-col">
            <Button type="button" variant="outline" onClick={replayTrailer} className="min-h-11 rounded-xl border-white/15 bg-white/[0.025] text-[11px] font-bold uppercase tracking-wide text-zinc-100 transition hover:border-white/25 hover:bg-white/[0.07] hover:text-white" data-testid="button-rewatch-welcome-video">
              Replay video
            </Button>
            <Button type="button" onClick={continueOnboarding} className="min-h-11 rounded-xl bg-orange-500 text-[11px] font-black uppercase tracking-wide text-black shadow-[0_5px_18px_rgba(234,88,12,.18)] transition hover:bg-orange-400" data-testid="button-continue-to-three-for-three">
              Continue to the Hub <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
