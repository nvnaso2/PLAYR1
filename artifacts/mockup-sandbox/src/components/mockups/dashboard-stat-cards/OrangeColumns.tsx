import "./_group.css";
import { RetainedDashboardStatIcon } from "./_shared/RetainedDashboardStatIcon";
import whistleIcon from "../../../assets/stat-icons/whistle.svg";
import rimIcon from "../../../assets/stat-icons/rim.svg";
import dribbleIcon from "../../../assets/stat-icons/dribble.svg";
import { StatsCardPreview, type DashboardStat } from "./_shared/StatsCardPreview";

const webIcon = (src: string) => <img src={src} alt="" className="h-5 w-5 brightness-0 invert" />;

const stats: DashboardStat[] = [
  { title: "Drills Completed", value: "8", icon: webIcon(whistleIcon) },
  { title: "Hours Trained", value: "3.5", icon: <RetainedDashboardStatIcon name="clock" className="h-5 w-5" /> },
  { title: "Workouts", value: "2", icon: <RetainedDashboardStatIcon name="workout" className="h-5 w-5" /> },
  { title: "Shots Taken", value: "146", icon: webIcon(rimIcon) },
  { title: "Dribbles Logged", value: "420", icon: webIcon(dribbleIcon) },
  { title: "Day Streak", value: "4", icon: <RetainedDashboardStatIcon name="streak" className="h-5 w-5" /> },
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
