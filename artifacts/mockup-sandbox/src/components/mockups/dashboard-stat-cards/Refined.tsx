import "./_group.css";
import { useState } from "react";
import { Activity, Clock, PlayCircle, Zap } from "lucide-react";
import { Crosshair } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

function StatGrid({ stats }: { stats: DashboardStat[] }) {
  return (
    <section className="pt-3" aria-label={stats === trainingStats ? "Training statistics" : "Shooting statistics"}>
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
  const [activePage, setActivePage] = useState<"completion" | "shooting">("completion");

  return (
    <div className="dark min-h-screen w-full bg-[#090909] p-3">
      <Tabs
        value={activePage}
        onValueChange={(value) => setActivePage(value as "completion" | "shooting")}
        className="min-w-0"
      >
        <div className="sticky top-0 z-20 -mx-3 -mt-3 border-b border-white/[0.06] bg-[#090909]/95 px-3 pb-2 pt-3 backdrop-blur">
          <TabsList className="grid h-8 w-full grid-cols-2 gap-1 rounded-xl border border-zinc-800/80 bg-zinc-950/80 p-0.5" aria-label="Dashboard stat categories">
            <TabsTrigger
              value="completion"
              className="group h-7 rounded-lg px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500 transition-colors hover:bg-white/[0.03] hover:text-white data-[state=active]:bg-white/[0.05] data-[state=active]:text-white data-[state=active]:shadow-[0_0_12px_rgba(255,255,255,0.08)]"
            >
              <span className="transition-all group-data-[state=active]:drop-shadow-[0_0_8px_rgba(255,255,255,0.9)]">Training</span>
            </TabsTrigger>
            <TabsTrigger
              value="shooting"
              className="group h-7 rounded-lg px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500 transition-colors hover:bg-white/[0.03] hover:text-white data-[state=active]:bg-white/[0.05] data-[state=active]:text-white data-[state=active]:shadow-[0_0_12px_rgba(255,255,255,0.08)]"
            >
              <span className="transition-all group-data-[state=active]:drop-shadow-[0_0_8px_rgba(255,255,255,0.9)]">Shooting</span>
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="completion" className="mt-2">
          <StatGrid stats={trainingStats} />
        </TabsContent>
        <TabsContent value="shooting" className="mt-2">
          <StatGrid stats={shootingStats} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
