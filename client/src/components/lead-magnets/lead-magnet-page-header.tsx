import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { LeadMagnetResultActions } from "@/components/lead-magnets/lead-magnet-result-actions";

export function LeadMagnetPageHeader({
  onBack,
  onRetake,
}: {
  onBack?: () => void;
  onRetake?: () => void;
}) {
  return (
    <header className="lm-page-toolbar">
      {onBack ? (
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
      {onRetake ? <LeadMagnetResultActions onRetake={onRetake} /> : <span aria-hidden="true" />}
    </header>
  );
}
