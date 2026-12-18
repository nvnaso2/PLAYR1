import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";

type BallHandlingCountdownProps = {
  onComplete: () => void;
  "data-testid"?: string;
};

function formatCountdown(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function BallHandlingCountdown({
  onComplete,
  "data-testid": testId = "ball-handling-timer",
}: BallHandlingCountdownProps) {
  const [targetSeconds, setTargetSeconds] = useState<30 | 60>(30);
  const [remaining, setRemaining] = useState(30);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [durationMenuOpen, setDurationMenuOpen] = useState(false);
  const [durationMenuPosition, setDurationMenuPosition] = useState({ left: 0, top: 0 });
  const deadlineRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const durationMenuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const durationMenuRef = useRef<HTMLDivElement | null>(null);
  const firstDurationOptionRef = useRef<HTMLButtonElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!durationMenuOpen) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target;
      if (
        target instanceof Node
        && (durationMenuRef.current?.contains(target) || durationMenuTriggerRef.current?.contains(target))
      ) return;
      setDurationMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setDurationMenuOpen(false);
      durationMenuTriggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [durationMenuOpen]);

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      const millisecondsLeft = (deadlineRef.current ?? Date.now()) - Date.now();
      const secondsLeft = Math.max(0, Math.ceil(millisecondsLeft / 1000));
      setRemaining(secondsLeft);
      if (secondsLeft === 0) {
        window.clearInterval(interval);
        setIsRunning(false);
        setIsPaused(false);
        setIsDone(true);
        deadlineRef.current = null;
        playCompletionSound();
        onCompleteRef.current();
      }
    }, 200);
    return () => window.clearInterval(interval);
  }, [isRunning]);

  const unlockCompletionSound = () => {
    try {
      const audioWindow = window as Window & { webkitAudioContext?: typeof AudioContext };
      const AudioContextConstructor = window.AudioContext ?? audioWindow.webkitAudioContext;
      if (!AudioContextConstructor) return;
      const audioContext = audioContextRef.current ?? new AudioContextConstructor();
      audioContextRef.current = audioContext;
      if (audioContext.state === "suspended") void audioContext.resume().catch(() => undefined);
    } catch {
      // Keep the timer functional in browsers that block or do not support Web Audio.
    }
  };

  const playCompletionSound = () => {
    const audioContext = audioContextRef.current;
    if (!audioContext || audioContext.state === "closed") return;
    const scheduleChime = () => {
      [880, 1174].forEach((frequency, index) => {
        const startAt = audioContext.currentTime + index * 0.17;
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, startAt);
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(0.16, startAt + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.15);
        oscillator.connect(gain);
        gain.connect(audioContext.destination);
        oscillator.start(startAt);
        oscillator.stop(startAt + 0.16);
      });
    };
    if (audioContext.state === "suspended") {
      void audioContext.resume().then(scheduleChime).catch(() => undefined);
      return;
    }
    scheduleChime();
  };

  const start = (seconds: 30 | 60 = targetSeconds, resume = false) => {
    unlockCompletionSound();
    const duration = resume ? remaining : seconds;
    if (!resume) {
      setTargetSeconds(seconds);
      setRemaining(seconds);
    }
    deadlineRef.current = Date.now() + duration * 1000;
    setIsPaused(false);
    setIsDone(false);
    setIsRunning(true);
  };

  const pause = () => {
    const secondsLeft = Math.max(0, Math.ceil(((deadlineRef.current ?? Date.now()) - Date.now()) / 1000));
    setRemaining(secondsLeft);
    deadlineRef.current = null;
    setIsRunning(false);
    setIsPaused(true);
  };

  const reset = () => {
    deadlineRef.current = null;
    setIsRunning(false);
    setIsPaused(false);
    setIsDone(false);
    setRemaining(targetSeconds);
  };

  const toggleDurationMenu = () => {
    if (durationMenuOpen) {
      setDurationMenuOpen(false);
      return;
    }
    const trigger = durationMenuTriggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const menuWidth = 168;
    const menuHeight = 92;
    const left = Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8));
    const top = rect.top >= menuHeight + 8
      ? rect.top - menuHeight - 8
      : Math.min(window.innerHeight - menuHeight - 8, rect.bottom + 8);
    setDurationMenuPosition({ left, top });
    setDurationMenuOpen(true);
    window.requestAnimationFrame(() => firstDurationOptionRef.current?.focus());
  };

  const chooseDuration = (seconds: 30 | 60) => {
    setTargetSeconds(seconds);
    setRemaining(seconds);
    setDurationMenuOpen(false);
    window.requestAnimationFrame(() => durationMenuTriggerRef.current?.focus());
  };

  const buttonClass = "h-9 w-[78px] shrink-0 gap-1.5 border border-zinc-700 bg-[#111] px-2 text-[11px] font-bold text-white shadow-none hover:border-zinc-500 hover:bg-[#202020] hover:text-white focus-visible:ring-zinc-500";

  return (
    <div className="shrink-0" data-testid={testId}>
      {isRunning ? (
        <Button type="button" variant="outline" onClick={pause} className={buttonClass} aria-label="Pause ball-handling timer" data-testid={`${testId}-pause`}>
          <Pause className="h-3.5 w-3.5" />
          <span className="font-mono tabular-nums">{formatCountdown(remaining)}</span>
        </Button>
      ) : isPaused ? (
        <Button type="button" variant="outline" onClick={() => start(targetSeconds, true)} className={buttonClass} aria-label="Resume ball-handling timer" data-testid={`${testId}-resume`}>
          <Play className="h-3.5 w-3.5" />
          <span className="font-mono tabular-nums">{formatCountdown(remaining)}</span>
        </Button>
      ) : isDone ? (
        <Button type="button" variant="outline" onClick={reset} className={buttonClass} aria-label="Reset ball-handling timer" data-testid={`${testId}-reset`}>
          <Check className="h-3.5 w-3.5" />
          Done
        </Button>
      ) : (
        <div className="inline-flex h-9 w-[78px] shrink-0 overflow-hidden rounded-md border border-zinc-700 bg-[#111]">
          <Button
            type="button"
            variant="ghost"
            onClick={() => start()}
            className="h-full min-h-0 min-w-0 flex-1 gap-1.5 rounded-none border-0 bg-transparent px-1.5 text-[11px] font-bold text-white shadow-none hover:bg-[#202020] hover:text-white focus-visible:ring-inset focus-visible:ring-zinc-500"
            aria-label={`Start ${targetSeconds === 30 ? "30-second" : "1-minute"} ball-handling timer`}
            data-testid={`${testId}-start`}
          >
            <Play className="h-3.5 w-3.5" />
            {targetSeconds === 30 ? "30s" : "1m"}
          </Button>
          <Button
            ref={durationMenuTriggerRef}
            type="button"
            variant="ghost"
            onClick={toggleDurationMenu}
            className="h-full min-h-0 w-7 shrink-0 rounded-none border-0 border-l border-zinc-700 bg-transparent px-0 text-white shadow-none hover:bg-[#202020] hover:text-white focus-visible:ring-inset focus-visible:ring-zinc-500"
            aria-label="Choose timer length"
            aria-haspopup="menu"
            aria-expanded={durationMenuOpen}
            data-testid={`${testId}-duration-menu`}
          >
            <ChevronDown className="h-3 w-3 opacity-80" />
          </Button>
          {durationMenuOpen && typeof document !== "undefined" && createPortal(
            <div
              ref={durationMenuRef}
              role="menu"
              aria-label="Timer duration"
              className="fixed z-[100] w-[168px] rounded-lg border border-zinc-700 bg-[#111] p-1.5 text-white shadow-[0_12px_36px_rgba(0,0,0,.6)]"
              style={durationMenuPosition}
              data-testid={`${testId}-duration-options`}
            >
              <button
                ref={firstDurationOptionRef}
                type="button"
                role="menuitemradio"
                aria-checked={targetSeconds === 30}
                onClick={() => chooseDuration(30)}
                className="flex h-10 w-full items-center justify-between rounded-md px-3 text-left text-sm font-semibold text-white hover:bg-white/10 focus:bg-white/10 focus:outline-none"
                data-testid={`${testId}-choose-30`}
              >
                30 seconds
                {targetSeconds === 30 && <Check className="h-4 w-4" />}
              </button>
              <button
                type="button"
                role="menuitemradio"
                aria-checked={targetSeconds === 60}
                onClick={() => chooseDuration(60)}
                className="flex h-10 w-full items-center justify-between rounded-md px-3 text-left text-sm font-semibold text-white hover:bg-white/10 focus:bg-white/10 focus:outline-none"
                data-testid={`${testId}-choose-60`}
              >
                1 minute
                {targetSeconds === 60 && <Check className="h-4 w-4" />}
              </button>
            </div>,
            document.body,
          )}
        </div>
      )}
    </div>
  );
}
