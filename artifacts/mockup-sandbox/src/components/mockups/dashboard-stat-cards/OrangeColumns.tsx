import "./_group.css";
import { BasketballStatIcon } from "./_shared/BasketballStatIcon";
import { StatsCardPreview, type DashboardStat } from "./_shared/StatsCardPreview";

const stats: DashboardStat[] = [
  { title: "Drills Completed", value: "8", icon: <BasketballStatIcon name="whistle" className="h-5 w-5" /> },
  { title: "Hours Trained", value: "3.5", icon: <BasketballStatIcon name="clock" className="h-5 w-5" /> },
  { title: "Workouts", value: "2", icon: <BasketballStatIcon name="workout" className="h-5 w-5" /> },
  { title: "Shots Taken", value: "146", icon: <BasketballStatIcon name="rim" className="h-5 w-5" /> },
  { title: "Dribbles Logged", value: "420", icon: <BasketballStatIcon name="dribble" className="h-5 w-5" /> },
  { title: "Day Streak", value: "4", icon: <BasketballStatIcon name="streak" className="h-5 w-5" /> },
];

export function OrangeColumns() {
  return (
    <div className="dark min-h-screen w-full bg-[#090909] p-3">
      <div className="mb-2 flex items-center justify-between">
        <p className="font-heading text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Training</p>
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-1.5 w-5 rounded-full bg-orange-400" />
          <span className="h-1.5 w-1.5 rounded-full bg-zinc-700" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {stats.map((stat, index) => (
          <StatsCardPreview
            key={stat.title}
            {...stat}
            appearance="orange-columns"
            iconAccent="white"
            iconBorder="orange"
          />
        ))}
      </div>
    </div>
  );
}
