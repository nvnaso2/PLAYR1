import "./_group.css";
import { Activity, Clock, PlayCircle, Target, Zap } from "lucide-react";
import { StatsCardPreview, type DashboardStat } from "./_shared/StatsCardPreview";

const stats: DashboardStat[] = [
  { title: "Drills Completed", value: "8", icon: <Target className="h-5 w-5 text-primary" /> },
  { title: "Hours Trained", value: "3.5", icon: <Clock className="h-5 w-5 text-primary" /> },
  { title: "Workouts", value: "2", icon: <PlayCircle className="h-5 w-5 text-primary" /> },
  { title: "Shots Taken", value: "146", icon: <Target className="h-5 w-5 text-primary" /> },
  { title: "Dribbles Logged", value: "420", icon: <Activity className="h-5 w-5 text-primary" /> },
  { title: "Day Streak", value: "4", icon: <Zap className="h-5 w-5 text-primary" /> },
];

const columnAccents = ["icon", "icon-white", "edge", "icon", "icon-white", "outline"] as const;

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
            accent={columnAccents[index % columnAccents.length]}
          />
        ))}
      </div>
    </div>
  );
}
