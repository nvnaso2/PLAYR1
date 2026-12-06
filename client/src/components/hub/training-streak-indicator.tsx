import { Flame } from "lucide-react";

type TrainingStreakIndicatorProps = {
  streak: number;
};

type FlameTier = "ember" | "rising" | "gold" | "blue" | "blue-30";

function getFlameTier(days: number): FlameTier {
  if (days >= 30) return "blue-30";
  if (days >= 14) return "blue";
  if (days >= 7) return "gold";
  if (days >= 3) return "rising";
  return "ember";
}

export function TrainingStreakIndicator({ streak }: TrainingStreakIndicatorProps) {
  const days = Number.isFinite(streak) ? Math.max(0, Math.floor(streak)) : 0;
  const tier = getFlameTier(days);

  return (
    <div
      className={`training-streak training-streak--${tier}`}
      role="img"
      aria-label={`${days} consecutive days with a saved workout`}
      title={`${days} consecutive days with a saved workout`}
      data-testid="button-streak"
    >
      <span className="training-streak__flame" aria-hidden="true">
        <Flame className="training-streak__icon" strokeWidth={2.2} />
        {days >= 14 && <span className="training-streak__spark" />}
      </span>
      <span className="training-streak__count">{days}</span>
      <span className="training-streak__unit">WORKOUT DAYS</span>

      <style>{`
        .training-streak {
          --streak-color: #ff9855;
          --streak-core: #ffe3a1;
          --streak-glow: rgba(255, 126, 55, .24);
          display: inline-flex;
          align-items: center;
          gap: 5px;
          min-height: 34px;
          white-space: nowrap;
          color: #f4f0e9;
          font-variant-numeric: tabular-nums;
          line-height: 1;
        }
        .training-streak__flame {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 28px;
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
          font-size: 21px;
          font-weight: 800;
          letter-spacing: -.055em;
          color: #fffaf3;
        }
        .training-streak__unit {
          align-self: center;
          margin-left: 1px;
          color: #9c9ba0;
          font-size: 8px;
          font-weight: 750;
          letter-spacing: .13em;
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
        @keyframes streak-flicker {
          0%, 100% { transform: rotate(-2deg) scale(1); }
          50% { transform: rotate(2deg) scale(1.045); }
        }
        @keyframes streak-spark {
          0%, 100% { opacity: .45; transform: translateY(1px) scale(.8); }
          50% { opacity: 1; transform: translateY(-2px) scale(1.15); }
        }
        @media (prefers-reduced-motion: reduce) {
          .training-streak__flame, .training-streak__spark { animation: none; }
        }
      `}</style>
    </div>
  );
}
