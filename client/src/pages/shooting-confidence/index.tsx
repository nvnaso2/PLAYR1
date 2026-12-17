import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, ArrowRight, ChevronRight, Crosshair, FlaskConical, Loader2, Radio, ScanLine, Target, X } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  CONFIDENCE_PILLARS,
  FULL_QUESTIONNAIRE,
  getConfidenceBand,
  getShotChartHeat,
  LIKERT_ANSWERS,
  LIKERT_LABELS,
  PILLAR_FIXES,
  SHOOTER_DIMENSIONS,
  SHOOTER_ROLES,
  SHOOTER_STRATEGIES,
  SHOOTER_TYPE_CODES,
  SHOOTER_TYPE_COPY,
  SHOOTER_TYPES,
  SHOOTING_CONFIDENCE_CHECKPOINT_DAYS,
  assignShootingConfidenceRecordsToCheckpoints,
  getShootingConfidenceCohortDayNumber,
  getNextShootingConfidenceCheckpointDay,
  scoreFullAssessment,
  type LikertAnswer,
  type ShooterRole,
  type ShooterTypeCode,
} from "@shared/shooting-confidence";
import {
  useSaveShootingConfidenceRecord,
  useShootingConfidenceHistoryQuery,
  type ShootingConfidenceRecord,
} from "@/lib/shooting-confidence-api";
import { useShootingCohortQuery } from "@/lib/shooting-cohort-api";
import { getShooterArchetypeArt } from "@/lib/shooter-archetype-art";
import { getShootingCohortStartDate } from "@shared/shooting-cohort";

type Mode = "home" | "test" | "types" | "profile";
type Question = { text: string; sign: number; pillar?: number; dimension?: number };

const roleColors: Record<ShooterRole, string> = {
  Shotmakers: "#ff5364",
  Conductors: "#63c9f2",
  Marksmen: "#a78bfa",
  Engineers: "#70f06a",
};
const roleBorderClasses: Record<ShooterRole, string> = {
  Shotmakers: "hover:border-[#ff5364] focus-visible:border-[#ff5364] active:border-[#ff5364]",
  Conductors: "hover:border-[#63c9f2] focus-visible:border-[#63c9f2] active:border-[#63c9f2]",
  Marksmen: "hover:border-[#a78bfa] focus-visible:border-[#a78bfa] active:border-[#a78bfa]",
  Engineers: "hover:border-[#70f06a] focus-visible:border-[#70f06a] active:border-[#70f06a]",
};
const roleIcons = {
  Shotmakers: Crosshair,
  Conductors: Radio,
  Marksmen: ScanLine,
  Engineers: FlaskConical,
} satisfies Record<ShooterRole, typeof Crosshair>;
const familyDescriptions: Record<ShooterRole, string> = {
  Shotmakers: "Create your own looks and trust your instinct when it’s time to score.",
  Conductors: "Read the floor, find the rhythm, and turn good possessions into great shots.",
  Marksmen: "Build confidence through repetition, reliable mechanics, and a routine you trust.",
  Engineers: "Study what works, adjust what doesn’t, and rebuild your shot with purpose.",
};

const confidencePillarColors = ["#ff5364", "#63c9f2", "#70f06a", "#a78bfa", "#f26a1b"] as const;
const dimensionBarColors = ["#ff5364", "#63c9f2", "#70f06a", "#a78bfa", "#f26a1b"] as const;

function cleanTypeCode(code?: string | null): string {
  return (code ?? "").replace(/[^A-Z]/gi, "").toUpperCase().slice(0, 4);
}

function formattedTypeCode(code?: string | null): string {
  const letters = (code ?? "").replace(/[^A-Z]/gi, "").toUpperCase();
  const base = letters.slice(0, 4);
  const identity = letters.slice(4, 5);
  return base && identity ? `${base}-${identity}` : base;
}

function getTypeIdentity(code?: string | null): "C" | "H" | null {
  const letters = (code ?? "").replace(/[^A-Z]/gi, "").toUpperCase();
  const identity = letters.slice(4, 5);
  return identity === "C" || identity === "H" ? identity : null;
}

