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

type FlameTier = "ember" | "flare" | "blaze" | "inferno" | "burst";

const FLAME_STAGES: Array<{
  tier: FlameTier;
  range: string;
  name: string;
  color: string;
  size: number;
}> = [
  { tier: "ember", range: "0–2", name: "Ember", color: "#ffffff", size: 26 },
  { tier: "flare", range: "3–6", name: "Flare", color: "#ff6a00", size: 31 },
  { tier: "blaze", range: "7–13", name: "Blaze", color: "#f4511e", size: 36 },
  { tier: "inferno", range: "14–29", name: "Inferno", color: "#e53935", size: 42 },
  { tier: "burst", range: "30+", name: "Burst", color: "#b71c1c", size: 48 },
];

function getFlameTier(workouts: number): FlameTier {
  if (workouts >= 30) return "burst";
  if (workouts >= 14) return "inferno";
  if (workouts >= 7) return "blaze";
  if (workouts >= 3) return "flare";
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
            <span
              className="training-streak__flame"
              aria-hidden="true"
              style={{
                width: currentFlameStage.size + 14,
                height: currentFlameStage.size + 17,
                flexBasis: currentFlameStage.size + 14,
              }}
            >
              <Flame
                className="training-streak__icon"
                strokeWidth={2.2}
                style={{ width: currentFlameStage.size, height: currentFlameStage.size + 4 }}
              />
              <span className="training-streak__rise-streak training-streak__rise-streak--one" />
              <span className="training-streak__rise-streak training-streak__rise-streak--two" />
              <span className="training-streak__rise-streak training-streak__rise-streak--three" />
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
            <span
              className="streak-detail-marker"
              style={{ backgroundColor: currentFlameStage.color }}
              aria-hidden="true"
            />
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
                  backgroundColor: currentFlameStage.color,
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
            <div className="grid grid-cols-5 items-end gap-1" role="list" aria-label="Flame appearance stages by workout count">
              {FLAME_STAGES.map((stage) => {
                const isCurrent = stage.tier === tier;
                return (
                  <div
                    key={stage.tier}
                    className="training-streak__stage"
                    role="listitem"
                    aria-label={`${stage.name}: ${stage.range} workouts${isCurrent ? ", current stage" : ""}`}
                  >
                    <Flame
                      className="training-streak__stage-flame"
                      aria-hidden="true"
                      strokeWidth={2}
                      style={{
                        width: stage.size,
                        height: stage.size,
                        color: stage.color,
                        fill: `color-mix(in srgb, ${stage.color} 24%, transparent)`,
                      }}
                    />
                    <span className="training-streak__stage-range">{stage.range}</span>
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
          --streak-color: #ffffff;
          --rise-height: -3px;
          --rise-lean: -1.2deg;
          --rise-stretch: 1.025;
          --rise-duration: 6.6s;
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
          min-height: 35px;
        }
        .training-streak__flame {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 39px;
          height: 43px;
          flex: 0 0 39px;
          color: var(--streak-color);
          transform-origin: 50% 85%;
          animation: flame-rise var(--rise-duration) cubic-bezier(.38,0,.22,1) infinite;
          transition: width 300ms ease, height 300ms ease, flex-basis 300ms ease;
        }
        .training-streak__icon {
          width: 29px;
          height: 34px;
          fill: color-mix(in srgb, var(--streak-color) 24%, transparent);
          transition: width 300ms ease, height 300ms ease, color 300ms ease;
        }
        .training-streak__rise-streak {
          position: absolute;
          z-index: -1;
          display: block;
          width: 4px;
          height: 13px;
          background: currentColor;
          clip-path: polygon(68% 0, 100% 100%, 0 72%);
          opacity: 0;
          transform: rotate(22deg) translateY(2px);
          transform-origin: bottom center;
          animation: streak-rise-accent var(--rise-duration) cubic-bezier(.38,0,.22,1) infinite;
          pointer-events: none;
        }
        .training-streak__rise-streak--one { top: 7px; left: 1px; }
        .training-streak__rise-streak--two {
          top: 0;
          right: 1px;
          width: 3px;
          height: 10px;
          animation-delay: 40ms;
        }
        .training-streak__rise-streak--three {
          top: 15px;
          right: -3px;
          width: 4px;
          height: 12px;
          animation-delay: 80ms;
        }
        .training-streak__count {
          min-width: 17px;
          font-size: 26px;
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
          background: var(--streak-color);
          transition: width 450ms cubic-bezier(.2,.8,.2,1);
        }
        .training-streak__progress {
          color: #c9c7c5;
          font-size: 8px;
          font-weight: 800;
          line-height: 1;
          font-variant-numeric: tabular-nums;
        }
        .training-streak--flare {
          --streak-color: #ff6a00;
          --rise-height: -3.4px;
          --rise-lean: -1.5deg;
          --rise-stretch: 1.03;
        }
        .training-streak--blaze {
          --streak-color: #f4511e;
          --rise-height: -3.8px;
          --rise-lean: -1.8deg;
          --rise-stretch: 1.035;
        }
        .training-streak--inferno {
          --streak-color: #e53935;
          --rise-height: -4.3px;
          --rise-lean: -2.1deg;
          --rise-stretch: 1.04;
        }
        .training-streak--inferno .training-streak__count { color: #ffe0db; }
        .training-streak--burst {
          --streak-color: #b71c1c;
          --rise-height: -4.8px;
          --rise-lean: -2.4deg;
          --rise-stretch: 1.045;
        }
        .training-streak--burst .training-streak__count { color: #ffd0c9; }
        .streak-detail-marker {
          display: inline-block;
          width: 4px;
          height: 28px;
          flex: 0 0 4px;
          border-radius: 999px;
        }
        .training-streak__stage {
          display: flex;
          min-width: 0;
          min-height: 30px;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4px;
          padding: 2px 0;
        }
        .training-streak__stage-flame {
          display: block;
          opacity: .78;
          transition: opacity 180ms ease, transform 180ms ease;
        }
        .training-streak__stage[aria-label*="current stage"] .training-streak__stage-flame {
          opacity: 1;
        }
        .training-streak__stage-range {
          color: #77716f;
          font-size: 8px;
          font-weight: 700;
          line-height: 1.2;
          font-variant-numeric: tabular-nums;
        }
        @keyframes flame-rise {
          0%, 70%, 100% { transform: translateY(0) scale(1); }
          77% { transform: translateY(var(--rise-height)) scale(1, var(--rise-stretch)); }
          82% { transform: translateY(var(--rise-height)) rotate(var(--rise-lean)) scale(1, var(--rise-stretch)); }
          88% { transform: translateY(-1px) rotate(.5deg) scale(1, 1.015); }
          94% { transform: translateY(0) rotate(0) scale(1); }
        }
        @keyframes streak-rise-accent {
          0%, 70%, 100% { opacity: 0; transform: rotate(22deg) translateY(2px); }
          78% { opacity: .32; transform: rotate(22deg) translateY(-1px); }
          84% { opacity: .58; transform: rotate(22deg) translateY(-3px); }
          91% { opacity: 0; transform: rotate(22deg) translateY(-1px); }
        }
        @media (prefers-reduced-motion: reduce) {
          .training-streak__flame, .training-streak__rise-streak {
            animation: none;
          }
        }
      `}</style>
    </Popover>
  );
}
