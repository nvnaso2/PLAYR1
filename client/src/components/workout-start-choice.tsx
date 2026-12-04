import { useRef, useState } from "react";
import { Play } from "lucide-react";

type WorkoutStartChoiceProps = {
  onRegular: () => void;
  onPro: () => void;
  initiallyOpen?: boolean;
};

export function WorkoutStartChoice({
  onRegular,
  onPro,
  initiallyOpen = false,
}: WorkoutStartChoiceProps) {
  const [isOpen, setIsOpen] = useState(initiallyOpen);
  const regularButtonRef = useRef<HTMLButtonElement>(null);

  const revealChoices = () => {
    setIsOpen(true);
    window.requestAnimationFrame(() => regularButtonRef.current?.focus());
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        className="group flex min-h-[94px] w-full cursor-pointer flex-row items-center gap-2.5 rounded-xl border border-orange-400/60 bg-gradient-to-br from-orange-500 to-orange-700 p-3 text-left text-white shadow-lg shadow-orange-950/30 transition hover:from-orange-400 hover:to-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] sm:min-h-[132px] sm:flex-col sm:items-start sm:gap-3 sm:p-4"
        onClick={revealChoices}
        data-testid="action-start-workout"
        aria-label="Start a workout"
        aria-expanded={false}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-white via-zinc-300 to-white p-[2px] sm:h-10 sm:w-10">
          <span className="flex h-full w-full items-center justify-center rounded-[6px] bg-black">
            <Play className="h-4 w-4 fill-current" />
          </span>
        </span>
        <span>
          <span className="block font-heading text-[11px] uppercase leading-tight tracking-wide sm:text-sm">Start Workout</span>
          <span className="mt-0.5 hidden text-[11px] text-orange-50/80 sm:block">Select drills and go</span>
        </span>
      </button>
    );
  }

  return (
    <div
      id="workout-start-choice-options"
      className="workout-start-choice grid min-h-[94px] w-full grid-cols-2 gap-1.5 sm:min-h-[132px] sm:gap-2"
      role="group"
      aria-label="Choose workout type"
      aria-live="polite"
    >
      <style>{`
        .workout-start-choice > button {
          animation-duration: 420ms;
          animation-timing-function: cubic-bezier(.2,.8,.2,1);
          animation-fill-mode: both;
        }
        .workout-start-choice__regular {
          animation-name: workout-choice-split-left;
          transform-origin: right center;
        }
        .workout-start-choice__pro {
          animation-name: workout-choice-split-right;
          transform-origin: left center;
          animation-delay: 35ms;
        }
        @keyframes workout-choice-split-left {
          from { opacity: .55; transform: translateX(22%) scaleX(.84); }
          to { opacity: 1; transform: translateX(0) scaleX(1); }
        }
        @keyframes workout-choice-split-right {
          from { opacity: .55; transform: translateX(-22%) scaleX(.84); }
          to { opacity: 1; transform: translateX(0) scaleX(1); }
        }
        @media (prefers-reduced-motion: reduce) {
          .workout-start-choice > button { animation: none !important; transition: none !important; }
        }
      `}</style>
      <button
        ref={regularButtonRef}
        type="button"
        className="workout-start-choice__regular flex min-h-[94px] min-w-0 items-center justify-center rounded-xl border border-white/20 bg-zinc-950 px-1.5 text-center font-heading text-[11px] font-black uppercase tracking-wide text-white shadow-lg transition hover:border-white/55 hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:min-h-[132px] sm:text-base"
        onClick={onRegular}
        data-testid="action-start-workout-regular"
        aria-label="Regular workout"
      >
        Regular
      </button>
      <button
        type="button"
        className="workout-start-choice__pro flex min-h-[94px] min-w-0 items-center justify-center rounded-xl border border-orange-300/70 bg-gradient-to-br from-orange-400 to-orange-600 px-1.5 text-center font-heading text-[11px] font-black uppercase tracking-wide text-black shadow-lg transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-200 focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:min-h-[132px] sm:text-base"
        onClick={onPro}
        data-testid="action-start-workout-pro"
        aria-label="Pro workout builder"
      >
        Pro
      </button>
    </div>
  );
}
