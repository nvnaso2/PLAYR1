import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { X, Timer, ChevronLeft, ChevronDown, Check } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { fitFreeShootCourt } from "@/lib/free-shoot-layout";
import {
  applyFreeShootShotBatch,
  buildFreeShootTrainingLogEntries,
  isValidFreeShootDuration,
  isValidFreeShootShotBatch,
  summarizeFreeShootShots,
  undoFreeShootShotBatch,
  type FreeShootShotRecord,
} from "@/lib/free-shoot-session";
import playr1Logo from "@assets/Playr1_App_Logo_1774122925857.png";

// ── Polygon court zones (same as shooting-heatmap.tsx) ───────────────────────
type ZoneDef = {
  points: { x: number; y: number }[];
  label: string;
  center: { x: number; y: number };
  noStroke?: boolean;
};

export const COURT_ZONES: Record<string, ZoneDef> = {
  "restricted-area": {
    points: [{ x: 210, y: 435 }, { x: 290, y: 435 }, { x: 290, y: 340 }, { x: 210, y: 340 }],
    label: "Post", center: { x: 250, y: 370 },
  },
  "paint-left": {
    points: [{ x: 170, y: 435 }, { x: 210, y: 435 }, { x: 210, y: 340 }, { x: 170, y: 340 }],
    label: "Paint L", center: { x: 190, y: 390 },
  },
  "paint-right": {
    points: [{ x: 290, y: 435 }, { x: 330, y: 435 }, { x: 330, y: 340 }, { x: 290, y: 340 }],
    label: "Paint R", center: { x: 310, y: 390 },
  },
  "floater": {
    points: [{ x: 170, y: 245 }, { x: 330, y: 245 }, { x: 330, y: 340 }, { x: 170, y: 340 }],
    label: "Floater", center: { x: 250, y: 293 },
  },
  "free-throw": {
    points: [{ x: 170, y: 245 }, { x: 330, y: 245 }, { x: 330, y: 165 }, { x: 170, y: 165 }],
    label: "Free Throw", center: { x: 250, y: 208 }, noStroke: true,
  },
  "mid-range-left": {
    points: [{ x: 30, y: 435 }, { x: 170, y: 435 }, { x: 170, y: 285 }, { x: 30, y: 285 }],
    label: "Mid Left", center: { x: 100, y: 365 },
  },
  "mid-range-right": {
    points: [{ x: 330, y: 435 }, { x: 470, y: 435 }, { x: 470, y: 285 }, { x: 330, y: 285 }],
    label: "Mid Right", center: { x: 400, y: 365 },
  },
  "elbow-left": {
    points: [
      { x: 30, y: 285 }, { x: 170, y: 285 }, { x: 170, y: 245 }, { x: 170, y: 165 },
      { x: 171, y: 88 }, { x: 138, y: 102 }, { x: 109, y: 119 }, { x: 85, y: 139 },
      { x: 65, y: 162 }, { x: 50, y: 188 }, { x: 39, y: 217 }, { x: 32, y: 250 },
    ],
    label: "Elbow L", center: { x: 95, y: 210 },
  },
  "elbow-right": {
    points: [
      { x: 330, y: 285 }, { x: 470, y: 285 }, { x: 468, y: 250 }, { x: 461, y: 217 },
      { x: 450, y: 188 }, { x: 435, y: 162 }, { x: 415, y: 139 }, { x: 391, y: 119 },
      { x: 362, y: 102 }, { x: 329, y: 88 }, { x: 330, y: 165 }, { x: 330, y: 245 },
    ],
    label: "Elbow R", center: { x: 405, y: 210 },
  },
  "corner-left": {
    points: [{ x: 5, y: 435 }, { x: 30, y: 435 }, { x: 30, y: 285 }, { x: 5, y: 285 }],
    label: "Corner L", center: { x: 17, y: 360 },
  },
  "corner-right": {
    points: [{ x: 470, y: 435 }, { x: 495, y: 435 }, { x: 495, y: 285 }, { x: 470, y: 285 }],
    label: "Corner R", center: { x: 483, y: 360 },
  },
  "wing-left": {
    points: [
      { x: 5, y: 285 }, { x: 30, y: 285 }, { x: 32, y: 250 }, { x: 39, y: 217 },
      { x: 50, y: 188 }, { x: 65, y: 162 }, { x: 85, y: 139 }, { x: 109, y: 119 },
      { x: 138, y: 102 }, { x: 138, y: 5 }, { x: 5, y: 5 },
    ],
    label: "Wing L", center: { x: 55, y: 145 },
  },
  "wing-right": {
    points: [
      { x: 362, y: 102 }, { x: 391, y: 119 }, { x: 415, y: 139 }, { x: 435, y: 162 },
      { x: 450, y: 188 }, { x: 461, y: 217 }, { x: 468, y: 250 }, { x: 470, y: 285 },
      { x: 495, y: 285 }, { x: 495, y: 5 }, { x: 362, y: 5 },
    ],
    label: "Wing R", center: { x: 445, y: 145 },
  },
  "top-key-mid": {
    points: [
      { x: 170, y: 165 }, { x: 171, y: 88 }, { x: 250, y: 70 }, { x: 329, y: 88 }, { x: 330, y: 165 },
    ],
    label: "Top Key 2PT", center: { x: 250, y: 120 },
  },
  "top-of-key": {
    points: [
      { x: 138, y: 5 }, { x: 362, y: 5 }, { x: 362, y: 102 }, { x: 329, y: 88 },
      { x: 250, y: 70 }, { x: 171, y: 88 }, { x: 138, y: 102 },
    ],
    label: "Top of Key", center: { x: 250, y: 48 },
  },
};

