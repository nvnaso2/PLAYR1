import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { X, Timer, ChevronLeft, Check, CalendarDays } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { fitFreeShootCourt } from "@/lib/free-shoot-layout";
import { getShotHeatColor, getShotHeatmapZoneOpacity } from "@/components/shooting-heatmap";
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

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function localTimeKey(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function parseLocalDateKey(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day, 12);
  return localDateKey(date) === value ? date : undefined;
}

function isValidFreeShootDate(date: string, today = localDateKey(new Date())): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today) return false;
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10) === date;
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
  const maxTotal = Math.max(1, ...Object.values(shots).map((zone) => zone.attempted));
  return (
    <svg
      viewBox="0 0 500 470"
      className="w-full h-full select-none"
      preserveAspectRatio="xMidYMid meet"
      style={{ touchAction: "manipulation" }}
    >
      <defs>
        <clipPath id="fsLogoClip">
          <rect x="0" y="435" width="500" height="35" />
        </clipPath>
        <linearGradient id="free-shoot-dashboard-glass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#242424" />
          <stop offset="38%" stopColor="#101010" />
          <stop offset="100%" stopColor="#030303" />
        </linearGradient>
        <linearGradient id="free-shoot-dashboard-sheen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="white" stopOpacity="0.34" />
          <stop offset="18%" stopColor="white" stopOpacity="0.14" />
          <stop offset="46%" stopColor="white" stopOpacity="0.025" />
          <stop offset="86%" stopColor="white" stopOpacity="0" />
          <stop offset="100%" stopColor="white" stopOpacity="0.08" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="500" height="470" fill="url(#free-shoot-dashboard-glass)" />
      <image href={playr1Logo} x="175" y="378" width="150" height="150"
        clipPath="url(#fsLogoClip)" preserveAspectRatio="xMidYMid meet" />

      {/* Dashboard glass base */}
      {Object.entries(COURT_ZONES).map(([name, zone]) => (
        <polygon
          key={`base-${name}`}
          points={toSvgPoints(zone.points)}
          fill="url(#free-shoot-dashboard-glass)"
          opacity="1"
          stroke="none"
        />
      ))}

      {/* Same heat colors, volume opacity, and glass sheen as the dashboard chart */}
      {Object.entries(COURT_ZONES).map(([name, zone]) => {
        const data = shots[name];
        const total = data?.attempted ?? 0;
        if (total === 0) return null;
        const pct = Math.round((data.made / total) * 100);
        const color = getShotHeatColor(pct);
        return (
          <g key={`fill-${name}`}>
            <polygon
              points={toSvgPoints(zone.points)}
              fill={color}
              opacity={getShotHeatmapZoneOpacity(total, maxTotal) * 0.9}
              stroke="none"
            />
            <polygon
              points={toSvgPoints(zone.points)}
              fill="url(#free-shoot-dashboard-sheen)"
              opacity="0.56"
              pointerEvents="none"
            />
          </g>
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
  initialShots?: Record<string, ShotRecord>;
  initialSessionDate?: string;
  initialDurationInput?: string;
  initialElapsedMs?: number;
  onSaveAndExit: (draft: {
    shots: Record<string, ShotRecord>;
    sessionDate: string;
    durationInput: string;
    elapsedMs: number;
  }) => boolean;
  headerLabel?: string;
};

export function FreeShotMode({
  onClose,
  initialShots,
  initialSessionDate,
  initialDurationInput,
  initialElapsedMs = 0,
  onSaveAndExit,
  headerLabel,
}: FreeShotModeProps) {
  const [shots, setShots] = useState<Record<string, ShotRecord>>(initialShots || {});
  const [activeZone, setActiveZone] = useState<string | null>(null);
  const [draftMade, setDraftMade] = useState("0");
  const [draftAttempted, setDraftAttempted] = useState("0");
  const [startTime] = useState(() => Date.now() - initialElapsedMs);
  const [elapsed, setElapsed] = useState(initialElapsedMs);
  const [history, setHistory] = useState<Array<{ zone: string; made: number; attempted: number }>>([]);
  const [step, setStep] = useState<"court" | "review">("court");
  const [durationInput, setDurationInput] = useState(initialDurationInput ?? "1");
  const [durationWasEdited, setDurationWasEdited] = useState(Boolean(initialDurationInput));
  const [sessionDate, setSessionDate] = useState(initialSessionDate ?? localDateKey(new Date()));
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [exitDialogOpen, setExitDialogOpen] = useState(false);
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
    const update = () => {
      const nextElapsed = Date.now() - startTime;
      setElapsed(nextElapsed);
      if (!durationWasEdited) {
        setDurationInput(String(Math.min(300, Math.max(1, Math.round(nextElapsed / 60000)))));
      }
    };
    const interval = setInterval(update, 1000);
    update();
    return () => clearInterval(interval);
  }, [durationWasEdited, startTime]);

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
  const canSaveSession =
    isValidFreeShootDuration(durationMinutes)
    && isValidFreeShootDate(sessionDate)
    && totalAttempted > 0;

  const openReview = () => {
    setStep("review");
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const sessionId = `fs-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const entries = buildFreeShootTrainingLogEntries(shots, durationMinutes, sessionId);
      const now = new Date();
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      await apiRequest("POST", "/api/training-logs/bulk", {
        entries,
        sessionDate,
        sessionTime: localTimeKey(now),
        timeZone,
      });
    },
    onSuccess: () => {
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
    },
    onError: (error) => {
      toast({
        title: "Failed to save",
        description: error instanceof Error ? error.message : "Try again.",
        variant: "destructive",
      });
    },
  });

  const activeZoneDef = activeZone ? COURT_ZONES[activeZone] : null;
  const currentZoneShots = activeZone ? shots[activeZone] : null;
  const currentZoneTotal = currentZoneShots?.attempted ?? 0;
  const parsedDraftMade = Number(draftMade);
  const parsedDraftAttempted = Number(draftAttempted);
  const canAddZoneTotals = isValidFreeShootShotBatch(parsedDraftMade, parsedDraftAttempted);
  const bestZone = Object.entries(shots)
    .filter(([, values]) => values.attempted > 0)
    .sort((a, b) => (b[1].made / b[1].attempted) - (a[1].made / a[1].attempted))[0];

  const saveAndExit = () => {
    const saved = onSaveAndExit({
      shots,
      sessionDate,
      durationInput,
      elapsedMs: elapsed,
    });
    if (saved) setExitDialogOpen(false);
  };

  const deleteWorkout = () => {
    setExitDialogOpen(false);
    onClose();
  };

  return createPortal((
    <>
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
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-white/[0.025] px-3 py-2.5 sm:px-4 sm:py-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0 rounded-full border border-white/10 bg-white/[0.025] text-white/65 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
            onClick={() => setExitDialogOpen(true)}
            data-testid="button-close-free-shoot"
          >
            <X className="h-4 w-4" />
          </Button>
          <div className="min-w-0 flex-1 text-center">
            <p className="truncate text-[10px] font-semibold uppercase tracking-[0.2em] text-white/65">
              {step === "court" ? (headerLabel || "Free Shoot") : "Session review"}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 text-white/65">
            <Timer className="h-3.5 w-3.5" />
            <span className="text-xs font-mono tabular-nums sm:text-sm">{formatTime(elapsed)}</span>
          </div>
        </header>

        {step === "court" ? (
          <>
            <section
              className="grid shrink-0 grid-cols-3 border-b border-white/10 bg-gradient-to-b from-white/[0.1] via-white/[0.035] to-transparent py-2.5 text-center"
              data-testid="free-shoot-session-snapshot"
            >
              <div className="border-r border-white/10">
                <p className="text-lg font-bold leading-none text-white">{totalMade}</p>
                <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/50">Makes</p>
              </div>
              <div className="border-r border-white/10">
                <p className="text-lg font-bold leading-none text-white">{totalAttempted}</p>
                <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/50">Attempts</p>
              </div>
              <div>
                <p className={`text-lg font-bold leading-none ${pctColor}`}>{totalAttempted > 0 ? `${totalPct}%` : "—"}</p>
                <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/50">FG%</p>
              </div>
            </section>

            <section className="grid shrink-0 grid-cols-2 gap-4 border-b border-white/10 bg-white/[0.02] px-4 py-2.5 sm:px-6">
              <div className="min-w-0">
                <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.18em] text-white/45">Session date</span>
                <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="flex h-9 w-full min-w-0 items-center justify-between gap-2 border-b border-white/20 bg-transparent px-0 text-left text-sm font-medium text-white outline-none transition hover:border-orange-400 focus-visible:border-orange-400"
                      aria-label="Choose session date"
                      data-testid="input-free-shoot-date"
                    >
                      <span className="truncate">
                        {parseLocalDateKey(sessionDate)?.toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        }) ?? "Choose date"}
                      </span>
                      <CalendarDays className="h-4 w-4 shrink-0 text-white/55" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="start"
                    side="bottom"
                    sideOffset={8}
                    className="z-[120] w-[min(20rem,calc(100vw-24px))] border border-white/10 bg-[#0c0c0c] p-3 text-zinc-100 shadow-[0_16px_50px_rgba(0,0,0,0.7)]"
                    data-testid="popover-free-shoot-calendar"
                  >
                    <p className="mb-1 px-1 text-[10px] font-bold uppercase tracking-[0.18em] text-orange-300">
                      Select session date
                    </p>
                    <Calendar
                      mode="single"
                      selected={parseLocalDateKey(sessionDate)}
                      onSelect={(date) => {
                        if (!date) return;
                        setSessionDate(localDateKey(date));
                        setCalendarOpen(false);
                      }}
                      disabled={{ after: new Date(new Date().setHours(23, 59, 59, 999)) }}
                      initialFocus
                      className="mx-auto"
                      classNames={{
                        caption_label: "text-sm font-semibold text-white",
                        head_cell: "text-zinc-500 rounded-md w-9 font-medium text-[0.7rem]",
                        day: "h-9 w-9 rounded-full p-0 font-normal text-zinc-300 hover:bg-orange-500/15 hover:text-white",
                        day_selected: "bg-orange-500 text-black hover:bg-orange-400 hover:text-black focus:bg-orange-500 focus:text-black",
                        day_today: "border border-orange-400/60 text-orange-300",
                        day_disabled: "text-zinc-700 opacity-40",
                        nav_button: "h-8 w-8 border border-white/10 bg-white/[0.03] p-0 text-zinc-300 hover:bg-white/10 hover:opacity-100",
                      }}
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <label className="min-w-0">
                <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.18em] text-white/45">Duration · minutes</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="300"
                  step="1"
                  value={durationInput}
                  onChange={(event) => {
                    setDurationInput(event.target.value);
                    setDurationWasEdited(true);
                  }}
                  className="h-9 w-full min-w-0 border-b border-white/20 bg-transparent px-0 text-sm font-semibold tabular-nums text-white outline-none focus-visible:border-orange-400"
                  aria-label="Workout duration in minutes"
                  data-testid="input-free-shoot-duration"
                />
              </label>
            </section>

            <div
              ref={courtStageRef}
              className="relative flex min-h-0 flex-1 items-center justify-center px-3 py-2"
            >
              <p className="pointer-events-none absolute left-0 right-0 top-3 text-center text-[9px] font-semibold uppercase tracking-[0.2em] text-white/35">
                Tap a court zone to log shots
              </p>
              {courtSize.width > 0 && courtSize.height > 0 && (
                <div
                  className="box-border shrink-0 overflow-hidden rounded-xl border border-white/10 shadow-[0_16px_50px_rgba(0,0,0,0.25)]"
                  style={{ width: courtSize.width, height: courtSize.height }}
                >
                  <InteractiveCourtSVG shots={shots} onZoneClick={selectZone} activeZone={activeZone} />
                </div>
              )}
              <p className="pointer-events-none absolute bottom-3 left-0 right-0 text-center text-[10px] text-white/45">
                {bestZone
                  ? `Top zone · ${COURT_ZONES[bestZone[0]]?.label ?? bestZone[0]} · ${Math.round((bestZone[1].made / bestZone[1].attempted) * 100)}%`
                  : "Your zone results will appear here"}
              </p>
            </div>

            {activeZone && activeZoneDef ? (
              <form
                className="max-h-[42%] shrink-0 overflow-y-auto overscroll-contain border-t border-white/10 bg-white/[0.035] px-4 pb-3 pt-3"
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
                      onChange={(event) => {
                        const nextMade = event.target.value;
                        setDraftMade(nextMade);
                        const nextMadeCount = Number(nextMade);
                        if (Number.isSafeInteger(nextMadeCount) && nextMadeCount > Number(draftAttempted)) {
                          setDraftAttempted(nextMade);
                        }
                      }}
                      className="mt-1.5 h-11 w-full rounded-lg border border-emerald-500/60 bg-black/45 px-3 text-lg font-bold text-white outline-none focus-visible:border-emerald-300 focus-visible:ring-2 focus-visible:ring-emerald-400/25"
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
                      onBlur={() => {
                        const nextAttempted = Number(draftAttempted);
                        if (Number.isSafeInteger(nextAttempted) && nextAttempted < parsedDraftMade) {
                          setDraftAttempted(String(parsedDraftMade));
                        }
                      }}
                      className="mt-1.5 h-11 w-full rounded-lg border border-red-500/55 bg-black/45 px-3 text-lg font-bold text-white outline-none focus-visible:border-red-300 focus-visible:ring-2 focus-visible:ring-red-400/25"
                      aria-label="Shot attempts"
                      aria-invalid={parsedDraftAttempted < parsedDraftMade}
                      data-testid="input-zone-attempts"
                    />
                  </label>
                </div>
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
                    className="h-11 flex-1 rounded-xl bg-gradient-to-r from-[#ff7a1a] via-[#ff5b1f] to-[#ed4718] text-base font-extrabold text-black shadow-[0_3px_0_#9e3512] hover:brightness-110 disabled:opacity-50"
                    data-testid="button-add-zone-totals"
                  >Add zone results</Button>
                </div>
              </form>
            ) : (
              <footer className="shrink-0 border-t border-white/10 bg-white/[0.025] px-4 pb-3 pt-3">
                <p className="mb-3 text-center text-xs text-white/50">
                  {totalAttempted === 0
                    ? "Tap a zone, then enter makes and shot attempts."
                    : `${Object.keys(shots).length} zones logged · tap a zone to add more.`}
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
                      className="h-12 flex-1 rounded-xl bg-gradient-to-r from-[#ff7a1a] via-[#ff5b1f] to-[#ed4718] text-base font-extrabold text-black shadow-[0_3px_0_#9e3512] hover:brightness-110"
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
              <div className="mx-auto max-w-xl">
                <div className="border-y border-white/10 py-3">
                  <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/50">Session summary</p>
                  <div className="grid grid-cols-3 text-center">
                    <div className="border-r border-white/10">
                      <p className="text-xl font-bold text-white">{totalMade}</p>
                      <p className="text-[9px] uppercase tracking-[0.16em] text-white/45">Makes</p>
                    </div>
                    <div className="border-r border-white/10">
                      <p className="text-xl font-bold text-white">{totalAttempted}</p>
                      <p className="text-[9px] uppercase tracking-[0.16em] text-white/45">Attempts</p>
                    </div>
                    <div>
                      <p className={`text-xl font-bold ${pctColor}`}>{totalPct}%</p>
                      <p className="text-[9px] uppercase tracking-[0.16em] text-white/45">FG%</p>
                    </div>
                  </div>
                  <p className="mt-3 text-center text-xs text-white/55">
                    {sessionDate} · {durationMinutes} min
                  </p>
                </div>
                <div className="mt-4 max-h-[50dvh] overflow-y-auto">
                  {Object.entries(shots).map(([zone, values]) => (
                    <div key={zone} className="flex items-center justify-between gap-3 border-b border-white/[0.08] py-2 text-sm last:border-b-0">
                      <span className="text-white/70">{COURT_ZONES[zone]?.label ?? zone}</span>
                      <span className="font-semibold tabular-nums text-white">
                        {values.made}/{values.attempted} · {Math.round((values.made / values.attempted) * 100)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </main>
            <footer className="flex shrink-0 gap-3 border-t border-white/10 bg-white/[0.025] px-4 pb-3 pt-3 sm:justify-end sm:px-6">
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
                className="h-12 flex-1 rounded-xl bg-gradient-to-r from-[#ff7a1a] via-[#ff5b1f] to-[#ed4718] font-extrabold text-black shadow-[0_3px_0_#9e3512] hover:brightness-110 disabled:opacity-50 sm:flex-none"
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

      <AlertDialog open={exitDialogOpen} onOpenChange={setExitDialogOpen}>
        <AlertDialogContent
          overlayClassName="z-[110]"
          className="z-[120] w-[calc(100vw-2rem)] max-w-md border border-white/10 bg-zinc-950 text-white"
        >
          <AlertDialogHeader>
            <AlertDialogTitle className="font-heading text-xl font-black uppercase">Leave Free Shoot?</AlertDialogTitle>
            <AlertDialogDescription className="text-white/65">
              Save and exit keeps this unfinished workout in the bottom workout dock. It enters Training History after you resume and save the session.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col gap-2 sm:flex-row sm:justify-end sm:space-x-0">
            <AlertDialogCancel className="mt-0 border-white/15 bg-transparent text-white/70 hover:bg-white/[0.06] hover:text-white">
              Cancel
            </AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              onClick={deleteWorkout}
              data-testid="button-delete-free-shoot"
            >
              Delete workout
            </Button>
            <Button
              type="button"
              onClick={saveAndExit}
              className="bg-gradient-to-r from-[#ff7a1a] via-[#ff5b1f] to-[#ed4718] font-extrabold text-black shadow-[0_3px_0_#9e3512] hover:brightness-110"
              data-testid="button-save-exit-free-shoot"
            >
              Save and exit
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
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
