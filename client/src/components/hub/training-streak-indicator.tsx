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

const FLAME_STAGES: Array<{
  tier: FlameTier;
  range: string;
  name: string;
  color: string;
  size: number;
}> = [
  { tier: "ember", range: "0–2", name: "Ember", color: "#ff9855", size: 14 },
  { tier: "rising", range: "3–6", name: "Rising", color: "#ff8a3d", size: 17 },
  { tier: "gold", range: "7–13", name: "Gold", color: "#ffd05d", size: 20 },
  { tier: "blue", range: "14–29", name: "Blue", color: "#86ddff", size: 23 },
  { tier: "blue-30", range: "30+", name: "Ice", color: "#b8f1ff", size: 26 },
];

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
  const reportedStreak = Number.isFinite(streak) ? Math.max(0, Math.floor(streak)) : 0;
  const target = Number.isFinite(weeklyTarget) ? Math.max(1, Math.floor(weeklyTarget)) : 1;
  const completed = Number.isFinite(workoutsThisWeek) ? Math.max(0, Math.floor(workoutsThisWeek)) : 0;
  const workoutStreak = Math.max(reportedStreak, completed);
  const reportedBest = Number.isFinite(longestStreak) ? Math.max(0, Math.floor(longestStreak)) : 0;
  const bestStreak = Math.max(reportedBest, workoutStreak);
  const visibleProgress = Math.min(completed, target);
  const progressPercent = Math.round((visibleProgress / target) * 100);
  const goalMet = goalMetThisWeek || completed >= target;
  const tier = getFlameTier(workoutStreak);
  const currentFlameStage = FLAME_STAGES.find((stage) => stage.tier === tier) ?? FLAME_STAGES[0];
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
          <span className="training-streak__main">
            <span className="training-streak__flame" aria-hidden="true">
              <Flame className="training-streak__icon" strokeWidth={2.2} />
              {workoutStreak >= 14 && <span className="training-streak__spark" />}
            </span>
            <span className="training-streak__count">{workoutStreak}</span>
          </span>
          <span className="training-streak__week" aria-hidden="true">
            <span className="training-streak__mini-track">
              <span className="training-streak__mini-fill" style={{ width: `${progressPercent}%` }} />
            </span>
            <span className="training-streak__progress">{visibleProgress}/{target}</span>
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="end"
        sideOffset={8}
        className="w-[min(20rem,calc(100vw-2rem))] rounded-2xl border-white/10 bg-[#0b0b0c]/95 p-5 text-white shadow-[0_18px_60px_rgba(0,0,0,.65)] backdrop-blur-xl"
        data-testid="popover-training-streak"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <span className="text-[#ff5b21] drop-shadow-[0_0_12px_rgba(255,91,33,.55)]">
              <Flame className="h-7 w-7" strokeWidth={2} />
            </span>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-zinc-500">Training streak</p>
              <p className="text-2xl font-black leading-tight tabular-nums text-white">{workoutStreak} <span className="text-sm font-semibold text-zinc-400">workouts</span></p>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-zinc-500">This week</span>
              <span className="text-xs font-bold tabular-nums text-zinc-200">
                {completed} {completed === 1 ? "workout" : "workouts"} / {target} goal
              </span>
            </div>
            <div
              className="h-[3px] overflow-hidden rounded-full bg-white/10"
              role="progressbar"
              aria-label="Workouts completed toward this week’s goal"
              aria-valuemin={0}
              aria-valuemax={target}
              aria-valuenow={visibleProgress}
            >
              <span
                className="block h-full rounded-full transition-[width] duration-500"
                aria-hidden="true"
                style={{
                  width: `${Math.round((visibleProgress / target) * 100)}%`,
                  background: "linear-gradient(90deg, #ff5b21 0%, #ffb84d 100%)",
                }}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 border-y border-white/10 py-3">
            <div className="space-y-1">
              <p className="text-[9px] font-extrabold uppercase tracking-[0.18em] text-zinc-500">Current streak</p>
              <p className="text-2xl font-black leading-none tabular-nums text-white">{workoutStreak}</p>
              <p className="text-[10px] font-medium text-zinc-500">workouts</p>
            </div>
            <div className="space-y-1 border-l border-white/10 pl-4">
              <p className="text-[9px] font-extrabold uppercase tracking-[0.18em] text-zinc-500">Best streak</p>
              <p className="text-2xl font-black leading-none tabular-nums text-white">{bestStreak}</p>
              <p className="text-[10px] font-medium text-zinc-500">workouts</p>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[9px] font-extrabold uppercase tracking-[0.18em] text-zinc-500">Flame appearance</span>
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-300">{currentFlameStage.name}</span>
            </div>
            <div
              className="grid grid-cols-5 items-end gap-1"
              aria-label="Flame size changes at 3, 7, 14, and 30 workouts"
            >
              {FLAME_STAGES.map((stage) => {
                const isCurrent = stage.tier === tier;
                return (
                  <div key={stage.tier} className="flex flex-col items-center gap-1">
                    <Flame
                      aria-hidden="true"
                      style={{
                        width: stage.size,
                        height: stage.size,
                        color: stage.color,
                        opacity: isCurrent ? 1 : 0.34,
                        filter: isCurrent ? `drop-shadow(0 0 8px ${stage.color}99)` : "none",
                      }}
                      strokeWidth={2.2}
                    />
                    <span className={`text-[8px] font-bold tabular-nums ${isCurrent ? "text-white" : "text-zinc-600"}`}>
                      {stage.range}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          <p className="border-l-2 border-[#ff5b21]/70 pl-3 text-xs leading-relaxed text-zinc-300">
            Each completed workout adds one to your streak until you reach your goal for the week. Your streak is only reset if you finish the week below your weekly target.
          </p>
        </div>
      </PopoverContent>

      <style>{`
        .training-streak {
          --streak-color: #ff9855;
          --streak-core: #fff0d8;
          --streak-glow: rgba(255, 126, 55, .24);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 0;
          min-width: 48px;
          min-height: 40px;
          padding: 0;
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
          outline-offset: 3px;
        }
        .training-streak__main {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 2px;
          min-height: 31px;
        }
        .training-streak__flame {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 27px;
          height: 30px;
          flex: 0 0 27px;
          color: var(--streak-color);
          filter: drop-shadow(0 0 5px var(--streak-glow));
          transform-origin: 50% 85%;
          animation: streak-flicker 2.8s ease-in-out infinite;
          transition: width 300ms ease, height 300ms ease, flex-basis 300ms ease;
        }
        .training-streak__icon {
          width: 19px;
          height: 22px;
          fill: color-mix(in srgb, var(--streak-color) 35%, transparent);
          transition: width 300ms ease, height 300ms ease, color 300ms ease;
        }
        .training-streak__count {
          min-width: 17px;
          font-size: 23px;
          font-weight: 800;
          letter-spacing: -.055em;
          color: #fffaf3;
        }
        .training-streak__week {
          display: flex;
          align-items: center;
          gap: 4px;
          width: 43px;
          height: 8px;
        }
        .training-streak__mini-track {
          display: block;
          width: 27px;
          height: 2px;
          overflow: hidden;
          border-radius: 999px;
          background: rgba(255,255,255,.2);
        }
        .training-streak__mini-fill {
          display: block;
          height: 100%;
          border-radius: inherit;
          background: linear-gradient(90deg, var(--streak-color), #ffbd57);
          transition: width 450ms cubic-bezier(.2,.8,.2,1);
        }
        .training-streak__progress {
          color: #c9c7c5;
          font-size: 8px;
          font-weight: 800;
          line-height: 1;
          font-variant-numeric: tabular-nums;
        }
        .training-streak--ember .training-streak__flame { width: 25px; height: 29px; flex-basis: 25px; }
        .training-streak--ember .training-streak__icon { width: 21px; height: 24px; }
        .training-streak--rising {
          --streak-color: #ff8a3d;
          --streak-core: #fff3d2;
          --streak-glow: rgba(255, 111, 35, .36);
        }
        .training-streak--rising .training-streak__flame { width: 30px; height: 34px; flex-basis: 30px; }
        .training-streak--rising .training-streak__icon { width: 25px; height: 29px; }
        .training-streak--gold {
          --streak-color: #ffd05d;
          --streak-core: #fffdf0;
          --streak-glow: rgba(255, 202, 78, .42);
        }
        .training-streak--gold .training-streak__flame { width: 34px; height: 38px; flex-basis: 34px; }
        .training-streak--gold .training-streak__icon { width: 28px; height: 32px; }
        .training-streak--gold .training-streak__count { color: #fff3c8; }
        .training-streak--blue {
          --streak-color: #86ddff;
          --streak-core: #f7ffff;
          --streak-glow: rgba(87, 204, 255, .5);
        }
        .training-streak--blue .training-streak__flame { width: 37px; height: 42px; flex-basis: 37px; }
        .training-streak--blue .training-streak__icon { width: 31px; height: 35px; }
        .training-streak--blue .training-streak__count,
        .training-streak--blue-30 .training-streak__count { color: #e4f8ff; }
        .training-streak--blue-30 {
          --streak-color: #b8f1ff;
          --streak-core: #fff;
          --streak-glow: rgba(84, 217, 255, .68);
        }
        .training-streak--blue-30 .training-streak__flame { width: 40px; height: 45px; flex-basis: 40px; }
        .training-streak--blue-30 .training-streak__icon { width: 34px; height: 38px; }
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
