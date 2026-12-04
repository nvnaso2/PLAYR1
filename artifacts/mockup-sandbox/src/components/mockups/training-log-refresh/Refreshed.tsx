import { useState, type ReactNode } from "react";
import {
  ArrowRight,
  Bookmark,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  Dumbbell,
  Flame,
  Layers3,
  Menu,
  Play,
  Plus,
  Target,
  Trophy,
  Video,
  X,
} from "lucide-react";
import "./_group.css";

type Workout = {
  id: string;
  title: string;
  meta: string;
  color: string;
  motif: "court" | "rings" | "lines";
};

const initialWorkouts: Workout[] = [
  { id: "w1", title: "Game-like reps", meta: "5 drills · 35 min", color: "#cb542d", motif: "court" },
  { id: "w2", title: "Shooting rhythm", meta: "4 drills · 28 min", color: "#42615b", motif: "rings" },
  { id: "w3", title: "Handle & finish", meta: "6 drills · 42 min", color: "#8b6739", motif: "lines" },
];

const history = [
  { day: "TODAY", title: "Form shooting", detail: "5 spots · 80 shots", time: "6:42 PM" },
  { day: "YESTERDAY", title: "Handle & finish", detail: "6 drills · 42 min", time: "4:18 PM" },
  { day: "MON, JUN 10", title: "Shooting rhythm", detail: "4 drills · 28 min", time: "5:06 PM" },
];

function WorkoutArtwork({ workout }: { workout: Workout }) {
  return (
    <div
      className="relative flex h-full min-h-[108px] flex-col justify-between overflow-hidden rounded-t-[11px] p-3.5"
      style={{ background: `linear-gradient(145deg, ${workout.color}, #201d1a 100%)` }}
    >
      <span className="absolute -right-5 -top-8 h-32 w-32 rounded-full border border-white/15" />
      <span className="absolute -right-1 -top-1 h-24 w-24 rounded-full border border-white/20" />
      {workout.motif === "court" && (
        <span className="absolute bottom-[-38px] right-[-8px] h-[92px] w-[72px] rounded-t-full border border-white/35" />
      )}
      {workout.motif === "rings" && (
        <span className="absolute bottom-[-26px] right-4 h-16 w-16 rounded-full border-[7px] border-white/20" />
      )}
      {workout.motif === "lines" && (
        <span className="absolute bottom-3 right-4 h-10 w-20 -rotate-[35deg] border-y border-white/25" />
      )}
      <span className="relative z-10 flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-[.18em] text-white/75">
        <span className="h-1.5 w-1.5 rounded-full bg-[#f5a36a]" /> PLAYR1 · SESSION
      </span>
      <span className="relative z-10 line-clamp-2 font-heading text-[16px] uppercase leading-[.92] tracking-wide text-white sm:text-[21px]">
        {workout.title.split(" ").slice(0, 2).join(" ")}
      </span>
      <span className="absolute bottom-2 right-3 z-10 font-mono text-[9px] tracking-[.16em] text-white/55">01 / 03</span>
    </div>
  );
}

