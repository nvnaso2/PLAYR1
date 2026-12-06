import { useEffect, useState } from "react";
import "@/components/lead-magnets/lead-magnets.css";
import { Link, useLocation } from "wouter";
import { ArrowLeft, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { LeadMagnetCatalog } from "@/components/lead-magnets/scouting-report-catalog";
import { RecommendedDrillCards } from "@/components/lead-magnets/recommended-drill-cards";
import { LeadMagnetPageHeader } from "@/components/lead-magnets/lead-magnet-page-header";
import { ConfidenceRealityCheckQuiz } from "@/components/lead-magnets/confidence-reality-check-quiz";
import { FootworkOpenShotsQuiz } from "@/components/lead-magnets/footwork-open-shots-quiz";
import { GameSpeedShootingQuiz } from "@/components/lead-magnets/game-speed-shooting-quiz";
import { LeadMagnetResultGate } from "@/components/lead-magnets/lead-magnet-result-gate";
import { clearLeadMagnetDraft, readLeadMagnetDraft, restoreLeadMagnetDraft } from "@/lib/lead-magnet-drafts";
import { apiRequest } from "@/lib/queryClient";
import { track } from "@/lib/track";
import { LEAD_MAGNET_IDS, type LeadMagnetAnswers, type LeadMagnetId } from "@shared/lead-magnet-submissions";
import {
  getShootingMechanicsOutcome,
  shootingMechanicsBranches,
  shootingMechanicsResults,
  type ShootingMechanicsBranch,
  type ShootingMechanicsOutcome,
} from "@/lib/shooting-mechanics-diagnostic";

const questionOneAnswers: Array<{
  branch: ShootingMechanicsBranch;
  text: string;
}> = [
  {
    branch: "spray",
    text: "I feel like I’m spraying the ball all over the place, with most of my misses left and right.",
  },
  {
    branch: "short",
    text: "Shooting feels like a chore, and most of my misses are short.",
  },
  {
    branch: "clunky",
    text: "My shot feels robotic or clunky, with friction keeping it from feeling natural and smooth.",
  },
];

const stepProgress = {
  question: "w-1/2",
  result: "w-full",
};

export default function LeadMagnetsPage({
  onboardingPreview = false,
  initialLeadMagnetId,
  onPreviewBack,
}: {
  onboardingPreview?: boolean;
  initialLeadMagnetId?: LeadMagnetId;
  onPreviewBack?: () => void;
} = {}) {
  const pathParts = window.location.pathname.split("/");
  const routeMagnetId = pathParts[1] === "lead-magnets" ? pathParts[2] : undefined;
  const appResume = new URLSearchParams(window.location.search).get("resume") === "app";
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [, navigate] = useLocation();
  const validRouteMagnet = LEAD_MAGNET_IDS.includes(routeMagnetId as LeadMagnetId)
    ? routeMagnetId as LeadMagnetId
    : null;
  const [resumeState, setResumeState] = useState<"loading" | "ready" | "error">(appResume ? "loading" : "ready");
  const [resumeError, setResumeError] = useState("");
  const initialShootingDraft = readLeadMagnetDraft("shooting-mechanics");
  const initialBranch = initialShootingDraft?.answers.q1 as ShootingMechanicsBranch | undefined;
  const initialSecondAnswer = initialBranch
    ? initialShootingDraft?.answers[`q2-${initialBranch}`]
    : undefined;
  const [branch, setBranch] = useState<ShootingMechanicsBranch | null>(initialBranch ?? null);
  const [secondAnswerId, setSecondAnswerId] = useState<string | null>(initialSecondAnswer ?? null);
  const [outcome, setOutcome] = useState<ShootingMechanicsOutcome | null>(
    initialBranch && initialSecondAnswer
      ? getShootingMechanicsOutcome(initialBranch, initialSecondAnswer)
      : null,
  );
  const [activeLeadMagnet, setActiveLeadMagnet] = useState<LeadMagnetId>(initialLeadMagnetId ?? validRouteMagnet ?? "shooting-mechanics");

  useEffect(() => {
    if (!appResume) {
      setResumeState("ready");
      return;
    }
    if (authLoading) return;
    if (!isAuthenticated || !user?.id || !validRouteMagnet) {
      setResumeError("Sign in to open your saved result in the app.");
      setResumeState("error");
      return;
    }

    let cancelled = false;
    apiRequest("GET", `/api/lead-magnets/latest?leadMagnetId=${encodeURIComponent(validRouteMagnet)}`)
      .then((response) => response.json())
      .then((payload: { submission?: { clientSubmissionId: string; leadMagnetId: LeadMagnetId; answers: LeadMagnetAnswers; resultId: string } | null }) => {
        const submission = payload?.submission;
        if (!submission || cancelled) {
          if (!cancelled) {
            setResumeError("We couldn't find a saved result for this quiz.");
            setResumeState("error");
          }
          return;
        }
        restoreLeadMagnetDraft({
          ...submission,
          userId: user.id,
          saved: true,
        });
        if (submission.leadMagnetId === "shooting-mechanics") {
          const restoredBranch = submission.answers.q1 as ShootingMechanicsBranch | undefined;
          const restoredAnswer = restoredBranch
            ? submission.answers[`q2-${restoredBranch}`]
            : undefined;
          setBranch(restoredBranch ?? null);
          setSecondAnswerId(restoredAnswer ?? null);
          setOutcome(restoredBranch && restoredAnswer
            ? getShootingMechanicsOutcome(restoredBranch, restoredAnswer)
            : null);
        }
        setResumeState("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setResumeError("We couldn't load your saved result. Please try again.");
        setResumeState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [appResume, authLoading, isAuthenticated, user?.id, validRouteMagnet]);

  useEffect(() => {
    if (isAuthenticated && !onboardingPreview) track("lead_magnets_browse_view");
  }, [isAuthenticated, onboardingPreview]);

  useEffect(() => {
    if (validRouteMagnet) setActiveLeadMagnet(validRouteMagnet);
  }, [validRouteMagnet]);
  useEffect(() => {
    if (onboardingPreview && initialLeadMagnetId) setActiveLeadMagnet(initialLeadMagnetId);
  }, [initialLeadMagnetId, onboardingPreview]);

  if (resumeState === "loading") {
    return <main className="flex min-h-[70dvh] items-center justify-center bg-black px-5 text-center text-zinc-200">Restoring your saved insight…</main>;
  }
  if (resumeState === "error") {
    return (
      <main className="flex min-h-[70dvh] flex-col items-center justify-center gap-3 bg-black px-5 text-center text-white">
        <p className="font-semibold">{resumeError}</p>
        <button type="button" onClick={() => navigate("/hub?onboarding=7day")} className="rounded-full bg-orange-500 px-5 py-3 text-sm font-bold text-black">
          Continue to the 7-day Hub
        </button>
      </main>
    );
  }

  const resetQuiz = () => {
    clearLeadMagnetDraft("shooting-mechanics");
    setBranch(null);
    setSecondAnswerId(null);
    setOutcome(null);
  };

  const chooseFirstAnswer = (selectedBranch: ShootingMechanicsBranch) => {
    setBranch(selectedBranch);
    setSecondAnswerId(null);
    setOutcome(null);
  };

  const chooseSecondAnswer = (answerId: string) => {
    if (!branch) return;
    const selectedOutcome = getShootingMechanicsOutcome(branch, answerId);
    if (!selectedOutcome) return;
    setSecondAnswerId(answerId);
    setOutcome(selectedOutcome);
  };

  const selectLeadMagnet = (selected: LeadMagnetId) => {
    setActiveLeadMagnet(selected);
    if (isAuthenticated) track("lead_magnet_selected", { lead_magnet: selected });
    navigate(`/lead-magnets/${selected}`);
  };

  const result = outcome ? shootingMechanicsResults[outcome] : null;
  const secondQuestion = branch ? shootingMechanicsBranches[branch] : null;

  if (!onboardingPreview && routeMagnetId && !validRouteMagnet) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 text-white">
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-black">Game insight not found</h1>
          <p className="mt-2 text-sm text-zinc-400">Choose one of the available PLAYR1 tools.</p>
          <Link href="/hub">
            <Button className="mt-5 bg-orange-500 font-bold text-black hover:bg-orange-400">Back to Hub</Button>
          </Link>
        </div>
      </main>
    );
  }

  if (!routeMagnetId && !onboardingPreview) {
    return <LeadMagnetCatalog onSelect={selectLeadMagnet} onBack={() => navigate("/hub")} />;
  }

  return (
    <main className="lm-page min-h-full bg-zinc-950 px-4 pb-10 pt-6 text-white sm:px-6 sm:pt-10" style={{ background: "#000" }}>
      <div className="mx-auto max-w-3xl">
        <div className="mx-auto max-w-2xl">
          <div className="lm-quiz min-w-0 max-w-2xl">
            <div id="shooting-mechanics" className={!result ? "lm-question-flow" : undefined} hidden={activeLeadMagnet !== "shooting-mechanics"}>
              <LeadMagnetPageHeader
                onBack={onboardingPreview ? onPreviewBack : undefined}
                onRetake={result ? resetQuiz : undefined}
                onPrevious={branch ? () => {
                  setBranch(null);
                  setSecondAnswerId(null);
                  setOutcome(null);
                } : undefined}
              />
            {!result ? (
          <section
            className="lm-question-panel overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/70"
            aria-labelledby="shooting-question"
            aria-live="polite"
          >
            <div className="border-b border-zinc-800 px-5 py-4 sm:px-6">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-zinc-300">
                  Question {branch ? "2" : "1"} of 2
                </p>
              </div>
              <div
                className="mt-3 h-1 overflow-hidden rounded-full bg-zinc-800"
                role="progressbar"
                aria-label={branch ? "Question 2 of 2" : "Question 1 of 2"}
                aria-valuemin={1}
                aria-valuemax={2}
                aria-valuenow={branch ? 2 : 1}
              >
                <div className={`h-full rounded-full bg-orange-500 transition-all ${stepProgress.question}`} />
              </div>
            </div>

            <div className="p-5 sm:p-6">
              {!branch ? (
                <>
                  <h2 id="shooting-question" className="text-xl font-black leading-snug sm:text-2xl">
                    When your shot feels off or inconsistent, what do you notice most?
                  </h2>
                  <p className="mt-2 text-sm text-zinc-500">Choose the one that sounds most like you.</p>
                  <div className="mt-5 space-y-2">
                    {questionOneAnswers.map((answer, index) => (
                      <button
                        key={answer.branch}
                        type="button"
                        onClick={() => chooseFirstAnswer(answer.branch)}
                        className="group flex w-full items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 text-left transition hover:border-orange-500/50 hover:bg-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-xs font-black text-orange-400">
                          0{index + 1}
                        </span>
                        <span className="min-w-0 flex-1 text-sm font-semibold leading-relaxed text-zinc-200">{answer.text}</span>
                      </button>
                    ))}
                  </div>
                </>
              ) : secondQuestion ? (
                <>
                  <h2 id="shooting-question" className="text-xl font-black leading-snug sm:text-2xl">
                    {secondQuestion.question}
                  </h2>
                  <p className="mt-2 text-sm text-zinc-500">Pick the feeling that fits best.</p>
                  <div className="mt-5 space-y-2">
                    {secondQuestion.answers.map((answer, index) => (
                      <button
                        key={answer.id}
                        type="button"
                        onClick={() => chooseSecondAnswer(answer.id)}
                        className="group flex w-full items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 text-left transition hover:border-orange-500/50 hover:bg-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-xs font-black text-orange-400">
                          0{index + 1}
                        </span>
                        <span className="min-w-0 flex-1 text-sm font-semibold leading-relaxed text-zinc-200">{answer.text}</span>
                      </button>
                    ))}
                  </div>
                </>
              ) : null}
            </div>
          </section>
        ) : (
          <section
            className="overflow-hidden rounded-2xl border border-orange-500/30 bg-zinc-900/70"
            aria-labelledby="shooting-result"
            aria-live="polite"
          >
            <div className="border-b border-zinc-800 bg-gradient-to-r from-orange-500/10 to-transparent px-5 py-4 sm:px-6">
              <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-orange-300">
                  <Check className="h-4 w-4" />
                  Insight complete
                </p>
                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-500">Result</span>
              </div>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-zinc-800" role="progressbar" aria-label="Check-in complete" aria-valuemin={0} aria-valuemax={100} aria-valuenow={100}>
                <div className={`h-full rounded-full bg-orange-500 ${stepProgress.result}`} />
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <LeadMagnetResultGate
                leadMagnetId="shooting-mechanics"
                resultId={outcome!}
                autoOpenAccount={activeLeadMagnet === "shooting-mechanics"}
                answers={{ q1: branch!, [`q2-${branch}`]: secondAnswerId! }}
              >
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-zinc-500">Your insight</p>
              <h2 id="shooting-result" className="mt-2 text-2xl font-black leading-tight text-white sm:text-3xl">
                {result.cue}
              </h2>
              <div className="mt-6">
                <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">Recommended drills</p>
                <RecommendedDrillCards drills={result.drills.map((title) => ({ title }))} />
              </div>
              </LeadMagnetResultGate>

            </div>
          </section>
            )}
            </div>
            <div id="footwork-open-shots" hidden={activeLeadMagnet !== "footwork-open-shots"}>
              <FootworkOpenShotsQuiz onBack={onboardingPreview ? onPreviewBack : undefined} active={activeLeadMagnet === "footwork-open-shots"} />
            </div>
            <div id="confidence-reality-check" hidden={activeLeadMagnet !== "confidence-reality-check"}>
              <ConfidenceRealityCheckQuiz onBack={onboardingPreview ? onPreviewBack : undefined} active={activeLeadMagnet === "confidence-reality-check"} />
            </div>
            <div id="game-speed-shooting" hidden={activeLeadMagnet !== "game-speed-shooting"}>
              <GameSpeedShootingQuiz onBack={onboardingPreview ? onPreviewBack : undefined} active={activeLeadMagnet === "game-speed-shooting"} />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}