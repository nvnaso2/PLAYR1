import "./_group.css";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  Dumbbell,
  Film,
  Link2,
  LockKeyhole,
  Plus,
  X,
} from "lucide-react";

type Panel = "progress" | "workout" | "film" | null;

const practiceDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const drillLibrary = [
  { name: "One-dribble pull-up", detail: "Footwork · 4 sets · 24 shots", focus: "Shooting" },
  { name: "Corner catch & shoot", detail: "Game speed · 5 spots · 30 shots", focus: "Shooting" },
  { name: "Free throw reset", detail: "Routine · 4 rounds · 20 shots", focus: "Confidence" },
  { name: "Sprint into 3", detail: "Conditioning · 3 rounds · 18 shots", focus: "Shooting" },
];

export function ProfileRedesign() {
  const [panel, setPanel] = useState<Panel>(null);
  const [selectedDays, setSelectedDays] = useState<string[]>(["Monday", "Wednesday", "Friday"]);
  const [selectedDrills, setSelectedDrills] = useState<string[]>(["Corner catch & shoot", "Free throw reset"]);
  const [assigned, setAssigned] = useState(false);
  const [filmSent, setFilmSent] = useState(false);
  const [filmTitle, setFilmTitle] = useState("");
  const [filmUrl, setFilmUrl] = useState("");
  const [filmNote, setFilmNote] = useState("");

  const closePanel = () => setPanel(null);
  const toggleDay = (day: string) => {
    setSelectedDays((days) => days.includes(day) ? days.filter((item) => item !== day) : [...days, day]);
    setAssigned(false);
  };
  const toggleDrill = (name: string) => {
    setSelectedDrills((drills) => drills.includes(name) ? drills.filter((item) => item !== name) : [...drills, name]);
    setAssigned(false);
  };

  return (
    <main className="dark min-h-[100dvh] bg-[#0d0d0c] px-3 py-5 text-[#f3f1ed] sm:px-6 sm:py-10">
      <div className="mx-auto max-w-[900px]">
        <div className="mb-4 flex items-center justify-between border-b border-white/[0.09] pb-3">
          <div className="flex items-center gap-2">
            <span className="font-heading text-[21px] leading-none tracking-wide text-white">PLAYR<span className="text-[#ff742f]">1</span></span>
            <span className="hidden h-4 border-l border-white/15 sm:block" />
            <span className="hidden font-mono text-[9px] uppercase tracking-[.16em] text-zinc-500 sm:block">Cohort / Members</span>
          </div>
          <span className="font-mono text-[9px] uppercase tracking-[.14em] text-zinc-500">Coach workspace</span>
        </div>

        <section className="overflow-hidden border border-white/[.1] bg-[#131312] shadow-[0_24px_80px_rgba(0,0,0,.3)]">
          <header className="relative overflow-hidden border-b border-white/[.09] px-5 pb-5 pt-5 sm:px-8 sm:pb-7 sm:pt-7">
            <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full border border-[#ff742f]/[.08]" />
            <div className="pointer-events-none absolute -right-1 top-4 h-36 w-36 rounded-full border border-[#ff742f]/[.08]" />
            <div className="relative flex flex-wrap items-start justify-between gap-5">
              <div className="flex min-w-0 items-center gap-4">
                <div className="flex h-[58px] w-[58px] shrink-0 items-center justify-center border border-[#ff742f]/40 bg-[#ff742f]/[.08] font-heading text-3xl text-[#ff965f]">N</div>
                <div className="min-w-0">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[9px] uppercase tracking-[.17em] text-[#ff9460]">Week 1 of 8</span>
                    <span className="h-1 w-1 rounded-full bg-zinc-600" />
                    <span className="font-mono text-[9px] uppercase tracking-[.14em] text-zinc-500">Active member</span>
                  </div>
                  <h1 className="font-heading text-[42px] leading-[.9] tracking-wide text-[#f6f3ee] sm:text-[52px]">Nick</h1>
                  <p className="mt-2 text-[11px] text-zinc-500">Joined Nov 30, 2026 <span className="mx-1.5 text-zinc-700">/</span> No email on file</p>
                </div>
              </div>
              <div className="relative flex items-center gap-2 border-l-2 border-[#ff742f] pl-3 sm:mt-2">
                <div>
                  <p className="font-mono text-[8px] uppercase tracking-[.16em] text-zinc-500">Next session</p>
                  <p className="mt-1 text-xs font-semibold text-zinc-100">Dec 1 <span className="font-normal text-zinc-500">·</span> 5:00 PM</p>
                </div>
                <Clock3 className="ml-2 h-4 w-4 text-[#ff8b4d]" />
              </div>
            </div>

            <div className="relative mt-6 grid grid-cols-2 gap-x-5 gap-y-4 border-t border-white/[.08] pt-4 sm:grid-cols-4">
              <div><p className="micro-label">Team / role</p><p className="brief-value">The Cookie Monsters <span className="text-zinc-600">·</span> Starting PG</p></div>
              <div><p className="micro-label">Player</p><p className="brief-value">21 <span className="text-zinc-600">·</span> College <span className="text-zinc-600">·</span> Point Guard</p></div>
              <div><p className="micro-label">Practice rhythm</p><p className="brief-value">7 days / week <span className="text-zinc-600">·</span> 75 min</p></div>
              <div><p className="micro-label">Weekly volume</p><p className="brief-value">1,000 shots <span className="text-zinc-600">·</span> Both hoops</p></div>
            </div>
          </header>

          <div className="grid md:grid-cols-[1fr_265px]">
            <section className="px-5 py-5 sm:px-8 sm:py-6">
              <div className="flex items-center justify-between">
              <p className="micro-label">Coach brief <span className="ml-2 text-zinc-700">/</span> <span className="ml-1 text-zinc-500">Georgia · open to video or phone call</span></p>
                <ChevronDown className="h-3.5 w-3.5 text-zinc-600" />
              </div>
              <div className="mt-4 flex flex-wrap items-end gap-x-8 gap-y-4">
                <div>
                  <p className="micro-label">In-game 3PT</p>
                  <p className="mt-1 font-heading text-[40px] leading-none text-white">36<span className="text-[23px] text-zinc-500">%</span><span className="ml-2 font-sans text-sm text-zinc-600">/ 45% goal</span></p>
                </div>
                <div className="hidden h-9 border-l border-white/10 sm:block" />
                <div>
                  <p className="micro-label">Free throw</p>
                  <p className="mt-1 font-heading text-[32px] leading-none text-zinc-200">72<span className="text-lg text-zinc-500">%</span><span className="ml-2 font-sans text-xs text-zinc-600">/ 85% goal</span></p>
                </div>
                <div className="ml-auto max-w-[230px] border-l border-[#ff742f]/60 pl-3">
                  <p className="font-mono text-[8px] uppercase tracking-[.14em] text-[#ff9460]">Current focus</p>
                  <p className="mt-1 text-[11px] leading-[1.55] text-zinc-300">Shooting consistency and confidence in games.</p>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/[.07] pt-4">
                <span className="micro-label mr-1">Earlier baseline</span>
                {["Catch & shoot 34→39%", "On the move 29→34%", "Fatigue FT 68→74%", "Confidence 61→76%"].map((item) => (
                  <span key={item} className="border border-white/[.08] px-2 py-1 font-mono text-[8px] text-zinc-400">{item}</span>
                ))}
                <span className="ml-auto font-mono text-[8px] text-zinc-600">CONFIDENCE 3 / 5</span>
              </div>
            </section>

            <aside className="border-t border-white/[.09] bg-[#10100f] px-5 py-5 md:border-l md:border-t-0 sm:px-6">
              <div className="flex items-center justify-between">
                <p className="micro-label">Assigned workouts</p>
                <span className="font-mono text-[9px] text-zinc-500">02</span>
              </div>
              <div className="mt-3 space-y-3">
                <div className="flex gap-2.5">
                  <div className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff742f]" />
                  <div><p className="text-[10px] font-semibold leading-4 text-zinc-200">Game-speed catch and shoot</p><p className="font-mono text-[8px] text-zinc-600">6 drills · 35 min</p></div>
                </div>
                <div className="flex gap-2.5">
                  <div className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-600" />
                  <div><p className="text-[10px] font-semibold leading-4 text-zinc-200">Free throw reset</p><p className="font-mono text-[8px] text-zinc-600">4 drills · 35 min</p></div>
                </div>
              </div>
              <div className="mt-4 border-t border-white/[.07] pt-3">
                <p className="micro-label">Player goal</p>
                <p className="mt-1.5 text-[10px] leading-4 text-zinc-400">Play in college</p>
                <p className="mt-1 font-mono text-[8px] text-zinc-600">Film submissions · 2 clips</p>
              </div>
            </aside>
          </div>

          <section className="border-t border-white/[.1] bg-[#171716] px-5 py-4 sm:px-8">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-mono text-[8px] font-semibold uppercase tracking-[.18em] text-zinc-500">Choose a coaching move</p>
              <span className="font-mono text-[8px] uppercase tracking-[.1em] text-zinc-700">Nick / week 1</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              <button onClick={() => setPanel("progress")} className="action-button group" type="button">
                <span className="action-index">01</span><span className="min-w-0 flex-1"><strong>Player progress chart</strong><small>Shooting + confidence trends</small></span><ArrowUpRight className="h-4 w-4 text-[#ff8b4d] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </button>
              <button onClick={() => { setPanel("workout"); setAssigned(false); }} className="action-button group" type="button">
                <span className="action-index">02</span><span className="min-w-0 flex-1"><strong>Assign workout</strong><small>Build from the drill library</small></span><ArrowUpRight className="h-4 w-4 text-[#ff8b4d] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </button>
              <button onClick={() => { setPanel("film"); setFilmSent(false); }} className="action-button group" type="button">
                <span className="action-index">03</span><span className="min-w-0 flex-1"><strong>Send film review clip</strong><small>Private link, just for Nick</small></span><ArrowUpRight className="h-4 w-4 text-[#ff8b4d] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </button>
            </div>
          </section>
        </section>
        <p className="mt-3 text-center font-mono text-[8px] uppercase tracking-[.15em] text-zinc-700">Baseline and retest records stay in date order</p>
      </div>

      {panel && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-[3px] sm:items-center sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) closePanel(); }}>
          <section role="dialog" aria-modal="true" className="max-h-[92dvh] w-full max-w-[600px] overflow-y-auto border border-white/[.12] bg-[#151514] shadow-[0_30px_120px_rgba(0,0,0,.7)] sm:max-h-[88dvh]">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/[.1] bg-[#151514]/95 px-5 py-4 backdrop-blur sm:px-7">
              <div className="flex items-center gap-3">
                {panel !== "progress" && <button onClick={closePanel} className="text-zinc-500 hover:text-white" aria-label="Back to Nick profile"><ArrowLeft className="h-4 w-4" /></button>}
                <div><p className="font-mono text-[8px] uppercase tracking-[.17em] text-[#ff9460]">Nick · Week 1 of 8</p><h2 className="mt-0.5 font-heading text-[25px] leading-none tracking-wide text-white">{panel === "progress" ? "Progress report" : panel === "workout" ? "Build Nick’s workout" : "Send a film review"}</h2></div>
              </div>
              <button onClick={closePanel} className="flex h-8 w-8 items-center justify-center border border-white/10 text-zinc-400 hover:bg-white/[.06] hover:text-white" aria-label="Close"><X className="h-4 w-4" /></button>
            </div>

            {panel === "progress" && (
              <div className="px-5 pb-6 pt-5 sm:px-7">
                <div className="flex items-end justify-between gap-4">
                  <div><p className="micro-label">Shooting quality + confidence</p><p className="mt-1 text-[11px] text-zinc-500">Weekly checkpoints · Week 1 baseline through latest retest</p></div>
                  <span className="font-mono text-[8px] uppercase tracking-[.14em] text-zinc-600">Week 1 — 8</span>
                </div>
                <div className="mt-5 border border-white/[.08] bg-[#10100f] p-3 sm:p-5">
                  <div className="mb-3 flex flex-wrap gap-x-4 gap-y-2 font-mono text-[8px] uppercase tracking-[.11em] text-zinc-500"><span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-[#ff7d3b]" />Catch & shoot</span><span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-[#f2d1a7]" />On the move</span><span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-[#9f9d96]" />Confidence</span></div>
                  <div className="h-[190px] w-full">
                    <svg viewBox="0 0 500 190" preserveAspectRatio="none" className="h-full w-full" role="img" aria-label="Trend lines showing catch and shoot improving from 34 to 39 percent, on the move from 29 to 34 percent, and confidence from 61 to 76 percent">
                      {[25, 65, 105, 145].map((y, i) => <g key={y}><line x1="36" y1={y} x2="486" y2={y} stroke="rgba(255,255,255,.08)" strokeDasharray="3 5" /><text x="1" y={y + 3} fill="#686762" fontSize="8" fontFamily="monospace">{[100, 75, 50, 25][i]}%</text></g>)}
                      <polyline points="42,130 170,123 300,113 480,107" fill="none" stroke="#ff7d3b" strokeWidth="2.5" />
                      <polyline points="42,138 170,132 300,124 480,116" fill="none" stroke="#f2d1a7" strokeWidth="2" />
                      <polyline points="42,87 170,76 300,58 480,49" fill="none" stroke="#9f9d96" strokeWidth="2" />
                      {[[42,130,"#ff7d3b"],[170,123,"#ff7d3b"],[300,113,"#ff7d3b"],[480,107,"#ff7d3b"],[42,138,"#f2d1a7"],[170,132,"#f2d1a7"],[300,124,"#f2d1a7"],[480,116,"#f2d1a7"],[42,87,"#9f9d96"],[170,76,"#9f9d96"],[300,58,"#9f9d96"],[480,49,"#9f9d96"]].map(([cx,cy,color], i) => <circle key={i} cx={cx} cy={cy} r="3.5" fill={String(color)} stroke="#151514" strokeWidth="1.5" />)}
                      {[["Nov 30",42],["Week 3",170],["Week 5",300],["Latest",480]].map(([label,x]) => <text key={String(label)} x={Number(x)} y="177" textAnchor={x === 42 ? "start" : x === 480 ? "end" : "middle"} fill="#777670" fontSize="8" fontFamily="monospace">{String(label)}</text>)}
                    </svg>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[["Catch & shoot","34%","39%"],["On the move","29%","34%"],["Fatigue free throws","68%","74%"],["Confidence","61%","76%"]].map(([label,from,to]) => <div key={label} className="border-l border-[#ff742f]/50 bg-white/[.025] px-3 py-2"><p className="font-mono text-[8px] text-zinc-500">{label}</p><p className="mt-1 text-[11px] font-semibold text-zinc-200">{from}<span className="mx-1.5 text-zinc-600">→</span><span className="text-[#ff9460]">{to}</span></p></div>)}
                </div>
                <div className="mt-5 flex items-start gap-2 border-t border-white/[.08] pt-4 text-[10px] leading-4 text-zinc-500"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#ff8b4d]" />All measures shown against Nick’s recorded baseline. Previous confidence rating: 3/5.</div>
                <button onClick={closePanel} className="mt-5 flex w-full items-center justify-center gap-2 bg-[#ff742f] py-3 text-[11px] font-bold text-[#1b110b] hover:bg-[#ff8a50]">Back to Nick’s profile <ChevronRight className="h-3.5 w-3.5" /></button>
              </div>
            )}

            {panel === "workout" && (
              <div className="px-5 pb-6 pt-5 sm:px-7">
                {!assigned ? <>
                  <p className="text-[11px] leading-5 text-zinc-400">Make a separate workout for each practice day. Pick days, then add drills from the library.</p>
                  <div className="mt-5">
                    <div className="mb-2 flex items-center justify-between"><p className="micro-label">1 / Practice days</p><span className="font-mono text-[8px] text-zinc-600">{selectedDays.length} selected</span></div>
                    <div className="flex flex-wrap gap-1.5">
                      {practiceDays.map((day) => <button key={day} type="button" onClick={() => toggleDay(day)} className={`border px-2.5 py-2 text-[9px] transition-colors ${selectedDays.includes(day) ? "border-[#ff742f]/55 bg-[#ff742f]/[.1] text-[#ffad80]" : "border-white/[.1] text-zinc-500 hover:border-white/25"}`}>{selectedDays.includes(day) && <Check className="mr-1 inline h-3 w-3" />}{day.slice(0,3)}</button>)}
                    </div>
                  </div>
                  <div className="mt-5">
                    <div className="mb-2 flex items-center justify-between"><p className="micro-label">2 / Drill library</p><span className="font-mono text-[8px] text-zinc-600">{selectedDrills.length} drills</span></div>
                    <div className="divide-y divide-white/[.07] border-y border-white/[.08]">
                      {drillLibrary.map((drill) => {
                        const chosen = selectedDrills.includes(drill.name);
                        return <button type="button" key={drill.name} onClick={() => toggleDrill(drill.name)} className="flex w-full items-center gap-3 py-3 text-left hover:bg-white/[.025]">
                          <span className={`flex h-5 w-5 shrink-0 items-center justify-center border ${chosen ? "border-[#ff742f] bg-[#ff742f] text-[#1c120c]" : "border-white/20 text-transparent"}`}>{chosen ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}</span>
                          <span className="min-w-0 flex-1"><span className="block text-[10px] font-semibold text-zinc-200">{drill.name}</span><span className="mt-0.5 block font-mono text-[8px] text-zinc-600">{drill.detail}</span></span>
                          <span className="font-mono text-[8px] text-zinc-600">{drill.focus}</span>
                        </button>;
                      })}
                    </div>
                  </div>
                  <div className="mt-4 border-l-2 border-[#ff742f]/60 bg-[#ff742f]/[.04] px-3 py-2.5">
                    <p className="font-mono text-[8px] uppercase tracking-[.12em] text-[#ff9460]">Workout preview</p>
                    <p className="mt-1 text-[10px] text-zinc-300">{selectedDays.length} separate {selectedDays.length === 1 ? "workout" : "workouts"} <span className="text-zinc-600">·</span> {selectedDrills.length} drills each <span className="text-zinc-600">·</span> about 35 min</p>
                  </div>
                  <button disabled={!selectedDays.length || !selectedDrills.length} onClick={() => setAssigned(true)} className="mt-5 flex w-full items-center justify-center gap-2 bg-[#ff742f] py-3 text-[11px] font-bold text-[#1b110b] hover:bg-[#ff8a50] disabled:cursor-not-allowed disabled:opacity-40"><Dumbbell className="h-4 w-4" />Assign {selectedDays.length} workout{selectedDays.length === 1 ? "" : "s"} to Nick</button>
                </> : <div className="py-5 text-center">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center border border-[#ff742f]/40 bg-[#ff742f]/[.08] text-[#ff9460]"><CheckCircle2 className="h-6 w-6" /></span>
                  <p className="mt-4 font-heading text-3xl tracking-wide text-white">Ready for the week.</p>
                  <p className="mx-auto mt-2 max-w-[350px] text-[11px] leading-5 text-zinc-400">{selectedDays.length} individual workout{selectedDays.length === 1 ? "" : "s"} assigned to Nick, one for each practice day.</p>
                  <div className="mx-auto mt-4 flex max-w-[340px] flex-wrap justify-center gap-1.5">{selectedDays.map((day) => <span key={day} className="border border-white/[.1] px-2 py-1 font-mono text-[8px] text-zinc-400">{day}</span>)}</div>
                  <button onClick={closePanel} className="mt-6 flex w-full items-center justify-center gap-2 bg-[#ff742f] py-3 text-[11px] font-bold text-[#1b110b] hover:bg-[#ff8a50]">Finish <Check className="h-4 w-4" /></button>
                </div>}
              </div>
            )}

            {panel === "film" && (
              <div className="px-5 pb-6 pt-5 sm:px-7">
                {!filmSent ? <form onSubmit={(event) => { event.preventDefault(); setFilmSent(true); }}>
                  <div className="mb-4 flex items-start gap-2.5 border-l-2 border-[#ff742f] bg-[#ff742f]/[.05] px-3 py-3">
                    <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-[#ff9460]" />
                    <p className="text-[10px] leading-[1.6] text-zinc-300">This review is for <strong className="text-white">Nick only</strong>. Use a private or unlisted YouTube link; the clip will not be shared with the cohort.</p>
                  </div>
                  <label className="mb-1.5 block font-mono text-[8px] uppercase tracking-[.14em] text-zinc-500" htmlFor="film-title">Clip title</label>
                  <input id="film-title" required value={filmTitle} onChange={(event) => setFilmTitle(event.target.value)} placeholder="e.g. Footwork on the catch" className="mb-4 h-10 w-full border border-white/[.12] bg-[#10100f] px-3 text-[11px] text-zinc-100 outline-none placeholder:text-zinc-700 focus:border-[#ff742f]/60" />
                  <label className="mb-1.5 block font-mono text-[8px] uppercase tracking-[.14em] text-zinc-500" htmlFor="film-link">YouTube private or unlisted link</label>
                  <div className="mb-4 flex h-10 items-center border border-white/[.12] bg-[#10100f] focus-within:border-[#ff742f]/60">
                    <Link2 className="ml-3 h-3.5 w-3.5 shrink-0 text-zinc-600" />
                    <input id="film-link" type="url" pattern="https?://(www\\.)?(youtube\\.com|youtu\\.be)/.+" required value={filmUrl} onChange={(event) => setFilmUrl(event.target.value)} placeholder="https://youtu.be/…" className="h-full w-full bg-transparent px-2.5 text-[11px] text-zinc-100 outline-none placeholder:text-zinc-700" />
                  </div>
                  <label className="mb-1.5 block font-mono text-[8px] uppercase tracking-[.14em] text-zinc-500" htmlFor="film-note">Coach note <span className="normal-case tracking-normal text-zinc-700">/ optional</span></label>
                  <textarea id="film-note" value={filmNote} onChange={(event) => setFilmNote(event.target.value)} rows={3} placeholder="A short cue for Nick to watch for…" className="w-full resize-y border border-white/[.12] bg-[#10100f] px-3 py-2.5 text-[11px] leading-5 text-zinc-100 outline-none placeholder:text-zinc-700 focus:border-[#ff742f]/60" />
                  <button type="submit" className="mt-5 flex w-full items-center justify-center gap-2 bg-[#ff742f] py-3 text-[11px] font-bold text-[#1b110b] hover:bg-[#ff8a50]"><Film className="h-4 w-4" />Send clip to Nick</button>
                </form> : <div className="py-6 text-center">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center border border-[#ff742f]/40 bg-[#ff742f]/[.08] text-[#ff9460]"><CheckCircle2 className="h-6 w-6" /></span>
                  <p className="mt-4 font-heading text-3xl tracking-wide text-white">Review queued for Nick.</p>
                  <p className="mt-2 text-[11px] text-zinc-400">{filmTitle || "Film review"} <span className="mx-1.5 text-zinc-700">·</span> player-only</p>
                  {filmNote && <p className="mx-auto mt-3 max-w-[360px] text-[10px] leading-5 text-zinc-500">“{filmNote}”</p>}
                  <button onClick={closePanel} className="mt-6 flex w-full items-center justify-center gap-2 bg-[#ff742f] py-3 text-[11px] font-bold text-[#1b110b] hover:bg-[#ff8a50]">Finish <Check className="h-4 w-4" /></button>
                </div>}
              </div>
            )}
          </section>
        </div>
      )}
      <style>{`
        .micro-label{font-family:"JetBrains Mono",monospace;font-size:8px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:#777670}
        .brief-value{margin-top:5px;font-size:10px;line-height:1.5;color:#d7d4ce}
        .action-button{display:flex;min-width:0;align-items:center;gap:11px;border:1px solid rgba(255,255,255,.1);background:#121211;padding:12px 11px;text-align:left;transition:background .16s,border-color .16s}
        .action-button:hover{border-color:rgba(255,116,47,.42);background:#1a1714}
        .action-index{font-family:"JetBrains Mono",monospace;font-size:9px;color:#ff8b4d}
        .action-button strong{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10px;font-weight:650;color:#e9e6e0}
        .action-button small{display:block;margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:"JetBrains Mono",monospace;font-size:8px;color:#777670}
        @media(max-width:380px){.action-button{gap:8px;padding:11px 8px}.action-index{font-size:8px}.action-button strong{font-size:9px}}
      `}</style>
    </main>
  );
}
