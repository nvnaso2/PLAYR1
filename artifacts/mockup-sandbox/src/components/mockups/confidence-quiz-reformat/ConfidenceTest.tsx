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

const likertValues = [3, 2, 1, 0, -1, -2, -3];
const traitColors = ["#ff5364", "#63c9f2", "#70f06a", "#a78bfa", "#f26a1b"] as const;
const sampleQuestions = [
  "When I’m shooting well, I’m not thinking about anything at all.",
  "A loud, hostile crowd makes me want to shoot more, not less.",
  "If I miss five in a row, I’m still taking the sixth.",
  "When I catch an open shot, I expect it to go in.",
];

export function ConfidenceTest() {
  const [started, setStarted] = useState(() => new URLSearchParams(window.location.search).get("state") === "question");
  const [responses, setResponses] = useState<(number | null)[]>(() => sampleQuestions.map(() => null));
  const [showSaved, setShowSaved] = useState(false);
  const answeredCount = responses.filter((response) => response !== null).length;
  const progressPercent = Math.round((answeredCount / 80) * 100);

  return (
    <div className="confidence-quiz-preview min-h-[100dvh] bg-[#0b0b0a] text-[#f4f1eb]">
      {!started ? (
        <main className="mx-auto flex min-h-[100dvh] max-w-[480px] flex-col px-4 pb-3 pt-3">
          <header className="flex items-center justify-between border-b border-white/10 pb-2">
            <h1 className="font-heading text-[28px] uppercase leading-none tracking-wide text-white">Confidence Test</h1>
            <span className="rounded-full border border-white/15 px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[.12em] text-zinc-300">5 min</span>
          </header>

          <section className="mt-2.5 grid gap-1.5" aria-label="Five confidence traits">
            {traits.map((trait, index) => {
              const traitColor = traitColors[index];
              return (
              <article key={trait.name} className="overflow-hidden rounded-lg border border-white/[.10] bg-[#121110]">
                <div className="flex items-center gap-2 border-b border-white/[.07] px-2.5 py-1">
                  <span className="font-mono text-[9px] font-bold tracking-widest" style={{ color: traitColor }}>0{index + 1}</span>
                  <h2 className="font-heading text-[18px] uppercase leading-none text-white">{trait.name}</h2>
                  <span className="ml-auto text-[9px] leading-none text-zinc-400">{trait.prompt}</span>
                </div>
                <div className="grid grid-cols-2 divide-x divide-white/[.08]">
                  {[trait.a, trait.b].map(([code, label, copy], poleIndex) => (
                    <div key={code} className="min-w-0 px-2.5 py-2">
                      <div className="flex items-center gap-1 font-bold leading-none" style={{ color: poleIndex === 0 ? traitColor : "#ffffff" }}>
                        <span className="grid h-4 w-4 place-items-center rounded-[4px] bg-current/10 font-mono text-[8px]">{code}</span>
                        <span className="text-[10px]">{label} ({code})</span>
                      </div>
                      <p className="mt-1 text-[9px] leading-[1.3] text-zinc-200">{copy}</p>
                    </div>
                  ))}
                </div>
              </article>
              );
            })}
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
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#f26a1b] font-heading text-[19px] uppercase tracking-[.08em] text-black transition-colors hover:bg-[#ff7a2f]"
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
          <header className="sticky top-0 z-20 -mx-5 border-b border-white/10 bg-[#0b0b0a]/95 px-5 py-4 backdrop-blur">
            <div className="flex items-center justify-between font-sans text-xs font-extrabold text-white">
              <span>Page 1 of 10</span>
              <span>{progressPercent}%</span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-[#f26a1b] transition-[width] duration-300" style={{ width: `${progressPercent}%` }} />
            </div>
          </header>
          <div className="mx-auto w-full max-w-[700px]">
            {sampleQuestions.map((question, questionIndex) => (
              <fieldset key={question} className="py-4 sm:py-5">
                <legend className="mx-auto max-w-[700px] text-center font-sans text-[18px] font-extrabold leading-[1.3] tracking-tight text-white sm:text-[24px]">
                  {question}
                </legend>
                <div className="mx-auto mt-4 grid max-w-[700px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:mt-5 sm:gap-4">
                  <span className="font-sans text-[9px] font-extrabold uppercase tracking-wide text-[#f26a1b] sm:text-xs">Agree</span>
                  <div className="grid min-w-0 grid-cols-7 gap-0 sm:gap-2">
                    {likertValues.map((value) => {
                      const size = Math.abs(value);
                      const diameter = size === 3
                        ? "h-8 w-8 sm:h-16 sm:w-16"
                        : size === 2
                          ? "h-7 w-7 sm:h-14 sm:w-14"
                          : size === 1
                            ? "h-6 w-6 sm:h-12 sm:w-12"
                            : "h-4 w-4 sm:h-8 sm:w-8";
                      const selected = responses[questionIndex] === value;
                      const tone = value > 0
                        ? selected ? "border-[#f26a1b] bg-[#f26a1b]" : "border-[#f26a1b] hover:bg-[#f26a1b]/20"
                        : value < 0
                          ? selected ? "border-white bg-white" : "border-white hover:bg-white/20"
                          : selected ? "border-white bg-white" : "border-white/60 hover:bg-white/15";
                      return (
                        <button
                          key={value}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setResponses((current) => current.map((response, index) => index === questionIndex ? value : response))}
                          aria-label={`Answer ${value} for statement ${questionIndex + 1}`}
                          className="grid h-10 min-w-0 place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f26a1b] sm:h-16"
                        >
                          <span className={`block rounded-full border-2 transition-colors ${diameter} ${tone}`} />
                        </button>
                      );
                    })}
                  </div>
                  <span className="font-sans text-[9px] font-extrabold uppercase tracking-wide text-white sm:text-xs">Disagree</span>
                </div>
              </fieldset>
            ))}
          </div>
          <div className="mt-auto flex justify-between gap-3 pt-8">
            <button type="button" onClick={() => { setStarted(false); setResponses(sampleQuestions.map(() => null)); }} className="h-12 rounded-full border border-white/25 px-5 font-sans text-xs font-extrabold uppercase text-white">Exit</button>
            <button type="button" disabled={answeredCount < sampleQuestions.length} className="h-12 rounded-full bg-[#f26a1b] px-7 font-sans text-xs font-extrabold uppercase text-black disabled:cursor-not-allowed disabled:opacity-40">Continue →</button>
          </div>
        </main>
      )}
    </div>
  );
}
