import "./_group.css";
import { Activity, Clock, PlayCircle, Zap } from "lucide-react";
import { RetainedDashboardStatIcon } from "./_shared/RetainedDashboardStatIcon";
import { StatsCardPreview, type DashboardStat } from "./_shared/StatsCardPreview";
import whistleIcon from "../../../assets/stat-icons/current-whistle-drawn.svg";
import shotArcIcon from "../../../assets/stat-icons/current-shot-arc-drawn.svg";
import dribbleIcon from "../../../assets/stat-icons/current-dribble-bounce-drawn.svg";
import netIcon from "../../../assets/stat-icons/net.svg";
import threeFingersIcon from "../../../assets/stat-icons/three-fingers.svg";
import fieldGoalIcon from "../../../assets/stat-icons/field-goal.svg";
import layupIcon from "../../../assets/stat-icons/layup.svg";

const webIcon = (src: string) => <img src={src} alt="" className="h-5 w-5 brightness-0 invert" />;

const trainingStats: DashboardStat[] = [
  { title: "Drills Completed", value: "8", icon: webIcon(whistleIcon) },
  { title: "Hours Trained", value: "3.5", icon: <Clock className="h-5 w-5 text-white" /> },
  { title: "Workouts", value: "2", icon: <PlayCircle className="h-5 w-5 text-white" /> },
  { title: "Shots Taken", value: "146", icon: webIcon(shotArcIcon) },
  { title: "Dribble Taken", value: "420", icon: webIcon(dribbleIcon) },
  { title: "Day Streak", value: "4", icon: <Zap className="h-5 w-5 text-white" /> },
];

const shootingStats: DashboardStat[] = [
  { title: "Total Shots Made", value: "128", icon: webIcon(netIcon) },
  { title: "3-Pointers Made", value: "46", icon: webIcon(threeFingersIcon) },
  { title: "Free Throws Made", value: "18", icon: <Activity className="h-5 w-5 text-white" /> },
  { title: "Field Goal %", value: "52%", icon: webIcon(fieldGoalIcon) },
  { title: "Mid-Range Shots", value: "32", icon: <RetainedDashboardStatIcon name="mid-range" className="h-5 w-5" /> },
  { title: "Layups Made", value: "22", icon: webIcon(layupIcon) },
];

const shootingCardEdges = ["left", "none", "right", "left", "none", "right"] as const;
const shootingIconBorders = ["neutral", "orange", "neutral", "neutral", "orange", "neutral"] as const;

function Section({ title, stats, shooting = false }: { title: string; stats: DashboardStat[]; shooting?: boolean }) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <p className="font-heading text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">{title}</p>
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className={`h-1.5 rounded-full ${shooting ? "w-1.5 bg-zinc-700" : "w-5 bg-orange-400"}`} />
          <span className={`h-1.5 rounded-full ${shooting ? "w-5 bg-orange-400" : "w-1.5 bg-zinc-700"}`} />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {stats.map((stat, index) => (
          <StatsCardPreview
            key={stat.title}
            {...stat}
            appearance="orange-columns"
            iconAccent="white"
            iconBorder={shooting ? shootingIconBorders[index] : "orange"}
            cardEdge={shooting ? shootingCardEdges[index] : "none"}
          />
        ))}
      </div>
    </section>
  );
}

export function CurrentExtracted() {
  return (
    <div className="dark min-h-screen w-full space-y-4 bg-[#090909] p-3">
      <Section title="Training" stats={trainingStats} />
      <Section title="Shooting" stats={shootingStats} shooting />
    </div>
  );
}