function toSvgPoints(pts: { x: number; y: number }[]): string {
  return pts.map(p => `${p.x},${p.y}`).join(" ");
}

function zoneColor(pct: number): string {
  if (pct <= 30) return "#6B0E0E";
  if (pct <= 38) return "#9B1F0A";
  if (pct <= 45) return "#C03410";
  if (pct <= 52) return "#C86020";
  if (pct <= 58) return "#9B7820";
  if (pct <= 65) return "#6B7A20";
  if (pct <= 72) return "#3D7A2A";
  if (pct <= 80) return "#2E8E2E";
  if (pct <= 88) return "#1AA81A";
  return "#0DC80D";
}

export type ShotRecord = FreeShootShotRecord;

// ── Interactive polygon court ─────────────────────────────────────────────────
function InteractiveCourtSVG({
  shots,
  onZoneClick,
  activeZone,
}: {
  shots: Record<string, ShotRecord>;
  onZoneClick: (zone: string) => void;
  activeZone: string | null;
}) {
  return (
    <svg
      viewBox="0 0 500 470"
      className="w-full h-full select-none"
      preserveAspectRatio="xMidYMid meet"
      style={{ touchAction: "manipulation" }}
    >
      <rect x="0" y="0" width="500" height="435" fill="#000000" />

      <defs>
        <clipPath id="fsLogoClip">
          <rect x="0" y="435" width="500" height="35" />
        </clipPath>
      </defs>
      <image href={playr1Logo} x="175" y="378" width="150" height="150"
        clipPath="url(#fsLogoClip)" preserveAspectRatio="xMidYMid meet" />

      {/* Base tints for all zones */}
      {Object.entries(COURT_ZONES).map(([name, zone]) => (
        <polygon
          key={`base-${name}`}
          points={toSvgPoints(zone.points)}
          fill="#141414"
          opacity={0.85}
          stroke={zone.noStroke ? "none" : "white"}
          strokeWidth={zone.noStroke ? "0" : "0.8"}
          strokeOpacity={zone.noStroke ? "0" : "0.22"}
        />
      ))}

      {/* Coloured fills for zones with shots */}
      {Object.entries(COURT_ZONES).map(([name, zone]) => {
        const data = shots[name];
        const total = data?.attempted ?? 0;
        if (total === 0) return null;
        const pct = Math.round((data.made / total) * 100);
        const color = zoneColor(pct);
        return (
          <polygon
            key={`fill-${name}`}
            points={toSvgPoints(zone.points)}
            fill={color}
            opacity={0.88}
            stroke={zone.noStroke ? "none" : "white"}
            strokeWidth={zone.noStroke ? "0" : "1"}
            strokeOpacity={zone.noStroke ? "0" : "0.5"}
          />
        );
      })}

      {/* Court lines on top */}
      <rect x="5" y="5" width="490" height="460" fill="none" stroke="white" strokeWidth="2.5" />
      <line x1="5" y1="5" x2="495" y2="5" stroke="white" strokeWidth="2" />
      <line x1="5" y1="435" x2="495" y2="435" stroke="white" strokeWidth="2" />
      <path d="M 30 435 L 30 285 Q 30 100, 250 70 Q 470 100, 470 285 L 470 435" fill="none" stroke="white" strokeWidth="2" />
      <rect x="170" y="245" width="160" height="190" fill="none" stroke="white" strokeWidth="2" />
      <rect x="151" y="311" width="19" height="8" fill="white" />
      <rect x="330" y="311" width="19" height="8" fill="white" />
      <rect x="151" y="343" width="19" height="8" fill="white" />
      <rect x="330" y="343" width="19" height="8" fill="white" />
      <rect x="151" y="373" width="19" height="8" fill="white" />
      <rect x="330" y="373" width="19" height="8" fill="white" />
      <line x1="170" y1="320" x2="151" y2="320" stroke="white" strokeWidth="1.5" />
      <line x1="330" y1="320" x2="349" y2="320" stroke="white" strokeWidth="1.5" />
      <line x1="170" y1="350" x2="151" y2="350" stroke="white" strokeWidth="1.5" />
      <line x1="330" y1="350" x2="349" y2="350" stroke="white" strokeWidth="1.5" />
      <line x1="170" y1="380" x2="151" y2="380" stroke="white" strokeWidth="1.5" />
      <line x1="330" y1="380" x2="349" y2="380" stroke="white" strokeWidth="1.5" />
      <path d="M 170 245 A 80 80 0 0 1 330 245" fill="none" stroke="white" strokeWidth="2" />
      <path d="M 330 245 A 80 80 0 0 1 170 245" fill="none" stroke="white" strokeWidth="1.5" strokeDasharray="8,6" />
      <path d="M 210 435 A 40 40 0 0 1 290 435" fill="none" stroke="white" strokeWidth="1.5" />
      <rect x="215" y="418" width="70" height="5" fill="white" />
      <circle cx="250" cy="405" r="10" fill="none" stroke="#E55039" strokeWidth="2.5" />

      {/* Active zone highlight (on top of lines) */}
      {activeZone && COURT_ZONES[activeZone] && (
        <polygon
          points={toSvgPoints(COURT_ZONES[activeZone].points)}
          fill="none"
          stroke="#F97316"
          strokeWidth="3"
          opacity={0.9}
        />
      )}

      {/* Clickable zones + stats text */}
      {Object.entries(COURT_ZONES).map(([name, zone]) => {
        const data = shots[name];
        const total = data?.attempted ?? 0;
        const pct = total > 0 ? Math.round((data.made / total) * 100) : 0;
        const cx = zone.center.x;
        const cy = zone.center.y;

        const pts = zone.points;
        const zoneW = Math.max(...pts.map(p => p.x)) - Math.min(...pts.map(p => p.x));
        const zoneH = Math.max(...pts.map(p => p.y)) - Math.min(...pts.map(p => p.y));
        const showPct = total > 0 && zoneW >= 28 && zoneH >= 24;
        const showCount = total > 0 && zoneW >= 45 && zoneH >= 45;

        return (
          <g
            key={`hit-${name}`}
            onClick={() => onZoneClick(name)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onZoneClick(name);
              }
            }}
            role="button"
            tabIndex={0}
            aria-label={`Enter shots for ${zone.label}`}
            style={{ cursor: "pointer" }}
            data-testid={`zone-${name}`}
          >
            <polygon points={toSvgPoints(zone.points)} fill="transparent" />
            {showPct && (
              <text x={cx} y={cy + (showCount ? -6 : 4)}
                textAnchor="middle" dominantBaseline="middle"
                fill="white" fontSize={zoneW < 60 ? "9" : "12"} fontWeight="700"
                stroke="rgba(0,0,0,0.6)" strokeWidth="3" paintOrder="stroke"
              >{pct}%</text>
            )}
            {showCount && (
              <text x={cx} y={cy + 9}
                textAnchor="middle" dominantBaseline="middle"
                fill="rgba(255,255,255,0.85)" fontSize="8" fontWeight="500"
                stroke="rgba(0,0,0,0.6)" strokeWidth="2" paintOrder="stroke"
              >{data.made}/{total}</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

// ── Free Shoot Mode ───────────────────────────────────────────────────────────

type FreeShotModeProps = {
  onClose: () => void;
  drillId?: string;
  drillTitle?: string;
  drills?: Array<{ id: string; title: string }>;
  drillsLoading?: boolean;
  initialShots?: Record<string, ShotRecord>;
  onSaveOverride?: (shots: Record<string, ShotRecord>, elapsedMs: number) => void;
  headerLabel?: string;
};

export function FreeShotMode({
  onClose,
  drillId,
  drillTitle,
  drills = [],
  drillsLoading = false,
  initialShots,
  onSaveOverride,
  headerLabel,
}: FreeShotModeProps) {
  const [shots, setShots] = useState<Record<string, ShotRecord>>(initialShots || {});
  const [activeZone, setActiveZone] = useState<string | null>(null);
  const [draftMade, setDraftMade] = useState("0");
  const [draftAttempted, setDraftAttempted] = useState("0");
  const [startTime] = useState(Date.now());
  const [elapsed, setElapsed] = useState(0);
  const [history, setHistory] = useState<Array<{ zone: string; made: number; attempted: number }>>([]);
  const [step, setStep] = useState<"court" | "review">("court");
  const [selectedDrillId, setSelectedDrillId] = useState(drillId ?? "");
  const [durationInput, setDurationInput] = useState("1");
  const courtStageRef = useRef<HTMLDivElement>(null);
  const [courtSize, setCourtSize] = useState({ width: 0, height: 0 });
  const { toast } = useToast();

  useLayoutEffect(() => {
    const stage = courtStageRef.current;
    if (!stage) return;

    const setSizeToFit = (availableWidth: number, availableHeight: number) => {
      const nextSize = fitFreeShootCourt(availableWidth, availableHeight);
      if (nextSize.width <= 0 || nextSize.height <= 0) return;
      setCourtSize((current) =>
        Math.abs(current.width - nextSize.width) < 0.5 && Math.abs(current.height - nextSize.height) < 0.5
          ? current
          : nextSize,
      );
    };

    const measure = () => {
      const bounds = stage.getBoundingClientRect();
      const styles = window.getComputedStyle(stage);
      const horizontalPadding = parseFloat(styles.paddingLeft) + parseFloat(styles.paddingRight);
      const verticalPadding = parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom);
      setSizeToFit(bounds.width - horizontalPadding, bounds.height - verticalPadding);
    };

    const observer = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(([entry]) => setSizeToFit(entry.contentRect.width, entry.contentRect.height))
      : null;
    observer?.observe(stage);
    window.addEventListener("resize", measure);
    measure();
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => setElapsed(Date.now() - startTime), 1000);
    return () => clearInterval(interval);
  }, [startTime]);

  const formatTime = (ms: number) => {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
  };

  const selectZone = (zone: string) => {
    setActiveZone(zone);
    setDraftMade("0");
    setDraftAttempted("0");
  };

  const addZoneTotals = () => {
    if (!activeZone) return;
    const zone = activeZone;
    const made = Number(draftMade);
    const attempted = Number(draftAttempted);
    if (!isValidFreeShootShotBatch(made, attempted)) return;

    setShots(prev => ({
      ...prev,
      [zone]: applyFreeShootShotBatch(prev[zone], { made, attempted }),
    }));
    setHistory(prev => [...prev, { zone, made, attempted }]);
    setActiveZone(null);
  };

  const undo = () => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setHistory(prev => prev.slice(0, -1));
    setShots(prev => {
      const z = prev[last.zone];
      if (!z) return prev;
      const previous = undoFreeShootShotBatch(z, last);
      if (!previous) {
        const next = { ...prev };
        delete next[last.zone];
        return next;
      }
      return { ...prev, [last.zone]: previous };
    });
  };

  const { made: totalMade, attempted: totalAttempted, percentage: totalPct } = summarizeFreeShootShots(shots);
  const pctColor = totalPct >= 50 ? "text-green-400" : totalPct >= 40 ? "text-orange-300" : "text-red-400";
  const durationMinutes = Number(durationInput);
  const canSaveSession = Boolean(selectedDrillId) && isValidFreeShootDuration(durationMinutes) && totalAttempted > 0;

  const openReview = () => {
    setDurationInput(String(Math.min(300, Math.max(1, Math.round(elapsed / 60000)))));
    setStep("review");
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (onSaveOverride) {
        onSaveOverride(shots, durationMinutes * 60000);
        return;
      }
      const sessionId = `fs-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const entries = buildFreeShootTrainingLogEntries(shots, selectedDrillId, durationMinutes, sessionId);
      const clientDate = new Date().toLocaleDateString("en-CA");
      await apiRequest("POST", "/api/training-logs/bulk", { entries, clientDate });
    },
    onSuccess: () => {
      if (!onSaveOverride) {
        queryClient.invalidateQueries({ queryKey: ["/api/training-logs"] });
        queryClient.invalidateQueries({ queryKey: ["/api/training-logs/recent"] });
        queryClient.invalidateQueries({ queryKey: ["/api/stats/overview"] });
        queryClient.invalidateQueries({ queryKey: ["/api/stats/weekly"] });
        queryClient.invalidateQueries({ queryKey: ["/api/stats/dashboard-training"] });
        queryClient.invalidateQueries({ queryKey: ["/api/stats/by-category"] });
        queryClient.invalidateQueries({ queryKey: ["/api/stats/shot-heatmap-baselines"] });
        queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
        toast({ title: "Session saved!", description: `${totalMade}/${totalAttempted} shots · ${durationMinutes} min` });
        onClose();
      }
    },
    onError: () => {
      toast({ title: "Failed to save", variant: "destructive" });
    },
  });

  const activeZoneDef = activeZone ? COURT_ZONES[activeZone] : null;
  const currentZoneShots = activeZone ? shots[activeZone] : null;
  const currentZoneTotal = currentZoneShots?.attempted ?? 0;
  const parsedDraftMade = Number(draftMade);
  const parsedDraftAttempted = Number(draftAttempted);
  const canAddZoneTotals = isValidFreeShootShotBatch(parsedDraftMade, parsedDraftAttempted);

  return createPortal((
    <div
      className="fixed left-0 right-0 top-0 z-[100] flex w-screen flex-col overflow-hidden bg-[#050505]"
      style={{
        height: "var(--playr1-viewport-height, 100dvh)",
        maxHeight: "var(--playr1-viewport-height, 100dvh)",
        boxSizing: "border-box",
        paddingTop: "env(safe-area-inset-top, 0px)",
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
      }}
    >
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-white/[0.025] px-3 py-2.5 backdrop-blur-xl sm:px-4 sm:py-3">
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 shrink-0 rounded-full border border-white/10 bg-white/[0.025] text-white/65 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
          onClick={onClose} data-testid="button-close-free-shoot">
          <X className="h-4 w-4" />
        </Button>
        <div className="min-w-0 flex-1 text-center">
          <p className="truncate text-[10px] font-semibold uppercase tracking-[0.2em] text-white/55">
            {step === "court" ? (headerLabel || drillTitle || "Free Shoot") : "Session review"}
          </p>
          <div className="mt-0.5 flex items-center justify-center gap-1.5 text-xs font-semibold text-white/75 sm:text-sm">
            <span className="text-white">{totalMade} makes</span>
            <span className="text-white/35">·</span>
            <span>{totalAttempted} attempts</span>
            {totalAttempted > 0 && <span className={`font-bold ${pctColor}`}>· {totalPct}%</span>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 text-white/55">
          <Timer className="h-3.5 w-3.5" />
          <span className="text-xs font-mono tabular-nums sm:text-sm">{formatTime(elapsed)}</span>
        </div>
      </header>

      {step === "court" ? (
        <>
          <div ref={courtStageRef} className="flex min-h-0 flex-1 items-center justify-center px-3 py-2">
            {courtSize.width > 0 && courtSize.height > 0 && (
              <div
                className="box-border shrink-0 overflow-hidden rounded-xl border border-white/10 bg-white/[0.02] shadow-[0_16px_50px_rgba(0,0,0,0.25)]"
                style={{ width: courtSize.width, height: courtSize.height }}
              >
                <InteractiveCourtSVG shots={shots} onZoneClick={selectZone} activeZone={activeZone} />
              </div>
            )}
          </div>

          {activeZone && activeZoneDef ? (
            <form
              className="max-h-[42%] shrink-0 overflow-y-auto overscroll-contain border-t border-white/10 bg-white/[0.035] px-4 pb-3 pt-3 backdrop-blur-xl"
              onSubmit={(event) => {
                event.preventDefault();
                addZoneTotals();
              }}
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="min-w-0">
                  <span className="font-heading text-base font-bold uppercase tracking-wide text-white">{activeZoneDef.label}</span>
                  {currentZoneTotal > 0 && currentZoneShots && (
                    <span className="ml-2 text-xs text-white/55">
                      {currentZoneShots.made}/{currentZoneTotal} logged
                    </span>
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-full text-white/55 hover:bg-white/[0.07] hover:text-white"
                  onClick={() => setActiveZone(null)}
                  aria-label="Close court zone entry"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="min-w-0 text-xs font-semibold uppercase tracking-[0.12em] text-white/70">
                  Makes
                  <input
                    type="number"
                    min="0"
                    step="1"
                    inputMode="numeric"
                    value={draftMade}
                    onChange={(event) => setDraftMade(event.target.value)}
                    className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-black/45 px-3 text-lg font-bold text-white outline-none focus-visible:border-orange-400/60 focus-visible:ring-2 focus-visible:ring-orange-400/30"
                    aria-label="Makes"
                    data-testid="input-zone-makes"
                  />
                </label>
                <label className="min-w-0 text-xs font-semibold uppercase tracking-[0.12em] text-white/70">
                  Shot attempts
                  <input
                    type="number"
                    min="1"
                    step="1"
                    inputMode="numeric"
                    value={draftAttempted}
                    onChange={(event) => setDraftAttempted(event.target.value)}
                    className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-black/45 px-3 text-lg font-bold text-white outline-none focus-visible:border-orange-400/60 focus-visible:ring-2 focus-visible:ring-orange-400/30"
                    aria-label="Shot attempts"
                    data-testid="input-zone-attempts"
                  />
                </label>
              </div>
              {parsedDraftAttempted < parsedDraftMade && (
                <p className="mt-2 text-xs text-orange-200" role="status">
                  Shot attempts must be at least the number of makes.
                </p>
              )}
              <div className="mt-3 flex gap-3">
                {history.length > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 shrink-0 border-white/15 bg-white/[0.02] text-white/65 hover:bg-white/[0.07] hover:text-white"
                    onClick={undo}
                    data-testid="button-undo-shot"
                  >Undo</Button>
                )}
                <Button
                  type="submit"
                  disabled={!canAddZoneTotals}
                  className="h-11 flex-1 rounded-xl bg-orange-500 text-base font-bold text-zinc-950 hover:bg-orange-400 disabled:opacity-50"
                  data-testid="button-add-zone-totals"
                >Add zone results</Button>
              </div>
            </form>
          ) : (
            <footer className="shrink-0 border-t border-white/10 bg-white/[0.025] px-4 pb-3 pt-3 backdrop-blur-xl">
              <p className="mb-3 text-center text-xs text-white/50">
                {totalAttempted === 0
                  ? "Tap a court zone to log makes and shot attempts."
                  : `${Object.keys(shots).length} zones logged · tap a zone to add more results.`}
              </p>
              {totalAttempted > 0 && (
                <div className="flex gap-3">
                  {history.length > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      className="h-12 shrink-0 rounded-xl border-white/15 bg-white/[0.02] text-white/65 hover:bg-white/[0.07] hover:text-white"
                      onClick={undo}
                      data-testid="button-undo-shot"
                    >Undo</Button>
                  )}
                  <Button
                    className="h-12 flex-1 rounded-xl bg-orange-500 text-base font-bold text-zinc-950 hover:bg-orange-400"
                    onClick={openReview}
                    data-testid="button-save-free-shoot"
                  >Review session · {totalMade}/{totalAttempted}</Button>
                </div>
              )}
            </footer>
          )}
        </>
      ) : (
        <>
          <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-6" data-testid="free-shoot-session-review">
            <div className="mx-auto max-w-xl space-y-4">
              <section className="rounded-xl border border-white/10 bg-white/[0.035] p-4 backdrop-blur-xl">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">Session totals</p>
                <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg border border-white/10 bg-black/25 px-2 py-3">
                    <p className="text-xl font-bold text-white">{totalMade}</p>
                    <p className="text-[10px] uppercase tracking-wider text-white/45">Makes</p>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-black/25 px-2 py-3">
                    <p className="text-xl font-bold text-white">{totalAttempted}</p>
                    <p className="text-[10px] uppercase tracking-wider text-white/45">Attempts</p>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-black/25 px-2 py-3">
                    <p className={`text-xl font-bold ${pctColor}`}>{totalPct}%</p>
                    <p className="text-[10px] uppercase tracking-wider text-white/45">FG</p>
                  </div>
                </div>
                <div className="mt-3 max-h-40 space-y-1 overflow-y-auto border-t border-white/10 pt-3">
                  {Object.entries(shots).map(([zone, values]) => (
                    <div key={zone} className="flex items-center justify-between gap-3 py-1 text-xs">
                      <span className="text-white/65">{COURT_ZONES[zone]?.label ?? zone}</span>
                      <span className="font-semibold tabular-nums text-white">
                        {values.made}/{values.attempted} · {Math.round((values.made / values.attempted) * 100)}%
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-4 rounded-xl border border-white/10 bg-white/[0.025] p-4 backdrop-blur-xl">
                <div>
                  <label htmlFor="free-shoot-drill" className="mb-2 block text-xs font-semibold uppercase tracking-[0.15em] text-white/65">
                    What drill was this session on?
                  </label>
                  <div className="relative">
                    <select
                      id="free-shoot-drill"
                      value={selectedDrillId}
                      onChange={(event) => setSelectedDrillId(event.target.value)}
                      disabled={drillsLoading}
                      className="h-12 w-full appearance-none rounded-lg border border-white/10 bg-black/45 px-3 pr-10 text-sm text-white outline-none focus-visible:border-orange-400/60 focus-visible:ring-2 focus-visible:ring-orange-400/30 disabled:opacity-60"
                      data-testid="select-free-shoot-drill"
                    >
                      <option value="" className="bg-zinc-950 text-white">Choose a drill</option>
                      {drills.map((drill) => (
                        <option key={drill.id} value={drill.id} className="bg-zinc-950 text-white">{drill.title}</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
                  </div>
                  {drillsLoading ? (
                    <p className="mt-1.5 text-xs text-white/45">Loading drills…</p>
                  ) : drills.length === 0 ? (
                    <p className="mt-1.5 text-xs text-orange-200">No drills are available right now.</p>
                  ) : null}
                </div>
                <div>
                  <label htmlFor="free-shoot-duration" className="mb-2 block text-xs font-semibold uppercase tracking-[0.15em] text-white/65">
                    Workout duration (minutes)
                  </label>
                  <input
                    id="free-shoot-duration"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="300"
                    step="1"
                    value={durationInput}
                    onChange={(event) => setDurationInput(event.target.value)}
                    className="h-12 w-full rounded-lg border border-white/10 bg-black/45 px-3 text-lg font-semibold tabular-nums text-white outline-none focus-visible:border-orange-400/60 focus-visible:ring-2 focus-visible:ring-orange-400/30"
                    aria-describedby="free-shoot-duration-help"
                    data-testid="input-free-shoot-duration"
                  />
                  <p id="free-shoot-duration-help" className="mt-1.5 text-xs text-white/45">Enter 1 to 300 minutes. The timer estimate is editable.</p>
                  {durationInput !== "" && !isValidFreeShootDuration(durationMinutes) && (
                    <p className="mt-1 text-xs text-orange-200" role="status">Enter a whole number from 1 to 300.</p>
                  )}
                </div>
              </section>
            </div>
          </main>
          <footer className="flex shrink-0 gap-3 border-t border-white/10 bg-white/[0.025] px-4 pb-3 pt-3 backdrop-blur-xl sm:justify-end sm:px-6">
            <Button
              type="button"
              variant="outline"
              className="h-12 flex-1 rounded-xl border-white/15 bg-white/[0.02] text-white/70 hover:bg-white/[0.07] hover:text-white sm:flex-none"
              onClick={() => setStep("court")}
              data-testid="button-back-to-free-shoot-court"
            >
              <ChevronLeft className="mr-1.5 h-4 w-4" />
              Back to court
            </Button>
            <Button
              type="button"
              className="h-12 flex-1 rounded-xl bg-orange-500 font-bold text-zinc-950 hover:bg-orange-400 disabled:opacity-50 sm:flex-none"
              onClick={() => saveMutation.mutate()}
              disabled={!canSaveSession || saveMutation.isPending}
              data-testid="button-save-free-shoot"
            >
              <Check className="mr-1.5 h-4 w-4" />
              {saveMutation.isPending ? "Saving…" : "Save session"}
            </Button>
          </footer>
        </>
      )}
    </div>
  ), document.body);
}

// ── Live Shot Counter ─────────────────────────────────────────────────────────
type LiveShotCounterProps = {
  location: string;
  locationLabel?: string;
  initialMade?: number;
  initialAttempted?: number;
  onDone: (made: number, attempted: number) => void;
  onClose: () => void;
};

export function LiveShotCounter({
  location,
  locationLabel,
  initialMade = 0,
  initialAttempted = 0,
  onDone,
  onClose,
}: LiveShotCounterProps) {
  const [made, setMade] = useState(initialMade);
  const [attempted, setAttempted] = useState(initialAttempted);
  const [history, setHistory] = useState<boolean[]>([]);

  const addShot = (isMade: boolean) => {
    if (isMade) setMade(m => m + 1);
    setAttempted(a => a + 1);
    setHistory(prev => [...prev, isMade]);
  };

  const undo = () => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setHistory(prev => prev.slice(0, -1));
    if (last) setMade(m => Math.max(0, m - 1));
    setAttempted(a => Math.max(0, a - 1));
  };

  const missed = attempted - made;
  const pct = attempted > 0 ? Math.round((made / attempted) * 100) : 0;
  const pctColor = pct >= 50 ? "text-green-400" : pct >= 40 ? "text-orange-400" : "text-red-400";
  const label = locationLabel || COURT_ZONES[location]?.label
    || location.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-between p-6">
      <div className="w-full flex items-center justify-between">
        <div className="w-8" />
        <div className="text-center">
          <div className="text-[10px] text-zinc-500 uppercase tracking-widest">Recording</div>
          <div className="text-xl font-bold text-white">{label}</div>
        </div>
        <Button variant="ghost" size="icon" className="text-zinc-400 hover:text-white"
          onClick={onClose} data-testid="button-close-live-counter">
          <X className="w-5 h-5" />
        </Button>
      </div>
      <div className="flex flex-col items-center gap-2">
        <div className="flex items-end gap-6">
          <div className="text-center">
            <div className="text-7xl font-black text-green-400 leading-none">{made}</div>
            <div className="text-xs text-zinc-500 mt-2 uppercase tracking-wider">Made</div>
          </div>
          <div className="text-5xl font-black text-zinc-600 pb-3">/</div>
          <div className="text-center">
            <div className="text-7xl font-black text-white leading-none">{attempted}</div>
            <div className="text-xs text-zinc-500 mt-2 uppercase tracking-wider">Attempted</div>
          </div>
        </div>
        {attempted > 0 && <div className={`text-3xl font-black mt-2 ${pctColor}`}>{pct}%</div>}
        {attempted > 0 && (
          <div className="flex gap-6 text-sm text-zinc-500 mt-1">
            <span>{made} made</span><span>{missed} missed</span>
          </div>
        )}
      </div>
      <div className="w-full max-w-xs space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Button className="h-20 text-2xl font-black bg-green-600 hover:bg-green-500 active:scale-95 transition-transform text-white rounded-xl"
            onClick={() => addShot(true)} data-testid="button-live-made">✓ MADE</Button>
          <Button className="h-20 text-2xl font-black bg-red-800 hover:bg-red-700 active:scale-95 transition-transform text-white rounded-xl"
            onClick={() => addShot(false)} data-testid="button-live-miss">✗ MISS</Button>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="border-zinc-700 text-zinc-400 hover:text-white h-12 shrink-0"
            onClick={undo} disabled={history.length === 0} data-testid="button-live-undo">Undo</Button>
          <Button className="flex-1 bg-orange-500 hover:bg-orange-600 text-white h-12 font-bold rounded-xl"
            onClick={() => onDone(made, attempted)} data-testid="button-live-done">
            {attempted === 0 ? "Cancel" : `Done · ${made}/${attempted}`}
          </Button>
        </div>
      </div>
    </div>
  );
}

export { type ShotRecord as ShotRecordType };
