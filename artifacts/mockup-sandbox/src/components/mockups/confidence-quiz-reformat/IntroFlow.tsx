import "./_group.css";
import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

const traits = [
  ["01", "Fuel", "Where your confidence comes from"],
  ["02", "Vision", "How you see your shot"],
  ["03", "Trigger", "How you decide to shoot"],
  ["04", "Prep", "How you build belief"],
  ["05", "Identity", "How misses land on you"],
];

const answers = [3, 2, 1, 0, -1, -2, -3];

function AnswerScale({ selected, onSelect }: { selected: number | null; onSelect: (value: number) => void }) {
  return (
    <fieldset className="mt-8">
      <legend className="sr-only">Choose how much you agree</legend>
      <div className="grid grid-cols-7 gap-1 sm:gap-3">
        {answers.map((value) => {
          const size = value === 0 ? "h-4 w-4" : Math.abs(value) === 1 ? "h-6 w-6" : Math.abs(value) === 2 ? "h-7 w-7" : "h-8 w-8";
          const tone = value > 0
            ? selected === value ? "border-orange-400 bg-orange-500" : "border-orange-400/75 hover:bg-orange-500/25"
            : value < 0
              ? selected === value ? "border-white bg-white" : "border-white/75 hover:bg-white/20"
              : selected === value ? "border-zinc-300 bg-zinc-300" : "border-zinc-500 hover:bg-white/15";
          return (
            <button
              key={value}
              type="button"
              aria-label={`${value < 0 ? "Disagree" : value > 0 ? "Agree" : "Neutral"} ${Math.abs(value) || ""}`}
              aria-pressed={selected === value}
              onClick={() => onSelect(value)}
              className="grid h-12 w-full place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300"
            >
              <span className={`block rounded-full border transition-colors ${size} ${tone}`} />
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between px-1 text-[9px] font-bold uppercase tracking-[.16em] sm:text-[10px]">
        <span className="text-orange-300">Agree</span>
        <span className="text-zinc-500">Neutral</span>
        <span className="text-white">Disagree</span>
      </div>
    </fieldset>
  );
}

export function IntroFlow() {
  const [testing, setTesting] = useState(false);
  const [answer, setAnswer] = useState<number | null>(null);

  return (
    <div className="confidence-quiz-preview min-h-[100dvh] bg-[#10100f] text-[#f4f1eb]">
      {testing ? (
        <>
          <header className="sticky top-0 z-10 border-b border-white/10 bg-[#10100f]/95 px-4 py-4 backdrop-blur">
            <div className="mx-auto max-w-3xl">
              <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-[.16em] text-zinc-400">
                <span>Page 1 of 10</span><span>0 <span className="text-zinc-600">/</span> 80</span>
              </div>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-0 rounded-full bg-orange-500" />
              </div>
            </div>
          </header>
          <main className="mx-auto max-w-3xl px-5 pb-12 pt-8 sm:px-8 sm:pt-12">
            <p className="font-mono text-[9px] font-bold uppercase tracking-[.22em] text-orange-300">Vision · Feel</p>
            <fieldset className="border-b border-white/10 py-6 sm:py-10">
              <legend className="mx-auto max-w-2xl text-center font-heading text-4xl uppercase leading-[.98] text-white sm:text-5xl">
                When I’m shooting well, I’m not thinking about anything at all.
              </legend>
              <AnswerScale selected={answer} onSelect={setAnswer} />
            </fieldset>
            <div className="mt-6 flex items-center justify-between gap-4">
              <button type="button" onClick={() => { setTesting(false); setAnswer(null); }} className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-zinc-300 transition hover:bg-white/5">
                <ArrowLeft className="h-3.5 w-3.5" /> Exit
              </button>
              <button type="button" disabled={answer === null} className="inline-flex items-center rounded-full bg-orange-500 px-6 py-3 text-[10px] font-extrabold uppercase tracking-wider text-[#18120e] transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-40">
                Next <ArrowRight className="ml-2 h-4 w-4" />
              </button>
            </div>
            {answer === null && <p className="mt-4 text-right text-[11px] text-zinc-500">Choose a response to continue.</p>}
          </main>
        </>
      ) : (
        <>
          <header className="border-b border-white/10 px-5 py-4 sm:px-8">
            <div className="mx-auto flex max-w-5xl items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-orange-500 font-heading text-lg text-[#15110e]">P</span>
                <span className="font-heading text-lg uppercase tracking-wide text-white">PLAYR1 <span className="font-sans text-[9px] font-semibold tracking-[.17em] text-zinc-500">/ SHOOTER TYPES</span></span>
              </div>
              <span className="font-mono text-[9px] font-bold uppercase tracking-[.15em] text-zinc-500">Player assessment</span>
            </div>
          </header>
          <main className="mx-auto max-w-5xl px-5 pb-12 sm:px-8">
            <section className="relative overflow-hidden border-b border-white/10 py-9 sm:py-14">
              <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-16 h-64 w-64 rounded-full border border-orange-500/10 sm:right-8 sm:top-3">
                <div className="absolute inset-8 rounded-full border border-orange-500/10" />
                <div className="absolute inset-16 rounded-full border border-orange-500/10" />
                <span className="absolute left-[21%] top-[22%] h-3 w-3 rounded-full bg-orange-500/70" />
              </div>
              <div className="relative max-w-3xl">
                <p className="font-mono text-[9px] font-bold uppercase tracking-[.24em] text-orange-300">PLAYR1 · Shooter Types</p>
                <h1 className="mt-4 max-w-2xl font-heading text-5xl uppercase leading-[.92] text-white sm:text-7xl">
                  Find out who you are when the ball leaves your hands.
                </h1>
                <p className="mt-5 max-w-xl text-sm leading-6 text-zinc-400 sm:text-base sm:leading-7">
                  A 13-minute test that maps where your shooting confidence comes from, how it breaks, and how to make it unshakable.
                </p>
              </div>
            </section>

            <section className="py-7 sm:py-9">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="font-mono text-[9px] font-bold uppercase tracking-[.21em] text-orange-300">The five traits</p>
                  <h2 className="mt-2 font-heading text-3xl uppercase text-white sm:text-4xl">Five scales of shooting confidence</h2>
                </div>
                <span className="hidden font-mono text-[9px] text-zinc-600 sm:block">THE STARTING FIVE</span>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-3">
                {traits.map(([number, name, description], index) => (
                  <article key={name} className={`min-w-0 rounded-xl border border-white/[.09] bg-[#121110] p-3 sm:rounded-2xl sm:p-4 ${index === 4 ? "col-span-2 sm:col-span-1" : ""}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[8px] tracking-wider text-zinc-600">{number}</span>
                      <span className={`h-1.5 w-1.5 rounded-full ${index === 0 ? "bg-orange-500" : "bg-white/20"}`} />
                    </div>
                    <h3 className="mt-2 font-heading text-lg uppercase leading-none text-white sm:text-xl">{name}</h3>
                    <p className="mt-1 text-[10px] leading-4 text-zinc-500 sm:text-[11px]">{description}</p>
                  </article>
                ))}
              </div>
            </section>
            <section className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#141311] p-4 sm:gap-5 sm:p-5" aria-label="Confidence score out of 100">
              <div className="grid h-[68px] w-[68px] shrink-0 place-items-center rounded-full border-[5px] border-orange-500/80 border-r-white/15 border-b-white/15">
                <span className="font-heading text-lg leading-none text-white">0–100</span>
              </div>
              <div className="min-w-0">
                <p className="font-mono text-[8px] font-bold uppercase tracking-[.2em] text-orange-300 sm:text-[9px]">Your confidence score</p>
                <p className="mt-1 text-xs leading-5 text-zinc-300">A confidence score out of 100 that you can track week to week.</p>
              </div>
            </section>
            <section className="flex flex-col gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" onClick={() => { setAnswer(null); setTesting(true); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="inline-flex h-12 w-full items-center justify-center rounded-full bg-orange-500 px-6 text-xs font-extrabold uppercase tracking-[.08em] text-[#18120e] transition hover:bg-orange-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300 sm:w-auto">
                Take the test <ArrowRight className="ml-2 h-4 w-4" />
              </button>
            </section>
          </main>
        </>
      )}
    </div>
  );
}
