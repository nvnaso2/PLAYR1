import "./_group.css";
import { CalendarDays, ChevronRight, Dumbbell, Film, LineChart, UserRound, Video } from "lucide-react";

function Action({ icon: Icon, label, detail, tone = "orange" }: { icon: typeof LineChart; label: string; detail?: string; tone?: "orange" | "blue" }) {
  return (
    <button className="group flex min-h-[54px] w-full items-center gap-3 border border-[#292929] bg-[#111] px-3 text-left transition hover:border-orange-500/70 hover:bg-[#17120f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500">
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center bg-[#1a1a1a] ${tone === "blue" ? "text-sky-300" : "text-orange-400"}`}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <strong className="block text-[10px] font-semibold text-white">{label}</strong>
        {detail && <small className="mt-0.5 block text-[8px] text-zinc-500">{detail}</small>}
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-zinc-600 transition group-hover:translate-x-0.5 group-hover:text-orange-400" />
    </button>
  );
}

export function ProfileModalRefresh() {
  return (
    <main className="dark min-h-screen bg-[#050505] p-2 text-white sm:p-4">
      <section className="mx-auto max-w-[480px] border border-[#303030] bg-[#090909] shadow-[0_24px_80px_rgba(0,0,0,.65)]">
        <header className="flex items-center gap-3 border-b-2 border-[#282828] px-4 py-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#171717] text-zinc-300"><UserRound className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[8px] font-bold uppercase tracking-[.16em] text-orange-400">Week 1 of 8 <span className="text-zinc-700">/</span> Active</p>
            <h1 className="font-heading text-3xl leading-none">Nick</h1>
            <p className="mt-1 truncate text-[9px] text-zinc-500">No email on file <span className="text-zinc-700">·</span> Joined Nov 30, 2026</p>
          </div>
        </header>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 border-b border-[#242424] bg-[#0d0d0d] px-4 py-3">
          <p className="text-[10px] text-white"><span className="mb-0.5 block font-mono text-[7px] font-bold uppercase tracking-[.12em] text-zinc-500">Player</span>21 · College</p>
          <p className="text-[10px] text-white"><span className="mb-0.5 block font-mono text-[7px] font-bold uppercase tracking-[.12em] text-zinc-500">Position</span>Point Guard</p>
          <p className="min-w-0 truncate text-[10px] text-white"><span className="mb-0.5 block font-mono text-[7px] font-bold uppercase tracking-[.12em] text-zinc-500">Team / role</span>The Cookie Monsters · Starting PG</p>
          <p className="text-[10px] text-white"><span className="mb-0.5 block font-mono text-[7px] font-bold uppercase tracking-[.12em] text-zinc-500">Next session</span>Dec 1 · 5:00 PM</p>
          <p className="col-span-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[8px] text-zinc-400"><CalendarDays className="h-3 w-3 text-orange-400" />Mon · Tue · Wed · Thu · Fri · Sat · Sun <span className="text-zinc-700">/</span> 75 min · 7× weekly · 1,000 shots · both hoops</p>
        </div>

        <section className="px-4 py-4">
          <p className="mb-2 font-mono text-[8px] font-bold uppercase tracking-[.16em] text-zinc-500">Coach actions</p>
          <div className="grid grid-cols-2 gap-2">
            <Action icon={LineChart} label="Player progress chart" detail="Check-ins and confidence" tone="blue" />
            <Action icon={Dumbbell} label="Assign workout" detail="Build a cohort week" />
            <Action icon={Film} label="Send film review clip" detail="Private player video" />
            <Action icon={Video} label="Player clips" detail="Review submissions" tone="blue" />
          </div>
        </section>

        <section className="border-t border-[#292929] px-4 py-4">
          <p className="mb-2 font-mono text-[8px] font-bold uppercase tracking-[.16em] text-zinc-500">Player workspace</p>
          <div className="grid grid-cols-2 gap-2">
            <Action icon={Dumbbell} label="Sent & assigned workouts" detail="7 total · Week 1" />
            <Action icon={UserRound} label="Player goals & routines" detail="Training profile" tone="blue" />
          </div>
        </section>
      </section>
    </main>
  );
}
