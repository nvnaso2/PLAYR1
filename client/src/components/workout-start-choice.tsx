import { useCallback, useEffect, useRef, useState } from "react";
import { Crown, Play } from "lucide-react";
import { Playr1Logo } from "@/components/playr1-logo";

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
  const [isClosing, setIsClosing] = useState(false);
  const [isReturning, setIsReturning] = useState(false);
  const optionsRef = useRef<HTMLDivElement>(null);
  const triggerButtonRef = useRef<HTMLButtonElement>(null);
  const regularButtonRef = useRef<HTMLButtonElement>(null);
  const closeTimeoutRef = useRef<number | null>(null);
  const returnTimeoutRef = useRef<number | null>(null);
  const focusTriggerAfterCloseRef = useRef(false);

  const closeChoices = useCallback(() => {
    if (!isOpen || isClosing) return;

    setIsClosing(true);
    closeTimeoutRef.current = window.setTimeout(() => {
      closeTimeoutRef.current = null;
      setIsOpen(false);
      setIsClosing(false);
      setIsReturning(true);
      if (focusTriggerAfterCloseRef.current) {
        focusTriggerAfterCloseRef.current = false;
        window.requestAnimationFrame(() => triggerButtonRef.current?.focus());
      }
      returnTimeoutRef.current = window.setTimeout(() => {
        returnTimeoutRef.current = null;
        setIsReturning(false);
      }, 280);
    }, 240);
  }, [isClosing, isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !optionsRef.current?.contains(event.target)) {
        closeChoices();
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        focusTriggerAfterCloseRef.current = true;
        closeChoices();
      }
    };

    document.addEventListener("pointerdown", closeOnOutsidePointer);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [closeChoices, isOpen]);

  useEffect(() => () => {
    if (closeTimeoutRef.current !== null) window.clearTimeout(closeTimeoutRef.current);
    if (returnTimeoutRef.current !== null) window.clearTimeout(returnTimeoutRef.current);
  }, []);

  const revealChoices = () => {
    setIsOpen(true);
    window.requestAnimationFrame(() => regularButtonRef.current?.focus());
  };

  if (!isOpen) {
    return (
      <>
        <style>{`
          .workout-start-choice__trigger-return {
            animation: workout-choice-return 280ms cubic-bezier(.2,.8,.2,1) both;
          }
          @keyframes workout-choice-return {
            from { opacity: .7; transform: scale(.94); }
            to { opacity: 1; transform: scale(1); }
          }
          @media (prefers-reduced-motion: reduce) {
            .workout-start-choice__trigger-return { animation: none !important; }
          }
        `}</style>
        <button
          type="button"
          ref={triggerButtonRef}
          className={`group flex min-h-[94px] w-full cursor-pointer flex-row items-center gap-2.5 rounded-xl border border-orange-400/60 bg-gradient-to-br from-orange-500 to-orange-700 p-3 text-left text-white shadow-lg shadow-orange-950/30 transition hover:from-orange-400 hover:to-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] sm:min-h-[132px] sm:flex-col sm:items-start sm:gap-3 sm:p-4 ${isReturning ? "workout-start-choice__trigger-return" : ""}`}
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
      </>
    );
  }

  return (
    <div
      id="workout-start-choice-options"
      ref={optionsRef}
      className={`workout-start-choice grid min-h-[94px] w-full grid-cols-2 gap-1.5 sm:min-h-[132px] sm:gap-2 ${isClosing ? "workout-start-choice--closing" : ""}`}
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
        .workout-start-choice--closing > button {
          animation-duration: 240ms;
          animation-timing-function: cubic-bezier(.4,0,.2,1);
          animation-fill-mode: forwards;
          pointer-events: none;
        }
        .workout-start-choice--closing .workout-start-choice__regular {
          animation-name: workout-choice-close-left;
          animation-delay: 0ms;
        }
        .workout-start-choice--closing .workout-start-choice__pro {
          animation-name: workout-choice-close-right;
          animation-delay: 0ms;
        }
        .workout-start-choice__trigger-return {
          animation: workout-choice-return 280ms cubic-bezier(.2,.8,.2,1) both;
        }
        @keyframes workout-choice-split-left {
          from { opacity: .55; transform: translateX(22%) scaleX(.84); }
          to { opacity: 1; transform: translateX(0) scaleX(1); }
        }
        @keyframes workout-choice-split-right {
          from { opacity: .55; transform: translateX(-22%) scaleX(.84); }
          to { opacity: 1; transform: translateX(0) scaleX(1); }
        }
        @keyframes workout-choice-close-left {
          from { opacity: 1; transform: translateX(0) scaleX(1); }
          to { opacity: 0; transform: translateX(14%) scaleX(.82); }
        }
        @keyframes workout-choice-close-right {
          from { opacity: 1; transform: translateX(0) scaleX(1); }
          to { opacity: 0; transform: translateX(-14%) scaleX(.82); }
        }
        @keyframes workout-choice-return {
          from { opacity: .7; transform: scale(.94); }
          to { opacity: 1; transform: scale(1); }
        }
        @media (prefers-reduced-motion: reduce) {
          .workout-start-choice > button { animation: none !important; transition: none !important; }
          .workout-start-choice__trigger-return { animation: none !important; }
        }
      `}</style>
      <button
        ref={regularButtonRef}
        type="button"
        className="workout-start-choice__regular group/regular relative isolate flex min-h-[98px] min-w-0 items-center justify-center overflow-hidden rounded-xl border-[3px] border-white bg-black px-1.5 text-center text-white shadow-[0_0_16px_rgba(255,255,255,.16)] transition hover:shadow-[0_0_24px_rgba(255,255,255,.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:min-h-[140px]"
        onClick={onRegular}
        data-testid="action-start-workout-regular"
        aria-label="Regular workout"
        disabled={isClosing}
      >
        <span className="relative z-10 flex items-center justify-center">
          <Playr1Logo className="h-5 w-[76px] object-contain transition-transform duration-300 group-hover/regular:scale-105 sm:h-6 sm:w-[92px]" />
        </span>
      </button>
      <button
        type="button"
        className="workout-start-choice__pro group/pro relative isolate flex min-h-[98px] min-w-0 items-center justify-center overflow-hidden rounded-xl border border-orange-100 bg-gradient-to-br from-orange-300 via-orange-500 to-orange-600 px-1.5 text-center text-black shadow-[0_0_18px_rgba(249,115,22,.48)] ring-1 ring-white/70 transition hover:brightness-110 hover:shadow-[0_0_26px_rgba(249,115,22,.62)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-100 focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:min-h-[140px]"
        onClick={onPro}
        data-testid="action-start-workout-pro"
        aria-label="Pro workout builder"
        disabled={isClosing}
      >
        <span className="absolute inset-0 z-[-1] bg-[linear-gradient(145deg,rgba(255,255,255,.28),transparent_45%,rgba(124,45,18,.15))]" />
        <span className="relative z-10 flex flex-col items-center gap-1 whitespace-nowrap font-sans text-[10px] font-extrabold leading-none tracking-tight sm:gap-1.5 sm:text-base">
          <Crown className="h-5 w-5 shrink-0 stroke-[2.4] transition-transform duration-300 group-hover/pro:-translate-y-0.5 sm:h-6 sm:w-6" />
          <span>PLAYR1 Pro</span>
        </span>
      </button>
    </div>
  );
}
