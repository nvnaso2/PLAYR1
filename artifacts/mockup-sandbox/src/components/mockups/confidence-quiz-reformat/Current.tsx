import "./_group.css";
import { useState } from "react";
import { ArrowLeft, ArrowRight, CircleHelp } from "lucide-react";

const steps = [
  ["1. Answer honestly", "There are no right answers. Answer as you actually are on the court, not how you wish you were. Pick the middle only when you truly can’t lean."],
  ["2. Meet your type", "You’ll get one of 16 shooter types, a five-letter code and your exact position on each of the five confidence scales."],
  ["3. Track your score", "Get a confidence score across 5 pillars, your biggest bottleneck, and a fix built for your type. Retake the 1-minute pulse each week to watch it grow."],
];
const traits = [
  ["Fuel", "Where your confidence comes from"],
  ["Vision", "How you see your shot"],
  ["Trigger", "How you decide to shoot"],
  ["Prep", "How you build belief"],
  ["Identity", "How misses land on you"],
];
const scale = [32, 48, 64, 80, 96, 112, 128];

function OldAnswerScale() {
  const [selected, setSelected] = useState<number | null>(null);
  return (
    <div className="mt-5">
      <div className="grid grid-cols-7 gap-1.5">
        {scale.map((size, index) => (
          <button key={index} onClick={() => setSelected(index)} aria-label={`Answer option ${index + 1}`} className="grid h-11 place-items-center">
          <span className={`rounded-full border transition ${selected === index ? index < 3 ? "border-orange-300 bg-orange-500" : index > 3 ? "border-violet-300 bg-violet-500" : "border-zinc-300 bg-zinc-300" : index < 3 ? "border-orange-400/70 hover:bg-orange-500/30" : index > 3 ? "border-violet-400/70 hover:bg-violet-500/30" : "border-zinc-400 hover:bg-white/20"}`} style={{ width: size / 4, height: size / 4 }} />
          </button>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[9px] font-bold uppercase tracking-wider">
        <span className="text-orange-300">Agree</span><span className="text-zinc-500">Neutral</span><span className="text-violet-300">Disagree</span>
      </div>
    </div>
  );
}

export function Current() {
  const [testing, setTesting] = useState(false);
  return (
    <div className="confidence-quiz-preview min-h-full bg-[#0b0b0a] text-[#f4f1eb]">
      {testing ? (
        <>
          <header className="sticky top-0 z-10 border-b border-white/10 bg-[#0b0b0a]/95 px-4 py-4">
            <div className="mx-auto max-w-3xl">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[.16em] text-zinc-400">Page 1 of 10</p>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full w-[8%] bg-orange-500" /></div>
            </div>
          </header>
          <main className="mx-auto max-w-3xl px-5 pb-10 pt-7">
            <div className="mb-3 flex items-start gap-3 rounded-xl border border-orange-400/20 bg-orange-400/[.06] p-4">
              <CircleHelp className="mt-0.5 h-4 w-4 shrink-0 text-orange-300" />
              <p className="text-xs leading-5 text-zinc-300">There are no right answers. Answer as you actually are on the court, not how you wish you were. Pick the middle only when you truly can’t lean.</p>
            </div>
            <fieldset className="border-b border-white/10 py-7">
              <legend className="mx-auto max-w-2xl text-center text-base font-semibold leading-7 text-white">When I’m shooting well, I’m not thinking about anything at all.</legend>
              <OldAnswerScale />
            </fieldset>
            <div className="mt-6 flex justify-between gap-3">
              <button onClick={() => setTesting(false)} className="rounded-full border border-white/15 px-5 py-3 text-xs font-bold uppercase text-zinc-200">Exit</button>
              <button className="rounded-full bg-orange-500 px-6 py-3 text-xs font-extrabold uppercase text-black">Next <ArrowRight className="ml-2 inline h-4 w-4" /></button>
            </div>
          </main>
        </>
      ) : (
        <>
          <header className="sticky top-0 z-10 border-b border-white/10 bg-[#0b0b0a]/95 px-4 py-3 backdrop-blur">
            <div className="mx-auto flex max-w-6xl items-center justify-between">
              <p className="font-heading text-lg uppercase tracking-wide text-white">Shooter Types <span className="font-sans text-[10px] normal-case text-zinc-500">by PLAYR1</span></p>
              <button className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">16 types</button>
            </div>
          </header>
          <main className="mx-auto max-w-6xl px-5">
            <section className="grid gap-8 border-b border-white/10 py-8 md:grid-cols-[1.05fr_.95fr] md:items-center">
              <div>
                <p className="font-mono text-[9px] font-bold uppercase tracking-[.22em] text-orange-300">PLAYR1 · Shooter Types</p>
                <h1 className="mt-3 font-heading text-5xl uppercase leading-[.92] text-white">Find out who you are when the ball leaves your hands.</h1>
                <p className="mt-4 text-sm leading-6 text-zinc-400">A 13-minute test that maps where your shooting confidence comes from, how it breaks, and how to make it unshakable. You get one of 16 shooter types and a confidence score out of 100 that you can track week to week.</p>
                <div className="mt-5 flex gap-2">
                  <button onClick={() => setTesting(true)} className="rounded-full bg-orange-500 px-5 py-3 text-xs font-extrabold uppercase text-black">Take the test <ArrowRight className="ml-2 inline h-4 w-4" /></button>
                  <button className="rounded-full border border-white/20 px-5 py-3 text-xs font-bold uppercase text-white">All types</button>
                </div>
              </div>
              <div className="rounded-3xl border border-white/10 bg-[#f4f1eb] p-3 text-[#171614] shadow-2xl">
                <div className="relative h-40 overflow-hidden rounded-2xl bg-[linear-gradient(180deg,#ddd8cf,#f4f1eb)]">
                  <div className="absolute inset-x-5 bottom-5 h-16 rounded-full border-2 border-[#aaa59d]" />
                  <div className="absolute left-1/2 top-3 h-24 w-20 -translate-x-1/2 rounded-b-[50%] border-2 border-[#aaa59d]" />
                  <div className="absolute left-[22%] top-[28%] h-5 w-5 rounded-full bg-orange-500/60" />
                  <div className="absolute left-[49%] top-[60%] h-5 w-5 rounded-full bg-orange-500/75" />
                  <div className="absolute right-[20%] top-[38%] h-6 w-6 rounded-full bg-orange-500/80" />
                </div>
                <div className="flex items-center justify-between px-2 pt-2"><span className="font-heading text-lg uppercase">The Assassin</span><span className="font-mono text-xs font-bold tracking-widest">IFGS</span></div>
              </div>
            </section>
            <section className="grid gap-2 border-b border-white/10 py-6">
              {steps.map(([title, description]) => <article key={title} className="rounded-xl border border-white/[.08] bg-[#121110] p-4">
                <p className="font-heading text-lg uppercase text-white">{title}</p><p className="mt-1 text-xs leading-5 text-zinc-500">{description}</p>
              </article>)}
            </section>
            <section className="py-6">
              <h2 className="font-heading text-2xl uppercase text-white">Five scales of shooting confidence</h2>
              <div className="mt-3 divide-y divide-white/10">
                {traits.map(([name, descriptor], index) => <article key={name} className="flex items-center justify-between gap-3 py-3">
                  <div><p className="font-heading text-lg uppercase text-white">{name}</p><p className="text-[10px] text-zinc-500">{descriptor}</p></div>
                  <div className="h-2 w-20 rounded-full bg-gradient-to-r from-orange-500 via-zinc-600 to-violet-500" />
                  <span className="font-mono text-[9px] text-zinc-600">0{index + 1}</span>
                </article>)}
              </div>
            </section>
          </main>
        </>
      )}
    </div>
  );
}
