import { useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import ballAsset from "@/assets/drill-diagram/ball-handling-ball.png";
import playerAsset from "@/assets/drill-diagram/ball-handling-player.png";
import sidePlayerAsset from "@/assets/drill-diagram/ball-handling-player-side.png";

export type BallHandlingElementType = "ball" | "tennis-ball" | "arrow" | "tennis-arrow" | "height";

export interface BallHandlingDiagramElement {
  id: string;
  type: BallHandlingElementType;
  x: number;
  y: number;
  startX?: number;
  startY?: number;
  controlX?: number;
  controlY?: number;
  endX?: number;
  endY?: number;
}

export interface BallHandlingDiagramData {
  version: 1;
  mode: "ball-handling";
  playerView?: "side";
  elements: BallHandlingDiagramElement[];
}

export interface BallHandlingDiagramBuilderProps {
  value: BallHandlingDiagramData | null;
  onChange: (value: BallHandlingDiagramData) => void;
  sideView?: boolean;
  tennisBallMode?: boolean;
}

type PointName = "start" | "control" | "end";
type CurvePoints = { startX: number; startY: number; controlX: number; controlY: number; endX: number; endY: number };

const clamp = (n: number) => Math.min(96, Math.max(4, n));
const sy = (n: number) => n * 0.75;
const getCurve = (element: BallHandlingDiagramElement): CurvePoints => ({
  startX: element.startX ?? clamp(element.x - 8),
  startY: element.startY ?? clamp(element.y - 9),
  controlX: element.controlX ?? element.x,
  controlY: element.controlY ?? clamp(element.y + 2),
  endX: element.endX ?? clamp(element.x + 8),
  endY: element.endY ?? clamp(element.y - 7),
});

function makeId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `ball-handling-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function arrowHead(endX: number, endY: number, controlX: number, controlY: number) {
  const angle = Math.atan2(endY - controlY, endX - controlX);
  const size = 2;
  const left = angle + Math.PI * 0.8;
  const right = angle - Math.PI * 0.8;
  return `M ${endX + Math.cos(left) * size} ${endY + Math.sin(left) * size} L ${endX} ${endY} L ${endX + Math.cos(right) * size} ${endY + Math.sin(right) * size}`;
}

function ToolIcon({ type }: { type: BallHandlingElementType }) {
  if (type === "ball") {
    return <img src={ballAsset} alt="" className="h-6 w-6 object-contain" />;
  }
  if (type === "tennis-ball") {
    return <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6"><circle cx="12" cy="12" r="9" fill="#c9ee45" stroke="#2b2b25" strokeWidth="1.2" /><path d="M7 4.8c3.4 2.8 5 6.1 5 7.2s-1.6 4.4-5 7.2M17 4.8c-3.4 2.8-5 6.1-5 7.2s1.6 4.4 5 7.2" fill="none" stroke="#fff" strokeWidth="1.15" /></svg>;
  }
  if (type === "arrow" || type === "tennis-arrow") {
    const color = type === "tennis-arrow" ? "#b8e83f" : "#f47721";
    const path = type === "tennis-arrow" ? "M3 18 Q12 1 21 14" : "M3 17 11 5 19 12";
    const head = type === "tennis-arrow" ? "m18 12 3 2-1 3" : "m16 11 3 1 1-3";
    return <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6"><path d={path} fill="none" stroke={color} strokeWidth="2" strokeDasharray={type === "tennis-arrow" ? "2 2" : "3 2"} strokeLinecap="round" strokeLinejoin="round" /><path d={head} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" /></svg>;
  }
  return <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6"><path d="M12 3v18M8 6h8M8 18h8" fill="none" stroke="#f47721" strokeWidth="1.8" strokeLinecap="round" /></svg>;
}

export function BallHandlingDiagramBuilder({ value, onChange, sideView = false, tennisBallMode = false }: BallHandlingDiagramBuilderProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{
    id: string;
    pointerId: number;
    mode: "move" | "point";
    point?: PointName;
    startX: number;
    startY: number;
    initialX: number;
    initialY: number;
    initial?: CurvePoints;
  } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const diagram: BallHandlingDiagramData = value ?? { version: 1, mode: "ball-handling", elements: [], ...(sideView ? { playerView: "side" } : {}) };
  const selected = diagram.elements.find((item) => item.id === selectedId) ?? null;
  const tools: [BallHandlingElementType, string, string][] = [
    ["ball", "Ball", "Add basketball"],
    ["arrow", "Dribble path", "Add sharp angled dribble arrow"],
    ["height", "Height", "Add height line"],
  ];
  if (tennisBallMode) tools.push(["tennis-ball", "Tennis ball", "Add tennis ball"], ["tennis-arrow", "Tennis path", "Add lime tennis-ball path"]);

  const publish = (elements: BallHandlingDiagramElement[]) => onChange({ version: 1, mode: "ball-handling", elements, ...(sideView ? { playerView: "side" } : {}) });
  const update = (id: string, patch: Partial<BallHandlingDiagramElement>) => {
    publish(diagram.elements.map((item) => item.id === id ? { ...item, ...patch } : item));
  };
  const position = (clientX: number, clientY: number) => {
    const bounds = svgRef.current?.getBoundingClientRect();
    if (!bounds) return { x: 50, y: 50 };
    return { x: clamp(((clientX - bounds.left) / bounds.width) * 100), y: clamp(((clientY - bounds.top) / bounds.height) * 100) };
  };

  const add = (type: BallHandlingElementType) => {
    const element: BallHandlingDiagramElement = type === "ball"
      ? { id: makeId(), type, x: 23, y: 63 }
      : type === "tennis-ball"
        ? { id: makeId(), type, x: 30, y: 23 }
      : type === "arrow"
        ? { id: makeId(), type, x: 50, y: 58, startX: 23, startY: 63, controlX: 43, controlY: 77, endX: 59, endY: 56 }
        : type === "tennis-arrow"
          ? { id: makeId(), type, x: 53, y: 24, startX: 25, startY: 30, controlX: 51, controlY: 1, endX: 77, endY: 32 }
        : { id: makeId(), type, x: 27, y: 69, startX: 27, startY: 53, endX: 27, endY: 85 };
    publish([...diagram.elements, element]);
    setSelectedId(element.id);
  };

  const startDrag = (id: string, mode: "move" | "point", event: PointerEvent<SVGGElement | SVGCircleElement>, point?: PointName) => {
    event.preventDefault();
    event.stopPropagation();
    const item = diagram.elements.find((entry) => entry.id === id);
    const at = position(event.clientX, event.clientY);
    setSelectedId(id);
    dragRef.current = {
      id, pointerId: event.pointerId, mode, point, startX: at.x, startY: at.y,
      initialX: item?.x ?? at.x, initialY: item?.y ?? at.y,
      ...(item?.type === "arrow" || item?.type === "tennis-arrow" ? { initial: getCurve(item) } : {}),
    };
    svgRef.current?.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const at = position(event.clientX, event.clientY);
    const item = diagram.elements.find((entry) => entry.id === drag.id);
    if (!item) return;
    if (drag.mode === "point" && drag.point) {
      const prefix = drag.point === "start" ? "start" : drag.point === "control" ? "control" : "end";
      update(drag.id, { [`${prefix}X`]: at.x, [`${prefix}Y`]: at.y } as Partial<BallHandlingDiagramElement>);
    } else if ((item.type === "arrow" || item.type === "tennis-arrow") && drag.initial) {
      const dx = at.x - drag.startX;
      const dy = at.y - drag.startY;
      update(drag.id, {
        startX: clamp(drag.initial.startX + dx), startY: clamp(drag.initial.startY + dy),
        controlX: clamp(drag.initial.controlX + dx), controlY: clamp(drag.initial.controlY + dy),
        endX: clamp(drag.initial.endX + dx), endY: clamp(drag.initial.endY + dy),
        x: clamp(drag.initialX + dx), y: clamp(drag.initialY + dy),
      });
    } else {
      const dx = at.x - drag.startX;
      const dy = at.y - drag.startY;
      const patch: Partial<BallHandlingDiagramElement> = { x: clamp(item.x + dx), y: clamp(item.y + dy) };
      if (item.type === "height") {
        patch.startX = clamp((item.startX ?? item.x) + dx);
        patch.endX = clamp((item.endX ?? item.x) + dx);
        patch.startY = clamp((item.startY ?? item.y - 12) + dy);
        patch.endY = clamp((item.endY ?? item.y + 12) + dy);
      }
      update(drag.id, patch);
      drag.startX = at.x;
      drag.startY = at.y;
    }
  };

  const endDrag = (event: PointerEvent<SVGSVGElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleKeyDown = (id: string, event: KeyboardEvent<SVGGElement>) => {
    const item = diagram.elements.find((entry) => entry.id === id);
    if (!item) return;
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      publish(diagram.elements.filter((entry) => entry.id !== id));
      setSelectedId(null);
      return;
    }
    const step = event.shiftKey ? 3 : 1;
    const delta = event.key === "ArrowLeft" ? [-step, 0] : event.key === "ArrowRight" ? [step, 0] : event.key === "ArrowUp" ? [0, -step] : event.key === "ArrowDown" ? [0, step] : null;
    if (!delta) return;
    event.preventDefault();
    event.stopPropagation();
    const patch: Partial<BallHandlingDiagramElement> = { x: clamp(item.x + delta[0]), y: clamp(item.y + delta[1]) };
    if (item.type === "height") {
      patch.startX = clamp((item.startX ?? item.x) + delta[0]); patch.endX = clamp((item.endX ?? item.x) + delta[0]);
      patch.startY = clamp((item.startY ?? item.y - 12) + delta[1]); patch.endY = clamp((item.endY ?? item.y + 12) + delta[1]);
    }
    if (item.type === "arrow" || item.type === "tennis-arrow") {
      const curve = getCurve(item);
      patch.startX = clamp(curve.startX + delta[0]); patch.startY = clamp(curve.startY + delta[1]);
      patch.controlX = clamp(curve.controlX + delta[0]); patch.controlY = clamp(curve.controlY + delta[1]);
      patch.endX = clamp(curve.endX + delta[0]); patch.endY = clamp(curve.endY + delta[1]);
    }
    update(id, patch);
  };

  return (
    <section aria-label="Ball handling diagram editor" className="flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden rounded-xl border border-stone-200 bg-stone-50 text-stone-900">
      <header className="flex items-center justify-between gap-3 border-b border-stone-200 px-3 py-3 sm:px-4">
        <div className="min-w-0">
          <h3 className="text-xs font-extrabold uppercase tracking-[0.14em]">Ball handling</h3>
          <p className="mt-1 text-[11px] text-stone-500">{sideView ? "Side view. Use arrows to show forward or backward movement." : "Build a dribble path around the player."}</p>
        </div>
        <button type="button" onClick={() => { publish([]); setSelectedId(null); }} disabled={diagram.elements.length === 0} aria-label="Clear ball handling diagram" className="rounded-md border border-stone-300 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-stone-600 transition hover:border-orange-500 hover:text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-40">Clear</button>
      </header>

      <div className={`grid gap-2 border-b border-stone-200 px-3 py-2.5 sm:px-4 ${tennisBallMode ? "grid-cols-3 lg:grid-cols-5" : "grid-cols-3"}`}>
        {tools.map(([type, label, hint]) => (
          <button key={type} type="button" onClick={() => add(type)} aria-label={hint} className="flex min-w-0 items-center justify-center gap-2 rounded-lg border border-stone-200 bg-white px-2 py-2 text-stone-700 transition hover:border-orange-400 hover:bg-orange-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500">
            <ToolIcon type={type} /><span className="truncate text-[10px] font-bold uppercase tracking-wide sm:text-[11px]">{label}</span>
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden p-2 sm:p-3">
        <div className="relative h-full max-h-full max-w-full flex-none aspect-[4/3] overflow-hidden rounded-lg border border-stone-200 bg-white shadow-[0_4px_18px_rgba(43,34,27,0.06)]">
          <svg
            ref={svgRef}
            viewBox="0 0 100 75"
            preserveAspectRatio="xMidYMid meet"
            role="group"
            aria-label="Ball handling canvas with a fixed player silhouette"
            className="absolute inset-0 h-full w-full"
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onPointerDown={() => setSelectedId(null)}
            style={{ touchAction: "none" }}
          >
            <rect width="100" height="75" fill="#fff" />
            <image href={sideView ? sidePlayerAsset : playerAsset} x={sideView ? "28" : "8"} y="4" width={sideView ? "44" : "84"} height="67" preserveAspectRatio="xMidYMid meet" aria-hidden="true" />
            {diagram.elements.map((element) => {
              const isSelected = selected?.id === element.id;
              if (element.type === "arrow" || element.type === "tennis-arrow") {
                const curve = getCurve(element);
                const color = element.type === "tennis-arrow" ? "#b8e83f" : "#f47721";
                const path = element.type === "tennis-arrow"
                  ? `M${curve.startX} ${sy(curve.startY)} Q${curve.controlX} ${sy(curve.controlY)} ${curve.endX} ${sy(curve.endY)}`
                  : `M${curve.startX} ${sy(curve.startY)} L${curve.controlX} ${sy(curve.controlY)} L${curve.endX} ${sy(curve.endY)}`;
                return (
                    <g key={element.id} role="button" tabIndex={0} aria-label={element.type === "tennis-arrow" ? "Tennis-ball path. Drag the middle handle to shape the arc." : "Dribble arrow. Drag the middle handle to set its corner."} aria-pressed={isSelected} onPointerDown={(event) => startDrag(element.id, "move", event)} onKeyDown={(event) => handleKeyDown(element.id, event)} className="cursor-grab outline-none active:cursor-grabbing" style={{ touchAction: "none" }}>
                    <path d={path} fill="none" stroke="transparent" strokeWidth="5" pointerEvents="stroke" />
                    <path d={arrowHead(curve.endX, sy(curve.endY), curve.controlX, sy(curve.controlY))} fill="none" stroke="transparent" strokeWidth="5" pointerEvents="stroke" />
                    <path d={path} fill="none" stroke={color} strokeWidth="0.75" strokeDasharray={element.type === "tennis-arrow" ? "1.2 1.4" : "2 1.5"} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" />
                    <path d={arrowHead(curve.endX, sy(curve.endY), curve.controlX, sy(curve.controlY))} fill="none" stroke={color} strokeWidth="0.75" strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" />
                    {isSelected && <>
                      <circle cx={curve.startX} cy={sy(curve.startY)} r="1.25" fill="white" stroke="#f47721" strokeWidth=".55" onPointerDown={(event) => startDrag(element.id, "point", event, "start")} />
                      <circle cx={curve.controlX} cy={sy(curve.controlY)} r="1.4" fill="#f47721" stroke="white" strokeWidth=".45" onPointerDown={(event) => startDrag(element.id, "point", event, "control")} />
                      <circle cx={curve.endX} cy={sy(curve.endY)} r="1.25" fill="white" stroke="#f47721" strokeWidth=".55" onPointerDown={(event) => startDrag(element.id, "point", event, "end")} />
                    </>}
                  </g>
                );
              }
              if (element.type === "tennis-ball") {
                return <g key={element.id} transform={`translate(${element.x} ${sy(element.y)})`} role="button" tabIndex={0} aria-label="Tennis ball. Drag to reposition." aria-pressed={isSelected} onPointerDown={(event) => startDrag(element.id, "move", event)} onKeyDown={(event) => handleKeyDown(element.id, event)} className="cursor-grab outline-none active:cursor-grabbing" style={{ touchAction: "none" }}><circle r="3.5" fill="#c9ee45" stroke="#24251f" strokeWidth=".45" />{isSelected && <circle r="4.3" fill="none" stroke="#b8e83f" strokeWidth=".4" />}<path d="M-2.4-2.7C-.4-1.1-.4 1.1-2.4 2.7M2.4-2.7C.4-1.1.4 1.1 2.4 2.7" fill="none" stroke="white" strokeWidth=".55" /></g>;
              }
              if (element.type === "height") {
                const x1 = element.startX ?? element.x;
                const y1 = element.startY ?? clamp(element.y - 12);
                const x2 = element.endX ?? element.x;
                const y2 = element.endY ?? clamp(element.y + 12);
                return (
                  <g key={element.id} role="button" tabIndex={0} aria-label="Height line. Drag to reposition." aria-pressed={isSelected} onPointerDown={(event) => startDrag(element.id, "move", event)} onKeyDown={(event) => handleKeyDown(element.id, event)} className="cursor-grab outline-none active:cursor-grabbing" style={{ touchAction: "none" }}>
                    <line x1={x1} y1={sy(y1)} x2={x2} y2={sy(y2)} stroke="transparent" strokeWidth="5" />
                    <path d={`M${x1} ${sy(y1)}h-2 M${x1} ${sy(y1)}h4 M${x1} ${sy(y1)}L${x2} ${sy(y2)} M${x2} ${sy(y2)}h-2 M${x2} ${sy(y2)}h4`} fill="none" stroke="#f47721" strokeWidth=".65" strokeLinecap="round" />
                    {isSelected && <>
                      <circle cx={x1} cy={sy(y1)} r="1.35" fill="white" stroke="#f47721" strokeWidth=".65" className="cursor-ns-resize" onPointerDown={(event) => startDrag(element.id, "point", event, "start")} />
                      <circle cx={x2} cy={sy(y2)} r="1.35" fill="white" stroke="#f47721" strokeWidth=".65" className="cursor-ns-resize" onPointerDown={(event) => startDrag(element.id, "point", event, "end")} />
                    </>}
                  </g>
                );
              }
              return (
                <g key={element.id} transform={`translate(${element.x} ${sy(element.y)})`} role="button" tabIndex={0} aria-label="Basketball. Drag to reposition." aria-pressed={isSelected} onPointerDown={(event) => startDrag(element.id, "move", event)} onKeyDown={(event) => handleKeyDown(element.id, event)} className="cursor-grab outline-none active:cursor-grabbing" style={{ touchAction: "none" }}>
                  <circle r="3.6" fill="transparent" />
                  {isSelected && <circle r="2.8" fill="none" stroke="#f47721" strokeWidth=".45" />}
                  <image href={ballAsset} x="-4.5" y="-4.3" width="9" height="8.6" preserveAspectRatio="xMidYMid meet" />
                </g>
              );
            })}
          </svg>
          {diagram.elements.length === 0 && <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-stone-200 bg-white/95 px-3 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-stone-500">Add a ball or annotation</div>}
        </div>
      </div>
      <footer className="flex min-h-10 items-center justify-center border-t border-stone-200 px-3 py-2 text-center text-[10px] text-stone-500">
        {selected?.type === "arrow" ? "Drag the middle handle to set a sharp corner. Select it and press Delete to remove." : selected?.type === "tennis-arrow" ? "Drag the middle handle to shape the lime arc. Select it and press Delete to remove." : selected?.type === "height" ? "Drag either endpoint to adjust the height, or drag the line to move it." : selected ? "Drag to reposition. Use arrow keys to nudge; press Delete to remove." : "Select a tool to add it. The player stays fixed on the canvas."}
      </footer>
    </section>
  );
}
