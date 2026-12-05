import "./_group.css";
import { BasketballStatIcon } from "./_shared/BasketballStatIcon";
import { StatsCardPreview, type DashboardStat } from "./_shared/StatsCardPreview";

const stats: DashboardStat[] = [
  { title: "Total Shots Made", value: "128", icon: <BasketballStatIcon name="net" className="h-5 w-5" /> },
  { title: "3-Pointers Made", value: "46", icon: <BasketballStatIcon name="three-fingers" className="h-5 w-5" /> },
  { title: "Free Throws Made", value: "18", icon: <BasketballStatIcon name="free-throw" className="h-5 w-5" /> },
  { title: "Field Goal %", value: "52%", icon: <BasketballStatIcon name="field-goal" className="h-5 w-5" /> },
  { title: "Mid-Range Shots", value: "32", icon: <BasketballStatIcon name="mid-range" className="h-5 w-5" /> },
  { title: "Layups Made", value: "22", icon: <BasketballStatIcon name="layup" className="h-5 w-5" /> },
];

const shootingCardEdges = ["left", "none", "right", "left", "none", "right"] as const;
const shootingIconBorders = ["neutral", "orange", "neutral", "neutral", "orange", "neutral"] as const;

export function Shooting() {
  return (
    <div className="dark min-h-screen w-full bg-[#090909] p-3">
      <div className="mb-2 flex items-center justify-between">
        <p className="font-heading text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Shooting</p>
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-1.5 w-1.5 rounded-full bg-zinc-700" />
          <span className="h-1.5 w-5 rounded-full bg-orange-400" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {stats.map((stat, index) => (
          <StatsCardPreview
            key={stat.title}
            {...stat}
            appearance="orange-columns"
            iconAccent="white"
            iconBorder={shootingIconBorders[index % shootingIconBorders.length]}
            cardEdge={shootingCardEdges[index % shootingCardEdges.length]}
          />
        ))}
      </div>
    </div>
  );
}
