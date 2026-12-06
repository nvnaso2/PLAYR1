import { useEffect, useRef, useState } from "react";
import { Flame } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type TrainingStreakIndicatorProps = {
  streak: number;
  longestStreak: number;
  workoutsThisWeek: number;
  weeklyTarget: number;
  goalMetThisWeek: boolean;
  isLoaded: boolean;
};

type FlameTier = "ember" | "rising" | "gold" | "blue" | "blue-30";

function getFlameTier(workouts: number): FlameTier {
  if (workouts >= 30) return "blue-30";
  if (workouts >= 14) return "blue";
  if (workouts >= 7) return "gold";
  if (workouts >= 3) return "rising";
  return "ember";
}

export function TrainingStreakIndicator({
  streak,
  longestStreak,
  workoutsThisWeek,
  weeklyTarget,
  goalMetThisWeek,
  isLoaded,
}: TrainingStreakIndicatorProps) {
  const workoutStreak = Number.isFinite(streak) ? Math.max(0, Math.floor(streak)) : 0;
  const bestStreak = Number.isFinite(longestStreak) ? Math.max(0, Math.floor(longestStreak)) : 0;
  const target = Number.isFinite(weeklyTarget) ? Math.max(1, Math.floor(weeklyTarget)) : 1;
  const completed = Number.isFinite(workoutsThisWeek) ? Math.max(0, Math.floor(workoutsThisWeek)) : 0;
  const visibleProgress = Math.min(completed, target);
  const goalMet = goalMetThisWeek || completed >= target;
  const tier = getFlameTier(workoutStreak);
  const [celebrating, setCelebrating] = useState(false);
  const hasLoadedOnce = useRef(false);
  const previousGoalMet = useRef(false);
  const celebrationTimer = useRef<number | null>(null);

  useEffect(() => {
    if (!isLoaded) return;
    if (hasLoadedOnce.current && !previousGoalMet.current && goalMet) {
      setCelebrating(true);
      if (celebrationTimer.current !== null) window.clearTimeout(celebrationTimer.current);
      celebrationTimer.current = window.setTimeout(() => {
        setCelebrating(false);
        celebrationTimer.current = null;
      }, 2200);
    }
    previousGoalMet.current = goalMet;
    hasLoadedOnce.current = true;
  }, [goalMet, isLoaded]);

  useEffect(() => () => {
    if (celebrationTimer.current !== null) window.clearTimeout(celebrationTimer.current);
  }, []);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={`training-streak training-streak--${tier}${celebrating ? " training-streak--celebrating" : ""}`}
          aria-label={`${workoutStreak} workout streak; ${completed} of ${target} workouts this week`}
          data-testid="button-streak"
        >
          <span className="training-streak__flame" aria-hidden="true">
            <Flame className="training-streak__icon" strokeWidth={2.2} />
            {workoutStreak >= 14 && <span className="training-streak__spark" />}
          </span>
          <span className="training-streak__count">{workoutStreak}</span>
          <span className="training-streak__separator" aria-hidden="true">·</span>
          <span className="training-streak__progress">{visibleProgress}/{target}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="end"
        sideOffset={8}
        className="w-72 border-zinc-700 bg-zinc-950 text-white shadow-2xl"
        data-testid="popover-training-streak"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-orange-400/40 bg-orange-500/10 text-orange-300">
              <Flame className="h-6 w-6" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400">Training streak</p>
              <p className="text-xl font-black tabular-nums">{workoutStreak} workouts</p>
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-semibold text-zinc-300">This week</span>
              <span className="font-black tabular-nums text-white">{completed}/{target}</span>
            </div>
            <div
              className="h-1.5 overflow-hidden rounded-full bg-white/10"
              role="progressbar"
              aria-label="Workouts completed toward this week’s goal"
              aria-valuemin={0}
              aria-valuemax={target}
              aria-valuenow={visibleProgress}
            >
              <span
                className={`block h-full rounded-full transition-[width] duration-500 ${goalMet ? "bg-emerald-400" : "bg-orange-400"}`}
                style={{ width: `${Math.round((visibleProgress / target) * 100)}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-zinc-400">{goalMet ? "Weekly goal complete." : `${target - completed} more to reach your weekly goal.`}</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-white/[0.04] p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Current streak</p>
              <p className="mt-1 text-lg font-black tabular-nums">{workoutStreak}</p>
              <p className="text-[10px] text-zinc-500">workouts</p>
            </div>
            <div className="rounded-xl bg-white/[0.04] p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Best streak</p>
              <p className="mt-1 text-lg font-black tabular-nums">{bestStreak}</p>
              <p className="text-[10px] text-zinc-500">workouts</p>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-zinc-400">
            Each completed workout adds one. Your streak carries forward when you meet your weekly goal and resets after a completed week below your target.
          </p>
        </div>
      </PopoverContent>

      <style>{`
        .training-streak {
          --streak-color: #ff9855;
          --streak-core: #ffe3a1;
          --streak-glow: rgba(255, 126, 55, .24);
          display: inline-flex;
          align-items: center;
          gap: 4px;
          min-height: 36px;
          padding: 0 1px;
          border: 0;
          background: transparent;
          white-space: nowrap;
          color: #fffaf3;
          font-variant-numeric: tabular-nums;
          line-height: 1;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
        }
        .training-streak:focus-visible {
          border-radius: 8px;
          outline: 2px solid rgba(255, 152, 85, .8);
          outline-offset: 4px;
        }
        .training-streak__separator {
          color: rgba(255,255,255,.36);
          font-size: 13px;
        }
        .training-streak__flame {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 23px;
          height: 28px;
          flex: 0 0 23px;
          color: var(--streak-color);
          filter: drop-shadow(0 0 5px var(--streak-glow));
          transform-origin: 50% 85%;
          animation: streak-flicker 2.8s ease-in-out infinite;
        }
        .training-streak__icon {
          width: 19px;
          height: 22px;
          fill: color-mix(in srgb, var(--streak-color) 22%, transparent);
          transition: width 300ms ease, height 300ms ease, color 300ms ease;
        }
        .training-streak__count {
          min-width: 15px;
          font-size: 19px;
          font-weight: 800;
          letter-spacing: -.055em;
          color: #fffaf3;
        }
        .training-streak__progress {
          min-width: 22px;
          color: #aaa8ad;
          font-size: 11px;
          font-weight: 750;
        }
        .training-streak--ember .training-streak__icon { width: 16px; height: 19px; }
        .training-streak--rising {
          --streak-color: #ff8a3d;
          --streak-core: #fff0bc;
          --streak-glow: rgba(255, 111, 35, .36);
        }
        .training-streak--rising .training-streak__icon { width: 21px; height: 25px; }
        .training-streak--gold {
          --streak-color: #ffd05d;
          --streak-core: #fffdf0;
          --streak-glow: rgba(255, 202, 78, .42);
        }
        .training-streak--gold .training-streak__icon { width: 23px; height: 27px; }
        .training-streak--gold .training-streak__count { color: #fff3c8; }
        .training-streak--blue {
          --streak-color: #86ddff;
          --streak-core: #f7ffff;
          --streak-glow: rgba(87, 204, 255, .5);
        }
        .training-streak--blue .training-streak__icon { width: 25px; height: 29px; }
        .training-streak--blue .training-streak__count,
        .training-streak--blue-30 .training-streak__count { color: #e4f8ff; }
        .training-streak--blue-30 {
          --streak-color: #b8f1ff;
          --streak-core: #fff;
          --streak-glow: rgba(84, 217, 255, .68);
        }
        .training-streak--blue-30 .training-streak__icon { width: 27px; height: 31px; }
        .training-streak--blue-30 .training-streak__flame {
          filter: drop-shadow(0 0 5px rgba(122, 229, 255, .64)) drop-shadow(0 0 11px rgba(75, 190, 255, .3));
          animation-duration: 2.2s;
        }
        .training-streak__spark {
          position: absolute;
          top: 2px;
          right: 1px;
          width: 4px;
          height: 4px;
          border-radius: 50%;
          background: var(--streak-core);
          box-shadow: 0 0 7px var(--streak-color);
          animation: streak-spark 2.4s ease-in-out infinite;
        }
        .training-streak--celebrating .training-streak__flame {
          animation: streak-complete-pop 650ms cubic-bezier(.2,.8,.3,1.25) 2;
        }
        @keyframes streak-flicker {
          0%, 100% { transform: rotate(-2deg) scale(1); }
          50% { transform: rotate(2deg) scale(1.045); }
        }
        @keyframes streak-spark {
          0%, 100% { opacity: .45; transform: translateY(1px) scale(.8); }
          50% { opacity: 1; transform: translateY(-2px) scale(1.15); }
        }
        @keyframes streak-complete-pop {
          0% { transform: scale(1); }
          45% { transform: scale(1.35) rotate(-6deg); }
          100% { transform: scale(1); }
        }
        @media (prefers-reduced-motion: reduce) {
          .training-streak__flame, .training-streak__spark,
          .training-streak--celebrating .training-streak__flame { animation: none; }
        }
      `}</style>
    </Popover>
  );
}
