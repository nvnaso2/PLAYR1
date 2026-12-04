import { useState } from "react";
import {
  Bookmark,
  Calendar,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Dumbbell,
  Layers,
  Play,
  Plus,
  Target,
  Trash2,
  Trophy,
  Video,
} from "lucide-react";
import "./_group.css";

const savedWorkouts = [
  { id: "saved-1", name: "Game-Like Reps", drills: "5 drills · 35 min" },
  { id: "saved-2", name: "Shooting Rhythm", drills: "4 drills · 28 min" },
  { id: "saved-3", name: "Handle & Finish", drills: "6 drills · 42 min" },
];

const actionClass =
  "group flex min-h-[94px] items-center gap-2.5 rounded-xl border border-zinc-700/70 bg-zinc-900 p-3 text-left text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 sm:min-h-[118px] sm:flex-col sm:items-start sm:gap-3 sm:p-4";

function ActionTile({
  icon: Icon,
  title,
  detail,
  primary = false,
}: {
  icon: typeof Play;
  title: string;
  detail: string;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      className={`${actionClass} ${primary ? "border-orange-400/60 bg-gradient-to-br from-orange-500 to-orange-700 text-white shadow-lg shadow-orange-950/30 hover:from-orange-400 hover:to-orange-600" : ""}`}
    >
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${primary ? "bg-black text-white" : "border border-zinc-700 bg-zinc-950 text-orange-400"}`}>
        <Icon className={`h-4 w-4 ${primary && title === "Start Workout" ? "fill-current" : ""}`} />
      </span>
      <span>
        <span className="block font-heading text-sm uppercase leading-tight tracking-wide">{title}</span>
        <span className={`mt-1 hidden text-xs sm:block ${primary ? "text-orange-50/80" : "text-zinc-500"}`}>{detail}</span>
      </span>
    </button>
  );
}

export function Current() {
  const [savedOpen, setSavedOpen] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(false);

  return (
    <main className="training-log-current min-h-screen bg-[#080808] px-4 pb-12 pt-5 text-zinc-100 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-7">
        <header className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-3xl uppercase tracking-wide sm:text-4xl">Training Log</h1>
            <p className="mt-1 hidden text-sm text-zinc-500 sm:block">Build workouts, track progress, get better</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button type="button" className="flex h-10 items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-950 px-3 text-xs text-zinc-300">
              <Video className="h-4 w-4" /> <span className="hidden sm:inline">Shooting Tracker</span><span className="sm:hidden">Tracker</span>
            </button>
            <button type="button" onClick={() => setHistoryOpen(!historyOpen)} className={`flex h-10 items-center gap-2 rounded-lg border px-3 text-xs ${historyOpen ? "border-orange-500 bg-orange-500 text-black" : "border-zinc-700 bg-zinc-950 text-zinc-300"}`}>
              <Calendar className="h-4 w-4" /> History
            </button>
          </div>
        </header>

        {historyOpen ? (
          <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
            <h2 className="font-heading text-2xl uppercase">Training History</h2>
            <p className="mt-2 text-sm text-zinc-500">Review every rep, session, and shot from your training floor.</p>
            <div className="mt-5 grid grid-cols-3 gap-2">
              {["12 sessions", "6h 35m trained", "72% shooting"].map((value) => (
                <div key={value} className="rounded-lg border border-zinc-800 bg-black p-3 text-sm">{value}</div>
              ))}
            </div>
          </section>
        ) : (
          <>
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Training actions">
              <ActionTile icon={Play} title="Start Workout" detail="Select drills and go" primary />
              <ActionTile icon={Plus} title="Create a Drill" detail="Add a custom drill" />
              <ActionTile icon={Layers} title="Create a Workout" detail="Combine 2+ drills" />
              <ActionTile icon={Trophy} title="Create a Challenge" detail="Set goals & track" />
            </section>

            <button type="button" className="group flex min-h-[68px] w-full items-center gap-3.5 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3.5 text-left text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-950 text-orange-400"><Target className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1"><span className="block font-heading text-sm uppercase tracking-wide">Free Shoot</span><span className="mt-1 block text-[11px] text-zinc-500">Tap zones to log shots live</span></span>
              <ChevronRight className="h-4 w-4 text-zinc-500" />
            </button>

            <section aria-label="Saved workouts">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button type="button" onClick={() => setSavedOpen(!savedOpen)} className="flex min-h-9 items-center gap-2 text-sm font-semibold uppercase tracking-wider text-zinc-400">
                  <Bookmark className="h-4 w-4 text-orange-500" />
                  Saved Workouts
                  <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-xs text-zinc-200">3</span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${savedOpen ? "rotate-180" : ""}`} />
                </button>
                <span className="text-xs text-zinc-500">3/3 saved</span>
              </div>
              {savedOpen && (
                <div className="mt-2 space-y-2">
                  {savedWorkouts.map((workout) => (
                    <div key={workout.id} className="flex min-h-12 items-center gap-2.5 rounded-lg border border-zinc-800 bg-zinc-950/60 p-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-orange-500/10 text-orange-300"><Dumbbell className="h-4 w-4" /></span>
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{workout.name}</span><span className="text-[10px] text-zinc-500">{workout.drills}</span></span>
                      <button aria-label={`Remove ${workout.name}`} type="button" className="flex h-8 w-8 items-center justify-center text-zinc-500 hover:text-red-400"><Trash2 className="h-3.5 w-3.5" /></button>
                      <button type="button" className="flex h-8 items-center gap-1 rounded-md bg-orange-500 px-3 text-xs font-bold text-black"><Play className="h-3 w-3 fill-current" /> Start</button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="grid grid-cols-2 gap-2 border-t border-zinc-800 pt-5">
              <button type="button" className="flex min-h-[68px] items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-left"><ClipboardList className="h-5 w-5 text-orange-400" /><span className="font-heading uppercase">Drill Library</span><ChevronRight className="ml-auto h-4 w-4 text-zinc-500" /></button>
              <button type="button" className="flex min-h-[68px] items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-left"><Layers className="h-5 w-5 text-orange-400" /><span className="font-heading uppercase">Courses</span><ChevronRight className="ml-auto h-4 w-4 text-zinc-500" /></button>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
