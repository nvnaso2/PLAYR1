import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Timer } from "lucide-react";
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
  const [isDone, setIsDone] = useState(false);
  const deadlineRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      const millisecondsLeft = (deadlineRef.current ?? Date.now()) - Date.now();
      const secondsLeft = Math.max(0, Math.ceil(millisecondsLeft / 1000));
      setRemaining(secondsLeft);
      if (secondsLeft === 0) {
        window.clearInterval(interval);
        setIsRunning(false);
        setIsDone(true);
        deadlineRef.current = null;
        onCompleteRef.current();
      }
    }, 200);
    return () => window.clearInterval(interval);
  }, [isRunning]);

  const chooseDuration = (seconds: 30 | 60) => {
    if (isRunning) return;
    setTargetSeconds(seconds);
    setRemaining(seconds);
    setIsDone(false);
  };

  const start = () => {
    if (isDone || remaining === 0) setRemaining(targetSeconds);
    deadlineRef.current = Date.now() + (isDone || remaining === 0 ? targetSeconds : remaining) * 1000;
    setIsDone(false);
    setIsRunning(true);
  };

  const pause = () => {
    const secondsLeft = Math.max(0, Math.ceil(((deadlineRef.current ?? Date.now()) - Date.now()) / 1000));
    setRemaining(secondsLeft);
    deadlineRef.current = null;
    setIsRunning(false);
  };

  const reset = () => {
    deadlineRef.current = null;
    setIsRunning(false);
    setIsDone(false);
    setRemaining(targetSeconds);
  };

  return (
    <div className="flex shrink-0 items-center gap-1" data-testid={testId}>
      {!isRunning && !isDone && (
        <div className="flex items-center rounded-md border border-zinc-200 bg-zinc-50 p-0.5" role="group" aria-label="Timer length">
          <button
            type="button"
            aria-pressed={targetSeconds === 30}
            onClick={() => chooseDuration(30)}
            className={`rounded px-1.5 py-1 text-[10px] font-bold tabular-nums transition ${targetSeconds === 30 ? "bg-zinc-900 text-white" : "text-zinc-500 hover:text-zinc-900"}`}
            data-testid={`${testId}-choose-30`}
          >
            30s
          </button>
          <button
            type="button"
            aria-pressed={targetSeconds === 60}
            onClick={() => chooseDuration(60)}
            className={`rounded px-1.5 py-1 text-[10px] font-bold tabular-nums transition ${targetSeconds === 60 ? "bg-zinc-900 text-white" : "text-zinc-500 hover:text-zinc-900"}`}
            data-testid={`${testId}-choose-60`}
          >
            1 min
          </button>
        </div>
      )}
      {isRunning ? (
        <>
          <span className="min-w-[38px] text-center font-mono text-xs font-bold tabular-nums text-orange-700" role="timer" aria-live="off">
            {formatCountdown(remaining)}
          </span>
          <Button type="button" size="icon" variant="outline" onClick={pause} className="h-8 w-8 border-zinc-200 bg-white" aria-label="Pause timer" data-testid={`${testId}-pause`}>
            <Pause className="h-3.5 w-3.5" />
          </Button>
          <Button type="button" size="icon" variant="ghost" onClick={reset} className="h-8 w-8 text-zinc-500" aria-label="Reset timer" data-testid={`${testId}-reset`}>
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </>
      ) : isDone ? (
        <>
          <span className="min-w-[38px] text-center font-mono text-xs font-bold text-emerald-700" role="status">Done</span>
          <Button type="button" size="icon" variant="outline" onClick={reset} className="h-8 w-8 border-zinc-200 bg-white" aria-label="Reset timer" data-testid={`${testId}-reset`}>
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </>
      ) : (
        <Button type="button" size="sm" onClick={start} className="h-8 shrink-0 gap-1.5 bg-orange-100 px-2.5 text-[11px] font-bold text-orange-900 hover:bg-orange-200" data-testid={`${testId}-start`}>
          <Timer className="h-3.5 w-3.5" />
          Timer
        </Button>
      )}
      {!isRunning && isDone && (
        <Button type="button" size="icon" variant="ghost" onClick={start} className="h-8 w-8 text-zinc-500" aria-label="Start timer again" data-testid={`${testId}-restart`}>
          <Play className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );
}
