import { useRef, useState } from "react";
import { Play, Sparkles } from "lucide-react";

function BasketballMark({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className} fill="none">
      <circle cx="32" cy="32" r="25" stroke="currentColor" strokeWidth="2.5" />
      <path d="M32 7c-10 8-15 17-15 25s5 17 15 25M32 7c10 8 15 17 15 25s-5 17-15 25M8 24c8 6 16 8 24 8s16-2 24-8M8 40c8-6 16-8 24-8s16 2 24 8" stroke="currentColor" strokeWidth="2.2" />
    </svg>
  );
}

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
        className="workout-start-choice__regular group/regular relative isolate flex min-h-[94px] min-w-0 items-center justify-center overflow-hidden rounded-xl border border-orange-200/80 bg-gradient-to-br from-orange-400 via-orange-500 to-orange-700 px-1.5 text-center font-heading text-[11px] font-black uppercase tracking-wide text-black shadow-lg shadow-orange-950/40 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-100 focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:min-h-[132px] sm:text-base"
        onClick={onRegular}
        data-testid="action-start-workout-regular"
        aria-label="Regular workout"
      >
        <BasketballMark className="absolute -bottom-4 -right-4 z-[-1] h-[4.75rem] w-[4.75rem] text-black/35 transition-transform duration-500 group-hover/regular:rotate-12 sm:h-24 sm:w-24" />
        <span className="relative z-10 flex items-center gap-1.5 drop-shadow-sm">
          <BasketballMark className="h-4 w-4 shrink-0 text-black/75 sm:h-5 sm:w-5" />
          Regular
        </span>
      </button>
      <button
        type="button"
        className="workout-start-choice__pro group/pro relative isolate flex min-h-[94px] min-w-0 items-center justify-center overflow-hidden rounded-xl border border-amber-200 bg-gradient-to-br from-amber-300 via-orange-500 to-orange-700 px-1.5 text-center font-heading text-[11px] font-black uppercase tracking-wide text-black shadow-[0_8px_22px_rgba(194,65,12,.42)] ring-1 ring-orange-200/50 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-100 focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:min-h-[132px] sm:text-base"
        onClick={onPro}
        data-testid="action-start-workout-pro"
        aria-label="Pro workout builder"
      >
        <span className="absolute inset-0 z-[-1] bg-[linear-gradient(135deg,rgba(255,255,255,.18),transparent_42%,rgba(67,20,7,.28))]" />
        <BasketballMark className="absolute -bottom-4 -right-4 z-[-1] h-[4.75rem] w-[4.75rem] text-black/30 transition-transform duration-500 group-hover/pro:-rotate-12 sm:h-24 sm:w-24" />
        <Sparkles className="absolute right-1.5 top-1.5 h-3.5 w-3.5 text-amber-50 drop-shadow-[0_0_5px_rgba(255,255,255,.7)] sm:right-2 sm:top-2 sm:h-4 sm:w-4" aria-hidden="true" />
        <span className="relative z-10 flex items-center gap-1.5 drop-shadow-sm">
          <BasketballMark className="h-4 w-4 shrink-0 text-black/75 sm:h-5 sm:w-5" />
          Pro
        </span>
      </button>
    </div>
  );
}
