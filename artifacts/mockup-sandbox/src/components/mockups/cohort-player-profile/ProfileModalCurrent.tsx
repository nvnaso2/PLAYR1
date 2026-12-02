import "./_group.css";
import { CalendarDays, ChevronRight, Dumbbell, Film, LineChart, UserRound, Video } from "lucide-react";

const workouts = [
  ["Monday Workout", "Monday · Week 1 · 6 drills · 34 min"],
  ["Tuesday Workout", "Tuesday · Week 1 · 6 drills · 34 min"],
  ["Wednesday Workout", "Wednesday · Week 1 · 6 drills · 19 min"],
];

function Action({ icon: Icon, label, tone = "orange" }: { icon: typeof LineChart; label: string; tone?: "orange" | "blue" }) {
  return (
    <button className="flex min-h-[54px] w-full items-center gap-3 border border-[#2a2a2a] bg-[#111] px-3 text-left text-[11px] font-semibold text-white">
      <Icon className={`h-4 w-4 shrink-0 ${tone === "blue" ? "text-sky-300" : "text-orange-400"}`} />
      <span>{label}</span>
      <ChevronRight className="ml-auto h-4 w-4 text-zinc-600" />
    </button>
  );
}

export function ProfileModalCurrent() {
  return (
    <main className="dark min-h-screen bg-[#080808] p-2 text-white sm:p-4">
      <section className="mx-auto max-w-[480px] border border-[#292929] bg-[#0b0b0b] p-4">
        <header className="flex items-center gap-3 border-b border-[#252525] pb-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#181818] text-zinc-400"><UserRound className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[8px] font-bold uppercase tracking-[.16em] text-orange-300">Week 1 of 8 · Active member</p>
            <h1 className="font-heading text-3xl leading-none">Nick</h1>
            <p className="mt-1 truncate text-[10px] text-zinc-500">No email on file · Joined Nov 30, 2026</p>
          </div>
        </header>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 border-b border-[#252525] py-4">
          <p className="text-[10px] text-zinc-300"><span className="block font-mono text-[8px] uppercase text-zinc-500">Player</span>21 · College</p>
          <p className="text-[10px] text-zinc-300"><span className="block font-mono text-[8px] uppercase text-zinc-500">Position</span>Point Guard</p>
          <p className="text-[10px] text-zinc-300"><span className="block font-mono text-[8px] uppercase text-zinc-500">Team / role</span>The Cookie Monsters · Starting PG</p>
          <p className="text-[10px] text-zinc-300"><span className="block font-mono text-[8px] uppercase text-zinc-500">Next session</span>Dec 1, 5:00 PM</p>
          <p className="col-span-2 text-[9px] text-zinc-400"><CalendarDays className="mr-1 inline h-3 w-3 text-orange-400" />Mon · Tue · Wed · Thu · Fri · Sat · Sun <span className="text-zinc-600">/ 75 min · 7× weekly · 1,000 shots</span></p>
        </div>
        <section className="my-4 bg-[#101010] p-3">
          <div className="mb-3 flex items-center justify-between">
            <p className="font-mono text-[8px] font-bold uppercase tracking-[.14em] text-zinc-400">Latest shooting check-in</p>
            <span className="text-[9px] text-zinc-600">Nov 30, 2026</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[["Catch & shoot 3s", "—"], ["On-the-move 3s", "—"], ["Free throws", "—"], ["Confidence test", "77/100"]].map(([label, value]) => (
              <div key={label} className="border-l-2 border-orange-400 pl-2">
                <p className="text-[8px] uppercase text-zinc-500">{label}</p>
                <p className="font-heading text-xl">{value}</p>
              </div>
            ))}
          </div>
        </section>
        <div className="grid gap-2">
          <Action icon={LineChart} label="Player progress chart" tone="blue" />
          <Action icon={Dumbbell} label="Assign workout" />
          <Action icon={Film} label="Send film review clip" />
          <Action icon={Video} label="Player clips" tone="blue" />
        </div>
        <section className="mt-5 border-t border-[#252525] pt-4">
          <div className="mb-3 flex items-center justify-between font-heading text-sm uppercase">
            <span>Assigned workouts</span><span className="font-mono text-[9px] text-zinc-500">7</span>
          </div>
          <div className="space-y-2">
            {workouts.map(([name, detail]) => <div key={name} className="flex gap-2 text-[10px]"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-400" /><div><p className="font-semibold">{name}</p><p className="text-[9px] text-zinc-500">{detail}</p></div></div>)}
          </div>
        </section>
        <button className="mt-4 flex w-full items-center justify-between border-t border-[#252525] pt-3 text-left text-[10px] font-semibold text-zinc-300">
          Player goals and routines <ChevronRight className="h-4 w-4 text-zinc-500" />
        </button>
      </section>
    </main>
  );
}