function Dialog({
  title,
  description,
  children,
  onClose,
}: {
  title: string;
  description: string;
  children?: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#080909]/80 p-3 backdrop-blur-sm sm:items-center" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-md rounded-[20px] border border-[#393a36] bg-[#191a18] p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[9px] font-bold uppercase tracking-[.22em] text-[#e18153]">PLAYR1 · TRAINING</p>
            <h2 className="mt-2 font-heading text-3xl uppercase leading-none tracking-wide text-[#f1eee5]">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#a3a39b]">{description}</p>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#454640] text-[#b5b4aa] transition hover:bg-[#292a26]"><X size={16} /></button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function Refreshed() {
  const saved = initialWorkouts;
  const [historyOpen, setHistoryOpen] = useState(false);
  const [plusOpen, setPlusOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [dialog, setDialog] = useState<{ title: string; description: string; type?: string } | null>(null);
  const [notice, setNotice] = useState("");

  const announce = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2600);
  };

  const launchWorkout = (name: string) => {
    setDialog({ title: name, description: "Your workout is ready. Pick up where the work starts.", type: "start" });
  };

  const openCreate = (kind: "Create a Drill" | "Create a Workout" | "Create a Challenge" | "Shooting Tracker") => {
    setPlusOpen(false);
    setAdminOpen(false);
    setDialog({
      title: kind,
      description: kind === "Create a Challenge"
        ? "Set a target and keep yourself accountable."
        : kind === "Shooting Tracker"
          ? "Log makes and misses across your shooting spots."
          : kind === "Create a Drill"
            ? "Add a drill that fits the way you train."
            : "Bring your drills together into a session.",
      type: kind,
    });
  };

  const finishDialog = () => {
    const title = dialog?.title;
    if (title === "Create a Drill" || title === "Create a Workout") {
      const name = title === "Create a Drill" ? "New drill" : "New workout";
      announce(`${name} started`);
    } else if (title === "Free Shoot") {
      announce("Free Shoot session started");
    } else if (title === "Shooting Tracker") {
      announce("Tracker opened");
    } else if (title === "Create a Challenge") {
      announce("Challenge setup opened");
    } else {
      announce("Workout started");
    }
    setDialog(null);
  };

  return (
    <main className="training-log-refreshed min-h-[100dvh] bg-[#111210] text-[#efeee7]" style={{ fontFamily: "system-ui, sans-serif" }}>
      <div className="pointer-events-none fixed inset-0 opacity-[.035]" style={{ backgroundImage: "radial-gradient(#e5e0d3 .55px, transparent .55px)", backgroundSize: "6px 6px" }} />
      <div className="relative mx-auto min-h-[100dvh] max-w-[1120px] px-4 pb-10 pt-5 sm:px-8 sm:pt-8 lg:px-12">
        <header className="flex items-center justify-between border-b border-[#373832] pb-4">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#e66e3f] text-[#191714]"><Flame size={17} fill="currentColor" /></span>
            <span className="font-heading text-xl uppercase tracking-[.13em] text-[#f1eee5]">PLAYR1</span>
          </div>
          <div className="relative flex items-center gap-2">
            <button type="button" onClick={() => setHistoryOpen(!historyOpen)} className={`flex h-9 items-center gap-2 rounded-full border px-3 text-xs font-semibold transition ${historyOpen ? "border-[#e18153] bg-[#e18153] text-[#1c1b18]" : "border-[#464741] text-[#d2d0c7] hover:border-[#8d8d83]"}`}>
              <CalendarDays size={14} /> History
            </button>
            <button type="button" aria-label="Create a drill or workout" aria-expanded={plusOpen} onClick={() => { setPlusOpen(!plusOpen); setAdminOpen(false); }} className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${plusOpen ? "rotate-45 border-[#e18153] bg-[#282925] text-[#e18153]" : "border-[#464741] text-[#c0bfb6] hover:border-[#e18153] hover:text-[#e18153]"}`}>
              <Plus size={17} />
            </button>
            {plusOpen && (
              <div className="absolute right-11 top-11 z-20 w-48 rounded-xl border border-[#42433d] bg-[#20211e] p-1.5 shadow-xl">
                <p className="px-2.5 pb-1.5 pt-2 font-mono text-[9px] uppercase tracking-[.2em] text-[#86877e]">Build a session</p>
                <button type="button" onClick={() => openCreate("Create a Drill")} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left text-sm text-[#e8e6dd] hover:bg-[#30312c]"><Plus size={15} className="text-[#e18153]" /> Create a Drill</button>
                <button type="button" onClick={() => openCreate("Create a Workout")} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left text-sm text-[#e8e6dd] hover:bg-[#30312c]"><Layers3 size={15} className="text-[#e18153]" /> Create a Workout</button>
              </div>
            )}
            <button type="button" aria-label="Admin menu" aria-expanded={adminOpen} onClick={() => { setAdminOpen(!adminOpen); setPlusOpen(false); }} className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${adminOpen ? "border-[#e18153] bg-[#282925] text-[#e18153]" : "border-[#464741] text-[#c0bfb6] hover:border-[#8d8d83]"}`}>
              <Menu size={16} />
            </button>
            {adminOpen && (
              <div className="absolute right-0 top-11 z-20 w-52 rounded-xl border border-[#42433d] bg-[#20211e] p-1.5 shadow-xl">
                <p className="px-2.5 pb-1.5 pt-2 font-mono text-[9px] uppercase tracking-[.2em] text-[#86877e]">Admin tools</p>
                <button type="button" onClick={() => openCreate("Create a Challenge")} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left text-sm text-[#e8e6dd] hover:bg-[#30312c]"><Trophy size={15} className="text-[#e18153]" /> Create Challenge</button>
                <button type="button" onClick={() => openCreate("Shooting Tracker")} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left text-sm text-[#e8e6dd] hover:bg-[#30312c]"><Video size={15} className="text-[#e18153]" /> Shooting Tracker</button>
              </div>
            )}
          </div>
        </header>

        <div className="mx-auto max-w-[820px]">
          <div className="mb-6 mt-7 flex items-end justify-between gap-3 sm:mb-8 sm:mt-10">
            <div>
              <p className="font-mono text-[9px] font-bold uppercase tracking-[.24em] text-[#e18153] sm:text-[10px]">Show up. Put the work in.</p>
              <h1 className="mt-1 font-heading text-[42px] uppercase leading-[.94] tracking-[.04em] text-[#f1eee5] sm:text-[56px]">Training Log</h1>
              <p className="mt-2 text-[12px] text-[#a09f96] sm:text-sm">Your court time, in one place.</p>
            </div>
            <div className="hidden pb-1 text-right sm:block">
              <p className="font-mono text-[9px] uppercase tracking-[.18em] text-[#82837a]">This week</p>
              <p className="mt-1 font-heading text-2xl uppercase text-[#e3dfd3]">03 <span className="text-sm text-[#898a81]">sessions</span></p>
            </div>
          </div>

          {historyOpen ? (
            <section className="mb-8 rounded-2xl border border-[#3b3c36] bg-[#191a18] p-4 sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#383933] pb-4">
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[.2em] text-[#e18153]">THE WORK ADDS UP</p>
                  <h2 className="mt-1 font-heading text-3xl uppercase tracking-wide">Training History</h2>
                  <p className="mt-1 text-xs text-[#999990]">Every rep, session, and shot from your training floor.</p>
                </div>
                <button type="button" onClick={() => setHistoryOpen(false)} className="rounded-full border border-[#4a4b44] px-3 py-2 text-xs text-[#d4d1c8] hover:border-[#e18153]">Back to training</button>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[["12", "SESSIONS"], ["6h 35m", "TIME TRAINED"], ["72%", "SHOOTING"]].map(([value, label]) => (
                  <div key={label} className="rounded-xl border border-[#383933] bg-[#141513] p-3 sm:p-4">
                    <p className="font-heading text-xl uppercase text-[#eeeae0] sm:text-2xl">{value}</p>
                    <p className="mt-1 font-mono text-[8px] tracking-[.13em] text-[#898a81] sm:text-[9px]">{label}</p>
                  </div>
                ))}
              </div>
              <div className="mt-5 space-y-1">
                {history.map((item) => (
                  <div key={item.title} className="flex items-center gap-3 border-b border-[#30312c] py-3 last:border-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#292a25] text-[#e18153]"><Dumbbell size={15} /></span>
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[8px] tracking-[.16em] text-[#898a81]">{item.day}</p>
                      <p className="mt-0.5 truncate text-sm font-semibold">{item.title}</p>
                      <p className="mt-0.5 text-[10px] text-[#96968d]">{item.detail}</p>
                    </div>
                    <span className="font-mono text-[9px] text-[#8d8e85]">{item.time}</span>
                  </div>
                ))}
              </div>
            </section>
          ) : (
            <>
              <section aria-label="Training actions" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
                <button type="button" onClick={() => launchWorkout("Start Workout")} className="group relative flex min-h-[124px] flex-col items-start justify-between overflow-hidden rounded-2xl border border-[#f38a5d] bg-[#d8663b] p-3 text-left transition hover:bg-[#e4764c] active:scale-[.99] sm:min-h-[150px] sm:p-4">
                  <span className="absolute -right-7 -top-11 h-36 w-36 rounded-full border border-white/15 transition-transform duration-300 group-hover:scale-110 sm:h-44 sm:w-44" />
                  <span className="absolute -right-1 -top-1 h-28 w-28 rounded-full border border-white/20 sm:h-32 sm:w-32" />
                  <span className="relative z-10">
                    <span className="block font-mono text-[9px] font-bold uppercase tracking-[.2em] text-[#371f17]/75">First up</span>
                    <span className="mt-1 block font-heading text-[24px] uppercase leading-[.95] tracking-wide text-[#241b17] sm:text-[26px]">Start Workout</span>
                    <span className="mt-1.5 block text-[10px] text-[#40231a]/80 sm:text-[11px]">Choose drills and get to work</span>
                  </span>
                  <span className="absolute bottom-3 right-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-[#211d19] text-[#f2e7dc] transition group-hover:translate-x-1 sm:bottom-4 sm:right-4"><Play size={14} fill="currentColor" /></span>
                </button>
                <button type="button" onClick={() => announce("Drill Library opened")} className="group relative flex min-h-[124px] flex-col items-start justify-between rounded-2xl border border-[#3d3e38] bg-[#1b1c19] p-3 text-left transition hover:border-[#77786f] hover:bg-[#22231f] sm:min-h-[150px] sm:p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#464740] bg-[#141513] text-[#e18153]"><Dumbbell size={16} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-heading text-lg uppercase leading-none tracking-wide sm:text-[21px]">Drill Library</span>
                    <span className="mt-1 hidden text-[10px] text-[#97978e] sm:block">Browse every drill</span>
                  </span>
                  <ChevronRight className="absolute right-3 top-4 h-4 w-4 text-[#82837b] transition group-hover:translate-x-0.5 group-hover:text-[#e18153] sm:right-4 sm:top-5" />
                </button>
                <button type="button" onClick={() => announce("Courses opened")} className="group relative flex min-h-[124px] flex-col items-start justify-between rounded-2xl border border-[#3d3e38] bg-[#1b1c19] p-3 text-left transition hover:border-[#77786f] hover:bg-[#22231f] sm:min-h-[150px] sm:p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#464740] bg-[#141513] text-[#e18153]"><Layers3 size={16} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-heading text-lg uppercase leading-none tracking-wide sm:text-[21px]">Courses</span>
                    <span className="mt-1 hidden text-[10px] text-[#97978e] sm:block">Follow a training plan</span>
                  </span>
                  <ChevronRight className="absolute right-3 top-4 h-4 w-4 text-[#82837b] transition group-hover:translate-x-0.5 group-hover:text-[#e18153] sm:right-4 sm:top-5" />
                </button>
                <button type="button" onClick={() => setDialog({ title: "Free Shoot", description: "Take shots at your own pace and log makes as you go.", type: "Free Shoot" })} className="group relative flex min-h-[124px] flex-col items-start justify-between rounded-2xl border border-[#3d3e38] bg-[#1b1c19] p-3 text-left transition hover:border-[#77786f] hover:bg-[#22231f] sm:min-h-[150px] sm:p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#464740] bg-[#141513] text-[#e18153]"><Target size={16} /></span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 font-heading text-lg uppercase leading-none tracking-wide sm:text-[21px]">Free Shoot <span className="rounded-full border border-[#484942] px-1.5 py-0.5 font-mono text-[8px] tracking-normal text-[#b3b1a7]">FREE</span></span>
                    <span className="mt-1 block text-[10px] text-[#97978e]">Tap zones to log shots</span>
                  </span>
                  <ArrowRight className="absolute right-3 top-4 h-4 w-4 text-[#82837b] transition group-hover:translate-x-0.5 group-hover:text-[#e18153] sm:right-4 sm:top-5" size={16} />
                </button>
              </section>
              <p className="mt-2 text-right font-mono text-[8px] tracking-[.08em] text-[#797a72]">FREE = 3 <span className="px-1 text-[#53544e]">/</span> PRO = UNLIMITED</p>

              <section aria-label="Saved workouts" className="mt-7 sm:mt-9">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Bookmark size={15} className="text-[#e18153]" />
                    <span className="font-heading text-[20px] uppercase tracking-[.07em] text-[#e8e5dc]">Saved Workouts</span>
                    <span className="rounded-full bg-[#2b2c27] px-2 py-0.5 font-mono text-[9px] text-[#c6c4bb]">{saved.length}</span>
                  </div>
                  <span className="font-mono text-[9px] text-[#84857c]">{saved.length}/3 saved</span>
                </div>
                <div className="mt-3 flex gap-2.5 overflow-x-auto pb-2 sm:gap-3">
                  {saved.map((workout) => (
                    <div key={workout.id} className="group relative min-w-[142px] flex-1 overflow-hidden rounded-xl border border-[#3a3b35] bg-[#1b1c19] transition hover:border-[#77776c]">
                      <button type="button" onClick={() => launchWorkout(workout.title)} aria-label={`Start ${workout.title}`} className="block w-full text-left">
                        <WorkoutArtwork workout={workout} />
                        <span className="block px-2.5 pb-2.5 pt-2 sm:px-3">
                          <span className="block truncate font-heading text-[15px] uppercase leading-tight tracking-wide text-[#ece9df] sm:text-[17px]">{workout.title}</span>
                          <span className="mt-1 flex items-center gap-1 font-mono text-[8px] text-[#92938a] sm:text-[9px]"><Clock3 size={10} /> {workout.meta}</span>
                        </span>
                        <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-[#151613]/75 text-[#eee8dc] opacity-0 backdrop-blur-sm transition group-hover:opacity-100"><Play size={11} fill="currentColor" /></span>
                      </button>
                    </div>
                  ))}
                  {saved.length === 0 && (
                    <div className="w-full rounded-xl border border-dashed border-[#4a4b43] px-4 py-6 text-center">
                      <Bookmark className="mx-auto h-5 w-5 text-[#e18153]" />
                      <p className="mt-2 text-sm text-[#c5c2b8]">No saved workouts yet.</p>
                      <button type="button" onClick={() => openCreate("Create a Workout")} className="mt-2 text-xs font-semibold text-[#e18153] hover:underline">Create a workout</button>
                    </div>
                  )}
                </div>
              </section>

            </>
          )}
        </div>
      </div>

      {dialog && (
        <Dialog title={dialog.title} description={dialog.description} onClose={() => setDialog(null)}>
          {dialog.type === "Free Shoot" ? (
            <div className="mt-5 grid grid-cols-3 gap-2">
              {["Left corner", "Top of key", "Right corner"].map((spot, index) => (
                <button key={spot} type="button" onClick={() => announce(`${spot} selected`)} className="flex aspect-square flex-col items-center justify-center gap-2 rounded-xl border border-[#42433d] bg-[#22231f] text-center text-[10px] text-[#d6d3c9] hover:border-[#e18153]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#66675e] font-mono text-xs">{index + 1}</span>{spot}
                </button>
              ))}
            </div>
          ) : dialog.type === "start" ? (
            <div className="mt-5 rounded-xl border border-[#383933] bg-[#141513] p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2b2924] text-[#e18153]"><Dumbbell size={17} /></span>
                <div><p className="text-sm font-semibold text-[#e7e4db]">{dialog.title}</p><p className="mt-0.5 text-xs text-[#96968d]">Ready when you are</p></div>
              </div>
            </div>
          ) : (
            <label className="mt-5 block">
              <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-[.16em] text-[#a7a69d]">Name</span>
              <input autoFocus placeholder={dialog.title === "Create a Drill" ? "e.g. One-dribble pull-up" : dialog.title === "Create a Workout" ? "e.g. Pre-game touch" : "Give it a name"} className="h-11 w-full rounded-xl border border-[#454640] bg-[#121310] px-3 text-sm text-[#efeee7] outline-none placeholder:text-[#696a63] focus:border-[#e18153]" />
            </label>
          )}
          <button type="button" onClick={finishDialog} className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#df7044] text-sm font-bold text-[#241a15] transition hover:bg-[#ed8054]">
            {dialog.type === "Free Shoot" ? <><Target size={15} /> Start Free Shoot</> : dialog.type === "start" ? <><Play size={14} fill="currentColor" /> Start session</> : <><Check size={16} /> Continue</>}
          </button>
        </Dialog>
      )}
      {notice && <div role="status" className="fixed bottom-5 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#4a4b43] bg-[#242520] px-4 py-2.5 text-xs font-medium text-[#eae7dd] shadow-xl"><Check size={14} className="text-[#e18153]" />{notice}</div>}
    </main>
  );
}
