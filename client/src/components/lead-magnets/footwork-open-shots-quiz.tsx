import { useState } from "react";
import "@/components/lead-magnets/lead-magnets.css";
import { ArrowLeft, Check } from "lucide-react";
import { LeadMagnetResultGate } from "@/components/lead-magnets/lead-magnet-result-gate";
import { RecommendedDrillCards } from "@/components/lead-magnets/recommended-drill-cards";
import { LeadMagnetPageHeader } from "@/components/lead-magnets/lead-magnet-page-header";
import { clearLeadMagnetDraft, readLeadMagnetDraft } from "@/lib/lead-magnet-drafts";
import {
  footworkFollowUpQuestions,
  footworkResults,
  footworkShotSources,
  getFootworkOutcome,
  type FootworkOutcome,
  type FootworkShotSource,
} from "@/lib/footwork-open-shots-diagnostic";

type QuizStep = 1 | 2 | 3;

const shotSourceQuestion = "Where do the majority of your shots come from?";

export function FootworkOpenShotsQuiz({ onBack, active = true }: { onBack?: () => void; active?: boolean } = {}) {
  const [restored] = useState(() => {
    const draft = readLeadMagnetDraft("footwork-open-shots");
    const answers = draft?.answers;
    const shotSource = answers?.q2 as FootworkShotSource | undefined;
    const followUpAnswerId = shotSource ? answers?.[`q3-${shotSource}`] : undefined;
    const outcome = shotSource && followUpAnswerId ? getFootworkOutcome(shotSource, followUpAnswerId) : null;
    return {
      legacyRole: outcome ? answers?.q1 ?? null : null,
      shotSource: shotSource ?? null,
      followUpAnswerId: followUpAnswerId ?? null,
      outcome,
      step: outcome ? 3 as QuizStep : shotSource ? 2 as QuizStep : 1 as QuizStep,
    };
  });
  const [step, setStep] = useState<QuizStep>(restored.step);
  const [legacyRole, setLegacyRole] = useState<string | null>(restored.legacyRole);
  const [shotSource, setShotSource] = useState<FootworkShotSource | null>(restored.shotSource);
  const [followUpAnswerId, setFollowUpAnswerId] = useState<string | null>(restored.followUpAnswerId);
  const [outcome, setOutcome] = useState<FootworkOutcome | null>(restored.outcome);

  const result = outcome ? footworkResults[outcome] : null;
  const followUp = shotSource ? footworkFollowUpQuestions[shotSource] : null;
  const progressValue = step === 3 ? 100 : Math.round((step / 2) * 100);

  const chooseShotSource = (selectedSource: FootworkShotSource) => {
    setLegacyRole(null);
    setShotSource(selectedSource);
    setFollowUpAnswerId(null);
    setOutcome(null);
    setStep(2);
  };

  const chooseFollowUp = (answerId: string) => {
    if (!shotSource) return;
    const selectedOutcome = getFootworkOutcome(shotSource, answerId);
    if (!selectedOutcome) return;
    if (answerId !== followUpAnswerId) setLegacyRole(null);
    setOutcome(selectedOutcome);
    setFollowUpAnswerId(answerId);
    setStep(3);
  };

  const goBack = () => {
    if (step === 3) {
      setOutcome(null);
      setStep(2);
    } else if (step === 2) {
      setStep(1);
    }
  };

  const resetQuiz = () => {
    clearLeadMagnetDraft("footwork-open-shots");
    setStep(1);
    setLegacyRole(null);
    setShotSource(null);
    setFollowUpAnswerId(null);
    setOutcome(null);
  };

  const question = step === 1 ? shotSourceQuestion : followUp?.question;

  return (
    <div className={!result ? "lm-quiz lm-question-flow" : "lm-quiz"}>
      <LeadMagnetPageHeader
        onBack={onBack}
        onRetake={result ? resetQuiz : undefined}
        onPrevious={!result && step > 1 ? goBack : undefined}
      />

      {!result ? (
        <section
          className="lm-question-panel overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/70"
          aria-labelledby="footwork-question"
          aria-live="polite"
        >
          <div className="border-b border-zinc-800 px-5 py-4 sm:px-6">
              <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-zinc-300">
                Question {step} of 2
              </p>
            </div>
            <div
              className="mt-3 h-1 overflow-hidden rounded-full bg-zinc-800"
              role="progressbar"
              aria-label={`Question ${step} of 2`}
              aria-valuemin={1}
              aria-valuemax={2}
              aria-valuenow={step}
            >
              <div
                className="h-full rounded-full bg-orange-500 transition-all"
                style={{ width: `${progressValue}%` }}
              />
            </div>
          </div>

          <div className="p-5 sm:p-6">
            <h3 id="footwork-question" className="text-xl font-black leading-snug sm:text-2xl">
              {question}
            </h3>
            <p className="mt-2 text-sm text-zinc-500">Choose the option that fits you best.</p>
            <div className="mt-5 space-y-2">
              {step === 1 && footworkShotSources.map((answer, index) => (
                <button
                  key={answer.id}
                  type="button"
                  onClick={() => chooseShotSource(answer.id)}
                  className="group flex w-full items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 text-left transition hover:border-orange-500/50 hover:bg-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-xs font-black text-orange-400">
                    0{index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-zinc-200">{answer.label}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-zinc-400">{answer.description}</span>
                  </span>
                </button>
              ))}

              {step === 2 && followUp?.answers.map((answer, index) => (
                <button
                  key={answer.id}
                  type="button"
                  onClick={() => chooseFollowUp(answer.id)}
                  className="group flex w-full items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 text-left transition hover:border-orange-500/50 hover:bg-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-xs font-black text-orange-400">
                    0{index + 1}
                  </span>
                  <span className="min-w-0 flex-1 text-sm font-semibold leading-relaxed text-zinc-200">{answer.text}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <section
          className="overflow-hidden rounded-2xl border border-orange-500/30 bg-zinc-900/70"
          aria-labelledby="footwork-result"
          aria-live="polite"
        >
          <div className="border-b border-zinc-800 bg-gradient-to-r from-orange-500/10 to-transparent px-5 py-4 sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-orange-300">
                <Check className="h-4 w-4" />
                Insight complete
              </p>
              <button
                type="button"
                onClick={goBack}
                className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-500 transition hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            </div>
            <div
              className="mt-3 h-1 overflow-hidden rounded-full bg-zinc-800"
              role="progressbar"
              aria-label="Check-in complete"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={100}
            >
              <div className="h-full w-full rounded-full bg-orange-500" />
            </div>
          </div>

          <div className="p-5 sm:p-6">
            <LeadMagnetResultGate
              leadMagnetId="footwork-open-shots"
              resultId={outcome!}
              autoOpenAccount={active}
              answers={{
                ...(legacyRole ? { q1: legacyRole } : {}),
                q2: shotSource!,
                [`q3-${shotSource!}`]: followUpAnswerId!,
              }}
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-zinc-500">Your insight</p>
              <h3 id="footwork-result" className="mt-2 text-2xl font-black leading-tight text-white sm:text-3xl">
                {result.title}
              </h3>
              <div className="mt-6">
                <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">Recommended drills</p>
                <RecommendedDrillCards drills={result.drills.map((title) => ({ title }))} />
              </div>
            </LeadMagnetResultGate>
          </div>
        </section>
      )}
    </div>
  );
}