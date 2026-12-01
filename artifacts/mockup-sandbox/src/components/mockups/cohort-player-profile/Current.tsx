import "./_group.css";
import { CalendarDays, CheckCircle2, ChevronRight, Clock3, Dumbbell, UserRound } from "lucide-react";

const playerInfo = [
  ["Age / grade", "21 · College"],
  ["Position", "Point Guard"],
  ["Teams and roles", "The Cookie Monsters — Starting Point Guard"],
  ["Training schedule", "Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday · 75 min"],
  ["Training frequency", "7 per week"],
  ["Next planned training", "Dec 1, 2026, 5:00 PM"],
  ["Hoop access", "Both"],
  ["Weekly shot volume", "1,000 shots"],
];

const trainingInfo = [
  ["Georgia", "Outside Georgia · open to a video or phone call"],
  ["Current 3-point", "36% · In games"],
  ["3-point goal", "45% · By the end of the season"],
  ["Current free throw", "72%"],
  ["Free-throw goal", "85%"],
  ["Basketball goals", "Play in college"],
  ["Previous focus areas", "Shooting consistency · Confidence"],
  ["Previous confidence rating", "3/5"],
];

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-white/[0.07] bg-black/20 p-3">
      <p className="font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-zinc-500">{label}</p>
      <p className="mt-1 break-words text-xs leading-5 text-zinc-200">{value || "—"}</p>
    </div>
  );
}

export function Current() {
  return (
    <main className="dark min-h-screen bg-background p-3 text-foreground">
      <section className="mx-auto max-w-[720px] space-y-4 rounded-[28px] border border-white/[0.08] bg-[#10100f] p-4 shadow-2xl sm:p-5">
        <header className="rounded-2xl border border-white/[0.08] bg-[#141311] p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-orange-300/25 bg-orange-300/[0.08] text-orange-100">
                <UserRound className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <p className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-orange-200">Week 1 of 8 · Active member</p>
                <h1 className="mt-1 truncate font-heading text-2xl font-bold text-white">Nick</h1>
                <p className="mt-0.5 truncate text-xs text-zinc-500">No email on file · Joined Nov 30, 2026</p>
              </div>
            </div>
            <button type="button" className="inline-flex h-9 items-center rounded-lg bg-orange-500 px-3 text-xs font-bold text-black">
              <Dumbbell className="mr-1.5 h-4 w-4" /> Build workout
            </button>
          </div>
          <div className="mt-4 grid gap-2 border-t border-white/[0.07] pt-4 sm:grid-cols-2">
            {playerInfo.map(([label, value]) => <InfoCard key={label} label={label} value={value} />)}
          </div>
        </header>

        <div className="grid items-start gap-4 xl:grid-cols-2">
          <section className="rounded-2xl border border-white/[0.08] bg-[#121210] p-4">
            <div className="mb-3 flex items-center justify-between">
              <div><p className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-orange-200">Player progress</p><h2 className="mt-1 font-heading text-xl font-bold text-white">Progress milestones</h2></div>
              <span className="text-orange-300">↗</span>
            </div>
            {["Catch & Shoot 3s", "On the Move", "Fatigue Free Throws", "Confidence"].map((label, index) => (
              <div key={label} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 border-t border-white/[0.07] py-2 first:border-0">
                <span className="text-xs font-semibold text-zinc-200">{label}</span>
                <span className="font-mono text-[10px] text-white">{[34, 29, 68, 61][index]}% <span className="text-zinc-500">→</span> {[39, 34, 74, 76][index]}%</span>
                <div className="col-span-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-orange-400" style={{ width: `${[39, 34, 74, 76][index]}%` }} /></div>
              </div>
            ))}
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.07] pt-3">
              <span className="font-mono text-[8px] uppercase tracking-wide text-orange-200">Week 1</span>
              <span className="text-[9px] text-zinc-500">Nov 30</span>
              <span className="text-[9px] text-zinc-300">C&S 34% · Move 29% · FT 68% · Conf 61%</span>
            </div>
          </section>

          <section className="rounded-2xl border border-white/[0.08] bg-[#121210] p-4">
            <div className="mb-3 flex items-center justify-between">
              <div><p className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-orange-200">Assigned training</p><h2 className="mt-1 font-heading text-xl font-bold text-white">Workouts</h2></div>
              <span className="rounded-full border border-white/[0.08] px-2.5 py-1 font-mono text-[9px] text-zinc-400">2</span>
            </div>
            {["Game-speed catch and shoot", "Free throw reset"].map((name, index) => (
              <div key={name} className="mb-2 flex items-center gap-3 rounded-xl border border-white/[0.07] bg-black/20 px-3 py-2.5 last:mb-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-400/[0.08] text-orange-200"><Dumbbell className="h-4 w-4" /></span>
                <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-white">{name}</p><p className="mt-0.5 text-[9px] text-zinc-500">Week 1 · {index ? 4 : 6} drills · 35 min</p></div>
                <span className="shrink-0 text-[9px] text-zinc-500">Assigned</span>
              </div>
            ))}
          </section>
        </div>

        <section className="rounded-2xl border border-white/[0.08] bg-[#121210] p-4">
          <div className="mb-3 flex items-center gap-2"><CalendarDays className="h-4 w-4 text-orange-300" /><h2 className="font-heading text-xl font-bold text-white">Player training profile</h2></div>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {trainingInfo.map(([label, value]) => <InfoCard key={label} label={label} value={value} />)}
            <div className="rounded-xl border border-orange-300/15 bg-orange-300/[0.04] p-3 sm:col-span-2 xl:col-span-3">
              <p className="font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-orange-200/70">Shooting focus</p>
              <p className="mt-1 text-xs leading-5 text-zinc-200">I want to be more confident shooting in games and build a consistent routine around my shot.</p>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 border-t border-white/[0.07] pt-3 text-[10px] text-zinc-500"><Clock3 className="h-3.5 w-3.5 text-orange-300" />Baseline and retest records are retained in date order.<CheckCircle2 className="ml-auto h-4 w-4 shrink-0 text-emerald-300" /></div>
        </section>

        <button type="button" className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#121210] px-4 py-3 text-left text-xs font-semibold text-zinc-300">
          Player film submissions <span className="flex items-center gap-2 text-zinc-500">2 clips <ChevronRight className="h-4 w-4" /></span>
        </button>
      </section>
    </main>
  );
}
