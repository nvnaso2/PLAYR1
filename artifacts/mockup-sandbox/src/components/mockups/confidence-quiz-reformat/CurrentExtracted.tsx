import "./_group.css";

const currentTraits = [
  ["Fuel", "Where your confidence comes from"],
  ["Vision", "How you see your shot"],
  ["Trigger", "How you decide to shoot"],
  ["Prep", "How you build belief"],
  ["Identity", "How misses land on you"],
];

export function CurrentExtracted() {
  return (
    <div className="confidence-quiz-preview min-h-[100dvh] bg-[#0b0b0a] text-[#f4f1eb]">
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-3">
          <span className="flex items-center gap-2 font-heading text-lg uppercase tracking-wide text-white">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-orange-500 text-sm font-black text-black">P</span>
            Shooter Types
          </span>
          <span className="font-mono text-[8px] font-bold uppercase tracking-[.18em] text-zinc-500">Shooting confidence</span>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 pb-8 pt-6">
        <section className="mx-auto max-w-3xl">
          <p className="font-mono text-[9px] font-bold uppercase tracking-[.22em] text-orange-300">A read on your shot</p>
          <h1 className="mt-3 font-heading text-4xl uppercase leading-[.95] text-white">
            Find out who you are when the ball leaves your hands.
          </h1>
          <p className="mt-3 text-sm leading-6 text-zinc-400">
            A 5-minute test that maps where your shooting confidence comes from, how it breaks, and how to make it unshakable.
          </p>
        </section>

        <section className="mx-auto mt-6 max-w-3xl">
          <div className="mb-3">
            <p className="font-mono text-[8px] font-bold uppercase tracking-[.2em] text-orange-300">The five traits</p>
            <h2 className="mt-1 font-heading text-2xl uppercase text-white">Five scales of shooting confidence</h2>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {currentTraits.map(([name, description], index) => (
              <article key={name} className={`min-w-0 rounded-xl border border-white/[.09] bg-[#121110] p-3 ${index === 4 ? "col-span-2" : ""}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[8px] tracking-wider text-zinc-600">0{index + 1}</span>
                  <span className={`h-1.5 w-1.5 rounded-full ${index === 0 ? "bg-orange-500" : "bg-white/20"}`} />
                </div>
                <h3 className="mt-2 font-heading text-lg uppercase leading-none text-white">{name}</h3>
                <p className="mt-1 text-[10px] leading-4 text-zinc-500">{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto mt-4 flex max-w-3xl items-center gap-4 rounded-2xl border border-white/10 bg-[#141311] p-4">
          <div className="grid h-[76px] w-[76px] shrink-0 place-items-center rounded-full border-[5px] border-orange-500/80 border-r-white/15 border-b-white/15">
            <span className="font-heading text-xl leading-none text-white">0–100</span>
          </div>
          <div>
            <p className="font-mono text-[8px] font-bold uppercase tracking-[.2em] text-orange-300">Your confidence score</p>
            <p className="mt-1 text-xs leading-5 text-zinc-300">A confidence score out of 100 that you can track week to week.</p>
          </div>
        </section>

        <button type="button" className="mx-auto mt-5 flex h-12 w-full max-w-3xl items-center justify-center rounded-full bg-orange-500 px-6 text-xs font-extrabold uppercase tracking-wide text-black">
          Take the test
        </button>
      </main>
    </div>
  );
}
