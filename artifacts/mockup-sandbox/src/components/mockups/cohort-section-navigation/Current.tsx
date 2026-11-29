import { useState } from "react";
import { ChartNoAxesCombined, Dumbbell, Film, MessageCircle } from "lucide-react";
import "./_group.css";

type Section = "progress" | "workouts" | "film" | "messaging";

export function Current() {
  const [activeSection, setActiveSection] = useState<Section>("progress");
  const sections: Array<{ id: Section; label: string; icon: typeof ChartNoAxesCombined }> = [
    { id: "progress", label: "Progress", icon: ChartNoAxesCombined },
    { id: "workouts", label: "Workouts", icon: Dumbbell },
    { id: "film", label: "Film", icon: Film },
    { id: "messaging", label: "Messaging", icon: MessageCircle },
  ];

  return (
    <div className="min-h-screen bg-[#080808] p-5 text-white">
      <div className="mx-auto max-w-[390px]">
        <div className="grid grid-cols-4 gap-1 rounded-xl border border-white/[0.08] bg-[#11100f] p-1" role="tablist" aria-label="Shooting Cohort sections">
          {sections.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeSection === id}
              onClick={() => setActiveSection(id)}
              className={`relative flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-1.5 text-[10px] font-bold transition-colors sm:gap-2 sm:px-3 sm:text-xs ${activeSection === id ? "bg-orange-500 text-black shadow-[0_3px_14px_rgba(249,115,22,.15)]" : "text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-200"}`}
            >
              <Icon className="hidden h-4 w-4 shrink-0 sm:block" />
              <span className="truncate">{label}</span>
              {id === "messaging" && (
                <span className="absolute right-1 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[8px] font-bold leading-none text-white" aria-label="2 unread messages">
                  2
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="mt-3 h-px bg-white/10" />
      </div>
    </div>
  );
}
