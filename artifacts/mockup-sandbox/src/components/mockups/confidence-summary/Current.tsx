import "./_group.css";
import { ArrowRight } from "lucide-react";

const dimensions = [
  {
    key: "fuel",
    name: "Fuel",
    question: "Where your confidence comes from",
    first: ["I", "Inner", "Your confidence is generated inside. Crowds, hype and praise barely move the needle; you trust a private certainty."],
    second: ["E", "Electric", "Your confidence feeds on the moment: the crowd, the bench, the trash talk, the stakes. Big stages turn you up."],
  },
  {
    key: "vision",
    name: "Vision",
    question: "How you see your shot",
    first: ["F", "Feel", "You shoot from rhythm and instinct. When it’s right, your mind goes quiet and the shot just happens."],
    second: ["M", "Mechanics", "You trust what you understand. Knowing your form, cues and process is what lets you let it fly."],
  },
  {
    key: "trigger",
    name: "Trigger",
    question: "How you decide to shoot",
    first: ["G", "Green-light", "You hunt shots. The next one is going in, even after five misses, and you don’t wait for permission."],
    second: ["R", "Read", "You take what the defense gives. Confidence comes from good shots, good reads and making the right play."],
  },
  {
    key: "prep",
    name: "Prep",
    question: "How you build belief",
    first: ["S", "Structured", "Routine is your foundation: the same warmup, tracked makes, a free-throw ritual that never changes."],
    second: ["P", "Playground", "You build belief in chaos: pickup, competition, weird shots and game-like reps over perfect drills."],
  },
  {
    key: "id",
    name: "Identity",
    question: "How misses land on you",
    first: ["C", "Cold-blooded", "Short memory. Misses slide off, pressure feels normal, and your belief barely moves game to game."],
    second: ["H", "Hungry", "Misses sting and linger. You’re your own hardest critic, and that fire drives relentless improvement."],
  },
] as const;

export function Current() {
  return (
    <div className="confidence-summary-preview min-h-screen bg-[#0b0b0a] text-[#f4f1eb]">
      <main className="mx-auto max-w-5xl px-4 pb-5 pt-3 sm:px-8 sm:pb-8 sm:pt-5">
        <header className="flex items-center justify-between gap-3 border-b border-white/10 pb-2">
          <h1 className="font-heading text-[28px] uppercase leading-none tracking-wide text-white sm:text-4xl">Confidence Test</h1>
          <span className="shrink-0 rounded-full border border-white/15 px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[.12em] text-zinc-300">5 min</span>
        </header>

        <section className="mx-auto mt-2.5 grid max-w-3xl gap-1.5" aria-label="Five confidence traits">
          {dimensions.map((dimension, index) => (
            <article key={dimension.key} className="overflow-hidden rounded-lg border border-white/[.12] bg-[#121110]">
              <div className="flex items-center gap-2 border-b border-white/[.08] px-2.5 py-1.5">
                <span className="font-mono text-[9px] font-bold tracking-widest text-orange-400">0{index + 1}</span>
                <h2 className="font-heading text-[18px] uppercase leading-none text-white">{dimension.name}</h2>
                <span className="ml-auto text-right font-mono text-[9px] leading-tight text-zinc-400">{dimension.question}</span>
              </div>
              <div className="grid grid-cols-2 divide-x divide-white/[.08]">
                {[dimension.first, dimension.second].map(([code, label, copy], poleIndex) => (
                  <div key={code} className="min-w-0 px-2.5 py-2">
                    <div className={`flex items-center gap-1 font-bold leading-none ${poleIndex === 0 ? "text-[#ff8a45]" : "text-[#b5a6ff]"}`}>
                      <span className="grid h-4 w-4 shrink-0 place-items-center rounded-[4px] bg-white/[.08] font-mono text-[8px]">{code}</span>
                      <span className="text-[10px]">{label} ({code})</span>
                    </div>
                    <p className="mt-1 text-[9px] leading-[1.3] text-zinc-200">{copy}</p>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </section>

        <section className="mx-auto mt-2 flex max-w-3xl items-center gap-2.5 rounded-lg border border-orange-500/25 bg-[#17130f] px-3 py-2" aria-label="Confidence score outcome">
          <div className="flex h-10 shrink-0 items-center border-r border-orange-500/45 pr-3 font-heading text-[21px] leading-none text-orange-400">0–100</div>
          <div className="min-w-0">
            <p className="font-mono text-[9px] font-bold uppercase tracking-[.14em] text-orange-300">Your confidence score</p>
            <p className="mt-0.5 text-[10px] leading-4 text-zinc-200">Track your shooting confidence week to week.</p>
          </div>
          <div aria-hidden="true" className="ml-auto h-8 w-8 shrink-0 rounded-full border-[3px] border-white/10 border-t-orange-400 border-r-orange-400" />
        </section>

        <div className="mx-auto mt-2.5 max-w-3xl">
          <button type="button" className="flex h-11 w-full items-center justify-center rounded-full bg-orange-500 px-6 text-sm font-extrabold uppercase tracking-wide text-black">
            Take the test <ArrowRight className="ml-2 h-4 w-4" />
          </button>
        </div>
      </main>
    </div>
  );
}
