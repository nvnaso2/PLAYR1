import "./_group.css";
import { useState } from "react";

const traits = [
  {
    name: "Fuel",
    prompt: "Where your confidence comes from",
    a: ["I", "Inner", "Your confidence is generated inside. Crowds, hype and praise barely move the needle; you trust a private certainty."],
    b: ["E", "Electric", "Your confidence feeds on the moment: the crowd, the bench, the trash talk, the stakes. Big stages turn you up."],
  },
  {
    name: "Vision",
    prompt: "How you see your shot",
    a: ["F", "Feel", "You shoot from rhythm and instinct. When it’s right, your mind goes quiet and the shot just happens."],
    b: ["M", "Mechanics", "You trust what you understand. Knowing your form, cues and process is what lets you let it fly."],
  },
  {
    name: "Trigger",
    prompt: "How you decide to shoot",
    a: ["G", "Green-light", "You hunt shots. The next one is going in, even after five misses, and you don’t wait for permission."],
    b: ["R", "Read", "You take what the defense gives. Confidence comes from good shots, good reads and making the right play."],
  },
  {
    name: "Prep",
    prompt: "How you build belief",
    a: ["S", "Structured", "Routine is your foundation: the same warmup, tracked makes, a free-throw ritual that never changes."],
    b: ["P", "Playground", "You build belief in chaos: pickup, competition, weird shots and game-like reps over perfect drills."],
  },
  {
    name: "Identity",
    prompt: "How misses land on you",
    a: ["C", "Cold-blooded", "Short memory. Misses slide off, pressure feels normal, and your belief barely moves game to game."],
    b: ["H", "Hungry", "Misses sting and linger. You’re your own hardest critic, and that fire drives relentless improvement."],
  },
];

const answers = [3, 2, 1, 0, -1, -2, -3];
const firstQuestion = "When I’m shooting well, I’m not thinking about anything at all.";