function dateLabel(value: string) {
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function readableError(error: unknown, fallback: string) {
  if (!(error instanceof Error)) return fallback;
  const raw = error.message.replace(/^\d{3}:\s*/, "");
  try {
    const parsed = JSON.parse(raw) as { message?: unknown };
    if (typeof parsed.message === "string") return parsed.message;
  } catch {
    // Keep a plain network or server message as-is.
  }
  return raw || fallback;
}

function CourtChart({ code, compact = false }: { code: string; compact?: boolean }) {
  const { zones, heat } = getShotChartHeat(cleanTypeCode(code) || "IFGS");
  const zoneLabels: Record<string, string> = {
    lc: "Left corner", rc: "Right corner", lw: "Left wing", rw: "Right wing", top: "Top of key",
    le: "Left elbow", re: "Right elbow", ft: "Free throw line", paint: "Paint", deep: "Deep range",
    dl: "Left deep", dr: "Right deep",
  };
  return (
    <svg viewBox="0 0 200 180" role="img" aria-label={`${cleanTypeCode(code)} shooting confidence shot chart`} className="h-full w-full">
      <rect x="5" y="5" width="190" height="170" rx="9" fill="#f4f1eb" />
      <path d="M5 18h190M5 5v170h190V5M65 5v25m70-25v25M65 30h70M65 30a35 35 0 0 0 70 0M78 30v37h44V30M78 67a22 22 0 0 0 44 0" fill="none" stroke="#aaa59d" strokeWidth="1.5" />
      <circle cx="100" cy="20" r="5" fill="none" stroke="#77716a" strokeWidth="1.5" />
      {Object.entries(zones).map(([zone, [x, y]]) => {
        const intensity = heat[zone as keyof typeof heat];
        return (
          <g key={zone}>
            <circle cx={x} cy={y} r={compact ? 5 + intensity * 3 : 6 + intensity * 5} fill="#f26a1b" opacity={0.2 + intensity * 0.66} />
            {!compact && <title>{zoneLabels[zone]} · {Math.round(intensity * 100)}% emphasis</title>}
          </g>
        );
      })}
    </svg>
  );
}

function ScoreRing({ score, color }: { score: number; color: string }) {
  return (
    <div
      className="grid h-32 w-32 shrink-0 place-items-center rounded-full"
      style={{ background: `conic-gradient(${color} ${score}%, #272522 0)` }}
      role="img"
      aria-label={`Confidence score ${score} out of 100`}
    >
      <div className="grid h-[104px] w-[104px] content-center justify-items-center rounded-full bg-[#11100f]">
        <strong className="font-heading text-5xl leading-none text-white">{score}</strong>
        <span className="mt-1 font-mono text-[10px] uppercase tracking-[.2em] text-zinc-500">out of 100</span>
      </div>
    </div>
  );
}

function confidenceArcPath(radius: number, startDegrees: number, endDegrees: number) {
  const point = (degrees: number) => {
    const angle = (degrees * Math.PI) / 180;
    return { x: 80 + radius * Math.cos(angle), y: 80 + radius * Math.sin(angle) };
  };
  const start = point(startDegrees);
  const end = point(endDegrees);
  const largeArc = endDegrees - startDegrees > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}

function ConfidencePillarRing({ record }: { record?: ShootingConfidenceRecord }) {
  return (
    <div
      className="relative h-[148px] w-[148px] shrink-0"
      role="img"
      aria-label={record ? `Confidence score ${record.overallScore} out of 100` : "Confidence score not yet recorded"}
    >
      <svg viewBox="0 0 160 160" className="h-full w-full overflow-visible" aria-hidden="true">
        {CONFIDENCE_PILLARS.map((pillar, index) => {
          const start = -90 + index * 72 + 2;
          const end = start + 68;
          const score = record?.pillarScores[index] ?? 50;
          const activeEnd = start + (68 * score) / 100;
          return (
            <g key={pillar.name}>
              <path d={confidenceArcPath(67, start, end)} fill="none" stroke="#34312d" strokeWidth="11" strokeLinecap="round" />
              <path d={confidenceArcPath(67, start, activeEnd)} fill="none" stroke={confidencePillarColors[index]} strokeWidth="11" strokeLinecap="round" className="transition-[stroke] duration-700 motion-reduce:transition-none" />
            </g>
          );
        })}
      </svg>
      <div className="absolute inset-[25px] grid place-content-center rounded-full border border-white/[.07] bg-[#121110] text-center shadow-[inset_0_0_20px_rgba(0,0,0,.35)]">
        <strong className="font-heading text-[42px] leading-[.9] tracking-wide text-white">{record?.overallScore ?? "—"}</strong>
        <span className="mt-1.5 font-mono text-[8px] uppercase tracking-[.19em] text-zinc-500">confidence</span>
      </div>
    </div>
  );
}

function ConfidenceHistoryChart({ records }: { records: ShootingConfidenceRecord[] }) {
  const chartData = useMemo(() => [...records]
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .slice(-12)
    .map((record) => ({
      date: new Date(record.createdAt).toLocaleDateString(undefined, { month: "numeric", day: "numeric" }),
      score: record.overallScore,
      kind: "Full test",
      typeCode: formattedTypeCode(record.typeCode),
    })), [records]);
  if (chartData.length < 2) {
    return <p className="text-sm text-zinc-500">Your saved full-test scores will appear here at each cohort checkpoint.</p>;
  }
  return (
    <div className="h-[190px] w-full" role="img" aria-label="Saved shooting confidence history, scored from zero to one hundred">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 10, right: 12, bottom: 4, left: -10 }}>
          <CartesianGrid stroke="rgba(255,255,255,.09)" strokeDasharray="4 6" vertical={false} />
          <XAxis dataKey="date" tick={{ fill: "#a1a1aa", fontSize: 10 }} axisLine={{ stroke: "rgba(255,255,255,.15)" }} tickLine={false} />
          <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={{ fill: "#71717a", fontSize: 9 }} axisLine={false} tickLine={false} width={30} />
          <Tooltip
            content={({ active, payload, label }) => {
              const point = payload?.[0]?.payload as (typeof chartData)[number] | undefined;
              if (!active || !point) return null;
              return <div className="rounded-lg border border-white/10 bg-[#171513] px-3 py-2 text-xs shadow-xl">
                <p className="font-bold text-white">{label} · {point.kind}</p>
                <p className="mt-1 font-mono text-orange-200">{point.score}/100 · {point.typeCode}</p>
              </div>;
            }}
          />
          <Line dataKey="score" name="Confidence" type="monotone" stroke="#63c9f2" strokeWidth={3} dot={{ r: 4, fill: "#63c9f2", strokeWidth: 0 }} activeDot={{ r: 6, fill: "#b6ebff", stroke: "#63c9f2", strokeWidth: 2 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function getPillarFixText(pillarIndex: number, code: string) {
  const typeCode = cleanTypeCode(code);
  const dimensionLetters = [typeCode[3], typeCode[1], typeCode[0], typeCode[2], typeCode[3]];
  const letter = dimensionLetters[pillarIndex];
  const key = pillarIndex === 1
    ? letter === "F" ? "F" : "M"
    : pillarIndex === 2
      ? letter === "I" ? "I" : "E"
      : pillarIndex === 3
        ? letter === "G" ? "G" : "R"
        : letter === "P" ? "P" : "S";
  return (PILLAR_FIXES[pillarIndex] as unknown as Record<string, string>)[key] ?? "";
}

function ProfileContent({
  code,
  record,
  historyRecords,
  onBack,
}: {
  code: string;
  record?: ShootingConfidenceRecord;
  historyRecords: ShootingConfidenceRecord[];
  onBack?: () => void;
}) {
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const validCode = (SHOOTER_TYPE_CODES.includes(cleanTypeCode(code) as ShooterTypeCode)
    ? cleanTypeCode(code)
    : "IFGS") as ShooterTypeCode;
  const profile = SHOOTER_TYPES[validCode];
  const color = roleColors[profile.role];
  const archetypeArt = getShooterArchetypeArt(validCode);
  const [fuel, vision, trigger, prep] = validCode;
  const identity = getTypeIdentity(record?.typeCode) ?? "C";
  const fullCode = record ? formattedTypeCode(record.typeCode) : validCode;
  const identityCopy = identity === "C"
    ? `A Cold-blooded ${profile.name.replace("The ", "")} lets misses go and plays loose. A Hungry ${profile.name.replace("The ", "")} feels every miss and turns it into work. Same shooter, different fuel.`
    : `A Hungry ${profile.name.replace("The ", "")} feels every miss and turns it into work. A Cold-blooded ${profile.name.replace("The ", "")} lets misses go and plays loose. Same shooter, different fuel.`;
  const strategyKey = `${fuel}${identity}` as keyof typeof SHOOTER_STRATEGIES;
  const strategy = SHOOTER_STRATEGIES[strategyKey];
  const dimensionLetters = [fuel, vision, trigger, prep, identity];
  const orderedPillars = record
    ? record.pillarScores.map((score, index) => ({ score, index })).sort((a, b) => a.score - b.score)
    : [];
  const lowestPillar = orderedPillars[0]?.index;
  const highestPillar = orderedPillars[4]?.index;
  const secondLowestPillar = orderedPillars[1];
  const chronologicalHistory = [...historyRecords].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const currentHistoryIndex = record ? chronologicalHistory.findIndex((item) => item.id === record.id) : -1;
  const previousRecord = currentHistoryIndex >= 0 ? chronologicalHistory[currentHistoryIndex + 1] : undefined;
  const scoreDelta = previousRecord ? record!.overallScore - previousRecord.overallScore : null;
  return (
    <div className="min-h-full bg-[#080808] text-[#f4f1eb]" style={{ "--profile-accent": color } as React.CSSProperties}>
      <main className="mx-auto min-h-[calc(100dvh-8.25rem)] max-w-4xl px-3 pb-3 pt-2 sm:px-7 sm:pb-6 sm:pt-5">
        <header className="relative border-b border-white/10 pb-3 pt-7 sm:pb-5 sm:pt-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Close profile and return"
              className="absolute right-0 top-0 z-10 grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-[#111]/90 text-zinc-300 transition hover:border-[var(--profile-accent)] hover:bg-[#191919] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--profile-accent)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <div className="grid grid-cols-[minmax(0,1fr)_92px] items-center gap-3 sm:grid-cols-[minmax(0,1fr)_164px] sm:gap-8">
            <div className="min-w-0">
              <p className="font-mono text-[9px] font-bold uppercase tracking-[.2em] text-zinc-500">
                {record ? "Your shooter archetype" : "Shooter archetype"}
              </p>
              <h1 className="mt-1.5 font-heading text-[2.15rem] uppercase leading-[.9] text-white sm:mt-2 sm:text-6xl">{profile.name}</h1>
              <p className="mt-2 inline-flex rounded-full border px-2.5 py-1 font-mono text-[9px] font-bold tracking-[.16em] sm:mt-3 sm:text-[10px]" style={{ color, borderColor: `${color}66`, backgroundColor: `${color}12` }}>{fullCode} <span className="ml-2 opacity-70">· {profile.role}</span></p>
              <p className="mt-2 line-clamp-2 max-w-[34rem] text-[11px] font-semibold leading-4 text-zinc-300 sm:text-sm">{profile.tagline}</p>
              <p className="mt-1 line-clamp-1 border-l pl-2 font-heading text-[11px] uppercase leading-4 text-zinc-400 sm:text-sm" style={{ borderColor: color }}>“{profile.motto}”</p>
            </div>
            <div className="overflow-hidden rounded-xl border bg-[#111]" style={{ borderColor: `${color}66`, boxShadow: `0 14px 42px ${color}18` }}>
              <img src={archetypeArt} alt={`${profile.name} archetype artwork`} className="aspect-[4/5] w-full object-cover object-top" />
            </div>
          </div>
        </header>

        {record && (
            <section aria-label="Saved confidence result" className="mt-2.5 rounded-xl border border-white/10 bg-white/[.035] p-3 sm:mt-4 sm:p-5">
            <div className="flex items-center gap-3.5 sm:gap-5">
              <ScoreRing score={record.overallScore} color={color} />
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[8px] font-bold uppercase tracking-[.16em] text-zinc-500">Saved result · {dateLabel(record.createdAt)}</p>
                <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <h2 className="font-heading text-xl uppercase leading-none text-white">{getConfidenceBand(record.overallScore).name} confidence</h2>
                  {scoreDelta !== null && (
                    <span className={`font-mono text-[9px] font-bold ${scoreDelta >= 0 ? "text-emerald-300" : "text-rose-300"}`}>
                      {scoreDelta >= 0 ? "▲" : "▼"} {Math.abs(scoreDelta)} since last check
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[10px] leading-4 text-zinc-400">{getConfidenceBand(record.overallScore).description}</p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 sm:mt-4 sm:grid-cols-5">
              {CONFIDENCE_PILLARS.map((pillar, index) => (
                <div key={pillar.name} className="min-w-0">
                  <div className="flex items-baseline justify-between gap-1 text-[8px]">
                    <span className="truncate font-bold text-zinc-400">{pillar.name}</span>
                    <span className="font-mono text-zinc-200">{record.pillarScores[index]}</span>
                  </div>
                  <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full" style={{ width: `${record.pillarScores[index]}%`, backgroundColor: confidencePillarColors[index] }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="mt-3 grid gap-1.5 sm:mt-5 sm:gap-2">
          <button type="button" onClick={() => setActiveSection("overview")} className="group flex min-h-[60px] items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[.035] px-3 py-2.5 text-left transition hover:border-white/25 hover:bg-white/[.065] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--profile-accent)] sm:min-h-[64px] sm:px-4">
            <span className="flex min-w-0 items-center gap-3"><span className="font-mono text-[9px] font-bold tracking-[.12em]" style={{ color }}>01</span><span className="truncate font-heading text-base uppercase text-white sm:text-lg">Archetype overview</span></span><ChevronRight className="h-4 w-4 shrink-0 text-zinc-500 transition group-hover:translate-x-1" />
          </button>
          <Dialog open={activeSection === "overview"} onOpenChange={(open) => !open && setActiveSection(null)}>
            <DialogContent className="max-h-[calc(100dvh-9rem)] overflow-y-auto border border-white/15 bg-black/80 text-[#f4f1eb] shadow-[0_24px_80px_rgba(0,0,0,.72),inset_0_1px_0_rgba(255,255,255,.12)] backdrop-blur-2xl sm:max-w-2xl">
              <DialogHeader><DialogTitle className="font-heading text-2xl uppercase" style={{ color }}>Archetype overview</DialogTitle><DialogDescription className="text-zinc-400">{profile.tagline}</DialogDescription></DialogHeader>
            <div className="px-1 pb-2 pt-1">
              <p className="text-xs font-semibold leading-5 text-zinc-300">{profile.tagline}</p>
              {profile.introduction.map((paragraph) => <p key={paragraph} className="mt-2 text-sm leading-6 text-zinc-300 first:mt-0">{paragraph}</p>)}
              <blockquote className="mt-4 border-l-2 pl-3 font-heading text-xl uppercase leading-tight text-white" style={{ borderColor: color }}>“{profile.motto}”</blockquote>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <article className="rounded-lg border border-white/10 bg-white/[.055] p-3 backdrop-blur-md">
                  <p className="font-mono text-[8px] font-bold uppercase tracking-[.15em] text-zinc-500">Role · {profile.role}</p>
                  <p className="mt-1 text-xs leading-5 text-zinc-300">{SHOOTER_ROLES[profile.role].description}</p>
                </article>
                <article className="rounded-lg border border-white/10 bg-white/[.055] p-3 backdrop-blur-md">
                  <p className="font-mono text-[8px] font-bold uppercase tracking-[.15em] text-zinc-500">{record ? `Strategy · ${strategy.name}` : "-C vs -H"}</p>
                  <p className="mt-1 text-xs leading-5 text-zinc-300">{record ? strategy.description : identityCopy}</p>
                </article>
              </div>
            </div></DialogContent>
          </Dialog>

          {record && (
            <>
            <button type="button" onClick={() => setActiveSection("history")} className="group flex min-h-[60px] items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[.035] px-3 py-2.5 text-left transition hover:border-white/25 hover:bg-white/[.065] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--profile-accent)] sm:min-h-[64px] sm:px-4">
              <span className="flex min-w-0 items-center gap-3"><span className="font-mono text-[9px] font-bold tracking-[.12em]" style={{ color }}>02</span><span className="truncate font-heading text-base uppercase text-white sm:text-lg">Confidence history</span></span><ChevronRight className="h-4 w-4 shrink-0 text-zinc-500 transition group-hover:translate-x-1" />
            </button>
            <Dialog open={activeSection === "history"} onOpenChange={(open) => !open && setActiveSection(null)}>
              <DialogContent className="max-h-[calc(100dvh-9rem)] overflow-y-auto border border-white/15 bg-black/80 text-[#f4f1eb] shadow-[0_24px_80px_rgba(0,0,0,.72),inset_0_1px_0_rgba(255,255,255,.12)] backdrop-blur-2xl sm:max-w-2xl">
              <DialogHeader><DialogTitle className="font-heading text-2xl uppercase" style={{ color }}>Confidence history</DialogTitle><DialogDescription className="text-zinc-400">A snapshot of how your confidence is building.</DialogDescription></DialogHeader>
              <div className="px-1 pb-2 pt-1">
                <p className="text-xs leading-5 text-zinc-400">
                  Your type is <i>how</i> your confidence works. This score is <i>how strong</i> it is right now. It comes from 20 separate statements, so no type scores higher just because of its type.
                </p>
                {lowestPillar !== undefined && highestPillar !== undefined && secondLowestPillar && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <article className="rounded-lg border border-white/10 bg-white/[.055] p-3 backdrop-blur-md">
                      <p className="font-mono text-[8px] font-bold uppercase tracking-[.15em] text-white">Your bottleneck · {CONFIDENCE_PILLARS[lowestPillar].name}</p>
                      <p className="mt-2 text-[11px] leading-5 text-zinc-300">{PILLAR_FIXES[lowestPillar].why}</p>
                      <p className="mt-2 text-[11px] leading-5 text-zinc-300"><b>How {profile.name.replace("The ", "a ").replace(/^a ([AEIOU])/, "an $1")} builds it:</b> {getPillarFixText(lowestPillar, validCode)}</p>
                      <p className="mt-2 text-[11px] leading-5 text-zinc-300"><b>Drill:</b> {PILLAR_FIXES[lowestPillar].drill}</p>
                      <p className="mt-1 text-[9px] text-zinc-500">Track alongside it: {PILLAR_FIXES[lowestPillar].watch}</p>
                    </article>
                    <article className="rounded-lg border border-white/10 bg-white/[.055] p-3 backdrop-blur-md">
                      <p className="font-mono text-[8px] font-bold uppercase tracking-[.15em] text-zinc-200">Your anchor · {CONFIDENCE_PILLARS[highestPillar].name}</p>
                      <p className="mt-2 text-[11px] leading-5 text-zinc-300">This is your most reliable source of confidence. When things go sideways, lean on it first.</p>
                      <p className="mt-2 text-[11px] leading-5 text-zinc-400"><b>Second-lowest:</b> {CONFIDENCE_PILLARS[secondLowestPillar.index].name} ({secondLowestPillar.score}). Work on it once your bottleneck moves.</p>
                    </article>
                  </div>
                )}
                <h3 className="mt-4 font-heading text-base uppercase text-white">Your confidence over time</h3>
                <div className="mt-2 rounded-lg bg-[#080808] p-2"><ConfidenceHistoryChart records={historyRecords} /></div>
                <div className="mt-3 rounded-lg border border-white/10 bg-white/[.055] p-3 backdrop-blur-md"><h3 className="font-mono text-[9px] font-bold uppercase tracking-[.15em]" style={{ color }}>How the score works</h3><p className="mt-2 text-[11px] leading-5 text-zinc-400">{SHOOTER_TYPE_COPY.scoreMethod}</p></div>
              </div>
              </DialogContent>
            </Dialog>
            </>
          )}

          <button type="button" onClick={() => setActiveSection("traits")} className="group flex min-h-[60px] items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[.035] px-3 py-2.5 text-left transition hover:border-white/25 hover:bg-white/[.065] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--profile-accent)] sm:min-h-[64px] sm:px-4">
            <span className="flex min-w-0 items-center gap-3"><span className="font-mono text-[9px] font-bold tracking-[.12em]" style={{ color }}>03</span><span className="truncate font-heading text-base uppercase text-white sm:text-lg">{record?.dimensionScores ? "Your five traits" : "What the letters mean"}</span></span><ChevronRight className="h-4 w-4 shrink-0 text-zinc-500 transition group-hover:translate-x-1" />
          </button>
          <Dialog open={activeSection === "traits"} onOpenChange={(open) => !open && setActiveSection(null)}>
            <DialogContent className="max-h-[calc(100dvh-9rem)] overflow-y-auto border border-white/15 bg-black/80 text-[#f4f1eb] shadow-[0_24px_80px_rgba(0,0,0,.72),inset_0_1px_0_rgba(255,255,255,.12)] backdrop-blur-2xl sm:max-w-2xl">
              <DialogHeader><DialogTitle className="font-heading text-2xl uppercase" style={{ color }}>{record?.dimensionScores ? "Your five traits" : "What the letters mean"}</DialogTitle><DialogDescription className="text-zinc-400">The dimensions behind this shooter type.</DialogDescription></DialogHeader>
            <div className="px-1 pb-2 pt-1">
              {record?.dimensionScores ? (
                <>
                  <p className="text-xs leading-5 text-zinc-400">This is where you sit on each spectrum. The further from the middle, the more strongly the trait shapes your shooting.</p>
                  <div className="mt-4 space-y-4">
                    {SHOOTER_DIMENSIONS.map((dimension, index) => {
                      const percentage = record.dimensionScores![index];
                      const firstSide = percentage > 50;
                      const side = firstSide ? dimension.first : dimension.second;
                      const sideValue = firstSide ? percentage : 100 - percentage;
                      return (
                        <article key={dimension.key} className="border-b border-white/[.08] pb-3 last:border-0">
                          <p className="text-[10px] font-bold text-zinc-300">{dimension.name}: {dimension.question.toLowerCase()}</p>
                          <div className="relative mt-2 h-1.5 rounded-full" style={{ background: `linear-gradient(90deg, ${dimensionBarColors[index]} 0%, #333333 50%, #ffffff 100%)` }}>
                            <span className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] bg-[#101010]" style={{ left: `${100 - percentage}%`, borderColor: firstSide ? dimensionBarColors[index] : "#ffffff" }} />
                          </div>
                          <div className="mt-1.5 flex justify-between gap-3 text-[9px] font-bold">
                            <span style={{ color: dimensionBarColors[index] }}>{dimension.first[1]}</span><span className="text-white">{dimension.second[1]}</span>
                          </div>
                          <p className="mt-1 text-[11px] font-bold text-white">{sideValue}% {side[1]} <span className="font-mono text-[9px] text-zinc-500">({side[0]})</span></p>
                          <p className="mt-1 text-[10px] leading-4 text-zinc-500">{side[2]}</p>
                        </article>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {SHOOTER_DIMENSIONS.slice(0, 4).map((dimension, index) => {
                    const side = dimensionLetters[index] === dimension.first[0] ? dimension.first : dimension.second;
                    return (
                      <article key={dimension.key} className="rounded-lg border border-white/10 bg-white/[.055] p-3 backdrop-blur-md">
                        <p className="font-heading text-base uppercase text-white">{side[1]} <span className="font-mono text-[9px] text-zinc-500">({side[0]}) · {dimension.name}</span></p>
                        <p className="mt-1 text-[11px] leading-5 text-zinc-400">{side[2]}</p>
                      </article>
                    );
                  })}
                  <article className="rounded-lg border border-white/10 bg-white/[.055] p-3 backdrop-blur-md sm:col-span-2">
                    <p className="font-heading text-base uppercase text-white">Cold-blooded (-C) or Hungry (-H) <span className="font-mono text-[9px] text-zinc-500">· Identity</span></p>
                    <p className="mt-1 text-[11px] leading-5 text-zinc-400">Every type comes in both versions. Cold-blooded shooters have short memories. Hungry shooters feel misses and use them as fuel.</p>
                  </article>
                </div>
              )}
            </div></DialogContent>
          </Dialog>

          <button type="button" onClick={() => setActiveSection("strengths")} className="group flex min-h-[60px] items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[.035] px-3 py-2.5 text-left transition hover:border-white/25 hover:bg-white/[.065] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--profile-accent)] sm:min-h-[64px] sm:px-4">
            <span className="flex min-w-0 items-center gap-3"><span className="font-mono text-[9px] font-bold tracking-[.12em]" style={{ color }}>04</span><span className="truncate font-heading text-base uppercase text-white sm:text-lg">Strengths &amp; game response</span></span><ChevronRight className="h-4 w-4 shrink-0 text-zinc-500 transition group-hover:translate-x-1" />
          </button>
          <Dialog open={activeSection === "strengths"} onOpenChange={(open) => !open && setActiveSection(null)}>
            <DialogContent className="max-h-[calc(100dvh-9rem)] overflow-y-auto border border-white/15 bg-black/80 text-[#f4f1eb] shadow-[0_24px_80px_rgba(0,0,0,.72),inset_0_1px_0_rgba(255,255,255,.12)] backdrop-blur-2xl sm:max-w-2xl">
              <DialogHeader><DialogTitle className="font-heading text-2xl uppercase" style={{ color }}>Strengths &amp; game response</DialogTitle><DialogDescription className="text-zinc-400">How this archetype shows up in competition.</DialogDescription></DialogHeader>
            <div className="px-1 pb-2 pt-1">
              <div className="grid gap-2 sm:grid-cols-2">
                <article className="rounded-lg border border-white/10 bg-white/[.055] p-3 backdrop-blur-md">
                  <p className="mb-3 font-mono text-[8px] font-bold uppercase tracking-[.15em] text-zinc-300">Strengths</p>
                  <ul className="space-y-3">{profile.strengths.map(([title, detail]) => <li key={title}><b className="text-xs text-white">{title}</b><p className="mt-1 text-[11px] leading-5 text-zinc-400">{detail}</p></li>)}</ul>
                </article>
                <article className="rounded-lg border border-white/10 bg-white/[.055] p-3 backdrop-blur-md">
                  <p className="mb-3 font-mono text-[8px] font-bold uppercase tracking-[.15em] text-zinc-300">Weaknesses</p>
                  <ul className="space-y-3">{profile.weaknesses.map(([title, detail]) => <li key={title}><b className="text-xs text-white">{title}</b><p className="mt-1 text-[11px] leading-5 text-zinc-400">{detail}</p></li>)}</ul>
                </article>
              </div>
              <article id="profile-pressure" className="mt-2 rounded-lg border border-white/10 bg-white/[.055] p-3 backdrop-blur-md">
                <h3 className="font-mono text-[8px] font-bold uppercase tracking-[.15em] text-zinc-300">Under pressure</h3>
                <p className="mt-1 text-xs leading-5 text-zinc-300">{profile.pressure}</p>
              </article>
              <article id="profile-cold" className="mt-2 rounded-lg border border-white/10 bg-white/[.055] p-3 backdrop-blur-md">
                <h3 className="font-mono text-[8px] font-bold uppercase tracking-[.15em] text-zinc-300">When the shots stop falling</h3>
                <p className="mt-1 text-xs leading-5 text-zinc-300">{profile.cold}</p>
              </article>
            </div></DialogContent>
          </Dialog>

          <button type="button" onClick={() => setActiveSection("training")} className="group flex min-h-[60px] items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[.035] px-3 py-2.5 text-left transition hover:border-white/25 hover:bg-white/[.065] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--profile-accent)] sm:min-h-[64px] sm:px-4">
            <span className="flex min-w-0 items-center gap-3"><span className="font-mono text-[9px] font-bold tracking-[.12em]" style={{ color }}>05</span><span className="truncate font-heading text-base uppercase text-white sm:text-lg">Training &amp; next level</span></span><ChevronRight className="h-4 w-4 shrink-0 text-zinc-500 transition group-hover:translate-x-1" />
          </button>
          <Dialog open={activeSection === "training"} onOpenChange={(open) => !open && setActiveSection(null)}>
            <DialogContent className="max-h-[calc(100dvh-9rem)] overflow-y-auto border border-white/15 bg-black/80 text-[#f4f1eb] shadow-[0_24px_80px_rgba(0,0,0,.72),inset_0_1px_0_rgba(255,255,255,.12)] backdrop-blur-2xl sm:max-w-2xl">
              <DialogHeader><DialogTitle className="font-heading text-2xl uppercase" style={{ color }}>Training &amp; next level</DialogTitle><DialogDescription className="text-zinc-400">Turn your instincts into the next stage of your game.</DialogDescription></DialogHeader>
            <div className="px-1 pb-2 pt-1">
              <h3 className="font-mono text-[8px] font-bold uppercase tracking-[.15em] text-zinc-300">How you should practice</h3>
              <ol className="mt-2 space-y-2">{profile.practice.map((item, index) => (
                <li key={item} className="flex gap-3 rounded-lg border border-white/10 bg-white/[.055] p-3 text-[11px] leading-5 text-zinc-300 backdrop-blur-md">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full font-mono text-[10px] font-bold text-black" style={{ background: color }}>{index + 1}</span>
                  {item}
                </li>
              ))}</ol>
              <h3 id="profile-coaching" className="mt-4 font-mono text-[8px] font-bold uppercase tracking-[.15em] text-zinc-300">What your coach should know</h3>
              <p className="mt-2 rounded-lg border border-white/10 bg-white/[.055] p-3 text-xs leading-5 text-zinc-300 backdrop-blur-md">{profile.coach}</p>
              <h3 id="profile-next" className="mt-4 font-mono text-[8px] font-bold uppercase tracking-[.15em] text-zinc-300">Your next level</h3>
              <p className="mt-2 text-sm leading-6 text-white">{profile.nextLevel}</p>
            </div></DialogContent>
          </Dialog>
        </div>

      </main>
    </div>
  );
}

function ConfidenceQuestion({ question, index, answer, onChange }: {
  question: Question;
  index: number;
  answer?: LikertAnswer;
  onChange: (answer: LikertAnswer) => void;
}) {
  return (
    <fieldset className="py-5 sm:py-6">
      <legend className="mx-auto max-w-3xl text-center font-sans text-[18px] font-extrabold leading-[1.3] tracking-tight text-white sm:text-[24px]">
        {question.text}
      </legend>
      <div className="mx-auto mt-2 grid max-w-3xl grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:mt-2 sm:gap-4">
        <span className="font-sans text-[9px] font-extrabold uppercase tracking-wide text-[#f26a1b] sm:text-xs">Agree</span>
        <div className="grid min-w-0 grid-cols-7 gap-0 sm:gap-2">
          {LIKERT_ANSWERS.map((value, answerIndex) => {
            const size = Math.abs(value);
            const diameter = size === 3
              ? "h-8 w-8 sm:h-16 sm:w-16"
              : size === 2
                ? "h-7 w-7 sm:h-14 sm:w-14"
                : size === 1
                  ? "h-6 w-6 sm:h-12 sm:w-12"
                  : "h-4 w-4 sm:h-8 sm:w-8";
            const tone = answer === value
              ? value > 0
                ? "border-[#f26a1b] bg-[#f26a1b]"
                : "border-white bg-white"
              : value > 0
                ? "border-[#f26a1b] hover:bg-[#f26a1b]/20"
                : value < 0
                  ? "border-white hover:bg-white/20"
                  : "border-white/60 hover:bg-white/15";
            return (
              <button
                key={value}
                type="button"
                onClick={() => onChange(value)}
                aria-label={`${LIKERT_LABELS[answerIndex]} for question ${index + 1}`}
                aria-pressed={answer === value}
                title={LIKERT_LABELS[answerIndex]}
                className="grid h-10 min-w-0 place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f26a1b] sm:h-16"
              >
                <span aria-hidden="true" className={`block rounded-full border-2 transition-colors ${diameter} ${tone}`} />
              </button>
            );
          })}
        </div>
        <span className="font-sans text-[9px] font-extrabold uppercase tracking-wide text-white sm:text-xs">Disagree</span>
      </div>
    </fieldset>
  );
}

function RecordHistory({ records, onOpenType }: { records: ShootingConfidenceRecord[]; onOpenType: (code: string) => void }) {
  if (!records.length) return <div className="rounded-2xl border border-dashed border-white/15 p-5 text-sm text-zinc-500">Your saved scores will appear here after your first assessment.</div>;
  const ordered = [...records].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return (
    <div className="divide-y divide-white/[.08]">
      {ordered.map((record) => <div key={record.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
        <div className="min-w-0">
          <p className="text-xs font-bold text-white">Full assessment <span className="ml-1 font-normal text-zinc-500">· {dateLabel(record.createdAt)}</span></p>
          <button type="button" onClick={() => onOpenType(record.typeCode)} className="mt-1 text-left font-mono text-[10px] font-bold tracking-widest text-orange-300 hover:text-orange-200">{formattedTypeCode(record.typeCode)} <span className="font-sans font-normal tracking-normal text-zinc-500">{SHOOTER_TYPES[cleanTypeCode(record.typeCode) as ShooterTypeCode]?.name}</span></button>
        </div>
        <span className="font-heading text-2xl text-white">{record.overallScore}<small className="ml-1 font-mono text-[9px] text-zinc-500">/100</small></span>
      </div>)}
    </div>
  );
}

export default function ShootingConfidencePage() {
  const [, setLocation] = useLocation();
  const history = useShootingConfidenceHistoryQuery();
  const cohort = useShootingCohortQuery();
  const saveMutation = useSaveShootingConfidenceRecord();
  const records = useMemo(
    () => (history.data ?? []).filter((record) => record.kind === "full_test"),
    [history.data],
  );
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const application = cohort.data?.application;
  const cohortStartDate = getShootingCohortStartDate(application);
  const currentDayNumber = cohortStartDate
    ? getShootingConfidenceCohortDayNumber(cohortStartDate, now)
    : null;
  const checkpointAssignments = cohortStartDate
    ? assignShootingConfidenceRecordsToCheckpoints(cohortStartDate, records)
    : [];
  const completedCheckpointDays = checkpointAssignments.flatMap(({ checkpointDay }) =>
    checkpointDay === null ? [] : [checkpointDay]);
  const currentCheckpointDay = cohortStartDate
    ? getNextShootingConfidenceCheckpointDay(cohortStartDate, now, completedCheckpointDays)
    : null;
  const allCheckpointsCompleted = completedCheckpointDays.length === SHOOTING_CONFIDENCE_CHECKPOINT_DAYS.length;
  const canTakeTest = application?.status === "active"
    && currentCheckpointDay !== null
    && !cohort.isLoading
    && !history.isLoading
    && !cohort.isError
    && !history.isError;
  const nextCheckpointDay = currentDayNumber === null
    ? null
    : SHOOTING_CONFIDENCE_CHECKPOINT_DAYS.find((day) =>
      day > Math.floor(currentDayNumber) && !completedCheckpointDays.includes(day));
  const latestFull = useMemo(() => records.filter((record) => record.kind === "full_test")
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0], [records]);
  const latestDimensionScores = useMemo(() => {
    if (!latestFull) return null;
    if (latestFull.dimensionScores) return latestFull.dimensionScores;
    if (latestFull.answers.length === FULL_QUESTIONNAIRE.length) {
      return scoreFullAssessment(latestFull.answers).dimensionPercentages;
    }
    return [50, 50, 50, 50, 50] as const;
  }, [latestFull]);
  const [mode, setMode] = useState<Mode>("home");
  const [profileReturnMode, setProfileReturnMode] = useState<Mode>("home");
  const [selectedDimensionIndex, setSelectedDimensionIndex] = useState<number | null>(null);
  const [hoveredDimensionIndex, setHoveredDimensionIndex] = useState<number | null>(null);
  const [selectedCode, setSelectedCode] = useState("IFGS");
  const [answers, setAnswers] = useState<Array<LikertAnswer | undefined>>([]);
  const [questionPage, setQuestionPage] = useState(0);
  const [savedRecord, setSavedRecord] = useState<ShootingConfidenceRecord | null>(null);
  const [saveError, setSaveError] = useState("");
  const activeRecord = savedRecord ?? latestFull;

  const goHome = () => {
    setMode("home");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const openTypes = () => {
    setMode("types");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const startTest = () => {
    if (!canTakeTest) return;
    setSelectedDimensionIndex(null);
    setAnswers(Array(FULL_QUESTIONNAIRE.length).fill(undefined));
    setQuestionPage(0);
    setSaveError("");
    setSavedRecord(null);
    setMode("test");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const openProfile = (code: string) => {
    setProfileReturnMode(mode === "types" ? "types" : "home");
    setSelectedCode(cleanTypeCode(code));
    setMode("profile");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const completeAssessment = async () => {
    if (answers.some((answer) => answer === undefined)) return;
    setSaveError("");
    try {
      const submittedAnswers = answers as LikertAnswer[];
      const calculated = scoreFullAssessment(submittedAnswers);
      const payload = await saveMutation.mutateAsync({ kind: "full_test", answers: submittedAnswers });
      setSavedRecord(payload.record);
      setSelectedCode(cleanTypeCode(payload.record.typeCode || calculated.typeCode));
      setMode("home");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setSaveError(readableError(error, "Your result could not be saved. Please try again."));
    }
  };

  if (mode === "profile") {
    const resultRecord = savedRecord?.kind === "full_test" && cleanTypeCode(savedRecord.typeCode) === selectedCode
      ? savedRecord
      : latestFull && cleanTypeCode(latestFull.typeCode) === selectedCode ? latestFull : undefined;
    return <ProfileContent
      code={selectedCode}
      record={resultRecord}
      historyRecords={records}
      onBack={() => {
        setMode(profileReturnMode);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
    />;
  }

  if (mode === "home") {
    if (history.isLoading) {
      return (
        <div className="grid min-h-[60vh] place-items-center bg-[#0b0b0a] text-zinc-400" role="status" aria-label="Loading confidence test">
          <Loader2 className="h-6 w-6 animate-spin text-orange-400" />
        </div>
      );
    }
    const dimensionShares = latestDimensionScores ?? ([50, 50, 50, 50, 50] as const);
    const currentTypeCode = latestFull ? cleanTypeCode(latestFull.typeCode) : "";
    const currentProfile = currentTypeCode
      ? SHOOTER_TYPES[currentTypeCode as ShooterTypeCode] ?? null
      : null;
    const currentRoleColor = currentProfile ? roleColors[currentProfile.role] : "#f26a1b";
    const selectedDimension = selectedDimensionIndex === null
      ? null
      : SHOOTER_DIMENSIONS[selectedDimensionIndex];
    const selectedShare = selectedDimensionIndex === null
      ? 50
      : dimensionShares[selectedDimensionIndex] ?? 50;
    const selectedDimensionAccent = selectedDimensionIndex === null
      ? dimensionBarColors[0]
      : dimensionBarColors[selectedDimensionIndex];
    return (
      <div className="min-h-full bg-[#0b0b0a] text-[#f4f1eb]">
        <main className="mx-auto flex w-full max-w-xl flex-col px-4 pb-2 pt-2 sm:px-6 sm:pb-4 sm:pt-3">
          <header className="flex items-center justify-between gap-3 border-b border-white/[.11] pb-2.5">
            <h1 className="font-heading text-[29px] uppercase leading-none tracking-[.045em] text-white">Confidence Test</h1>
            <span className="shrink-0 rounded-full border border-white/[.16] px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[.12em] text-zinc-300">5 minutes</span>
          </header>

          <section className="mt-2.5 rounded-[17px] border border-white/[.09] bg-[radial-gradient(ellipse_at_10%_5%,rgba(222,97,39,.10),transparent_50%),#11100f] px-3 py-2.5" aria-label="Confidence score and pillars">
            <div className="flex items-center gap-3">
              <ConfidencePillarRing record={latestFull} />
              <div className="min-w-0 flex-1">
                <div className="mb-1.5 flex items-center justify-between">
                  <p className="font-mono text-[8px] font-bold uppercase tracking-[.18em] text-zinc-400">Your five pillars</p>
                  {latestFull && <span className="font-mono text-[9px] text-zinc-300">/ 100</span>}
                </div>
                <div className="space-y-[5px]">
                  {CONFIDENCE_PILLARS.map((pillar, index) => (
                    <div key={pillar.name} className="flex items-center gap-1.5 leading-none">
                      <span className="h-[6px] w-[6px] shrink-0 rounded-full" style={{ backgroundColor: confidencePillarColors[index] }} />
                      <span className="min-w-0 flex-1 truncate text-[10px] font-semibold text-zinc-200">{pillar.name}</span>
                      {latestFull && <span className="font-mono text-[9px] tabular-nums text-zinc-400">{latestFull.pillarScores[index]}</span>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <p className="mt-1 text-center font-mono text-[8px] uppercase tracking-[.12em] text-zinc-500">
              {latestFull ? "Your latest full-test read" : "A read on how ready you feel"}
            </p>
          </section>

          <section className="mt-2 space-y-1.5" aria-label="Five shooter traits">
            {SHOOTER_DIMENSIONS.map((dimension, index) => {
              const firstShare = dimensionShares[index] ?? 50;
              const secondShare = 100 - firstShare;
              const accent = dimensionBarColors[index] ?? "#f26a1b";
              const isEmphasized = selectedDimensionIndex === index || hoveredDimensionIndex === index;
              return (
                <button
                  type="button"
                  key={dimension.key}
                  onClick={() => setSelectedDimensionIndex(index)}
                  onMouseEnter={() => setHoveredDimensionIndex(index)}
                  onMouseLeave={() => setHoveredDimensionIndex(null)}
                  onFocus={() => setHoveredDimensionIndex(index)}
                  onBlur={() => setHoveredDimensionIndex(null)}
                  aria-expanded={selectedDimensionIndex === index}
                  className="group w-full rounded-[11px] border bg-[#131210] px-2.5 py-[7px] text-left transition-all duration-300 hover:bg-[#191512] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{
                    borderColor: isEmphasized ? `${accent}ed` : `${accent}32`,
                    boxShadow: isEmphasized
                      ? `0 0 24px ${accent}68, inset 0 0 18px ${accent}22`
                      : `0 0 3px ${accent}0a, inset 0 0 2px ${accent}05`,
                    outlineColor: accent,
                  }}
                  aria-label={`${dimension.name}: ${dimension.first[1]} ${firstShare} percent, ${dimension.second[1]} ${secondShare} percent. View descriptions.`}
                >
                  <div className="mb-[5px] flex items-center gap-2">
                    <span className="w-[58px] shrink-0 font-heading text-[15px] uppercase leading-none tracking-wide text-white">{dimension.name}</span>
                    <span className="ml-auto font-mono text-[8px] uppercase tracking-[.1em] text-zinc-500">Tap to explore</span>
                    <ChevronRight className="h-3 w-3 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:text-orange-300" />
                  </div>
                  <div className="flex h-[19px] overflow-hidden rounded-[5px] bg-[#302d29] font-mono text-[8px] font-bold uppercase tracking-[.025em]">
                    <div className="flex min-w-0 items-center justify-between gap-1 px-1.5 text-black transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${firstShare}%`, backgroundColor: accent }}>
                      <span className="truncate">{dimension.first[1]}</span>
                      <span className="shrink-0 opacity-80">{firstShare}%</span>
                    </div>
                    <div className="flex min-w-0 flex-1 items-center justify-between gap-1 bg-white px-1.5 text-black">
                      <span className="truncate">{dimension.second[1]}</span>
                      <span className="shrink-0 opacity-70">{secondShare}%</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </section>

          <button
            type="button"
            onClick={() => latestFull ? openProfile(latestFull.typeCode) : openTypes()}
            className="mt-2 flex min-h-[60px] w-full items-center gap-3 rounded-xl border bg-[#10100f] px-3 text-left transition hover:!border-[var(--archetype-accent)] hover:bg-[#14110f] focus-visible:!border-[var(--archetype-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--archetype-accent)]"
            style={{ "--archetype-accent": currentRoleColor, borderColor: `${currentRoleColor}55` } as React.CSSProperties}
            aria-label={latestFull ? `View saved archetype ${currentProfile?.name ?? "profile"}` : "Explore all 16 shooter archetypes"}
          >
            <span aria-hidden="true" className="h-10 w-1 shrink-0 rounded-full" style={{ backgroundColor: currentRoleColor }} />
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[8px] font-bold uppercase tracking-[.17em] text-white/60">{latestFull ? "Your archetype" : "Archetype"}</p>
              <p className="mt-0.5 truncate font-heading text-[20px] uppercase leading-none tracking-wide text-white">{latestFull ? currentProfile?.name ?? "Your saved profile" : "Discover your shooter type"}</p>
              <p className="mt-1 truncate text-[9px] leading-none text-white/60">{latestFull ? currentProfile?.tagline ?? "Your saved confidence profile" : "Explore all 16 confidence styles."}</p>
            </div>
            {latestFull && <img src={getShooterArchetypeArt(latestFull.typeCode)} alt="" className="h-11 w-14 shrink-0 rounded-lg border bg-[#f4f1eb] object-cover object-top" style={{ borderColor: currentRoleColor }} />}
            {latestFull && <span className="shrink-0 font-mono text-[9px] font-bold tracking-wider" style={{ color: currentRoleColor }}>{formattedTypeCode(latestFull.typeCode)}</span>}
            <ChevronRight className="h-4 w-4 shrink-0 text-white/70" />
          </button>

          {latestFull && (
            <button
              type="button"
              onClick={openTypes}
              className="mx-auto mt-1 block min-h-4 px-3 font-mono text-[8px] uppercase tracking-[.12em] text-zinc-400 underline decoration-white/20 underline-offset-2 hover:text-zinc-200"
            >
              See all archetypes
            </button>
          )}

          <Button disabled={!canTakeTest} onClick={startTest} className="group mt-2 h-[50px] w-full rounded-full bg-[#f26a1b] px-6 font-heading text-[21px] uppercase tracking-[.08em] text-black transition-colors hover:bg-[#ff7a2f] focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none">
            {canTakeTest ? `Take Day ${currentCheckpointDay} test` : allCheckpointsCompleted ? "All checkpoints complete" : nextCheckpointDay ? `Opens Day ${nextCheckpointDay}` : "Test unavailable"} {canTakeTest && <ArrowRight className="ml-2 h-4 w-4 transition group-hover:translate-x-1 motion-reduce:transition-none" />}
          </Button>
        </main>
        <Dialog open={selectedDimension !== null} onOpenChange={(open) => { if (!open) setSelectedDimensionIndex(null); }}>
          <DialogContent className="max-h-[88dvh] max-w-md overflow-y-auto border-white/10 bg-[#141311] text-[#f4f1eb]">
            {selectedDimension && (
              <>
                <DialogHeader className="pr-6">
                  <DialogTitle className="font-heading text-2xl uppercase text-white">{selectedDimension.name}</DialogTitle>
                  <DialogDescription className="text-zinc-400">{selectedDimension.question}</DialogDescription>
                </DialogHeader>
                <div className="space-y-3">
                  {(() => {
                    const accent = selectedDimensionAccent;
                    return [selectedDimension.first, selectedDimension.second].map(([code, name, description], side) => {
                      const share = side === 0 ? selectedShare : 100 - selectedShare;
                      const isLeading = share > 50;
                      const isBalanced = selectedShare === 50;
                      return (
                        <article
                          key={code}
                          className="relative overflow-hidden rounded-2xl border p-4 transition-colors"
                          style={{
                            borderColor: isLeading ? `${accent}c8` : `${accent}58`,
                            background: isLeading
                              ? `linear-gradient(135deg, ${accent}22, #141311 72%)`
                              : "linear-gradient(135deg, rgba(255,255,255,.055), #10100f 76%)",
                            boxShadow: isLeading ? `0 0 18px ${accent}28` : "none",
                          }}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border font-heading text-xl"
                              style={{ borderColor: `${accent}a8`, color: accent, backgroundColor: `${accent}16` }}
                            >
                              {code}
                            </span>
                            <div className="min-w-0">
                              <p className="font-mono text-[8px] font-bold uppercase tracking-[.18em]" style={{ color: accent }}>
                                {selectedDimension.name} · {isBalanced ? "Even split" : isLeading ? "Your leading side" : "Counterpoint"}
                              </p>
                              <h3 className="mt-1 font-heading text-xl uppercase leading-none text-white">{name}</h3>
                            </div>
                            <span className="ml-auto shrink-0 font-mono text-sm font-bold text-white">{share}%</span>
                          </div>
                          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                            <div className="h-full rounded-full transition-[width]" style={{ width: `${share}%`, backgroundColor: accent }} />
                          </div>
                          <p className="mt-3 text-sm leading-6 text-zinc-300">{description}</p>
                        </article>
                      );
                    });
                  })()}
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  const questionItems: Question[] = FULL_QUESTIONNAIRE;
  const currentAnswers = answers;
  const setCurrentAnswers = setAnswers;
  const pageSize = 8;
  const pageCount = Math.ceil(questionItems.length / pageSize);
  const firstQuestion = questionPage * pageSize;
  const pageQuestions = questionItems.slice(firstQuestion, firstQuestion + pageSize);
  const pageComplete = pageQuestions.every((_, index) => currentAnswers[firstQuestion + index] !== undefined);
  const complete = currentAnswers.length === questionItems.length && currentAnswers.every((value) => value !== undefined);
  const answeredCount = currentAnswers.filter((answer) => answer !== undefined).length;
  const progressPercent = Math.round((answeredCount / questionItems.length) * 100);

  if (mode === "test") {
    return (
      <div className="min-h-full bg-[#0b0b0a] text-[#f4f1eb]">
        <div className="sticky top-0 z-20 border-b border-white/10 bg-[#0b0b0a]/95 px-4 py-4 backdrop-blur">
          <div className="mx-auto max-w-3xl">
            <div className="flex items-center justify-between font-sans text-xs font-extrabold text-white">
              <span>Page {questionPage + 1} of {pageCount}</span>
              <span className="tabular-nums">{progressPercent}%</span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-label="Assessment progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPercent}>
              <div className="h-full rounded-full bg-[#f26a1b] transition-[width] duration-300" style={{ width: `${progressPercent}%` }} />
            </div>
          </div>
        </div>
        <div className="mx-auto max-w-3xl px-4 pb-12 pt-7 sm:px-6">
          {pageQuestions.map((question, localIndex) => {
            const index = firstQuestion + localIndex;
            return <ConfidenceQuestion
              key={`${mode}-${index}`}
              question={question}
              index={index}
              answer={currentAnswers[index]}
              onChange={(value) => setCurrentAnswers((existing) => existing.map((answer, answerIndex) => answerIndex === index ? value : answer))}
            />;
          })}
          {saveError && <p role="alert" className="mt-5 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200">{saveError}</p>}
          <div className="mt-6 flex flex-wrap justify-between gap-3">
            <Button variant="outline" onClick={() => { goHome(); setSaveError(""); }} className="h-12 rounded-full border-white/25 bg-transparent px-5 font-bold text-white hover:bg-white/10"><ArrowLeft className="mr-2 h-4 w-4" /> Exit</Button>
            <div className="flex gap-2">
              {questionPage > 0 && <Button variant="outline" onClick={() => setQuestionPage((page) => page - 1)} className="h-12 rounded-full border-white/25 bg-transparent px-5 font-bold text-white hover:bg-white/10"><ArrowLeft className="mr-2 h-4 w-4" />Back</Button>}
              {questionPage < pageCount - 1
                ? <Button disabled={!pageComplete} onClick={() => { setQuestionPage((page) => page + 1); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="h-12 rounded-full bg-[#f26a1b] px-7 font-extrabold text-black hover:bg-[#ff7a2f]">Next <ArrowRight className="ml-2 h-4 w-4" /></Button>
                : <Button disabled={!complete || saveMutation.isPending} onClick={() => void completeAssessment()} className="h-12 rounded-full bg-[#f26a1b] px-7 font-extrabold text-black hover:bg-[#ff7a2f]">
                  {saveMutation.isPending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving</> : <>See my results <ArrowRight className="ml-2 h-4 w-4" /></>}
                </Button>}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === "types") {
    return (
      <div className="min-h-full bg-[#0b0b0a] text-[#f4f1eb]">
        <div className="mx-auto max-w-6xl px-2.5 pb-3 pt-2.5 sm:px-8 sm:py-8">
          <div className="mb-2 flex items-start justify-between gap-3">
            <h1 className="font-heading text-3xl uppercase leading-none text-white sm:text-5xl">The 16 shooter types</h1>
            <button type="button" onClick={goHome} aria-label="Return to confidence overview" title="Return to confidence overview" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-zinc-300 transition-colors hover:border-white/40 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60">
              <X className="h-4 w-4" />
            </button>
          </div>
          {Object.keys(SHOOTER_ROLES).map((roleName) => {
            const role = roleName as ShooterRole;
            const FamilyIcon = roleIcons[role];
            const types = SHOOTER_TYPE_CODES.filter((code) => SHOOTER_TYPES[code].role === role);
            return <section key={role} className="mt-2.5 sm:mt-4">
              <div className="mb-1.5 border-b border-white/10 pb-1.5 sm:mb-2 sm:pb-2">
                <div className="flex items-center gap-1.5">
                  <FamilyIcon aria-hidden="true" className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" style={{ color: roleColors[role] }} />
                  <h2 className="font-heading text-xs uppercase leading-none text-white sm:text-sm">{role}</h2>
                </div>
                <p className="mt-1 text-[10px] leading-snug text-zinc-400 sm:mt-1.5 sm:text-xs">{familyDescriptions[role]}</p>
              </div>
              <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
                {types.map((code) => {
                  const profile = SHOOTER_TYPES[code];
                  return <button key={code} type="button" onClick={() => openProfile(code)} aria-label={`Open ${profile.name} (${code}) profile`} className={`group min-w-0 overflow-hidden rounded-lg border border-white/10 bg-[#151412] p-1 text-left transition-colors hover:bg-[#1b1916] sm:rounded-xl sm:p-1.5 ${roleBorderClasses[role]}`}>
                    <div className="relative overflow-hidden rounded-md border border-white/10 bg-[#f4f1eb]">
                      <img src={getShooterArchetypeArt(code)} alt={`${profile.name} character artwork`} className="aspect-[4/3] w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]" />
                      <span className="absolute left-1 top-1 rounded-sm px-1 py-0.5 font-mono text-[7px] font-black tracking-wider text-[#100f0d] shadow-sm sm:text-[9px]" style={{ backgroundColor: roleColors[role] }}>{code}</span>
                    </div>
                    <div className="mt-1 flex min-h-[12px] items-center gap-1 sm:mt-1.5">
                      <FamilyIcon aria-hidden="true" className="h-2.5 w-2.5 shrink-0 sm:h-3 sm:w-3" style={{ color: roleColors[role] }} />
                      <p className="line-clamp-1 font-heading text-[8px] uppercase leading-tight text-white sm:text-[11px]">{profile.name}</p>
                    </div>
                  </button>;
                })}
              </div>
            </section>;
          })}
        </div>
      </div>
    );
  }

  const currentType = activeRecord ? cleanTypeCode(activeRecord.typeCode) : "";
  const scoreBand = activeRecord ? getConfidenceBand(activeRecord.overallScore) : null;
  const bestType = (SHOOTER_TYPE_CODES.includes(currentType as ShooterTypeCode) ? currentType : "IFGS") as ShooterTypeCode;
  const recordColor = activeRecord ? roleColors[SHOOTER_TYPES[bestType].role] : "#f26a1b";
  const lowestPillarIndex = activeRecord ? activeRecord.pillarScores.indexOf(Math.min(...activeRecord.pillarScores)) : -1;
  const profile = activeRecord ? SHOOTER_TYPES[bestType] : null;
  const pillarFix = lowestPillarIndex >= 0 ? PILLAR_FIXES[lowestPillarIndex] : null;
  const fixText = activeRecord && lowestPillarIndex >= 0
    ? getPillarFixText(lowestPillarIndex, activeRecord.typeCode)
    : "";

  return (
    <div className="min-h-full bg-[#0b0b0a] text-[#f4f1eb]">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0b0b0a]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <button type="button" onClick={() => setLocation("/shooting-cohort")} className="flex items-center gap-2 font-heading text-lg uppercase tracking-wide text-white"><span className="grid h-7 w-7 place-items-center rounded-full bg-orange-500 text-sm font-black text-black">P</span> Shooter Types <span className="hidden font-sans text-[10px] font-medium normal-case text-zinc-500 sm:inline">by PLAYR1</span></button>
          <nav className="flex gap-1">
            <button type="button" onClick={goHome} className="rounded-lg px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-zinc-300 hover:bg-white/5 hover:text-white">Overview</button>
            <button type="button" onClick={openTypes} className="rounded-lg px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-zinc-300 hover:bg-white/5 hover:text-white">16 types</button>
            {latestFull && <button type="button" onClick={() => openProfile(latestFull.typeCode)} className="rounded-lg px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-orange-300 hover:bg-orange-500/10">My result</button>}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 sm:px-8">
        <section className="grid gap-8 border-b border-white/10 py-10 md:grid-cols-[1.05fr_.95fr] md:items-center md:py-16">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[.22em] text-orange-300">PLAYR1 · Shooter Types</p>
            <h1 className="mt-4 max-w-2xl font-heading text-5xl uppercase leading-[.92] text-white sm:text-7xl">{SHOOTER_TYPE_COPY.introTitle}</h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-zinc-400">{SHOOTER_TYPE_COPY.introLead}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button disabled={!canTakeTest} onClick={startTest} className="h-12 rounded-full bg-orange-500 px-6 font-bold text-black hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-45">{canTakeTest ? "Take the test" : "Test unavailable"} {canTakeTest && <ArrowRight className="ml-2 h-4 w-4" />}</Button>
              <Button variant="outline" onClick={openTypes} className="h-12 rounded-full border-white/20 bg-transparent px-5 font-bold text-white hover:bg-white/10">All types</Button>
            </div>
          </div>
          <div className="relative rounded-[26px] border border-orange-400/25 bg-[#141311] p-3 shadow-2xl">
            <div className="relative overflow-hidden rounded-[19px] bg-[#f4f1eb]">
              <img src={getShooterArchetypeArt(latestFull?.typeCode ?? "IFGS")} alt={`${profile?.name ?? "The Assassin"} character artwork`} className="aspect-[6/5] w-full object-cover object-top" />
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
              <div className="absolute bottom-3 left-3">
                <span className="inline-flex rounded-sm bg-[#f26a1b] px-2 py-1 font-mono text-[9px] font-black tracking-[.15em] text-black">{activeRecord ? formattedTypeCode(activeRecord.typeCode) : "IFGS"}</span>
                <p className="mt-1 font-heading text-xl uppercase leading-none text-white">{profile?.name ?? "The Assassin"}</p>
              </div>
            </div>
            <div className="flex items-center justify-between px-2 pt-2 font-mono text-[9px] uppercase tracking-widest text-zinc-500"><span>{profile?.role ?? "Shotmakers"}</span><span>PLAYR1 archetype</span></div>
          </div>
        </section>

        <section className="grid gap-3 border-b border-white/10 py-8 md:grid-cols-3">
          {SHOOTER_TYPE_COPY.steps.map(([title, description], index) => <article key={title} className="relative rounded-2xl border border-white/[.08] bg-[#121110] p-5">
            <span className="font-mono text-[10px] font-bold tracking-widest text-orange-300">0{index + 1}</span>
            <h2 className="mt-3 font-heading text-xl uppercase text-white">{title.replace(/^\d\.\s*/, "")}</h2>
            <p className="mt-2 text-sm leading-6 text-zinc-500">{description}</p>
          </article>)}
        </section>

        {history.isLoading && <section className="border-b border-white/10 py-8" aria-label="Loading saved confidence"><div className="h-6 w-48 animate-pulse rounded bg-white/10" /><div className="mt-4 h-24 animate-pulse rounded-2xl bg-white/[.06]" /></section>}
        {history.isError && <section className="my-8 flex items-center justify-between gap-4 rounded-xl border border-rose-400/25 bg-rose-400/[.06] p-4 text-sm text-rose-200"><span>Saved confidence history could not load.</span><Button variant="outline" onClick={() => void history.refetch()} className="border-rose-300/30 bg-transparent text-rose-100">Retry</Button></section>}

        {activeRecord && <section className="grid gap-6 border-b border-white/10 py-8 md:grid-cols-[1.15fr_.85fr]">
          <div className="rounded-[22px] border border-white/10 bg-[#141311] p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div><p className="font-mono text-[9px] font-bold uppercase tracking-[.2em] text-orange-300">Your saved confidence · {dateLabel(activeRecord.createdAt)}</p><h2 className="mt-2 font-heading text-3xl uppercase text-white">Your baseline</h2><p className="mt-1 text-sm leading-6 text-zinc-400">{SHOOTER_TYPE_COPY.fullConfidenceIntro}</p></div>
              <ScoreRing score={activeRecord.overallScore} color={recordColor} />
            </div>
            <p className="mt-5 font-heading text-2xl uppercase text-white">{profile?.name} <span className="font-mono text-sm text-zinc-500">{currentType}</span></p>
            <p className="mt-1 text-sm text-zinc-400"><b className="text-white">{scoreBand?.name}</b> · {scoreBand?.description}</p>
            <div className="mt-6 space-y-3">
              {CONFIDENCE_PILLARS.map((pillar, index) => <div key={pillar.name}>
                <div className="mb-1 flex justify-between gap-3 text-xs"><span className="font-bold text-zinc-200">{pillar.name}</span><span className="font-mono text-zinc-400">{activeRecord.pillarScores[index]}</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${activeRecord.pillarScores[index]}%`, background: confidencePillarColors[index] }} /></div>
              </div>)}
            </div>
            {pillarFix && profile && <div className="mt-6 rounded-xl border border-orange-400/20 bg-orange-400/[.06] p-4">
              <p className="font-mono text-[9px] font-bold uppercase tracking-[.18em] text-orange-300">Your biggest lever · {CONFIDENCE_PILLARS[lowestPillarIndex].name}</p>
              <p className="mt-2 text-sm leading-6 text-zinc-300">{pillarFix.why}</p>
              <p className="mt-2 text-sm leading-6 text-white">{fixText}</p>
              <p className="mt-2 text-xs leading-5 text-zinc-500"><b className="text-zinc-300">Try:</b> {pillarFix.drill} <span className="text-orange-200">Track: {pillarFix.watch}</span></p>
            </div>}
            {activeRecord.kind === "full_test" && <p className="mt-4 text-xs leading-5 text-zinc-500">{SHOOTER_TYPE_COPY.historyBaseline}</p>}
            <div className="mt-5 flex flex-wrap gap-2">
              <Button onClick={() => openProfile(activeRecord.typeCode)} className="rounded-full bg-orange-500 px-5 font-bold text-black hover:bg-orange-400">Read my full profile <ArrowRight className="ml-2 h-4 w-4" /></Button>
            </div>
          </div>
          <aside className="rounded-[22px] border border-white/10 bg-[#11100f] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3"><h3 className="font-heading text-2xl uppercase text-white">Confidence log</h3><Target className="h-5 w-5 text-orange-300" /></div>
            <p className="mt-1 text-xs leading-5 text-zinc-500">Your saved full-test scores, newest first.</p>
            <h4 className="mt-5 font-heading text-lg uppercase text-white">Your confidence over time</h4>
            <div className="mt-2"><ConfidenceHistoryChart records={records} /></div>
            <div className="mt-5"><RecordHistory records={records} onOpenType={openProfile} /></div>
          </aside>
        </section>}

        {!activeRecord && !history.isLoading && <section className="grid gap-5 border-b border-white/10 py-8 md:grid-cols-[1fr_.8fr]">
          <div className="rounded-[22px] border border-orange-400/20 bg-[#17120e] p-6">
            <p className="font-mono text-[9px] font-bold uppercase tracking-[.2em] text-orange-300">Start with a baseline</p>
            <h2 className="mt-2 font-heading text-3xl uppercase text-white">The first score is yours to set.</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-400">Take the full assessment to meet your shooter type and save a confidence score. Your results stay with your PLAYR1 history.</p>
            <Button disabled={!canTakeTest} onClick={startTest} className="mt-5 rounded-full bg-orange-500 px-6 font-bold text-black hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-45">{canTakeTest ? "Start the full test" : "Test unavailable"} {canTakeTest && <ArrowRight className="ml-2 h-4 w-4" />}</Button>
          </div>
          <div className="rounded-[22px] border border-white/10 bg-[#121110] p-6">
            <p className="font-mono text-[9px] font-bold uppercase tracking-[.2em] text-zinc-500">Three steps, one clear read</p>
            <p className="mt-3 text-sm leading-6 text-zinc-300">Answer honestly. Meet your type. Track what changes.</p>
          </div>
        </section>}

        <section className="grid gap-8 border-b border-white/10 py-10 md:grid-cols-[.75fr_1.25fr]">
          <div><p className="font-mono text-[9px] font-bold uppercase tracking-[.2em] text-orange-300">The framework</p><h2 className="mt-2 font-heading text-3xl uppercase text-white">Five scales of shooting confidence</h2><p className="mt-3 text-sm leading-6 text-zinc-500">{SHOOTER_TYPE_COPY.scaleIntro}</p></div>
          <div className="divide-y divide-white/10">
            {SHOOTER_DIMENSIONS.map((dimension) => <article key={dimension.key} className="grid gap-2 py-4 first:pt-0 sm:grid-cols-[125px_1fr_1fr] sm:gap-4">
              <div><p className="font-heading text-xl uppercase text-white">{dimension.name}</p><p className="text-[10px] text-zinc-600">{dimension.question}</p></div>
              {[dimension.first, dimension.second].map(([letter, title, description]) => <div key={letter}><p className="font-mono text-[9px] font-bold uppercase tracking-widest text-orange-300">{letter} · {title}</p><p className="mt-1 text-xs leading-5 text-zinc-500">{description}</p></div>)}
            </article>)}
          </div>
        </section>

        <section className="py-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><p className="font-mono text-[9px] font-bold uppercase tracking-[.2em] text-orange-300">Four families · four strategies</p><h2 className="mt-2 font-heading text-3xl uppercase text-white">A map of your game</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-500">{SHOOTER_TYPE_COPY.roleIntro}</p></div>
            <button type="button" onClick={openTypes} className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-orange-300 hover:text-orange-200">Explore all types <ArrowRight className="h-3.5 w-3.5" /></button>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {(Object.keys(SHOOTER_ROLES) as ShooterRole[]).map((role) => <article key={role} className="rounded-2xl border border-white/10 bg-[#141311] p-5" style={{ borderTopColor: roleColors[role], borderTopWidth: 2 }}>
              <p className="font-mono text-[9px] font-bold uppercase tracking-widest" style={{ color: roleColors[role] }}>{SHOOTER_ROLES[role].label} · FAMILY</p><h3 className="mt-2 font-heading text-2xl uppercase text-white">{role}</h3>
              <p className="mt-1 text-sm leading-6 text-zinc-400">{SHOOTER_ROLES[role].description}</p><p className="mt-3 font-mono text-[9px] leading-5 tracking-wider text-zinc-600">{SHOOTER_ROLES[role].codes}</p>
            </article>)}
          </div>
        </section>
        <section className="border-t border-white/10 py-8">
          <details className="group rounded-xl border border-white/10 bg-[#121110] p-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold text-zinc-200">How the confidence score works <span className="font-mono text-xs text-zinc-500 group-open:rotate-90">›</span></summary>
            <p className="mt-3 max-w-4xl text-xs leading-6 text-zinc-500">{SHOOTER_TYPE_COPY.scoreMethod}</p>
          </details>
          <p className="mt-6 pb-8 text-center text-[10px] text-zinc-600">Shooter Types by PLAYR1. A self-reflection tool for players and coaches, not a clinical assessment.</p>
        </section>
      </main>
    </div>
  );
}
