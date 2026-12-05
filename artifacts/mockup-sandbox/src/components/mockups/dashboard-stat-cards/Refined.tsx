import "./_group.css";
import { Activity, Clock, PlayCircle, Zap } from "lucide-react";
import { Crosshair } from "lucide-react";
import { RetainedDashboardStatIcon } from "./_shared/RetainedDashboardStatIcon";
import { StatsCardPreview, type DashboardStat } from "./_shared/StatsCardPreview";
import netIcon from "../../../assets/stat-icons/net.svg";
import whistleIcon from "../../../assets/stat-icons/react-whistle.svg";
import basketballBallIcon from "../../../assets/stat-icons/react-basketball-ball.svg";
import basketballBasketIcon from "../../../assets/stat-icons/react-basketball-basket.svg";
import dribbleBounceIcon from "../../../assets/stat-icons/refined-dribble-bounce.svg";
import threeFingersIcon from "../../../assets/stat-icons/three-fingers.svg";

const webIcon = (src: string) => <img src={src} alt="" className="h-5 w-5 brightness-0 invert" />;
const compactLibraryIcon = (src: string) => <img src={src} alt="" className="h-4 w-4 brightness-0 invert" />;

const trainingStats: DashboardStat[] = [
  { title: "Drills Completed", value: "8", icon: compactLibraryIcon(whistleIcon) },
  { title: "Hours Trained", value: "3.5", icon: <Clock className="h-5 w-5 text-white" /> },
  { title: "Workouts", value: "2", icon: <PlayCircle className="h-5 w-5 text-white" /> },
  { title: "Shots Taken", value: "146", icon: compactLibraryIcon(basketballBallIcon) },
  { title: "Dribble Taken", value: "420", icon: webIcon(dribbleBounceIcon) },
  { title: "Day Streak", value: "4", icon: <Zap className="h-5 w-5 text-white" /> },
];

const shootingStats: DashboardStat[] = [
  { title: "Total Shots Made", value: "128", icon: webIcon(netIcon) },
  { title: "3-Pointers Made", value: "46", icon: webIcon(threeFingersIcon) },
  { title: "Free Throws Made", value: "18", icon: <Activity className="h-5 w-5 text-white" /> },
  { title: "Field Goal %", value: "52%", icon: <Crosshair className="h-5 w-5 text-white" /> },
  { title: "Mid-Range Shots", value: "32", icon: <RetainedDashboardStatIcon name="mid-range" className="h-5 w-5" /> },
  { title: "Layups Made", value: "22", icon: compactLibraryIcon(basketballBasketIcon) },
];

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
        {stats.map((stat) => (
          <StatsCardPreview
            key={stat.title}
            {...stat}
            appearance="orange-columns"
            iconAccent="white"
            iconBorder="orange"
            cardEdge="none"
          />
        ))}
      </div>
    </section>
  );
}

export function Refined() {
  return (
    <div className="dark min-h-screen w-full space-y-4 bg-[#090909] p-3">
      <Section title="Training" stats={trainingStats} />
      <Section title="Shooting" stats={shootingStats} shooting />
    </div>
  );
}
