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
  overallScore: 77,
  pillarScores: [69, 82, 71, 78, 85],
  dimensionScores: [68, 54, 84, 42, 68],
  typeCode: "IFGP-C",
};

const pillarColors = ["#ff5364", "#63c9f2", "#70f06a", "#a78bfa", "#f26a1b"];
const traitColors = ["#ff5364", "#63c9f2", "#70f06a", "#a78bfa", "#f26a1b"];
const roleColors = {
  Shotmakers: "#ff5364",
  Conductors: "#63c9f2",
  Marksmen: "#a78bfa",
  Engineers: "#70f06a",
} as const;
const answerValues = [3, 2, 1, 0, -1, -2, -3];
const typeIdentity = (code: string) => code.replace(/[^A-Z]/gi, "").toUpperCase();
const archetypeArt = (code: string) =>
  `/__mockup/images/shooter-archetypes/${typeIdentity(code).slice(0, 4)}.webp`;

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
  const previewParams = new URLSearchParams(window.location.search);
  const [hasRecord] = useState(() => previewParams.get("state") !== "empty");
  const [activeDimension, setActiveDimension] = useState<number | null>(() => {
    const traitParam = previewParams.get("trait");
    if (traitParam === null) return null;
    const value = Number(traitParam);
    return Number.isInteger(value) && value >= 0 && value < SHOOTER_DIMENSIONS.length ? value : null;
  });
  const [hoveredDimension, setHoveredDimension] = useState<number | null>(null);
  const [showTypes, setShowTypes] = useState(() => previewParams.get("state") === "types");
  const [showStart, setShowStart] = useState(false);
  const [testAnswer, setTestAnswer] = useState<number | null>(null);
  const record = hasRecord ? completedPreview : null;
  const activeType = useMemo(() => {
    if (!record) return null;
    const key = typeIdentity(record.typeCode).slice(0, 4);
    return SHOOTER_TYPES[key as keyof typeof SHOOTER_TYPES] ?? null;
  }, [record]);
  const archetypeColor = activeType ? roleColors[activeType.role] : "#63c9f2";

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
          <div className="mt-2 rounded-lg border border-sky-300/10 bg-sky-300/[.025] px-2 py-1.5" role="img" aria-label={record ? "Preview only: Day 1 confidence score 77, Day 28 checkpoint unfilled, and the Day 28 test is open." : "Preview only: Day 1 test is open."}>
            <div className="grid grid-cols-[1fr_58px_1fr] items-center gap-2">
              <div>
                <p className="font-mono text-[7px] font-bold uppercase tracking-[.13em] text-[#9ba6aa]">Day 1 · saved</p>
                <p className="font-heading text-[17px] leading-none text-white">{record ? "77" : "—"}</p>
              </div>
              <svg viewBox="0 0 58 22" className="h-6 w-full overflow-visible" aria-hidden="true">
                <path d="M4 11 H54" fill="none" stroke="#63c9f2" strokeWidth="1.5" strokeDasharray="2 3" />
                <circle cx="4" cy="11" r="3.5" fill="#63c9f2" />
                <circle cx="54" cy="11" r="4" fill="#11100f" stroke="#63c9f2" strokeWidth="2" />
              </svg>
              <div className="text-right">
                <p className="font-mono text-[7px] font-bold uppercase tracking-[.13em] text-[#9ba6aa]">Day 28 · test open</p>
                <p className="font-mono text-[10px] font-black leading-none tracking-[.12em] text-[#63c9f2]">{record ? "OPEN" : "—"}</p>
              </div>
            </div>
            <p className="mt-1 text-center font-mono text-[7px] font-bold uppercase tracking-[.12em] text-[#63c9f2]">
              Preview only · {record ? "Day 28 test open" : "Day 1 test open"}
            </p>
          </div>
        </section>

        <section className="mt-2.5 space-y-1.5" aria-label="Shooter dimensions">
          {SHOOTER_DIMENSIONS.map((dimension, index) => {
            const firstShare = record?.dimensionScores[index] ?? 50;
            const secondShare = 100 - firstShare;
            const traitColor = traitColors[index];
            const isEmphasized = activeDimension === index || hoveredDimension === index;
            return (
              <button
                type="button"
                key={dimension.key}
                onClick={() => setActiveDimension(index)}
                onMouseEnter={() => setHoveredDimension(index)}
                onMouseLeave={() => setHoveredDimension(null)}
                onFocus={() => setHoveredDimension(index)}
                onBlur={() => setHoveredDimension(null)}
                aria-expanded={activeDimension === index}
                className="group w-full rounded-[11px] border bg-[#131210] px-2.5 py-[7px] text-left transition-all duration-300 hover:bg-[#191512] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  borderColor: isEmphasized ? `${traitColor}ed` : `${traitColor}32`,
                  boxShadow: isEmphasized
                    ? `0 0 24px ${traitColor}68, inset 0 0 18px ${traitColor}22`
                    : `0 0 3px ${traitColor}0a, inset 0 0 2px ${traitColor}05`,
                  outlineColor: traitColor,
                }}
                aria-label={`${dimension.name}: ${dimension.first[1]} ${firstShare} percent, ${dimension.second[1]} ${secondShare} percent. View descriptions.`}
              >
                <div className="mb-[5px] flex items-center gap-2">
                  <span className="w-[58px] shrink-0 font-heading text-[15px] uppercase leading-none tracking-wide text-[#f5eee6]">{dimension.name}</span>
                  <span className="ml-auto font-mono text-[8px] uppercase tracking-[.1em] text-[#746d65]">tap to explore</span>
                  <ChevronRight className="h-3 w-3 text-[#71675f] transition group-hover:translate-x-0.5 group-hover:text-[#f08a4f]" />
                </div>
                <div className="flex h-[19px] overflow-hidden rounded-[5px] bg-[#302d29] font-mono text-[8px] font-bold uppercase tracking-[.025em]">
                  <div className="flex min-w-0 items-center justify-between gap-1 px-1.5 text-black transition-[width] duration-500" style={{ width: `${firstShare}%`, backgroundColor: traitColor }}>
                    <span className="truncate">{dimension.first[1]}</span><span className="shrink-0 opacity-80">{firstShare}%</span>
                  </div>
                  <div className="flex min-w-0 flex-1 items-center justify-between gap-1 bg-white px-1.5 text-black">
                    <span className="truncate">{dimension.second[1]}</span><span className="shrink-0 opacity-70">{secondShare}%</span>
                  </div>
                </div>
              </button>
            );
          })}
        </section>

        <button
          type="button"
          onClick={() => setShowTypes(true)}
          className="mt-2.5 flex min-h-[62px] w-full items-center gap-3 rounded-xl border border-white/15 bg-[#10100f] px-3 text-left transition hover:bg-[#14110f]"
          style={{ borderColor: `${archetypeColor}55` }}
          aria-label={record ? `View archetype ${activeType?.name ?? "profile"}` : "Explore shooter archetypes"}
        >
          <span aria-hidden="true" className="h-10 w-1 shrink-0 rounded-full" style={{ backgroundColor: archetypeColor }} />
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[8px] font-bold uppercase tracking-[.17em] text-white/60">{record ? "Your archetype" : "Archetype"}</p>
            <p className="mt-0.5 truncate font-heading text-[20px] uppercase leading-none tracking-wide text-white">{record ? activeType?.name ?? "Your saved profile" : "Discover your shooter type"}</p>
            <p className="mt-1 truncate text-[9px] leading-none text-white/60">{record ? activeType?.tagline : "Explore all 16 confidence styles."}</p>
          </div>
          {record && <img src={archetypeArt(record.typeCode)} alt="" className="h-11 w-14 shrink-0 rounded-lg border border-white/10 bg-[#f4f1eb] object-cover object-top" />}
          {record && <span className="shrink-0 font-mono text-[9px] font-bold tracking-wider" style={{ color: archetypeColor }}>{record.typeCode}</span>}
          <ChevronRight className="h-4 w-4 shrink-0 text-white/70" />
        </button>

        <div className="mt-auto pt-2.5">
          <button type="button" onClick={() => setShowStart(true)} className="group flex h-[54px] w-full items-center justify-center rounded-full bg-[#f26a1b] px-6 font-heading text-[21px] uppercase tracking-[.08em] text-black transition-colors hover:bg-[#ff7a2f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
            Take Day {record ? "28" : "1"} test <ArrowRight className="ml-2 h-4 w-4 transition group-hover:translate-x-1" />
          </button>
          <div className="mt-2 flex items-center justify-center gap-2">
            <span className="h-px w-5 bg-white/10" />
            <p className="font-mono text-[8px] uppercase tracking-[.14em] text-[#77716b]">Demo only · no results are saved</p>
            <span className="h-px w-5 bg-white/10" />
          </div>
        </div>
      </main>

      {activeDimension !== null && (
        <Sheet title={SHOOTER_DIMENSIONS[activeDimension].name} eyebrow={SHOOTER_DIMENSIONS[activeDimension].question} onClose={() => setActiveDimension(null)}>
          <div className="space-y-3">
            {[SHOOTER_DIMENSIONS[activeDimension].first, SHOOTER_DIMENSIONS[activeDimension].second].map(([code, label, copy], side) => {
              const share = side === 0 ? record?.dimensionScores[activeDimension] ?? 50 : 100 - (record?.dimensionScores[activeDimension] ?? 50);
              const isLeading = share > 50;
              const isBalanced = share === 50;
              const accent = traitColors[activeDimension];
              return (
                <article key={code} className="relative overflow-hidden rounded-2xl border p-4" style={{
                  borderColor: isLeading ? `${accent}c8` : `${accent}58`,
                  background: isLeading ? `linear-gradient(135deg, ${accent}22, #141311 72%)` : "linear-gradient(135deg, rgba(255,255,255,.055), #10100f 76%)",
                  boxShadow: isLeading ? `0 0 18px ${accent}28` : "none",
                }}>
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border font-heading text-xl" style={{ borderColor: `${accent}a8`, color: accent, backgroundColor: `${accent}16` }}>{code}</span>
                    <div className="min-w-0">
                      <p className="font-mono text-[8px] font-bold uppercase tracking-[.18em]" style={{ color: accent }}>{SHOOTER_DIMENSIONS[activeDimension].name} · {isBalanced ? "Even split" : isLeading ? "Your leading side" : "Counterpoint"}</p>
                      <h3 className="mt-1 font-heading text-xl uppercase leading-none text-white">{label}</h3>
                    </div>
                    <span className="ml-auto shrink-0 font-mono text-sm font-bold text-white">{share}%</span>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${share}%`, backgroundColor: accent }} /></div>
                  <p className="mt-3 text-sm leading-6 text-[#d2cbc2]">{copy}</p>
                </article>
              );
            })}
          </div>
        </Sheet>
      )}

      {showTypes && (
        <Sheet title="16 shooter types" eyebrow={record ? `Your profile · ${activeType?.name ?? "Saved"}` : "Find your style"} onClose={() => setShowTypes(false)}>
          <div className="grid grid-cols-1 gap-2">
            {Object.entries(SHOOTER_TYPES).map(([code, profile]) => {
              const selected = record && code === typeIdentity(record.typeCode).slice(0, 4);
              const roleColor = roleColors[profile.role];
              return (
                <article key={code} className={`overflow-hidden rounded-[14px] border bg-[#10100f] ${selected ? "border-orange-400/70" : "border-white/[.10]"}`} style={selected ? { boxShadow: "0 0 18px rgba(242,106,27,.2)" } : undefined}>
                  <div className="relative overflow-hidden bg-[#f4f1eb]">
                    <img src={archetypeArt(code)} alt={`${profile.name} character artwork`} className="aspect-[4/3] w-full object-cover object-top" />
                    <span className="absolute left-2 top-2 rounded-sm bg-[#f26a1b] px-2 py-1 font-mono text-[9px] font-black tracking-widest text-black">{code}{selected ? `-${typeIdentity(record.typeCode).slice(4)}` : ""}</span>
                    <span className="absolute bottom-2 right-2 rounded-sm bg-black/90 px-2 py-1 font-mono text-[8px] font-bold uppercase tracking-wider text-white">{profile.role}</span>
                  </div>
                  <div className="p-3">
                    <h3 className="font-heading text-[18px] uppercase leading-none text-[#fff4e8]">{profile.name}</h3>
                    <p className="mt-1 text-[10px] leading-[1.4] text-[#b9b0a6]">{profile.tagline}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </Sheet>
      )}

      {showStart && (
        <Sheet title="Page 1 of 10" eyebrow="Vision · Feel" onClose={() => { setShowStart(false); setTestAnswer(null); }}>
          <p className="font-heading text-[22px] uppercase leading-tight text-[#fff8f0]">When I’m shooting well, I’m not thinking about anything at all.</p>
          <div className="mt-3 grid grid-cols-7 gap-1">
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
