import { useEffect, useRef, useState } from "react";
import { Check, Flame } from "lucide-react";

type TrainingStreakIndicatorProps = {
  streak: number;
  workoutsThisWeek: number;
  weeklyTarget: number;
  goalMetThisWeek: boolean;
  isLoaded: boolean;
};

type FlameTier = "ember" | "rising" | "gold" | "blue" | "blue-30";

function getFlameTier(weeks: number): FlameTier {
  if (weeks >= 30) return "blue-30";
  if (weeks >= 14) return "blue";
  if (weeks >= 7) return "gold";
  if (weeks >= 3) return "rising";
  return "ember";
}

export function TrainingStreakIndicator({
  streak,
  workoutsThisWeek,
  weeklyTarget,
  goalMetThisWeek,
  isLoaded,
}: TrainingStreakIndicatorProps) {
  const weeks = Number.isFinite(streak) ? Math.max(0, Math.floor(streak)) : 0;
  const target = Number.isFinite(weeklyTarget) ? Math.max(1, Math.floor(weeklyTarget)) : 1;
  const completed = Number.isFinite(workoutsThisWeek) ? Math.max(0, Math.floor(workoutsThisWeek)) : 0;
  const visibleProgress = Math.min(completed, target);
  const progressPercent = Math.round((visibleProgress / target) * 100);
  const goalMet = goalMetThisWeek || completed >= target;
  const tier = getFlameTier(weeks);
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
    <div
      className={`training-streak training-streak--${tier}${goalMet ? " training-streak--complete" : ""}${celebrating ? " training-streak--celebrating" : ""}`}
      role="group"
      aria-label={`${weeks} consecutive week${weeks === 1 ? "" : "s"} meeting your goal; ${completed} of ${target} workouts this week${goalMet ? ", goal complete" : ""}`}
      data-testid="button-streak"
    >
      <div className="training-streak__top">
        <span className="training-streak__flame" aria-hidden="true">
          <Flame className="training-streak__icon" strokeWidth={2.2} />
          {weeks >= 14 && <span className="training-streak__spark" />}
        </span>
        <span className="training-streak__count">{weeks}</span>
        <span className="training-streak__label">WEEK STREAK</span>
      </div>
      <div className="training-streak__weekly">
        <span className="training-streak__weekly-copy">
          {visibleProgress}/{target} {goalMet ? "GOAL MET" : "THIS WEEK"}
        </span>
        {goalMet && <Check className="training-streak__check" aria-hidden="true" />}
      </div>
      <div
        className="training-streak__track"
        role="progressbar"
        aria-label="Workouts completed toward this week’s goal"
        aria-valuemin={0}
        aria-valuemax={target}
        aria-valuenow={visibleProgress}
      >
        <span className="training-streak__track-fill" style={{ width: `${progressPercent}%` }} />
      </div>

      <style>{`
        .training-streak {
          --streak-color: #ff9855;
          --streak-core: #ffe3a1;
          --streak-glow: rgba(255, 126, 55, .24);
          display: flex;
          width: 116px;
          flex-direction: column;
          align-items: stretch;
          justify-content: center;
          gap: 2px;
          min-height: 40px;
          white-space: nowrap;
          color: #f4f0e9;
          font-variant-numeric: tabular-nums;
          line-height: 1;
        }
        .training-streak__top {
          display: flex;
          align-items: center;
          gap: 4px;
          min-height: 25px;
        }
        .training-streak__flame {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 28px;
          flex: 0 0 24px;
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
          min-width: 17px;
          font-size: 20px;
          font-weight: 800;
          letter-spacing: -.055em;
          color: #fffaf3;
        }
        .training-streak__label {
          margin-left: 2px;
          color: #9c9ba0;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: .11em;
        }
        .training-streak__weekly {
          position: relative;
          display: flex;
          min-height: 11px;
          align-items: center;
          justify-content: space-between;
          gap: 4px;
        }
        .training-streak__weekly-copy {
          color: #aaa8ad;
          font-size: 8px;
          font-weight: 750;
          letter-spacing: .07em;
          transition: color 250ms ease;
        }
        .training-streak__check {
          width: 11px;
          height: 11px;
          color: var(--streak-color);
          filter: drop-shadow(0 0 4px var(--streak-glow));
        }
        .training-streak__track {
          height: 3px;
          overflow: hidden;
          border-radius: 999px;
          background: rgba(255,255,255,.12);
        }
        .training-streak__track-fill {
          display: block;
          height: 100%;
          border-radius: inherit;
          background: var(--streak-color);
          box-shadow: 0 0 7px var(--streak-glow);
          transition: width 450ms cubic-bezier(.2,.8,.2,1), background-color 300ms ease;
        }
        .training-streak--complete .training-streak__weekly-copy {
          color: var(--streak-color);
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
        .training-streak--celebrating .training-streak__track-fill {
          animation: streak-complete-glow 750ms ease-out 2;
        }
        .training-streak--celebrating .training-streak__weekly::after {
          position: absolute;
          top: -7px;
          right: 10px;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(255,208,93,.85) 0 1px, transparent 2px);
          background-size: 7px 7px;
          content: "";
          animation: streak-complete-spark 800ms ease-out both;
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
        @keyframes streak-complete-glow {
          0%, 100% { filter: brightness(1); }
          50% { filter: brightness(1.8); }
        }
        @keyframes streak-complete-spark {
          0% { opacity: 0; transform: translateY(4px) scale(.5); }
          40% { opacity: 1; }
          100% { opacity: 0; transform: translateY(-6px) scale(1.35); }
        }
        @media (prefers-reduced-motion: reduce) {
          .training-streak__flame, .training-streak__spark,
          .training-streak__track-fill, .training-streak__weekly::after { animation: none; }
        }
      `}</style>
    </div>
  );
}
