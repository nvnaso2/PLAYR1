import { RotateCcw } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { DrillLibraryAppIcon } from "@/components/drill-library-app-icon";

export function LeadMagnetResultActions({ onRetake }: { onRetake: () => void }) {
  return (
    <div className="lm-result-actions" aria-label="Insight actions">
      <Link href="/drills" className="lm-result-library-button" aria-label="Open Drill Library" title="Drill Library">
        <DrillLibraryAppIcon className="h-10 w-10" />
      </Link>
      <Button
        type="button"
        variant="outline"
        onClick={onRetake}
        className="lm-result-retake-button"
        aria-label="Retake quiz"
        title="Retake quiz"
      >
        <RotateCcw className="h-4 w-4" />
      </Button>
    </div>
  );
}