export function ConfidenceTest() {
  const [started, setStarted] = useState(false);
  const [answer, setAnswer] = useState<number | null>(null);
  const [showSaved, setShowSaved] = useState(false);

  return (
    <div className="confidence-quiz-preview min-h-[100dvh] bg-[#0b0b0a] text-[#f4f1eb]">
      {!started ? (
        <main className="mx-auto flex min-h-[100dvh] max-w-[480px] flex-col px-4 pb-3 pt-3">
          <header className="flex items-center justify-between border-b border-white/10 pb-2">
            <h1 className="font-heading text-[28px] uppercase leading-none tracking-wide text-white">Confidence Test</h1>
            <span className="rounded-full border border-white/15 px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[.12em] text-zinc-300">5 min</span>
          </header>

          <section className="mt-2.5 grid gap-1.5" aria-label="Five confidence traits">
            {traits.map((trait, index) => (
              <article key={trait.name} className="overflow-hidden rounded-lg border border-white/[.10] bg-[#121110]">
                <div className="flex items-center gap-2 border-b border-white/[.07] px-2.5 py-1">
                  <span className="font-mono text-[9px] font-bold tracking-widest text-orange-400">0{index + 1}</span>
                  <h2 className="font-heading text-[18px] uppercase leading-none text-white">{trait.name}</h2>
                  <span className="ml-auto text-[9px] leading-none text-zinc-400">{trait.prompt}</span>
                </div>
                <div className="grid grid-cols-2 divide-x divide-white/[.08]">
                  {[trait.a, trait.b].map(([code, label, copy], poleIndex) => (
                    <div key={code} className="min-w-0 px-2.5 py-2">
                      <div className={`flex items-center gap-1 font-bold leading-none ${poleIndex === 0 ? "text-[#ff8a45]" : "text-[#b5a6ff]"}`}>
                        <span className="grid h-4 w-4 place-items-center rounded-[4px] bg-current/10 font-mono text-[8px]">{code}</span>
                        <span className="text-[10px]">{label} ({code})</span>
                      </div>
                      <p className="mt-1 text-[9px] leading-[1.3] text-zinc-200">{copy}</p>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </section>

          <section className="mt-2 flex items-center gap-2.5 rounded-lg border border-orange-500/25 bg-[#17130f] px-3 py-2" aria-label="Confidence score outcome">
            <div className="flex h-10 shrink-0 items-center border-r border-orange-500/45 pr-3 font-heading text-[21px] leading-none text-orange-400">0–100</div>
            <div className="min-w-0">
              <p className="font-mono text-[9px] font-bold uppercase tracking-[.14em] text-orange-300">Your confidence score</p>
              <p className="mt-0.5 text-[10px] leading-4 text-zinc-200">Track your shooting confidence week to week.</p>
            </div>
            <div aria-hidden="true" className="ml-auto h-8 w-8 shrink-0 rounded-full border-[3px] border-white/10 border-t-orange-400 border-r-orange-400" />
          </section>

          <div className="mt-auto pt-2">
            <button
              type="button"
              onClick={() => { setStarted(true); setShowSaved(false); }}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-orange-500 font-heading text-[18px] uppercase tracking-wide text-[#17110d] transition-transform hover:scale-[1.01] active:scale-[.99]"
            >
              Take the test <span aria-hidden="true">→</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSaved((visible) => !visible)}
              className="mx-auto mt-1.5 block min-h-5 px-3 font-mono text-[8px] uppercase tracking-[.12em] text-zinc-500 underline decoration-white/20 underline-offset-2 hover:text-zinc-200"
            >
              {showSaved ? "Hide saved result" : "View saved result"}
            </button>
            {showSaved && (
              <div className="absolute inset-x-4 bottom-20 z-10 mx-auto max-w-[340px] rounded-xl border border-orange-500/30 bg-[#1a1713] p-3 shadow-2xl" role="status">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[8px] uppercase tracking-widest text-orange-300">Last saved · example</span>
                  <button type="button" onClick={() => setShowSaved(false)} className="text-xs text-zinc-400" aria-label="Close saved result">×</button>
                </div>
                <p className="mt-1 font-heading text-xl uppercase text-white">Confidence score <span className="text-orange-400">72/100</span></p>
                <p className="text-[9px] text-zinc-400">Your saved result stays here to compare week to week.</p>
              </div>
            )}
          </div>
        </main>
      ) : (
        <main className="mx-auto flex min-h-[100dvh] max-w-[480px] flex-col px-5 pb-5 pt-4">
          <header className="flex items-center justify-between border-b border-white/10 pb-3">
            <button type="button" onClick={() => { setStarted(false); setAnswer(null); }} className="font-mono text-[9px] uppercase tracking-widest text-zinc-400 hover:text-white">← Back</button>
            <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-orange-300">Page 1 <span className="text-zinc-600">of 10</span></span>
          </header>
          <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full w-[2%] rounded-full bg-orange-500" /></div>
          <p className="mt-12 text-center font-mono text-[9px] font-bold uppercase tracking-[.2em] text-orange-300">Vision · Feel</p>
          <h1 className="mx-auto mt-4 max-w-[340px] text-center font-heading text-[31px] uppercase leading-[1.05] text-white">{firstQuestion}</h1>
          <p className="mt-3 text-center text-[11px] text-zinc-500">Choose what feels most true for you.</p>
          <div className="mt-8">
            <div className="grid grid-cols-7 gap-1">
              {answers.map((value) => {
                const diameter = value === 0 ? "h-4 w-4" : Math.abs(value) === 1 ? "h-6 w-6" : Math.abs(value) === 2 ? "h-7 w-7" : "h-8 w-8";
                const tone = value > 0
                  ? answer === value ? "border-orange-400 bg-orange-500" : "border-orange-400/75 hover:bg-orange-500/25"
                  : value < 0
                    ? answer === value ? "border-white bg-white" : "border-white/75 hover:bg-white/20"
                    : answer === value ? "border-zinc-300 bg-zinc-300" : "border-zinc-500 hover:bg-white/15";
                return (
                  <button key={value} type="button" aria-pressed={answer === value} onClick={() => setAnswer(value)} aria-label={`Answer ${value}`} className="grid h-12 place-items-center rounded-full">
                    <span className={`block rounded-full border transition-colors ${diameter} ${tone}`} />
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex justify-between text-[9px] font-bold uppercase tracking-wider">
              <span className="text-orange-300">Agree</span><span className="text-zinc-500">Neutral</span><span className="text-white/80">Disagree</span>
            </div>
          </div>
          <button type="button" disabled={answer === null} className="mt-auto h-11 rounded-full bg-orange-500 font-heading text-lg uppercase text-black disabled:cursor-not-allowed disabled:opacity-40">Continue →</button>
        </main>
      )}
    </div>
  );
}
