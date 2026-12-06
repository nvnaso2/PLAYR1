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
  { tier: "ember", range: "0–2", name: "Ember", color: "#ff9855", size: 16 },
  { tier: "flare", range: "3–6", name: "Flare", color: "#ff7338", size: 19 },
  { tier: "blaze", range: "7–13", name: "Blaze", color: "#f04a3a", size: 23 },
  { tier: "inferno", range: "14–29", name: "Inferno", color: "#dc3434", size: 28 },
  { tier: "burst", range: "30+", name: "Burst", color: "#b91c1c", size: 34 },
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
            <span className="training-streak__flame" aria-hidden="true">
              <Flame className="training-streak__icon" strokeWidth={2.2} />
              {workoutStreak >= 7 && <span className="training-streak__spark training-streak__spark--one" />}
              {workoutStreak >= 14 && <span className="training-streak__spark training-streak__spark--two" />}
              {workoutStreak >= 30 && <span className="training-streak__spark training-streak__spark--three" />}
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
            <span className="streak-detail-flame">
              <Flame className="h-8 w-8" strokeWidth={2} style={{ color: currentFlameStage.color }} />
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
            <div className="grid grid-cols-5 items-end gap-1" aria-label="Flame color and size stages by workout count">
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
                        transform: isCurrent ? "scale(1.12)" : "scale(1)",
                        transformOrigin: "bottom center",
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
          width: 29px;
          height: 32px;
          flex: 0 0 29px;
          color: var(--streak-color);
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
        .training-streak--ember .training-streak__flame { width: 28px; height: 32px; flex-basis: 28px; }
        .training-streak--ember .training-streak__icon { width: 23px; height: 27px; }
        .training-streak--flare {
          --streak-color: #ff7338;
          --streak-core: #fff3d2;
        }
        .training-streak--flare .training-streak__flame { width: 31px; height: 35px; flex-basis: 31px; }
        .training-streak--flare .training-streak__icon { width: 26px; height: 30px; }
        .training-streak--blaze {
          --streak-color: #f04a3a;
          --streak-core: #ffd6c9;
        }
        .training-streak--blaze .training-streak__flame { width: 35px; height: 40px; flex-basis: 35px; }
        .training-streak--blaze .training-streak__icon { width: 30px; height: 35px; }
        .training-streak--blaze .training-streak__flame { animation-duration: 2.1s; }
        .training-streak--inferno {
          --streak-color: #dc3434;
          --streak-core: #ffc5bc;
        }
        .training-streak--inferno .training-streak__flame { width: 41px; height: 46px; flex-basis: 41px; }
        .training-streak--inferno .training-streak__icon { width: 35px; height: 40px; }
        .training-streak--inferno .training-streak__count { color: #ffe0db; }
        .training-streak--inferno .training-streak__flame { animation-duration: 1.8s; }
        .training-streak--burst {
          --streak-color: #b91c1c;
          --streak-core: #ffb4a6;
        }
        .training-streak--burst .training-streak__flame { width: 47px; height: 52px; flex-basis: 47px; animation-duration: 1.45s; }
        .training-streak--burst .training-streak__icon { width: 40px; height: 46px; }
        .training-streak--burst .training-streak__count { color: #ffd0c9; }
        .streak-detail-flame {
          display: inline-flex;
          color: #ff9855;
        }
        .training-streak__spark {
          position: absolute;
          width: 3px;
          height: 5px;
          border-radius: 2px 2px 1px 1px;
          background: var(--streak-core);
          animation: streak-spark 1.5s ease-in-out infinite;
        }
        .training-streak__spark--one { top: 2px; right: 2px; }
        .training-streak__spark--two { top: 8px; left: 0; animation-delay: .2s; }
        .training-streak__spark--three { right: 0; bottom: 8px; animation-delay: .4s; }
        .training-streak--burst .training-streak__spark { width: 4px; height: 6px; }
        .training-streak--celebrating .training-streak__flame {
          animation: streak-complete-pop 650ms cubic-bezier(.2,.8,.3,1.25) 2;
        }
        @keyframes streak-flicker {
          0%, 100% { transform: rotate(-2deg) scale(1); }
          50% { transform: rotate(2deg) scale(1.045); }
        }
        @keyframes streak-spark {
          0%, 100% { opacity: .45; transform: translateY(2px) rotate(0deg) scale(.8); }
          50% { opacity: 1; transform: translateY(-4px) rotate(25deg) scale(1.15); }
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
