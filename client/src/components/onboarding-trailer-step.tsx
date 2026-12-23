import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { ArrowRight } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { OnboardingPreviewMenu } from "@/components/onboarding-preview-menu";
import introTrailer from "@assets/Welcome_To_PLAYR1_1781991119550.mp4";

export function OnboardingTrailerStep({ previewMode = false }: { previewMode?: boolean }) {
  const [, navigate] = useLocation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const continuedRef = useRef(false);
  const [skipVisible, setSkipVisible] = useState(false);
  const [continueError, setContinueError] = useState("");
  const continueOnboarding = async () => {
    if (continuedRef.current) return;
    continuedRef.current = true;
    if (previewMode) {
      navigate("/admin/onboarding-preview?page=hub");
      return;
    }
    if (new URLSearchParams(window.location.search).get("onboarding") === "7day") {
      try {
        await apiRequest("PUT", "/api/player-setup", { answers: { sevenDaySignupStage: "journey", leadMagnetOnboardingDay: 1 } });
        await queryClient.invalidateQueries({ queryKey: ["/api/player-setup"] });
      } catch (error) {
        continuedRef.current = false;
        setContinueError(error instanceof Error ? error.message.replace(/^\d+:\s*/, "") : "Could not save your progress. Please try again.");
        return;
      }
      navigate("/hub?onboarding=7day&day=1");
      return;
    }
    navigate("/coach-p?welcomeWorkout=1");
  };

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setSkipVisible(true), 5000);
    videoRef.current?.play().catch(() => undefined);
    return () => window.clearTimeout(timeoutId);
  }, []);

  return (
    <main className="fixed inset-0 overflow-hidden bg-black text-white" data-testid="onboarding-welcome-video-step">
      <video
        ref={videoRef}
        src={introTrailer}
        autoPlay
        muted
        playsInline
        preload="auto"
        onEnded={continueOnboarding}
        className="absolute inset-0 h-full w-full object-cover"
        aria-label="PLAYR1 welcome video"
      />
      {previewMode && <OnboardingPreviewMenu page="welcome" />}
      {skipVisible && (
        <button
          type="button"
          onClick={continueOnboarding}
          className="absolute bottom-[calc(env(safe-area-inset-bottom,0px)+1.25rem)] right-5 inline-flex min-h-10 items-center gap-2 rounded-full border border-white/45 bg-black/45 px-4 text-xs font-bold text-white/95 shadow-lg backdrop-blur transition hover:bg-black/70"
          data-testid="button-skip-welcome-video"
        >
          Skip <ArrowRight className="h-3.5 w-3.5" />
        </button>
      )}
      {continueError && (
        <div className="absolute bottom-[calc(env(safe-area-inset-bottom,0px)+4.5rem)] right-5 flex max-w-[calc(100%-2.5rem)] items-center gap-3 rounded-full border border-red-300/30 bg-black/80 px-4 py-2 text-xs text-red-100 shadow-lg backdrop-blur" role="alert">
          <span className="truncate">{continueError}</span>
          <button type="button" onClick={continueOnboarding} className="shrink-0 font-bold underline underline-offset-2">Try again</button>
        </div>
      )}
    </main>
  );
}
