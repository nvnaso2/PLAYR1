import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { LeadMagnetResultActions } from "@/components/lead-magnets/lead-magnet-result-actions";

export function LeadMagnetPageHeader({
  onBack,
  onRetake,
  onPrevious,
}: {
  onBack?: () => void;
  onRetake?: () => void;
  onPrevious?: () => void;
}) {
  return (
    <header className="lm-page-toolbar">
      {onPrevious ? (
        <button type="button" onClick={onPrevious} className="lm-question-back-button">
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
      ) : onBack ? (
        <button type="button" onClick={onBack} className="lm-quiz-hub-button" aria-label="Back to Game Insights quizzes" title="Back to quizzes">
          <ArrowLeft className="h-4 w-4" />
        </button>
      ) : (
        <Link
          href="/lead-magnets"
          className="lm-quiz-hub-button"
          data-testid="button-back-to-lead-magnets"
          aria-label="Back to Game Insights quizzes"
          title="Back to quizzes"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
      )}
      {onRetake ? <LeadMagnetResultActions onRetake={onRetake} /> : !onPrevious ? <span aria-hidden="true" /> : null}
    </header>
  );
}
