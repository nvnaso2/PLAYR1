import "./_group.css";
import { useMemo, useState } from "react";
import { ArrowRight, ChevronRight, X } from "lucide-react";
import type { ReactNode } from "react";
import { CONFIDENCE_PILLARS, SHOOTER_DIMENSIONS, SHOOTER_TYPES } from "./_data";

type PreviewRecord = {
  overallScore: number;
  pillarScores: number[];
  dimensionScores: number[];
  typeCode: string;
};

const completedPreview: PreviewRecord = {
  overallScore: 78,
  pillarScores: [70, 84, 68, 78, 90],
  dimensionScores: [68, 54, 84, 42, 68],
  typeCode: "IFGP-C",
};

const pillarColors = ["#f26a1b", "#16899c", "#f59e0b", "#d1376b", "#5b4bd6"];
const answerValues = [3, 2, 1, 0, -1, -2, -3];
const typeIdentity = (code: string) => code.replace(/[^A-Z]/gi, "").toUpperCase();

function arcPath(radius: number, startDegrees: number, endDegrees: number) {
  const point = (degrees: number) => {
    const angle = (degrees * Math.PI) / 180;
    return { x: 80 + radius * Math.cos(angle), y: 80 + radius * Math.sin(angle) };
  };
  const start = point(startDegrees);
  const end = point(endDegrees);
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 0 1 ${end.x} ${end.y}`;
}

function ScoreRing({ record }: { record: PreviewRecord | null }) {
  return (
    <div className="relative h-[148px] w-[148px] shrink-0" role="img" aria-label={record ? `Confidence score ${record.overallScore} out of 100` : "Confidence score not yet recorded"}>
      <svg viewBox="0 0 160 160" className="h-full w-full overflow-visible" aria-hidden="true">
        {CONFIDENCE_PILLARS.map((pillar, index) => {
          const start = -90 + index * 72 + 2;
          const end = start + 68;
          const value = record?.pillarScores[index] ?? 50;
          const activeEnd = start + (68 * value) / 100;
          return (
            <g key={pillar.name}>
              <path d={arcPath(67, start, end)} fill="none" stroke="#34312d" strokeWidth="11" strokeLinecap="round" />
              <path d={arcPath(67, start, activeEnd)} fill="none" stroke={pillarColors[index]} strokeWidth="11" strokeLinecap="round" />
            </g>
          );
        })}
      </svg>
      <div className="absolute inset-[25px] grid place-content-center rounded-full border border-white/[.07] bg-[#121110] text-center shadow-[inset_0_0_20px_rgba(0,0,0,.35)]">
        <strong className="font-heading text-[42px] leading-[.9] tracking-wide text-[#fff8f0]">{record ? record.overallScore : "—"}</strong>
        <span className="mt-1.5 font-mono text-[8px] uppercase tracking-[.19em] text-[#938b82]">confidence</span>
      </div>
    </div>
  );
}

function Sheet({ title, eyebrow, onClose, children }: { title: string; eyebrow: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-[3px] sm:items-center sm:p-5" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="max-h-[86dvh] w-full max-w-[480px] overflow-hidden rounded-t-[24px] border border-white/10 bg-[#171513] shadow-[0_20px_80px_rgba(0,0,0,.65)] sm:rounded-[22px]" role="dialog" aria-modal="true" aria-label={title}>
        <div className="flex items-start justify-between border-b border-white/[.08] px-5 pb-4 pt-5">
          <div>
            <p className="font-mono text-[9px] font-bold uppercase tracking-[.2em] text-[#f08a4f]">{eyebrow}</p>
            <h2 className="mt-1 font-heading text-[28px] uppercase leading-none text-[#fff8f0]">{title}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close details" className="grid h-9 w-9 place-items-center rounded-full border border-white/10 text-[#aaa39b] transition hover:bg-white/10 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[calc(86dvh-86px)] overflow-y-auto px-5 py-4">{children}</div>
      </section>
    </div>
  );
}

export function DynamicSummary() {
  const [hasRecord, setHasRecord] = useState(() => new URLSearchParams(window.location.search).get("state") !== "empty");
  const [activeDimension, setActiveDimension] = useState<number | null>(null);
  const [showTypes, setShowTypes] = useState(false);
  const [showStart, setShowStart] = useState(false);
  const [testAnswer, setTestAnswer] = useState<number | null>(null);
  const record = hasRecord ? completedPreview : null;
  const activeType = useMemo(() => {
    if (!record) return null;
    const key = typeIdentity(record.typeCode).slice(0, 4);
    return SHOOTER_TYPES[key as keyof typeof SHOOTER_TYPES] ?? null;
  }, [record]);

  return (
    <div className="confidence-summary-preview min-h-[100dvh] overflow-hidden bg-[#0b0b0a] text-[#f4f1eb]" style={{ fontFamily: '"DM Sans", sans-serif' }}>
      <main className="mx-auto flex min-h-[100dvh] w-full max-w-[560px] flex-col px-4 pb-3 pt-3 sm:px-6">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[.11] pb-2.5">
          <h1 className="font-heading text-[29px] uppercase leading-none tracking-[.045em] text-[#fff8f0]">Confidence Test</h1>
          <span className="shrink-0 rounded-full border border-white/[.16] px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[.12em] text-[#c7bfb5]">5 minutes</span>
        </header>

        <section className="mt-2.5 rounded-[17px] border border-white/[.09] bg-[radial-gradient(ellipse_at_10%_5%,rgba(222,97,39,.10),transparent_50%),#11100f] px-3 py-2.5" aria-label="Confidence score and pillars">
          <div className="flex items-center gap-3">
            <ScoreRing record={record} />
            <div className="min-w-0 flex-1">
              <div className="mb-1.5 flex items-center justify-between">
                <p className="font-mono text-[8px] font-bold uppercase tracking-[.18em] text-[#928a81]">Your five pillars</p>
                {record && <span className="font-mono text-[9px] text-[#d8d0c7]">/ 100</span>}
              </div>
              <div className="space-y-[5px]">
                {CONFIDENCE_PILLARS.map((pillar, index) => (
                  <div key={pillar.name} className="flex items-center gap-1.5 leading-none">
                    <span className="h-[6px] w-[6px] shrink-0 rounded-full" style={{ backgroundColor: pillarColors[index] }} />
                    <span className="min-w-0 flex-1 truncate text-[10px] font-semibold text-[#ddd5cc]">{pillar.name}</span>
                    {record && <span className="font-mono text-[9px] tabular-nums text-[#aaa198]">{record.pillarScores[index]}</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="mt-1 text-center font-mono text-[8px] uppercase tracking-[.12em] text-[#746c64]">
            {record ? "Your latest full-test read" : "A read on how ready you feel"}
          </p>
        </section>

        <section className="mt-2.5 space-y-1.5" aria-label="Shooter dimensions">
          {SHOOTER_DIMENSIONS.map((dimension, index) => {
            const firstShare = record?.dimensionScores[index] ?? 50;
            const secondShare = 100 - firstShare;
            return (
              <button
                type="button"
                key={dimension.key}
                onClick={() => setActiveDimension(index)}
                className="group w-full rounded-[11px] border border-white/[.09] bg-[#131210] px-2.5 py-[7px] text-left transition hover:border-[#e86e35]/50 hover:bg-[#191512] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1793e]"
                aria-label={`${dimension.name}: ${dimension.first[1]} ${firstShare} percent, ${dimension.second[1]} ${secondShare} percent. View descriptions.`}
              >
                <div className="mb-[5px] flex items-center gap-2">
                  <span className="w-[58px] shrink-0 font-heading text-[15px] uppercase leading-none tracking-wide text-[#f5eee6]">{dimension.name}</span>
                  <span className="ml-auto font-mono text-[8px] uppercase tracking-[.1em] text-[#746d65]">tap to explore</span>
                  <ChevronRight className="h-3 w-3 text-[#71675f] transition group-hover:translate-x-0.5 group-hover:text-[#f08a4f]" />
                </div>
                <div className="flex h-[19px] overflow-hidden rounded-[5px] bg-[#302d29] font-mono text-[8px] font-bold uppercase tracking-[.025em]">
                  <div className="flex min-w-0 items-center justify-between gap-1 bg-[#d96832] px-1.5 text-[#1b100b] transition-[width] duration-500" style={{ width: `${firstShare}%` }}>
                    <span className="truncate">{dimension.first[1]}</span><span className="shrink-0 opacity-80">{firstShare}%</span>
                  </div>
                  <div className="flex min-w-0 flex-1 items-center justify-between gap-1 bg-[#514945] px-1.5 text-[#f4e9df]">
                    <span className="truncate">{dimension.second[1]}</span><span className="shrink-0 text-[#d2bfb1]">{secondShare}%</span>
                  </div>
                </div>
              </button>
            );
          })}
        </section>

        <button
          type="button"
          onClick={() => setShowTypes(true)}
          className={`mt-2.5 flex min-h-[62px] w-full items-center gap-3 rounded-[13px] border px-3 text-left transition hover:bg-[#211811] ${record ? "border-[#ee783c]/35 bg-[linear-gradient(100deg,rgba(205,87,39,.15),rgba(24,20,17,.92))]" : "border-white/[.12] bg-[#141311]"}`}
          aria-label={record ? `View archetype ${activeType?.name ?? "profile"}` : "Explore shooter archetypes"}
        >
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-[#ec783d]/30 bg-[#e37237]/10 font-heading text-[16px] text-[#ff9a5c]">{record ? typeIdentity(record.typeCode).slice(0, 1) : "?"}</div>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[8px] font-bold uppercase tracking-[.17em] text-[#bd7652]">{record ? "Your shooter archetype" : "Your archetype"}</p>
            <p className="mt-0.5 truncate font-heading text-[19px] uppercase leading-none tracking-wide text-[#fff4e8]">{record ? activeType?.name ?? "Profile saved" : "Find your shooter type"}</p>
            <p className="mt-1 truncate text-[9px] leading-none text-[#a89e93]">{record ? activeType?.tagline : "16 types. One style that feels like you."}</p>
          </div>
          {record && <span className="shrink-0 font-mono text-[9px] font-bold tracking-wider text-[#f39a68]">{record.typeCode}</span>}
          <ChevronRight className="h-4 w-4 shrink-0 text-[#a47a61]" />
        </button>

        <div className="mt-auto pt-2.5">
          <button type="button" onClick={() => setShowStart(true)} className="group flex h-[50px] w-full items-center justify-center rounded-full bg-[#f47739] px-6 font-heading text-[20px] uppercase tracking-[.07em] text-[#160d08] shadow-[0_7px_22px_rgba(232,98,43,.18)] transition hover:-translate-y-0.5 hover:bg-[#ff8a4d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd1b7]">
            Take the test <ArrowRight className="ml-2 h-4 w-4 transition group-hover:translate-x-1" />
          </button>
          <div className="mt-2 flex items-center justify-center gap-2">
            <span className="h-px w-5 bg-white/10" />
            <button type="button" onClick={() => setHasRecord((value) => !value)} className="font-mono text-[8px] uppercase tracking-[.14em] text-[#77716b] underline decoration-white/20 underline-offset-2 transition hover:text-[#d8b39d]">
              Mockup preview · {hasRecord ? "completed" : "no test yet"}
            </button>
            <span className="h-px w-5 bg-white/10" />
          </div>
        </div>
      </main>

      {activeDimension !== null && (
        <Sheet title={SHOOTER_DIMENSIONS[activeDimension].name} eyebrow={SHOOTER_DIMENSIONS[activeDimension].question} onClose={() => setActiveDimension(null)}>
          <div className="space-y-3">
            {[SHOOTER_DIMENSIONS[activeDimension].first, SHOOTER_DIMENSIONS[activeDimension].second].map(([code, label, copy], side) => (
              <article key={code} className="rounded-[13px] border border-white/[.09] bg-[#201d1a] p-3.5">
                <div className="flex items-center gap-2">
                  <span className={`grid h-7 w-7 place-items-center rounded-md font-mono text-[10px] font-bold ${side === 0 ? "bg-[#d96832]/20 text-[#ff9a64]" : "bg-[#6c5e91]/30 text-[#c5b8ef]"}`}>{code}</span>
                  <h3 className={`font-heading text-[20px] uppercase leading-none ${side === 0 ? "text-[#ff9a64]" : "text-[#c5b8ef]"}`}>{label}</h3>
                  <span className="ml-auto font-mono text-[9px] text-[#877f76]">{side === 0 ? `${record?.dimensionScores[activeDimension] ?? 50}%` : `${100 - (record?.dimensionScores[activeDimension] ?? 50)}%`}</span>
                </div>
                <p className="mt-2 text-[12px] leading-[1.55] text-[#d2cbc2]">{copy}</p>
              </article>
            ))}
          </div>
        </Sheet>
      )}

      {showTypes && (
        <Sheet title="16 shooter types" eyebrow={record ? `Your profile · ${activeType?.name ?? "Saved"}` : "Find your style"} onClose={() => setShowTypes(false)}>
          <div className="grid grid-cols-1 gap-2">
            {Object.entries(SHOOTER_TYPES).map(([code, profile]) => {
              const selected = record && code === typeIdentity(record.typeCode).slice(0, 4);
              return (
                <article key={code} className={`rounded-[12px] border p-3 ${selected ? "border-[#ec783d]/55 bg-[#392219]/55" : "border-white/[.08] bg-[#201d1a]"}`}>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[9px] font-bold tracking-[.13em] text-[#e88850]">{code}{selected ? `-${typeIdentity(record.typeCode).slice(4)}` : ""}</span>
                    <h3 className="font-heading text-[18px] uppercase leading-none text-[#fff4e8]">{profile.name}</h3>
                    <span className="ml-auto text-right font-mono text-[8px] uppercase tracking-wide text-[#81786f]">{profile.role}</span>
                  </div>
                  <p className="mt-1 text-[10px] leading-[1.4] text-[#b9b0a6]">{profile.tagline}</p>
                </article>
              );
            })}
          </div>
        </Sheet>
      )}

      {showStart && (
        <Sheet title="Page 1 of 10" eyebrow="Vision · Feel" onClose={() => { setShowStart(false); setTestAnswer(null); }}>
          <p className="font-heading text-[22px] uppercase leading-tight text-[#fff8f0]">When I’m shooting well, I’m not thinking about anything at all.</p>
          <div className="mt-5 grid grid-cols-7 gap-1">
            {answerValues.map((value) => {
              const diameter = value === 0 ? "h-4 w-4" : Math.abs(value) === 1 ? "h-6 w-6" : Math.abs(value) === 2 ? "h-7 w-7" : "h-8 w-8";
              const color = value > 0 ? "border-orange-400" : value < 0 ? "border-white" : "border-zinc-400";
              return (
                <button key={value} type="button" aria-label={`Choose answer ${value}`} aria-pressed={testAnswer === value} onClick={() => setTestAnswer(value)} className="grid h-10 place-items-center rounded-full">
                  <span className={`block rounded-full border-2 transition-colors ${diameter} ${color} ${testAnswer === value ? value >= 0 ? "bg-orange-500" : "bg-white" : ""}`} />
                </button>
              );
            })}
          </div>
          <div className="mt-1 flex justify-between font-mono text-[8px] uppercase tracking-widest text-[#938b82]">
            <span>Agree</span><span>Neutral</span><span>Disagree</span>
          </div>
          <button type="button" disabled={testAnswer === null} onClick={() => { setShowStart(false); setTestAnswer(null); }} className="mt-5 flex h-11 w-full items-center justify-center rounded-full bg-[#f47739] font-heading text-[18px] uppercase tracking-wide text-[#160d08] disabled:opacity-40">Continue <ArrowRight className="ml-2 h-4 w-4" /></button>
        </Sheet>
      )}
    </div>
  );
}
