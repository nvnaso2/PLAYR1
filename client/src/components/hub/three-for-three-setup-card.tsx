import type { ReactNode } from "react";
import { Check, ChevronRight, Play } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

type ThreeForThreeSetupCardProps = {
  icon: ReactNode;
  title: string;
  actionLabel: string;
  completed?: boolean;
  disabled?: boolean;
  onClick: () => void;
  testId: string;
};

export function ThreeForThreeSetupCard({
  icon,
  title,
  actionLabel,
  completed = false,
  disabled = false,
  onClick,
  testId,
}: ThreeForThreeSetupCardProps) {
  return (
    <Card className="group flex h-full min-h-0 flex-col overflow-hidden border-white/10 bg-black text-white shadow-[0_8px_24px_rgba(0,0,0,0.25)] transition-all hover:border-white/70 hover:shadow-[0_12px_30px_rgba(255,255,255,0.05)]">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={completed ? `${title} completed` : actionLabel}
        data-testid={testId}
        className="flex h-full min-h-0 w-full flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:cursor-default"
      >
        <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-white">
          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-orange-200 bg-orange-50 text-orange-600">
            {icon}
          </span>
          <span className="absolute inset-0 flex items-center justify-center bg-transparent transition-colors group-hover:bg-black/20">
            <span className="flex h-11 w-11 scale-90 items-center justify-center rounded-full border border-white/25 bg-zinc-950/70 text-orange-300 opacity-0 shadow-lg backdrop-blur-md transition-all group-hover:scale-100 group-hover:border-white/60 group-hover:bg-zinc-950/90 group-hover:opacity-100">
              {completed ? <Check className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
            </span>
          </span>
        </div>
        <CardContent className="flex min-h-[48px] shrink-0 flex-col justify-center gap-1 bg-black p-1.5">
          <h3 className="line-clamp-2 text-[10px] font-semibold leading-tight transition-colors group-hover:text-primary">
            {title}
          </h3>
          <span className="flex min-w-0 items-center gap-1.5 text-[8px] text-zinc-400">
            <span className={completed ? "text-emerald-300" : "text-orange-300"}>{completed ? "Complete" : actionLabel}</span>
            {!completed && <ChevronRight className="h-3 w-3" aria-hidden="true" />}
          </span>
        </CardContent>
      </button>
    </Card>
  );
}
