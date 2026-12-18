import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Pause, Play, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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
        setIsPaused(false);
        setIsDone(true);
        deadlineRef.current = null;
        onCompleteRef.current();
      }
    }, 200);
    return () => window.clearInterval(interval);
  }, [isRunning]);

  const start = (seconds: 30 | 60 = targetSeconds, resume = false) => {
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
            <Timer className="h-3.5 w-3.5" />
            {targetSeconds === 30 ? "30s" : "1m"}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                className="h-full min-h-0 w-5 shrink-0 rounded-none border-0 border-l border-zinc-700 bg-transparent px-0 text-white shadow-none hover:bg-[#202020] hover:text-white focus-visible:ring-inset focus-visible:ring-zinc-500"
                aria-label="Choose timer length"
                data-testid={`${testId}-duration-menu`}
              >
                <ChevronDown className="h-3 w-3 opacity-80" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-32 border-zinc-700 bg-[#111] text-white">
              <DropdownMenuItem onSelect={() => start(30)} className="cursor-pointer text-white focus:bg-white/10 focus:text-white" data-testid={`${testId}-choose-30`}>
                Start 30 seconds
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => start(60)} className="cursor-pointer text-white focus:bg-white/10 focus:text-white" data-testid={`${testId}-choose-60`}>
                Start 1 minute
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </div>
  );
}
